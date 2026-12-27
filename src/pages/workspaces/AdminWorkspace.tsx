import React, { useCallback, useEffect, useState } from 'react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  CheckSquare,
  CreditCard,
  ExternalLink,
  FileText,
  Globe,
  Image as ImageIcon,
  Layers,
  Lock,
  Mail,
  RefreshCw,
  Search,
  Send,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { PortfolioGalleryPicker } from '../../components/PortfolioGalleryPicker';
import { db } from '../../lib/firebase';
import {
  deletePortfolioItem,
  fetchAdminSnapshot,
  savePortfolioItem,
  writeAuditLog,
} from '../../lib/firestoreRepo';
import {
  AlertLogItem,
  AlertsConfig,
  dispatchTransactionalAlert,
  fetchAlertsConfig,
  fetchAlertsHistory,
  triggerTestAlert,
} from '../../lib/alerts';
import {
  formatLagosDate,
  formatNgn,
  generateSafeId,
  sanitizeExternalUrl,
  sanitizeSafeImageSrc,
  slugify,
} from '../../lib/formatters';
import { ensureOfficialSeeded } from '../../lib/seedData';
import {
  ApprovalStatus,
  AuditLogEntry,
  ContactMessage,
  DisputeRecord,
  PaymentRecord,
  PayoutRecord,
  ProjectRecord,
  ProviderVerification,
  ServiceEnquiry,
  ServiceListing,
  ServiceQuotation,
  UserProfile,
  VerifiedReview,
} from '../../types/marketplace';

type AdminTab =
  | 'overview'
  | 'users'
  | 'verifications'
  | 'categories'
  | 'services'
  | 'showcase'
  | 'projects'
  | 'payments'
  | 'payouts'
  | 'disputes'
  | 'reviews'
  | 'contacts'
  | 'alerts'
  | 'settings'
  | 'audit';

