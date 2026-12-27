import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Bookmark,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  FolderKanban,
  MessageSquare,
  Receipt,
  Star,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import {
  fileDispute,
  markNotificationRead,
  recordPendingPayment,
  respondToQuotation,
  submitVerifiedReview,
  subscribeEnquiriesForUser,
  subscribePaymentsForUser,
  subscribeProjectsForUser,
  subscribeQuotationsForUser,
  toggleFavoriteProvider,
  updateProjectAsCustomer,
} from '../../lib/firestoreRepo';
import { formatLagosDate, formatNgn, generateSafeId, sanitizeExternalUrl, todayIsoLagos } from '../../lib/formatters';
import { downloadInvoiceHtml } from '../../lib/invoiceGenerator';
import { MessagingPanel } from '../../components/MessagingPanel';
import {
  PaymentRecord,
  ProjectRecord,
  ServiceEnquiry,
  ServiceQuotation,
} from '../../types/marketplace';

type CustomerTab =
  | 'overview'
  | 'enquiries'
  | 'quotations'
  | 'projects'
  | 'payments'
  | 'saved'
  | 'messages'
  | 'notifications'
  | 'profile';

export const CustomerWorkspace: React.FC<{ initialTab?: string }> = ({ initialTab }) => {
  const { firebaseUser, profile, updateOwnProfile } = useAuth();
  const { providers, favorites, notifications, settings, navigate } = useMarketplace();

  const [tab, setTab] = useState<CustomerTab>((initialTab as CustomerTab) || 'overview');
  const [enquiries, setEnquiries] = useState<ServiceEnquiry[]>([]);
  const [quotations, setQuotations] = useState<ServiceQuotation[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);

  const [feedbackBanner, setFeedbackBanner] = useState('');
  const [errorBanner, setErrorBanner] = useState('');

  // Modal states
  const [payProject, setPayProject] = useState<ProjectRecord | null>(null);
  const [payAmountType, setPayAmountType] = useState<'full' | 'deposit'>('full');
  const [gatewayMessage, setGatewayMessage] = useState('');
  const [bankRefInput, setBankRefInput] = useState('');

  const [reviewProject, setReviewProject] = useState<ProjectRecord | null>(null);
  const [ratingQuality, setRatingQuality] = useState(5);
  const [ratingComm, setRatingComm] = useState(5);
  const [ratingDelivery, setRatingDelivery] = useState(5);
  const [ratingProf, setRatingProf] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const [disputeProject, setDisputeProject] = useState<ProjectRecord | null>(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeDetails, setDisputeDetails] = useState('');

  const [invoiceModal, setInvoiceModal] = useState<PaymentRecord | null>(null);

  // Profile form
  const [profName, setProfName] = useState(profile?.displayName || '');
  const [profPhone, setProfPhone] = useState(profile?.phone || '');
  const [profLocation, setProfLocation] = useState(profile?.location || '');

  useEffect(() => {
    if (profile) {
      setProfName(profile.displayName || '');
      setProfPhone(profile.phone || '');
      setProfLocation(profile.location || '');
    }
  }, [profile]);

  useEffect(() => {
    if (!firebaseUser) return;
    const u1 = subscribeEnquiriesForUser(firebaseUser.uid, 'customerUid', setEnquiries);
    const u2 = subscribeQuotationsForUser(firebaseUser.uid, 'customerUid', setQuotations);
    const u3 = subscribeProjectsForUser(firebaseUser.uid, 'customerUid', setProjects);
    const u4 = subscribePaymentsForUser(firebaseUser.uid, 'customerUid', setPayments);
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, [firebaseUser]);

  useEffect(() => {
    if (!payProject && !reviewProject && !disputeProject && !invoiceModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPayProject(null);
        setReviewProject(null);
        setDisputeProject(null);
        setInvoiceModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [payProject, reviewProject, disputeProject, invoiceModal]);

  const handleVerifyPaystackRef = async (reference: string) => {
    setErrorBanner('');
    setFeedbackBanner('');
    try {
      const res = await fetch(`/api/payments/paystack/verify/${encodeURIComponent(reference)}`);
      const data = (await res.json()) as {
        verified?: boolean;
        gatewayStatus?: string;
        amountNgn?: number;
        error?: string;
      };
      if (!res.ok) {
        setErrorBanner(data.error || `Verification returned status ${res.status}.`);
        return;
      }
      if (data.verified) {
        setFeedbackBanner(
          `Paystack confirmed reference ${reference} (${formatNgn(data.amountNgn || 0)}). Admin reconciliation can now mark it settled.`
        );
      } else {
        setFeedbackBanner(
          `Paystack status for ${reference}: ${data.gatewayStatus || 'pending'}.`
        );
      }
    } catch {
      setErrorBanner('Unable to check Paystack verification endpoint.');
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('reference') || params.get('trxref');
    if (ref && /^[a-zA-Z0-9_\-]{6,100}$/.test(ref)) {
      setTab('payments');
      void handleVerifyPaystackRef(ref);
      const cleanUrl = `${window.location.pathname}${window.location.hash}`;
      window.history.replaceState({}, '', cleanUrl);
    }
  }, []);

  const savedProviders = useMemo(
    () =>
      favorites
        .map((f) => providers.find((p) => p.id === f.providerId))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [favorites, providers]
  );

  const handleQuoteAction = async (
    q: ServiceQuotation,
    action: 'accepted' | 'rejected' | 'changes_requested'
  ) => {
    if (!firebaseUser) return;
    setErrorBanner('');
    setFeedbackBanner('');
    try {
      const projectId = await respondToQuotation({
        quotation: q,
        customerName: profile?.displayName || firebaseUser.displayName || 'Customer',
        action,
        scheduledStartDate: todayIsoLagos(),
      });
      if (projectId) {
        setFeedbackBanner(`Quotation ${q.reference} accepted. Project ${projectId} is ready.`);
        setTab('projects');
      } else {
        setFeedbackBanner(`Quotation ${q.reference} updated.`);
      }
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to process quotation.');
    }
  };

  const handlePaystackCheckout = async () => {
    if (!payProject || !firebaseUser) return;
    setGatewayMessage('');
    const due = Math.max(1000, payProject.totalAmountNgn - payProject.paidAmountNgn);
    const amountNgn = payAmountType === 'deposit' ? Math.round(due / 2) : due;
    const ref = generateSafeId('DPT_PAY');

    try {
      const idToken = await firebaseUser.getIdToken();
      const res = await fetch('/api/payments/paystack/initialize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          email: profile?.email || firebaseUser.email,
          amountNgn,
          reference: ref,
          projectId: payProject.id,
          callbackUrl: window.location.origin,
        }),
      });
      const data = (await res.json()) as {
        configured?: boolean;
        authorizationUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.configured || !data.authorizationUrl) {
        setGatewayMessage(
          data.error ||
            'Paystack live key is not configured. Record a verified bank transfer reference below for admin reconciliation.'
        );
        return;
      }

      await recordPendingPayment({
        project: payProject,
        paymentType: payAmountType === 'deposit' ? 'deposit' : 'full',
        gateway: 'paystack',
        grossAmountNgn: amountNgn,
        commissionPercent: settings.commissionPercent,
        reference: ref,
      });

      window.location.assign(data.authorizationUrl);
    } catch {
      setGatewayMessage('Unable to initialize Paystack checkout.');
    }
  };

  const handleBankTransferRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payProject || !bankRefInput.trim()) return;
    const due = Math.max(1000, payProject.totalAmountNgn - payProject.paidAmountNgn);
    const amountNgn = payAmountType === 'deposit' ? Math.round(due / 2) : due;

    try {
      const rec = await recordPendingPayment({
        project: payProject,
        paymentType: payAmountType === 'deposit' ? 'deposit' : 'full',
        gateway: 'bank_transfer_verified',
        grossAmountNgn: amountNgn,
        commissionPercent: settings.commissionPercent,
        reference: bankRefInput.trim(),
      });
      setPayProject(null);
      setBankRefInput('');
      setFeedbackBanner(
        `Invoice ${rec.invoiceNumber} logged (pending admin verification of reference ${rec.reference}).`
      );
      setTab('payments');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to record payment reference.');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewProject || !firebaseUser) return;
    try {
      await submitVerifiedReview({
        project: reviewProject,
        customerUid: firebaseUser.uid,
        customerName: profile?.displayName || firebaseUser.displayName || 'Customer',
        qualityRating: ratingQuality,
        communicationRating: ratingComm,
        deliveryRating: ratingDelivery,
        professionalismRating: ratingProf,
        comment: reviewComment,
      });
      setReviewProject(null);
      setReviewComment('');
      setFeedbackBanner('Verified project review published.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to submit review.');
    }
  };

  const handleSubmitDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disputeProject || !firebaseUser) return;
    try {
      await fileDispute({
        project: disputeProject,
        reporterUid: firebaseUser.uid,
        reason: disputeReason,
        details: disputeDetails,
      });
      await updateProjectAsCustomer(disputeProject.id, {
        status: 'disputed',
        customerFeedback: disputeReason,
        providerUid: disputeProject.providerUid,
        projectTitle: disputeProject.title,
      });
      setDisputeProject(null);
      setDisputeReason('');
      setDisputeDetails('');
      setFeedbackBanner('Dispute opened and escalated to Digital Pen Tech administration.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to file dispute.');
    }
  };

  const navButtons: { id: CustomerTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'enquiries', label: `Enquiries (${enquiries.length})`, icon: <FileText className="w-4 h-4" /> },
    { id: 'quotations', label: `Quotations (${quotations.length})`, icon: <Receipt className="w-4 h-4" /> },
    { id: 'projects', label: `Projects (${projects.length})`, icon: <CheckCircle2 className="w-4 h-4" /> },
    { id: 'payments', label: `Invoices (${payments.length})`, icon: <CreditCard className="w-4 h-4" /> },
    { id: 'saved', label: `Saved (${savedProviders.length})`, icon: <Bookmark className="w-4 h-4" /> },
    { id: 'messages', label: 'Messages', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile', icon: <User className="w-4 h-4" /> },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Sidebar / Mobile Scrollable Tabs */}
      <aside className="lg:col-span-3 bg-[#0D223A] border border-[#1B3A58] rounded-xl p-2 lg:p-3 h-fit flex lg:flex-col gap-1 overflow-x-auto">
        {navButtons.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => setTab(b.id)}
            className={`shrink-0 whitespace-nowrap lg:w-full flex items-center gap-2 lg:gap-2.5 px-3 lg:px-3.5 py-2 lg:py-2.5 rounded-lg text-xs lg:text-sm font-medium transition-colors cursor-pointer ${
              tab === b.id
                ? 'bg-[#102B48] text-[#00BFFF]'
                : 'text-[#A8B8C9] hover:text-white hover:bg-[#0A1D32]'
            }`}
          >
            {b.icon}
            <span>{b.label}</span>
          </button>
        ))}
      </aside>

      {/* Main Content */}
      <div className="lg:col-span-9 space-y-6">
        {feedbackBanner && (
          <div className="p-3.5 rounded-lg bg-[#20C997]/10 border border-[#20C997]/40 text-xs text-[#20C997]">
            {feedbackBanner}
          </div>
        )}
        {errorBanner && (
          <div className="p-3.5 rounded-lg bg-[#EF5350]/10 border border-[#EF5350]/40 text-xs text-[#EF5350]">
            {errorBanner}
          </div>
        )}

        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5">
                <div className="text-xs text-[#A8B8C9]">Open Enquiries</div>
                <div className="font-display text-2xl font-bold text-white tabular-nums mt-1">
                  {enquiries.length}
                </div>
              </div>
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5">
                <div className="text-xs text-[#A8B8C9]">Quotations</div>
                <div className="font-display text-2xl font-bold text-[#00BFFF] tabular-nums mt-1">
                  {quotations.length}
                </div>
              </div>
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5">
                <div className="text-xs text-[#A8B8C9]">Active Projects</div>
                <div className="font-display text-2xl font-bold text-white tabular-nums mt-1">
                  {projects.filter((p) => p.status !== 'completed' && p.status !== 'cancelled').length}
                </div>
              </div>
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5">
                <div className="text-xs text-[#A8B8C9]">Verified Spend</div>
                <div className="font-display text-xl font-bold text-[#20C997] font-mono tabular-nums mt-1">
                  {formatNgn(
                    payments
                      .filter((p) => p.status === 'verified')
                      .reduce((acc, cur) => acc + cur.grossAmountNgn, 0)
                  )}
                </div>
              </div>
            </div>

            <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-white">Start a New Project</h2>
                <p className="text-sm text-[#A8B8C9]">
                  Browse Digital Pen Tech services or compare independent providers to request a quote.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate({ page: 'services' })}
                className="px-5 py-2.5 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] shrink-0 cursor-pointer"
              >
                Explore Services
              </button>
            </div>
          </div>
        )}

        {tab === 'enquiries' && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-white">Submitted Enquiries</h2>
            {enquiries.length === 0 ? (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9]">
                No enquiries submitted yet. Visit Services or Providers to request a quotation.
              </div>
            ) : (
              enquiries.map((e) => (
                <div key={e.id} className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-white">{e.title}</h3>
                    <span className="text-xs font-mono text-[#00BFFF] capitalize">
                      {e.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-[#A8B8C9]">
                    Provider: {e.providerName} · Budget: {formatNgn(e.budgetMinNgn)} –{' '}
                    {formatNgn(e.budgetMaxNgn)}
                  </p>
                  <p className="text-sm text-[#EAF4FF]">{e.description}</p>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'quotations' && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-white">Quotations Received</h2>
            {quotations.length === 0 ? (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9]">
                No quotations received yet.
              </div>
            ) : (
              quotations.map((q) => (
                <div key={q.id} className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-mono text-[#00BFFF]">{q.reference}</div>
                      <h3 className="font-display text-lg font-bold text-white">{q.providerName}</h3>
                    </div>
                    <div className="text-right">
                      <div className="font-mono tabular-nums text-xl font-bold text-white">
                        {formatNgn(q.totalAmountNgn)}
                      </div>
                      <div className="text-xs text-[#A8B8C9]">
                        {q.deliveryDays} days · Status: {q.status.replace(/_/g, ' ')}
                      </div>
                    </div>
                  </div>
                  <p className="text-sm text-[#EAF4FF]">{q.scope}</p>
                  {q.lineItems && q.lineItems.length > 0 && (
                    <div className="bg-[#0A1D32] rounded-lg p-3 space-y-1.5 text-xs">
                      {q.lineItems.map((li, i) => (
                        <div key={i} className="flex justify-between">
                          <span className="text-[#A8B8C9]">{li.label}</span>
                          <span className="font-mono tabular-nums text-white">
                            {formatNgn(li.amountNgn)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  {q.status === 'quotation_submitted' && (
                    <div className="flex flex-wrap gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => handleQuoteAction(q, 'accepted')}
                        className="px-4 py-2 rounded-lg text-xs font-semibold text-[#061426] bg-[#20C997] hover:opacity-90 cursor-pointer"
                      >
                        Accept Quotation & Start Project
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuoteAction(q, 'changes_requested')}
                        className="px-4 py-2 rounded-lg text-xs font-semibold text-[#F0B44D] bg-[#0A1D32] border border-[#1B3A58] hover:border-[#F0B44D] cursor-pointer"
                      >
                        Request Changes
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuoteAction(q, 'rejected')}
                        className="px-4 py-2 rounded-lg text-xs font-semibold text-[#EF5350] bg-[#0A1D32] border border-[#1B3A58] hover:border-[#EF5350] cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'projects' && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-white">Bookings & Projects</h2>
            {projects.length === 0 ? (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9]">
                No projects active yet. Book a service or accept a quotation to start.
              </div>
            ) : (
              projects.map((p) => {
                const safeDeliverable = sanitizeExternalUrl(p.deliverableUrl);
                return (
                  <div
                    key={p.id}
                    className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="text-xs text-[#00BFFF]">
                          {p.providerName} · Start {p.scheduledStartDate} · Target{' '}
                          {p.targetDeliveryDate}
                        </div>
                        <h3 className="font-display text-lg font-bold text-white mt-0.5">
                          {p.title}
                        </h3>
                      </div>
                      <div className="text-right">
                        <div className="font-mono tabular-nums text-base font-bold text-white">
                          {formatNgn(p.paidAmountNgn)} / {formatNgn(p.totalAmountNgn)}
                        </div>
                        <div className="text-xs text-[#A8B8C9] capitalize">
                          {p.status.replace(/_/g, ' ')} · {p.progressPercent}%
                        </div>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="w-full h-2 rounded-full bg-[#061426] overflow-hidden">
                      <div
                        className="h-full bg-[#00BFFF] transition-all"
                        style={{ width: `${p.progressPercent}%` }}
                      />
                    </div>

                    {p.milestones && p.milestones.length > 0 && (
                      <div className="p-3.5 rounded-lg bg-[#0A1D32] space-y-2 text-xs">
                        <div className="font-semibold text-white">Project Milestones</div>
                        <div className="divide-y divide-[#1B3A58]">
                          {p.milestones.map((ms) => (
                            <div
                              key={ms.id}
                              className="py-1.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2"
                            >
                              <div>
                                <span className="text-[#EAF4FF] font-medium">{ms.title}</span>
                                <span className="text-[#A8B8C9] ml-2">Due {ms.dueDate}</span>
                              </div>
                              <div className="flex items-center gap-3 font-mono tabular-nums">
                                <span className="text-white">{formatNgn(ms.amountNgn)}</span>
                                <span className="capitalize text-[#00BFFF]">{ms.status}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {p.deliverableNotes && (
                      <div className="p-3.5 rounded-lg bg-[#0A1D32] text-xs space-y-1">
                        <div className="font-semibold text-white">Provider Deliverable Notes</div>
                        <p className="text-[#A8B8C9]">{p.deliverableNotes}</p>
                        {safeDeliverable && (
                          <a
                            href={safeDeliverable}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block text-[#00BFFF] hover:underline"
                          >
                            Open Deliverable Link
                          </a>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2.5 pt-1">
                      {p.paymentStatus !== 'paid_in_full' &&
                        p.status !== 'cancelled' &&
                        p.status !== 'refunded' && (
                          <button
                            type="button"
                            onClick={() => {
                              setPayProject(p);
                              setGatewayMessage('');
                            }}
                            className="px-4 py-2 rounded-lg text-xs font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] cursor-pointer"
                          >
                            Make Payment / Log Invoice
                          </button>
                        )}

                      {p.status === 'submitted_for_review' && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              updateProjectAsCustomer(p.id, {
                                status: 'completed',
                                customerFeedback: 'Deliverables approved.',
                                providerUid: p.providerUid,
                                projectTitle: p.title,
                              })
                            }
                            className="px-4 py-2 rounded-lg text-xs font-semibold text-[#061426] bg-[#20C997] cursor-pointer"
                          >
                            Approve & Complete Project
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateProjectAsCustomer(p.id, {
                                status: 'revision_requested',
                                customerFeedback: 'Revision requested on deliverable.',
                                providerUid: p.providerUid,
                                projectTitle: p.title,
                              })
                            }
                            className="px-4 py-2 rounded-lg text-xs font-semibold text-[#F0B44D] bg-[#0A1D32] border border-[#1B3A58] cursor-pointer"
                          >
                            Request Revision
                          </button>
                        </>
                      )}

                      {p.status === 'completed' && (
                        <button
                          type="button"
                          onClick={() => setReviewProject(p)}
                          className="px-4 py-2 rounded-lg text-xs font-semibold text-[#061426] bg-[#F0B44D] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5" />
                          Leave Verified Review
                        </button>
                      )}

                      {p.status !== 'completed' &&
                        p.status !== 'cancelled' &&
                        p.status !== 'disputed' && (
                          <button
                            type="button"
                            onClick={() => setDisputeProject(p)}
                            className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#EF5350] bg-[#0A1D32] border border-[#1B3A58] hover:border-[#EF5350] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Report Dispute
                          </button>
                        )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'payments' && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-white">Payments & Invoices</h2>
            {payments.length === 0 ? (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9]">
                No invoices or payments recorded yet.
              </div>
            ) : (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl overflow-x-auto">
                <table className="w-full text-left text-sm min-w-[600px]">
                  <thead className="bg-[#0A1D32] border-b border-[#1B3A58] text-xs text-[#A8B8C9]">
                    <tr>
                      <th className="p-3.5">Invoice</th>
                      <th className="p-3.5">Reference</th>
                      <th className="p-3.5">Type</th>
                      <th className="p-3.5 text-right">Amount</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1B3A58]">
                    {payments.map((pay) => (
                      <tr key={pay.id}>
                        <td className="p-3.5 font-mono text-xs text-white">{pay.invoiceNumber}</td>
                        <td className="p-3.5 font-mono text-xs text-[#A8B8C9]">{pay.reference}</td>
                        <td className="p-3.5 capitalize text-xs">{pay.paymentType}</td>
                        <td className="p-3.5 text-right font-mono tabular-nums text-white">
                          {formatNgn(pay.grossAmountNgn)}
                        </td>
                        <td className="p-3.5 capitalize text-xs text-[#00BFFF]">{pay.status}</td>
                        <td className="p-3.5 text-right space-x-3">
                          {pay.gateway === 'paystack' && pay.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => void handleVerifyPaystackRef(pay.reference)}
                              className="text-xs text-[#20C997] hover:underline cursor-pointer"
                            >
                              Check Status
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setInvoiceModal(pay)}
                            className="text-xs text-[#00BFFF] hover:underline cursor-pointer"
                          >
                            View Invoice
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'saved' && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-white">Saved Providers</h2>
            {savedProviders.length === 0 ? (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9]">
                No saved providers yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {savedProviders.map((prov) => (
                  <div
                    key={prov.id}
                    className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 flex items-center justify-between gap-4"
                  >
                    <div>
                      <h3 className="font-display text-base font-bold text-white">
                        {prov.displayName}
                      </h3>
                      <p className="text-xs text-[#A8B8C9]">{prov.location}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate({ page: 'provider_detail', providerId: prov.id })}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#061426] bg-[#00BFFF] cursor-pointer"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          firebaseUser && toggleFavoriteProvider(firebaseUser.uid, prov.id, true)
                        }
                        className="px-3 py-1.5 rounded-lg text-xs text-[#A8B8C9] border border-[#1B3A58] cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'messages' && <MessagingPanel roleField="customerUid" />}

        {tab === 'notifications' && (
          <div className="space-y-3">
            <h2 className="font-display text-xl font-bold text-white">Notifications</h2>
            {notifications.length === 0 ? (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9]">
                No notifications yet.
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`bg-[#0D223A] border rounded-xl p-4 flex items-start justify-between gap-4 ${
                    n.isRead ? 'border-[#1B3A58]' : 'border-[#00BFFF]'
                  }`}
                >
                  <div>
                    <div className="font-semibold text-sm text-white">{n.title}</div>
                    <p className="text-xs text-[#A8B8C9] mt-0.5">{n.body}</p>
                  </div>
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(n.id)}
                      className="text-xs text-[#00BFFF] hover:underline shrink-0 cursor-pointer"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'profile' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await updateOwnProfile({
                displayName: profName,
                phone: profPhone,
                location: profLocation,
              });
              setFeedbackBanner('Profile updated.');
            }}
            className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-4 max-w-xl"
          >
            <h2 className="font-display text-xl font-bold text-white">Account Profile</h2>
            <div>
              <label className="block text-xs text-[#A8B8C9] mb-1">Display Name</label>
              <input
                type="text"
                required
                value={profName}
                onChange={(e) => setProfName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A8B8C9] mb-1">Phone / WhatsApp</label>
              <input
                type="text"
                value={profPhone}
                onChange={(e) => setProfPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A8B8C9] mb-1">Location</label>
              <input
                type="text"
                value={profLocation}
                onChange={(e) => setProfLocation(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] cursor-pointer"
            >
              Save Profile
            </button>
          </form>
        )}
      </div>

      {/* Payment Modal */}
      {payProject && (
        <div className="fixed inset-0 z-50 bg-[#061426]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Settle Project Payment — ${payProject.title}`}
            className="bg-[#0D223A] border border-[#1B3A58] rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-lg font-bold text-white">
                Settle Project Payment — {payProject.title}
              </h3>
              <button
                type="button"
                onClick={() => setPayProject(null)}
                aria-label="Close payment modal"
                className="p-1 rounded-lg text-[#A8B8C9] hover:text-white hover:bg-[#102B48] shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPayAmountType('full')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                  payAmountType === 'full'
                    ? 'bg-[#102B48] border-[#00BFFF] text-[#00BFFF]'
                    : 'bg-[#061426] border-[#1B3A58] text-[#A8B8C9]'
                }`}
              >
                Full Balance ({formatNgn(payProject.totalAmountNgn - payProject.paidAmountNgn)})
              </button>
              <button
                type="button"
                onClick={() => setPayAmountType('deposit')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                  payAmountType === 'deposit'
                    ? 'bg-[#102B48] border-[#00BFFF] text-[#00BFFF]'
                    : 'bg-[#061426] border-[#1B3A58] text-[#A8B8C9]'
                }`}
              >
                50% Deposit (
                {formatNgn(Math.round((payProject.totalAmountNgn - payProject.paidAmountNgn) / 2))})
              </button>
            </div>

            <button
              type="button"
              onClick={handlePaystackCheckout}
              className="w-full py-2.5 rounded-lg text-sm font-semibold text-[#061426] dpt-cta-gradient cursor-pointer"
            >
              Pay Online with Paystack (NGN)
            </button>

            {gatewayMessage && (
              <div className="p-3 rounded-lg bg-[#F0B44D]/10 border border-[#F0B44D]/40 text-xs text-[#F0B44D]">
                {gatewayMessage}
              </div>
            )}

            <form
              onSubmit={handleBankTransferRecord}
              className="pt-3 border-t border-[#1B3A58] space-y-3"
            >
              <div className="text-xs font-medium text-[#A8B8C9]">
                Or log a verified bank transfer / receipt reference for admin verification:
              </div>
              <input
                type="text"
                required
                minLength={4}
                value={bankRefInput}
                onChange={(e) => setBankRefInput(e.target.value)}
                placeholder="Enter bank transfer session ID / reference..."
                className="w-full px-3.5 py-2 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm font-mono text-white"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPayProject(null)}
                  className="px-4 py-2 rounded-lg text-xs text-[#A8B8C9] border border-[#1B3A58] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#102B48] border border-[#1B3A58] hover:border-[#00BFFF] cursor-pointer"
                >
                  Submit Reference
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewProject && (
        <div className="fixed inset-0 z-50 bg-[#061426]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            role="dialog"
            aria-modal="true"
            aria-label={`Submit Verified Review — ${reviewProject.providerName}`}
            onSubmit={handleSubmitReview}
            className="bg-[#0D223A] border border-[#1B3A58] rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-lg font-bold text-white">
                Submit Verified Review — {reviewProject.providerName}
              </h3>
              <button
                type="button"
                onClick={() => setReviewProject(null)}
                aria-label="Close review modal"
                className="p-1 rounded-lg text-[#A8B8C9] hover:text-white hover:bg-[#102B48] shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              {[
                ['Quality', ratingQuality, setRatingQuality],
                ['Communication', ratingComm, setRatingComm],
                ['Delivery Time', ratingDelivery, setRatingDelivery],
                ['Professionalism', ratingProf, setRatingProf],
              ].map(([label, val, setter]) => (
                <div key={String(label)}>
                  <label className="block text-[#A8B8C9] mb-1">{String(label)} (1-5)</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={Number(val)}
                    onChange={(e) =>
                      (setter as React.Dispatch<React.SetStateAction<number>>)(
                        Number(e.target.value)
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#061426] border border-[#1B3A58] text-white font-mono"
                  />
                </div>
              ))}
            </div>
            <textarea
              rows={3}
              required
              minLength={5}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share honest feedback on technical delivery..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewProject(null)}
                className="px-4 py-2 rounded-lg text-xs text-[#A8B8C9] border border-[#1B3A58] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-semibold text-[#061426] bg-[#00BFFF] cursor-pointer"
              >
                Publish Review
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Dispute Modal */}
      {disputeProject && (
        <div className="fixed inset-0 z-50 bg-[#061426]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            role="dialog"
            aria-modal="true"
            aria-label={`Report Dispute — ${disputeProject.title}`}
            onSubmit={handleSubmitDispute}
            className="bg-[#0D223A] border border-[#1B3A58] rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-lg font-bold text-white">
                Report Dispute — {disputeProject.title}
              </h3>
              <button
                type="button"
                onClick={() => setDisputeProject(null)}
                aria-label="Close dispute modal"
                className="p-1 rounded-lg text-[#A8B8C9] hover:text-white hover:bg-[#102B48] shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              required
              minLength={5}
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
              placeholder="Short reason (e.g. Missed delivery milestone)"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
            />
            <textarea
              rows={4}
              required
              minLength={10}
              value={disputeDetails}
              onChange={(e) => setDisputeDetails(e.target.value)}
              placeholder="Provide detailed context for Digital Pen Tech administration..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDisputeProject(null)}
                className="px-4 py-2 rounded-lg text-xs text-[#A8B8C9] border border-[#1B3A58] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#EF5350] cursor-pointer"
              >
                Submit Dispute
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Printable Invoice Modal */}
      {invoiceModal && (
        <div className="fixed inset-0 z-50 bg-[#061426]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Invoice ${invoiceModal.invoiceNumber}`}
            className="bg-[#0D223A] border border-[#1B3A58] rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="border-b border-[#1B3A58] pb-3 flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-[#00BFFF]">Digital Pen Tech Invoice</div>
                <h3 className="font-display text-lg font-bold text-white mt-0.5">
                  {invoiceModal.invoiceNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInvoiceModal(null)}
                aria-label="Close invoice modal"
                className="p-1 rounded-lg text-[#A8B8C9] hover:text-white hover:bg-[#102B48] shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#A8B8C9]">Gateway Reference</span>
                <span className="font-mono text-white">{invoiceModal.reference}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A8B8C9]">Payment Type</span>
                <span className="capitalize text-white">{invoiceModal.paymentType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A8B8C9]">Gross Amount</span>
                <span className="font-mono tabular-nums text-white font-bold">
                  {formatNgn(invoiceModal.grossAmountNgn)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A8B8C9]">Status</span>
                <span className="capitalize text-[#00BFFF]">{invoiceModal.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A8B8C9]">Issued Date</span>
                <span className="text-white">{formatLagosDate(invoiceModal.createdAt)}</span>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const matchedProject = projects.find((p) => p.id === invoiceModal.projectId);
                  downloadInvoiceHtml(invoiceModal, {
                    projectTitle: matchedProject?.title,
                    customerName: profile?.displayName || firebaseUser?.displayName || undefined,
                  });
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#102B48] border border-[#1B3A58] hover:border-[#00BFFF] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#00BFFF]" />
                Download Invoice
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#102B48] border border-[#1B3A58] hover:border-[#00BFFF] cursor-pointer"
              >
                Print Receipt
              </button>
              <button
                type="button"
                onClick={() => setInvoiceModal(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-[#061426] bg-[#00BFFF] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