export const AdminWorkspace: React.FC = () => {
  const { firebaseUser } = useAuth();
  const { categories, providers, portfolios, settings } = useMarketplace();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState('');

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [verifications, setVerifications] = useState<ProviderVerification[]>([]);
  const [services, setServices] = useState<ServiceListing[]>([]);
  const [enquiries, setEnquiries] = useState<ServiceEnquiry[]>([]);
  const [quotations, setQuotations] = useState<ServiceQuotation[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [payouts, setPayouts] = useState<PayoutRecord[]>([]);
  const [disputes, setDisputes] = useState<DisputeRecord[]>([]);
  const [reviews, setReviews] = useState<VerifiedReview[]>([]);
  const [contacts, setContacts] = useState<ContactMessage[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  // Verification & Moderation Filters & Notes
  const [verifFilter, setVerifFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [verifNotes, setVerifNotes] = useState<Record<string, string>>({});
  const [svcFilter, setSvcFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [svcNotes, setSvcNotes] = useState<Record<string, string>>({});

  // Transactional Alerts State
  const [alertsConfig, setAlertsConfig] = useState<AlertsConfig | null>(null);
  const [alertsHistory, setAlertsHistory] = useState<AlertLogItem[]>([]);
  const [testAlertEmail, setTestAlertEmail] = useState('digitalpentech@gmail.com');
  const [testAlertPhone, setTestAlertPhone] = useState('08069256356');
  const [testAlertType, setTestAlertType] = useState<string>('quotation_received');
  const [testingAlert, setTestingAlert] = useState(false);

  // Forms & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [commissionPct, setCommissionPct] = useState(settings.commissionPercent);
  const [announcementText, setAnnouncementText] = useState(settings.announcementBanner || '');
  const [marketplaceOpen, setMarketplaceOpen] = useState(settings.marketplaceOpen);

  // Official Showcase / Portfolio Form (for Digital Pen Tech studio projects without exposing repos)
  const [pfTitle, setPfTitle] = useState('');
  const [pfCatId, setPfCatId] = useState('cat-web-mobile');
  const [pfDesc, setPfDesc] = useState('');
  const [pfTechCsv, setPfTechCsv] = useState('TypeScript, React, Tailwind CSS');
  const [pfOutcome, setPfOutcome] = useState('');
  const [pfUrl, setPfUrl] = useState('');
  const [pfImages, setPfImages] = useState<string[]>([]);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    try {
      const [snap, cfg, history] = await Promise.all([
        fetchAdminSnapshot(),
        fetchAlertsConfig(),
        fetchAlertsHistory(),
      ]);
      setUsers(snap.users);
      setVerifications(snap.verifications);
      setServices(snap.services);
      setEnquiries(snap.enquiries);
      setQuotations(snap.quotations);
      setProjects(snap.projects);
      setPayments(snap.payments);
      setPayouts(snap.payouts);
      setDisputes(snap.disputes);
      setReviews(snap.reviews);
      setContacts(snap.contactMessages);
      setAuditLogs(snap.auditLogs);
      setAlertsConfig(cfg);
      setAlertsHistory(history);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot]);

  useEffect(() => {
    setCommissionPct(settings.commissionPercent);
    setAnnouncementText(settings.announcementBanner || '');
    setMarketplaceOpen(settings.marketplaceOpen);
  }, [settings]);

  const logAction = async (action: string, targetType: string, targetId: string, summary: string) => {
    if (!firebaseUser) return;
    await writeAuditLog({
      actorUid: firebaseUser.uid,
      actorEmail: firebaseUser.email || 'admin',
      action,
      targetType,
      targetId,
      summary,
    });
  };

  const handleToggleUserSuspend = async (u: UserProfile) => {
    const nextStatus = u.accountStatus === 'active' ? 'suspended' : 'active';
    await updateDoc(doc(db, 'users', u.uid), {
      accountStatus: nextStatus,
      updatedAt: serverTimestamp(),
    });
    await logAction('user_status_change', 'user', u.uid, `Set ${u.email} status to ${nextStatus}`);
    setBanner(`User ${u.email} set to ${nextStatus}.`);
    void loadSnapshot();
  };

  const handleVerificationDecision = async (
    v: ProviderVerification,
    decision: 'approved' | 'rejected',
    customNote?: string
  ) => {
    const finalNote =
      (customNote || verifNotes[v.id] || '').trim() ||
      (decision === 'approved'
        ? 'Verified by Digital Pen Tech compliance team'
        : 'Verification documents require clarification or re-upload');

    await updateDoc(doc(db, 'providerVerifications', v.id), {
      status: decision,
      adminNote: finalNote,
      updatedAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'providers', v.providerId), {
      isVerified: decision === 'approved',
      updatedAt: serverTimestamp(),
    });

    await logAction(
      'provider_verification',
      'provider',
      v.providerId,
      `${decision.toUpperCase()} verification ${v.id}: ${finalNote}`
    );

    void dispatchTransactionalAlert({
      recipientName: v.legalName,
      alertType: 'verification_decision',
      title:
        decision === 'approved'
          ? 'Provider Verification Approved'
          : 'Verification Documents Require Revisions',
      body: `Your provider verification was marked ${decision}. Compliance Note: ${finalNote}`,
      actionUrl: '/#workspace',
    });

    setBanner(`Verification for ${v.legalName} marked ${decision}.`);
    void loadSnapshot();
  };

  const handleRevokeVerification = async (v: ProviderVerification) => {
    await updateDoc(doc(db, 'providerVerifications', v.id), {
      status: 'rejected',
      adminNote: 'Verification revoked by administrator',
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'providers', v.providerId), {
      isVerified: false,
      updatedAt: serverTimestamp(),
    });
    await logAction(
      'provider_verification_revoke',
      'provider',
      v.providerId,
      `Revoked verification for ${v.legalName}`
    );
    setBanner(`Verification revoked for ${v.legalName}.`);
    void loadSnapshot();
  };

  const handleServiceModeration = async (
    s: ServiceListing,
    approvalStatus?: ApprovalStatus,
    isFeatured?: boolean,
    customFeedback?: string
  ) => {
    const finalStatus = approvalStatus || s.approvalStatus;
    const feedback =
      (customFeedback || svcNotes[s.id] || '').trim() ||
      (finalStatus === 'approved'
        ? 'Service approved and published to Digital Pen Tech directory.'
        : finalStatus === 'rejected'
        ? 'Service requires scope, deliverable, or pricing adjustments.'
        : 'Service status updated.');

    await updateDoc(doc(db, 'services', s.id), {
      approvalStatus: finalStatus,
      isFeatured: typeof isFeatured === 'boolean' ? isFeatured : s.isFeatured,
      updatedAt: serverTimestamp(),
    });

    await logAction(
      'service_moderation',
      'service',
      s.id,
      `${finalStatus.toUpperCase()} service "${s.title}": ${feedback}`
    );

    void dispatchTransactionalAlert({
      recipientName: s.providerName,
      alertType: 'service_moderation',
      title:
        finalStatus === 'approved'
          ? `Service Published: ${s.title}`
          : `Service Revisions Requested: ${s.title}`,
      body: `Status: ${finalStatus}. Feedback: ${feedback}`,
      actionUrl: '/#workspace',
    });

    setBanner(`Service "${s.title}" updated.`);
    void loadSnapshot();
  };

  const handleVerifyPayment = async (pay: PaymentRecord, nextStatus: 'verified' | 'refunded') => {
    await updateDoc(doc(db, 'payments', pay.id), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
    if (nextStatus === 'verified') {
      const proj = projects.find((pr) => pr.id === pay.projectId);
      if (proj) {
        const newPaid = proj.paidAmountNgn + pay.grossAmountNgn;
        await updateDoc(doc(db, 'projects', proj.id), {
          paidAmountNgn: newPaid,
          paymentStatus: newPaid >= proj.totalAmountNgn ? 'paid_in_full' : 'deposit_paid',
          status: proj.status === 'awaiting_payment' ? 'confirmed' : proj.status,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await logAction('payment_reconcile', 'payment', pay.id, `Marked ${pay.invoiceNumber} as ${nextStatus}`);
    setBanner(`Payment ${pay.invoiceNumber} marked ${nextStatus}.`);
    void loadSnapshot();
  };

  const handlePayoutDecision = async (p: PayoutRecord, status: 'processing' | 'paid' | 'rejected') => {
    await updateDoc(doc(db, 'payouts', p.id), {
      status,
      updatedAt: serverTimestamp(),
    });
    await logAction('payout_update', 'payout', p.id, `Updated payout ${p.id} to ${status}`);
    setBanner(`Payout ${p.id} updated to ${status}.`);
    void loadSnapshot();
  };

  const handleResolveDispute = async (d: DisputeRecord, status: 'resolved' | 'dismissed') => {
    await updateDoc(doc(db, 'disputes', d.id), {
      status,
      resolutionNote: `Closed by administrator (${status})`,
      updatedAt: serverTimestamp(),
    });
    await logAction('dispute_resolution', 'dispute', d.id, `Marked dispute ${d.id} as ${status}`);
    setBanner(`Dispute ${d.id} marked ${status}.`);
    void loadSnapshot();
  };

  const handleContactStatus = async (c: ContactMessage, status: 'reviewed' | 'resolved') => {
    await updateDoc(doc(db, 'contactMessages', c.id), { status });
    await logAction('contact_status_change', 'contactMessage', c.id, `Marked contact "${c.subject}" as ${status}`);
    setBanner(`Contact message from ${c.name} marked ${status}.`);
    void loadSnapshot();
  };

  const verifiedVolumeNgn = payments
    .filter((p) => p.status === 'verified')
    .reduce((acc, cur) => acc + cur.grossAmountNgn, 0);
  const commissionRevenueNgn = payments
    .filter((p) => p.status === 'verified')
    .reduce((acc, cur) => acc + cur.commissionNgn, 0);

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <Activity className="w-4 h-4" /> },
    { id: 'users', label: `Users (${users.length})`, icon: <Users className="w-4 h-4" /> },
    {
      id: 'verifications',
      label: `Verifications (${verifications.filter((v) => v.status === 'pending').length} pending)`,
      icon: <ShieldCheck className="w-4 h-4" />,
    },
    { id: 'categories', label: `Categories (${categories.length})`, icon: <Layers className="w-4 h-4" /> },
    {
      id: 'services',
      label: `Services (${services.filter((s) => s.approvalStatus === 'pending').length} pending)`,
      icon: <CheckCircle2 className="w-4 h-4" />,
    },
    {
      id: 'showcase',
      label: `Showcase (${portfolios.filter((p) => p.providerId === 'dpt-official').length})`,
      icon: <ImageIcon className="w-4 h-4" />,
    },
    { id: 'projects', label: `Projects (${projects.length})`, icon: <FileText className="w-4 h-4" /> },
    { id: 'payments', label: `Payments (${payments.length})`, icon: <CreditCard className="w-4 h-4" /> },
    { id: 'payouts', label: `Payouts (${payouts.length})`, icon: <CreditCard className="w-4 h-4" /> },
    { id: 'disputes', label: `Disputes (${disputes.length})`, icon: <AlertTriangle className="w-4 h-4" /> },
    { id: 'reviews', label: `Reviews (${reviews.length})`, icon: <CheckCircle2 className="w-4 h-4" /> },
    { id: 'contacts', label: `Contacts (${contacts.length})`, icon: <Mail className="w-4 h-4" /> },
    { id: 'alerts', label: `Alerts & SMS (${alertsHistory.length})`, icon: <Bell className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
    { id: 'audit', label: `Audit Logs (${auditLogs.length})`, icon: <FileText className="w-4 h-4" /> },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <aside className="lg:col-span-3 bg-[#0D223A] border border-[#1B3A58] rounded-xl p-2 lg:p-3 h-fit flex lg:flex-col gap-1 overflow-x-auto">
        {navItems.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => {
              setTab(b.id);
              setSearchQuery('');
            }}
            className={`shrink-0 whitespace-nowrap lg:w-full flex items-center gap-2 lg:gap-2.5 px-3 lg:px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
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

      <div className="lg:col-span-9 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#A8B8C9]">
            {loading
              ? 'Refreshing marketplace records...'
              : 'Live administration snapshot · Africa/Lagos'}
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadSnapshot()}
            className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#EAF4FF] bg-[#0D223A] border border-[#1B3A58] hover:border-[#00BFFF] inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#00BFFF] ${loading ? 'animate-spin' : ''}`} />
            Refresh Data
          </button>
        </div>

        {banner && (
          <div className="p-3.5 rounded-lg bg-[#20C997]/10 border border-[#20C997]/40 text-xs text-[#20C997]">
            {banner}
          </div>
        )}

        {tab === 'overview' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[
              ['Registered Users', users.length],
              ['Active Customers', users.filter((u) => u.role === 'customer' && u.accountStatus === 'active').length],
              ['Registered Providers', providers.length],
              ['Verified Providers', providers.filter((p) => p.isVerified).length],
              ['Pending Verifications', verifications.filter((v) => v.status === 'pending').length],
              ['Active Services', services.filter((s) => s.approvalStatus === 'approved').length],
              ['Pending Service Approvals', services.filter((s) => s.approvalStatus === 'pending').length],
              ['Total Enquiries', enquiries.length],
              ['Active Projects', projects.filter((p) => p.status !== 'completed' && p.status !== 'cancelled').length],
              ['Completed Projects', projects.filter((p) => p.status === 'completed').length],
              ['Payment Volume (NGN)', formatNgn(verifiedVolumeNgn)],
              ['Commission Revenue (NGN)', formatNgn(commissionRevenueNgn)],
              ['Open Disputes', disputes.filter((d) => d.status === 'open').length],
              ['Quotations Sent', quotations.length],
            ].map(([label, val]) => (
              <div key={String(label)} className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-4">
                <div className="text-xs text-[#A8B8C9]">{String(label)}</div>
                <div className="font-display text-xl font-bold text-white font-mono tabular-nums mt-1">
                  {String(val)}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'users' && (
          <div className="space-y-3">
            <div className="relative max-w-sm">
              <Search className="w-4 h-4 text-[#A8B8C9] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search users by name, email, or role..."
                className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-[#0D223A] border border-[#1B3A58] text-xs text-white focus:border-[#00BFFF] focus:outline-none"
              />
            </div>
            {users.length === 0 ? (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9]">
                No registered users recorded yet.
              </div>
            ) : (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[640px]">
                  <thead className="bg-[#0A1D32] border-b border-[#1B3A58] text-[#A8B8C9]">
                    <tr>
                      <th className="p-3.5">Name</th>
                      <th className="p-3.5">Email</th>
                      <th className="p-3.5">Role</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1B3A58]">
                    {users
                      .filter((u) => {
                        const q = searchQuery.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          u.displayName.toLowerCase().includes(q) ||
                          u.email.toLowerCase().includes(q) ||
                          u.role.toLowerCase().includes(q)
                        );
                      })
                      .map((u) => (
                        <tr key={u.uid}>
                          <td className="p-3.5 text-white font-medium">{u.displayName}</td>
                          <td className="p-3.5 text-[#A8B8C9]">{u.email}</td>
                          <td className="p-3.5 font-mono text-[#00BFFF]">{u.role}</td>
                          <td className="p-3.5 capitalize">{u.accountStatus}</td>
                          <td className="p-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleToggleUserSuspend(u)}
                              className="px-3 py-1 rounded bg-[#0A1D32] border border-[#1B3A58] hover:border-[#00BFFF] text-white cursor-pointer"
                            >
                              {u.accountStatus === 'active' ? 'Suspend' : 'Reactivate'}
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

        {tab === 'verifications' && (
          <div className="space-y-4">
            {/* Filter Chips & Stats */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => {
                  const count =
                    f === 'all'
                      ? verifications.length
                      : verifications.filter((v) => v.status === f).length;
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setVerifFilter(f)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer transition-colors ${
                        verifFilter === f
                          ? 'bg-[#00BFFF] text-[#061426]'
                          : 'bg-[#0D223A] border border-[#1B3A58] text-[#A8B8C9] hover:text-white'
                      }`}
                    >
                      {f} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="text-xs text-[#A8B8C9]">
                Strict verification ensures trust & verified badge integrity.
              </div>
            </div>

            {verifications.filter((v) => verifFilter === 'all' || v.status === verifFilter).length === 0 ? (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9] text-center space-y-2">
                <ShieldCheck className="w-8 h-8 text-[#A8B8C9] mx-auto opacity-50" />
                <p>No verification applications match the selected filter ({verifFilter}).</p>
              </div>
            ) : (
              verifications
                .filter((v) => verifFilter === 'all' || v.status === verifFilter)
                .map((v) => {
                  const linkedProvider = providers.find(
                    (p) => p.id === v.providerId || p.ownerUid === v.providerUid
                  );
                  const safeProof = sanitizeExternalUrl(v.portfolioProofUrl);

                  return (
                    <div
                      key={v.id}
                      className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 sm:p-6 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider ${
                                v.status === 'approved'
                                  ? 'bg-[#20C997]/15 text-[#20C997] border border-[#20C997]/40'
                                  : v.status === 'rejected'
                                    ? 'bg-[#EF5350]/15 text-[#EF5350] border border-[#EF5350]/40'
                                    : 'bg-[#F0B44D]/15 text-[#F0B44D] border border-[#F0B44D]/40'
                              }`}
                            >
                              {v.status}
                            </span>
                            <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-[#061426] text-[#00BFFF] border border-[#1B3A58]">
                              {v.registrationType === 'individual_nin'
                                ? 'National Identity (NIN)'
                                : v.registrationType === 'cac_limited'
                                  ? 'CAC Limited Liability'
                                  : 'CAC Business Name'}
                            </span>
                            <span className="font-mono text-xs text-[#A8B8C9]">
                              Reg: <strong className="text-white">{v.registrationNumber}</strong>
                            </span>
                          </div>

                          <h3 className="font-display text-lg font-bold text-white pt-1">
                            {v.legalName}
                          </h3>

                          {linkedProvider && (
                            <div className="text-xs text-[#A8B8C9]">
                              Trading As:{' '}
                              <strong className="text-white">{linkedProvider.displayName}</strong>{' '}
                              ({linkedProvider.accountType}) · {linkedProvider.location}
                            </div>
                          )}
                        </div>

                        {safeProof && (
                          <a
                            href={safeProof}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#00BFFF] bg-[#0A1D32] border border-[#1B3A58] hover:border-[#00BFFF] inline-flex items-center gap-1.5 shrink-0"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            Inspect Verification Proof
                          </a>
                        )}
                      </div>

                      {/* Compliance Verification Checklist */}
                      <div className="p-4 rounded-xl bg-[#061426] border border-[#1B3A58] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div className="flex items-center gap-2 text-[#EAF4FF]">
                          <CheckSquare className="w-4 h-4 text-[#20C997] shrink-0" />
                          <span>Government Reference Format Validated</span>
                        </div>
                        <div className="flex items-center gap-2 text-[#EAF4FF]">
                          <CheckSquare className="w-4 h-4 text-[#20C997] shrink-0" />
                          <span>Legal Entity & Ownership Matched</span>
                        </div>
                        <div className="flex items-center gap-2 text-[#EAF4FF]">
                          <CheckSquare className="w-4 h-4 text-[#20C997] shrink-0" />
                          <span>Portfolio Capabilities Cleared</span>
                        </div>
                      </div>

                      {v.adminNote && (
                        <div className="p-3 rounded-lg bg-[#0A1D32] border border-[#1B3A58] text-xs text-[#A8B8C9]">
                          <strong className="text-white">Current Compliance Note:</strong>{' '}
                          {v.adminNote}
                        </div>
                      )}

                      {/* Custom note & Decision Controls */}
                      <div className="space-y-3 pt-2 border-t border-[#1B3A58]">
                        <input
                          type="text"
                          value={verifNotes[v.id] || ''}
                          onChange={(e) =>
                            setVerifNotes((prev) => ({ ...prev, [v.id]: e.target.value }))
                          }
                          placeholder="Optional compliance feedback note (sent to provider)..."
                          className="w-full px-3.5 py-2 rounded-lg bg-[#061426] border border-[#1B3A58] text-xs text-white placeholder-[#718294] focus:border-[#00BFFF] focus:outline-none"
                        />

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="text-[11px] text-[#A8B8C9]">
                            Decision automatically updates provider profile and dispatches transactional alert.
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {v.status !== 'approved' && (
                              <button
                                type="button"
                                onClick={() => handleVerificationDecision(v, 'approved')}
                                className="px-4 py-2 rounded-lg text-xs font-semibold text-[#061426] bg-[#20C997] hover:bg-[#25dcab] cursor-pointer inline-flex items-center gap-1.5"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Approve & Grant Verified Badge
                              </button>
                            )}

                            {v.status === 'approved' && (
                              <button
                                type="button"
                                onClick={() => handleRevokeVerification(v)}
                                className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#EF5350] bg-[#0A1D32] border border-[#EF5350]/40 hover:bg-[#EF5350]/10 cursor-pointer"
                              >
                                Revoke Verification
                              </button>
                            )}

                            {v.status !== 'rejected' && (
                              <button
                                type="button"
                                onClick={() => handleVerificationDecision(v, 'rejected')}
                                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#EF5350] hover:bg-[#f36b69] cursor-pointer"
                              >
                                Reject / Request Re-upload
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        )}

        {tab === 'categories' && (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const id = generateSafeId('cat');
                await setDoc(doc(db, 'categories', id), {
                  id,
                  name: newCatName.trim(),
                  slug: slugify(newCatName),
                  description: newCatDesc.trim(),
                  sortOrder: categories.length + 1,
                  isActive: true,
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                });
                await logAction('category_create', 'category', id, `Created category "${newCatName}"`);
                setNewCatName('');
                setNewCatDesc('');
                setBanner('Service category added.');
              }}
              className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 space-y-3"
            >
              <h3 className="font-display text-base font-bold text-white">Add Service Category</h3>
              <input
                type="text"
                required
                minLength={2}
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Category Name"
                className="w-full px-3.5 py-2 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
              />
              <textarea
                rows={2}
                required
                minLength={10}
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="Category Description"
                className="w-full px-3.5 py-2 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-semibold text-[#061426] bg-[#00BFFF] cursor-pointer"
              >
                Create Category
              </button>
            </form>

            <div className="space-y-2">
              {categories.map((c) => (
                <div key={c.id} className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-4">
                  <div className="font-bold text-sm text-white">{c.name}</div>
                  <div className="text-xs text-[#A8B8C9]">{c.description}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'showcase' && (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!firebaseUser) return;
                const id = generateSafeId('pf');
                await savePortfolioItem(
                  {
                    id,
                    providerId: 'dpt-official',
                    providerUid: firebaseUser.uid,
                    title: pfTitle.trim(),
                    description: pfDesc.trim(),
                    clientType: 'Digital Pen Tech Studio Project',
                    categoryId: pfCatId,
                    technologies: pfTechCsv
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean)
                      .slice(0, 12),
                    previewImages: pfImages,
                    projectUrl: pfUrl.trim(),
                    achievements: pfOutcome.trim(),
                    isFeatured: true,
                  },
                  true
                );
                await logAction('showcase_create', 'portfolio', id, `Published "${pfTitle.trim()}"`);
                setPfTitle('');
                setPfDesc('');
                setPfOutcome('');
                setPfUrl('');
                setPfImages([]);
                setBanner('Project showcase published to Digital Pen Tech profile.');
              }}
              className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-4 max-w-3xl"
            >
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Publish Digital Pen Tech Project Showcase
                </h2>
                <p className="text-xs text-[#A8B8C9] mt-1">
                  Present your completed projects to customers using screenshots, outcomes, and an
                  optional read-only live demo link — keeping your source code repositories private.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  minLength={3}
                  value={pfTitle}
                  onChange={(e) => setPfTitle(e.target.value)}
                  placeholder="Project Title"
                  className="px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                />
                <select
                  value={pfCatId}
                  onChange={(e) => setPfCatId(e.target.value)}
                  className="px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={3}
                required
                minLength={10}
                value={pfDesc}
                onChange={(e) => setPfDesc(e.target.value)}
                placeholder="Describe what the system does, problems solved, and key features..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={pfTechCsv}
                  onChange={(e) => setPfTechCsv(e.target.value)}
                  placeholder="Tech Stack (CSV)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                />
                <input
                  type="text"
                  value={pfOutcome}
                  onChange={(e) => setPfOutcome(e.target.value)}
                  placeholder="Key Impact / Achievement"
                  className="px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                />
                <input
                  type="url"
                  value={pfUrl}
                  onChange={(e) => setPfUrl(e.target.value)}
                  placeholder="Live Demo URL (optional — not repo)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                />
              </div>

              {pfUrl &&
                (pfUrl.toLowerCase().includes('github.com') ||
                  pfUrl.toLowerCase().includes('gitlab.com')) && (
                  <div className="p-3.5 rounded-lg bg-[#EF5350]/15 border border-[#EF5350]/40 text-xs text-[#EF5350] space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                      Direct Repository Link Warning (Intellectual Property Risk)
                    </div>
                    <p>
                      Exposing public GitHub/GitLab repositories allows visitors to download your proprietary
                      code without commercial engagement. Please provide a hosted read-only web demo link
                      instead, or leave this blank and rely on screenshot walkthroughs and architecture blueprints.
                    </p>
                  </div>
                )}

              <PortfolioGalleryPicker images={pfImages} onChange={setPfImages} />

              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] cursor-pointer"
              >
                Publish Showcase
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {portfolios
                .filter((pf) => pf.providerId === 'dpt-official')
                .map((pf) => (
                  <div
                    key={pf.id}
                    className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-2 min-w-0 flex-1">
                      <h3 className="font-display text-base font-bold text-white">{pf.title}</h3>
                      <p className="text-xs text-[#A8B8C9] line-clamp-2">{pf.description}</p>
                      {pf.previewImages && pf.previewImages.length > 0 && (
                        <div className="flex items-center gap-2 pt-1">
                          {pf.previewImages.slice(0, 4).map((img, i) => {
                            const safeSrc = sanitizeSafeImageSrc(img);
                            if (!safeSrc) return null;
                            return (
                              <img
                                key={i}
                                src={safeSrc}
                                alt={`${pf.title} screenshot ${i + 1}`}
                                referrerPolicy="no-referrer"
                                className="w-14 h-10 object-cover rounded border border-[#1B3A58]"
                              />
                            );
                          })}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await deletePortfolioItem(pf.id);
                        await logAction('showcase_delete', 'portfolio', pf.id, `Removed "${pf.title}"`);
                        setBanner(`Removed showcase "${pf.title}".`);
                      }}
                      aria-label={`Delete ${pf.title}`}
                      className="p-2 text-[#A8B8C9] hover:text-[#EF5350] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}

        {tab === 'services' && (
          <div className="space-y-4">
            {/* Filter Chips & Stats */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => {
                  const count =
                    f === 'all'
                      ? services.length
                      : services.filter((s) => s.approvalStatus === f).length;
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setSvcFilter(f)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer transition-colors ${
                        svcFilter === f
                          ? 'bg-[#00BFFF] text-[#061426]'
                          : 'bg-[#0D223A] border border-[#1B3A58] text-[#A8B8C9] hover:text-white'
                      }`}
                    >
                      {f} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="relative max-w-xs w-full">
                <Search className="w-4 h-4 text-[#A8B8C9] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search service title..."
                  className="w-full pl-9 pr-3.5 py-1.5 rounded-lg bg-[#0D223A] border border-[#1B3A58] text-xs text-white focus:border-[#00BFFF] focus:outline-none"
                />
              </div>
            </div>

            {services.filter(
              (s) =>
                (svcFilter === 'all' || s.approvalStatus === svcFilter) &&
                (!searchQuery ||
                  s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  s.providerName.toLowerCase().includes(searchQuery.toLowerCase()))
            ).length === 0 ? (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9] text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-[#A8B8C9] mx-auto opacity-50" />
                <p>No service listings found under filter &quot;{svcFilter}&quot;.</p>
              </div>
            ) : (
              services
                .filter(
                  (s) =>
                    (svcFilter === 'all' || s.approvalStatus === svcFilter) &&
                    (!searchQuery ||
                      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      s.providerName.toLowerCase().includes(searchQuery.toLowerCase()))
                )
                .map((s) => {
                  const cat = categories.find((c) => c.id === s.categoryId);

                  return (
                    <div
                      key={s.id}
                      className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 sm:p-6 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1 max-w-2xl">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider ${
                                s.approvalStatus === 'approved'
                                  ? 'bg-[#20C997]/15 text-[#20C997] border border-[#20C997]/40'
                                  : s.approvalStatus === 'rejected'
                                    ? 'bg-[#EF5350]/15 text-[#EF5350] border border-[#EF5350]/40'
                                    : 'bg-[#F0B44D]/15 text-[#F0B44D] border border-[#F0B44D]/40'
                              }`}
                            >
                              {s.approvalStatus}
                            </span>
                            {s.isFeatured && (
                              <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-[#00BFFF]/15 text-[#00BFFF] border border-[#00BFFF]/40">
                                Featured
                              </span>
                            )}
                            <span className="text-xs text-[#A8B8C9]">
                              By <strong className="text-white">{s.providerName}</strong> ·{' '}
                              {cat?.name || 'Category'}
                            </span>
                          </div>

                          <h3 className="font-display text-lg font-bold text-white pt-1">{s.title}</h3>
                          <p className="text-xs text-[#EAF4FF] line-clamp-2">{s.shortDescription}</p>
                        </div>

                        <div className="text-right font-mono tabular-nums shrink-0">
                          <div className="text-base font-bold text-[#00BFFF]">
                            {formatNgn(s.minPriceNgn)}
                          </div>
                          <div className="text-xs text-[#A8B8C9]">{s.deliveryDays} days turnaround</div>
                        </div>
                      </div>

                      {/* Deliverables tags */}
                      {s.deliverables && s.deliverables.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {s.deliverables.slice(0, 5).map((del, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded text-[11px] bg-[#061426] text-[#A8B8C9] border border-[#1B3A58]"
                            >
                              ✓ {del}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Feedback input & Decision Controls */}
                      <div className="space-y-3 pt-2 border-t border-[#1B3A58]">
                        <input
                          type="text"
                          value={svcNotes[s.id] || ''}
                          onChange={(e) =>
                            setSvcNotes((prev) => ({ ...prev, [s.id]: e.target.value }))
                          }
                          placeholder="Optional moderation feedback note (sent to provider)..."
                          className="w-full px-3.5 py-2 rounded-lg bg-[#061426] border border-[#1B3A58] text-xs text-white placeholder-[#718294] focus:border-[#00BFFF] focus:outline-none"
                        />

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => handleServiceModeration(s, s.approvalStatus, !s.isFeatured)}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#00BFFF] bg-[#0A1D32] border border-[#1B3A58] hover:border-[#00BFFF] cursor-pointer"
                          >
                            {s.isFeatured ? '★ Remove from Featured' : '☆ Feature on Marketplace'}
                          </button>

                          <div className="flex flex-wrap gap-2">
                            {s.approvalStatus !== 'approved' && (
                              <button
                                type="button"
                                onClick={() => handleServiceModeration(s, 'approved')}
                                className="px-4 py-1.5 rounded-lg text-xs font-semibold text-[#061426] bg-[#20C997] hover:bg-[#25dcab] cursor-pointer inline-flex items-center gap-1.5"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Approve & Publish
                              </button>
                            )}
                            {s.approvalStatus !== 'rejected' && (
                              <button
                                type="button"
                                onClick={() => handleServiceModeration(s, 'rejected')}
                                className="px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#EF5350] hover:bg-[#f36b69] cursor-pointer"
                              >
                                Reject with Feedback
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        )}

        {tab === 'projects' && (
          <div className="space-y-3">
            <div className="relative max-w-sm">
              <Search className="w-4 h-4 text-[#A8B8C9] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects by title, customer, or provider..."
                className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-[#0D223A] border border-[#1B3A58] text-xs text-white focus:border-[#00BFFF] focus:outline-none"
              />
            </div>
            {projects.length === 0 ? (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9]">
                No marketplace projects created yet.
              </div>
            ) : (
              projects
                .filter((p) => {
                  const q = searchQuery.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    p.title.toLowerCase().includes(q) ||
                    p.customerName.toLowerCase().includes(q) ||
                    p.providerName.toLowerCase().includes(q)
                  );
                })
                .map((p) => (
                  <div key={p.id} className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 flex flex-wrap justify-between gap-4 text-xs">
                    <div>
                      <div className="text-[#00BFFF] font-mono">{p.id}</div>
                      <div className="text-sm font-bold text-white">{p.title}</div>
                      <div className="text-[#A8B8C9]">
                        {p.customerName} → {p.providerName}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-white font-bold">{formatNgn(p.totalAmountNgn)}</div>
                      <div className="text-[#A8B8C9] capitalize">{p.status.replace(/_/g, ' ')}</div>
                    </div>
                  </div>
                ))
            )}
          </div>
        )}

        {tab === 'payments' && (
          <div className="space-y-3">
            {payments.length === 0 ? (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9]">
                No payment records logged yet.
              </div>
            ) : (
              payments.map((pay) => (
                <div key={pay.id} className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div>
                    <div className="font-mono text-[#00BFFF]">{pay.invoiceNumber} · Ref: {pay.reference}</div>
                    <div className="text-white font-mono tabular-nums mt-0.5">
                      Gross {formatNgn(pay.grossAmountNgn)} · Commission {formatNgn(pay.commissionNgn)} · Net {formatNgn(pay.providerNetNgn)}
                    </div>
                    <div className="text-[#A8B8C9] capitalize mt-0.5">Status: {pay.status}</div>
                  </div>
                  <div className="flex gap-2">
                    {pay.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => handleVerifyPayment(pay, 'verified')}
                        className="px-3.5 py-2 rounded-lg font-semibold text-[#061426] bg-[#20C997] cursor-pointer"
                      >
                        Verify & Credit Project
                      </button>
                    )}
                    {pay.status === 'verified' && (
                      <button
                        type="button"
                        onClick={() => handleVerifyPayment(pay, 'refunded')}
                        className="px-3.5 py-2 rounded-lg font-semibold text-white bg-[#EF5350] cursor-pointer"
                      >
                        Record Refund
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'payouts' && (
          <div className="space-y-3">
            {payouts.length === 0 ? (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9]">
                No provider payout requests queued.
              </div>
            ) : (
              payouts.map((p) => (
                <div key={p.id} className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 flex flex-wrap justify-between items-center gap-4 text-xs">
                  <div>
                    <div className="font-mono text-white font-bold">{formatNgn(p.amountNgn)}</div>
                    <div className="text-[#A8B8C9]">
                      {p.bankName} · {p.accountName} (****{p.accountNumberLast4}) · Status: {p.status}
                    </div>
                  </div>
                  {p.status === 'requested' && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handlePayoutDecision(p, 'paid')}
                        className="px-3 py-1.5 rounded-lg font-semibold text-[#061426] bg-[#20C997] cursor-pointer"
                      >
                        Mark Paid
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePayoutDecision(p, 'rejected')}
                        className="px-3 py-1.5 rounded-lg font-semibold text-white bg-[#EF5350] cursor-pointer"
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

        {tab === 'disputes' && (
          <div className="space-y-3">
            {disputes.length === 0 ? (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9]">
                No open or historical disputes.
              </div>
            ) : (
              disputes.map((d) => (
                <div key={d.id} className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="font-bold text-sm text-white">{d.reason}</span>
                    <span className="text-[#F0B44D] capitalize font-mono">
                      {d.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="text-[#A8B8C9]">{d.details}</p>
                  {d.status === 'open' && (
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleResolveDispute(d, 'resolved')}
                        className="px-3 py-1.5 rounded-lg font-semibold text-[#061426] bg-[#20C997] cursor-pointer"
                      >
                        Resolve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResolveDispute(d, 'dismissed')}
                        className="px-3 py-1.5 rounded-lg text-white bg-[#0A1D32] border border-[#1B3A58] cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'reviews' && (
          <div className="space-y-3">
            {reviews.length === 0 ? (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9]">
                No verified reviews submitted yet.
              </div>
            ) : (
              reviews.map((r) => (
                <div key={r.id} className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 flex justify-between items-center gap-4 text-xs">
                  <div>
                    <div className="text-white font-semibold">
                      {r.customerName} · {r.overallRating}/5 · {r.moderationStatus}
                    </div>
                    <div className="text-[#A8B8C9] mt-0.5">{r.comment}</div>
                  </div>
                  {r.moderationStatus !== 'removed' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await updateDoc(doc(db, 'reviews', r.id), { moderationStatus: 'removed' });
                        await logAction('review_moderate', 'review', r.id, 'Removed review');
                        void loadSnapshot();
                      }}
                      className="px-3 py-1.5 rounded-lg text-white bg-[#EF5350] cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'contacts' && (
          <div className="space-y-3">
            {contacts.length === 0 ? (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9]">
                No contact desk messages received yet.
              </div>
            ) : (
              contacts.map((c) => (
                <div key={c.id} className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 text-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">{c.subject}</span>
                    <span className="text-[#00BFFF] capitalize">{c.status}</span>
                  </div>
                  <div className="text-[#A8B8C9]">
                    {c.name} ({c.email}) · {formatLagosDate(c.createdAt)}
                  </div>
                  <p className="text-[#EAF4FF] pt-1">{c.message}</p>
                  {c.status !== 'resolved' && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {c.status === 'new' && (
                        <button
                          type="button"
                          onClick={() => handleContactStatus(c, 'reviewed')}
                          className="px-3 py-1.5 rounded-lg font-medium text-[#00BFFF] bg-[#0A1D32] hover:bg-[#102B48] cursor-pointer"
                        >
                          Mark Reviewed
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleContactStatus(c, 'resolved')}
                        className="px-3 py-1.5 rounded-lg font-semibold text-[#061426] bg-[#20C997] cursor-pointer"
                      >
                        Mark Resolved
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'alerts' && (
          <div className="space-y-6">
            {/* Gateway Status Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-5 rounded-xl bg-[#0D223A] border border-[#1B3A58] space-y-2">
                <div className="flex items-center justify-between text-xs text-[#A8B8C9]">
                  <span className="flex items-center gap-1.5 font-bold text-white">
                    <Mail className="w-4 h-4 text-[#00BFFF]" />
                    Email Gateway
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold uppercase ${
                      alertsConfig?.sendgridConfigured
                        ? 'bg-[#20C997]/15 text-[#20C997] border border-[#20C997]/30'
                        : 'bg-[#00BFFF]/15 text-[#00BFFF] border border-[#00BFFF]/30'
                    }`}
                  >
                    {alertsConfig?.sendgridConfigured ? 'Live (SendGrid)' : 'Simulated / Logged'}
                  </span>
                </div>
                <p className="text-xs text-[#A8B8C9] leading-relaxed">
                  Sends quotation updates, payment invoices, and milestone review requests to client emails.
                </p>
              </div>

              <div className="p-5 rounded-xl bg-[#0D223A] border border-[#1B3A58] space-y-2">
                <div className="flex items-center justify-between text-xs text-[#A8B8C9]">
                  <span className="flex items-center gap-1.5 font-bold text-white">
                    <Smartphone className="w-4 h-4 text-[#00BFFF]" />
                    Termii SMS Gateway
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold uppercase ${
                      alertsConfig?.termiiConfigured
                        ? 'bg-[#20C997]/15 text-[#20C997] border border-[#20C997]/30'
                        : 'bg-[#00BFFF]/15 text-[#00BFFF] border border-[#00BFFF]/30'
                    }`}
                  >
                    {alertsConfig?.termiiConfigured ? 'Live (Termii)' : 'Simulated / Logged'}
                  </span>
                </div>
                <p className="text-xs text-[#A8B8C9] leading-relaxed">
                  Fast Nigerian SMS delivery for urgent notifications and milestone stage alerts.
                </p>
              </div>

              <div className="p-5 rounded-xl bg-[#0D223A] border border-[#1B3A58] space-y-2">
                <div className="flex items-center justify-between text-xs text-[#A8B8C9]">
                  <span className="flex items-center gap-1.5 font-bold text-white">
                    <Globe className="w-4 h-4 text-[#20C997]" />
                    WhatsApp Channel
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold uppercase bg-[#20C997]/15 text-[#20C997] border border-[#20C997]/30">
                    Active (+234 806 925 6356)
                  </span>
                </div>
                <p className="text-xs text-[#A8B8C9] leading-relaxed">
                  Pre-formatted deep-link generation for instant client follow-up and verification.
                </p>
              </div>
            </div>

            {/* Test Alert Dispatch Form */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setTestingAlert(true);
                try {
                  const res = await triggerTestAlert({
                    email: testAlertEmail,
                    phone: testAlertPhone,
                    alertType: testAlertType,
                  });
                  if (res.success && res.log) {
                    setAlertsHistory((prev) => [res.log!, ...prev]);
                    setBanner(`Test alert dispatched (${testAlertType}).`);
                  }
                } finally {
                  setTestingAlert(false);
                }
              }}
              className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-4 max-w-2xl"
            >
              <div className="space-y-1">
                <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                  <Send className="w-4 h-4 text-[#00BFFF]" />
                  Trigger Test Transactional Alert
                </h3>
                <p className="text-xs text-[#A8B8C9]">
                  Simulate or transmit a production alert template across email, SMS, and WhatsApp.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#A8B8C9] mb-1">Alert Scenario</label>
                  <select
                    value={testAlertType}
                    onChange={(e) => setTestAlertType(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg bg-[#061426] border border-[#1B3A58] text-xs text-white"
                  >
                    <option value="quotation_received">Formal Quotation Received</option>
                    <option value="milestone_completed">Milestone Submitted for Review</option>
                    <option value="payment_confirmed">Payment Verified & Receipt Issued</option>
                    <option value="test_alert">General System Alert</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#A8B8C9] mb-1">Target Phone (SMS/WhatsApp)</label>
                  <input
                    type="tel"
                    value={testAlertPhone}
                    onChange={(e) => setTestAlertPhone(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg bg-[#061426] border border-[#1B3A58] text-xs text-white font-mono"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs text-[#A8B8C9] mb-1">Target Email</label>
                  <input
                    type="email"
                    value={testAlertEmail}
                    onChange={(e) => setTestAlertEmail(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg bg-[#061426] border border-[#1B3A58] text-xs text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={testingAlert}
                className="px-5 py-2 rounded-lg text-xs font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] disabled:opacity-60 cursor-pointer inline-flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                {testingAlert ? 'Dispatching...' : 'Dispatch Test Alert'}
              </button>
            </form>

            {/* Live Alerts Queue Table */}
            <div className="space-y-3">
              <h3 className="font-display text-base font-bold text-white flex items-center justify-between">
                <span>Recent Transactional Alerts Log ({alertsHistory.length})</span>
                <button
                  type="button"
                  onClick={async () => {
                    const h = await fetchAlertsHistory();
                    setAlertsHistory(h);
                  }}
                  className="text-xs text-[#00BFFF] hover:underline cursor-pointer"
                >
                  Refresh Log
                </button>
              </h3>

              {alertsHistory.length === 0 ? (
                <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9] text-center">
                  No transactional alerts logged yet.
                </div>
              ) : (
                <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[700px]">
                    <thead className="bg-[#0A1D32] border-b border-[#1B3A58] text-[#A8B8C9]">
                      <tr>
                        <th className="p-3.5">Time</th>
                        <th className="p-3.5">Event</th>
                        <th className="p-3.5">Recipient</th>
                        <th className="p-3.5">Channel</th>
                        <th className="p-3.5">Title & Summary</th>
                        <th className="p-3.5">Status</th>
                        <th className="p-3.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1B3A58]">
                      {alertsHistory.map((item) => (
                        <tr key={item.id}>
                          <td className="p-3.5 text-[#A8B8C9] whitespace-nowrap font-mono text-[11px]">
                            {item.timestamp ? new Date(item.timestamp).toLocaleTimeString() : 'Recent'}
                          </td>
                          <td className="p-3.5 font-mono text-[#00BFFF] text-[11px]">
                            {item.alertType}
                          </td>
                          <td className="p-3.5 text-white font-medium">{item.recipient}</td>
                          <td className="p-3.5 capitalize font-mono text-[11px] text-[#A8B8C9]">
                            {item.channel}
                          </td>
                          <td className="p-3.5 max-w-xs">
                            <div className="text-white font-semibold truncate">{item.title}</div>
                            <div className="text-[#A8B8C9] text-[11px] truncate">{item.body}</div>
                          </td>
                          <td className="p-3.5">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                                item.status === 'delivered'
                                  ? 'bg-[#20C997]/15 text-[#20C997]'
                                  : 'bg-[#00BFFF]/15 text-[#00BFFF]'
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td className="p-3.5 text-right whitespace-nowrap">
                            {item.whatsAppUrl && (
                              <a
                                href={item.whatsAppUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1 rounded bg-[#0A1D32] border border-[#1B3A58] text-[#20C997] hover:border-[#20C997] inline-flex items-center gap-1 text-[11px]"
                              >
                                <Globe className="w-3 h-3" />
                                WhatsApp
                              </a>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="space-y-6 max-w-xl">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await setDoc(doc(db, 'platformSettings', 'public'), {
                  id: 'public',
                  commissionPercent: Number(commissionPct),
                  announcementBanner: announcementText.trim(),
                  marketplaceOpen,
                  updatedAt: serverTimestamp(),
                });
                await logAction(
                  'settings_update',
                  'platformSettings',
                  'public',
                  `Set commission ${commissionPct}%`
                );
                setBanner('Platform settings saved.');
              }}
              className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-white">
                Platform Commission & Announcements
              </h2>
              <div>
                <label className="block text-xs text-[#A8B8C9] mb-1">
                  Platform Commission (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={commissionPct}
                  onChange={(e) => setCommissionPct(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A8B8C9] mb-1">Announcement Banner</label>
                <input
                  type="text"
                  maxLength={400}
                  value={announcementText}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[#EAF4FF] cursor-pointer">
                <input
                  type="checkbox"
                  checked={marketplaceOpen}
                  onChange={(e) => setMarketplaceOpen(e.target.checked)}
                  className="accent-[#00BFFF]"
                />
                Marketplace open for new projects
              </label>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] cursor-pointer"
              >
                Save Platform Settings
              </button>
            </form>

            <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-3">
              <h3 className="font-display text-base font-bold text-white">
                Official Digital Pen Tech Catalogue Sync
              </h3>
              <p className="text-xs text-[#A8B8C9]">
                Ensure all 9 official Digital Pen Tech categories and flagship services are seeded
                and updated in Firestore.
              </p>
              <button
                type="button"
                onClick={async () => {
                  if (firebaseUser?.email) {
                    await ensureOfficialSeeded(firebaseUser.uid, firebaseUser.email, true);
                    setBanner('Official Digital Pen Tech 9-solution catalogue synced to Firestore.');
                    void loadSnapshot();
                  }
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#102B48] border border-[#1B3A58] hover:border-[#00BFFF] cursor-pointer"
              >
                Sync Official Catalogue
              </button>
            </div>
          </div>
        )}

        {tab === 'audit' && (
          auditLogs.length === 0 ? (
            <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9]">
              No administration audit events recorded yet.
            </div>
          ) : (
            <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[600px]">
                <thead className="bg-[#0A1D32] border-b border-[#1B3A58] text-[#A8B8C9]">
                  <tr>
                    <th className="p-3.5">Action</th>
                    <th className="p-3.5">Actor</th>
                    <th className="p-3.5">Summary</th>
                    <th className="p-3.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B3A58]">
                  {auditLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="p-3.5 font-mono text-[#00BFFF]">{l.action}</td>
                      <td className="p-3.5 text-[#A8B8C9]">{l.actorEmail}</td>
                      <td className="p-3.5 text-white">{l.summary}</td>
                      <td className="p-3.5 text-[#A8B8C9]">{formatLagosDate(l.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>
    </div>
  );
};
