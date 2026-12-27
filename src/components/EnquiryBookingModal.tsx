import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, MessageCircle, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { OFFICIAL_CONTACT } from '../lib/constants';
import { createDirectBookingProject, submitEnquiry } from '../lib/firestoreRepo';
import { formatNgn, todayIsoLagos } from '../lib/formatters';
import { enquiryFormSchema, ServiceListing, ServicePackage, ServiceProvider } from '../types/marketplace';

interface EnquiryBookingModalProps {
  mode: 'enquiry' | 'booking';
  provider: ServiceProvider;
  service?: ServiceListing;
  selectedPackage?: ServicePackage;
  onClose: () => void;
}

export const EnquiryBookingModal: React.FC<EnquiryBookingModalProps> = ({
  mode: initialMode,
  provider,
  service,
  selectedPackage,
  onClose,
}) => {
  const { firebaseUser, profile } = useAuth();
  const { categories, navigate } = useMarketplace();
  const [mode, setMode] = useState<'enquiry' | 'booking'>(service ? initialMode : 'enquiry');

  const [title, setTitle] = useState(
    service
      ? `${service.title}${selectedPackage ? ` (${selectedPackage.tier})` : ''}`
      : `Project Enquiry for ${provider.displayName}`
  );
  const [categoryId, setCategoryId] = useState(
    service?.categoryId || provider.primaryCategoryId || categories[0]?.id || ''
  );
  const [description, setDescription] = useState('');
  const [technicalRequirements, setTechnicalRequirements] = useState('');
  const [budgetMinNgn, setBudgetMinNgn] = useState(
    selectedPackage?.priceNgn || service?.minPriceNgn || provider.startingPriceNgn || 150000
  );
  const [budgetMaxNgn, setBudgetMaxNgn] = useState(
    selectedPackage?.priceNgn || service?.maxPriceNgn || service?.minPriceNgn || 350000
  );
  const [desiredDate, setDesiredDate] = useState(todayIsoLagos());
  const [preferredContact, setPreferredContact] = useState<'platform_message' | 'email' | 'whatsapp'>(
    'platform_message'
  );

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successInfo, setSuccessInfo] = useState<{
    id: string;
    kind: 'enquiry' | 'booking';
    summaryTitle: string;
  } | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!firebaseUser) {
    return (
      <div className="fixed inset-0 z-50 bg-[#061426]/80 backdrop-blur-sm flex items-center justify-center p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Sign in required"
          className="bg-[#0D223A] border border-[#1B3A58] rounded-xl max-w-md w-full p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-white">Sign in required</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="p-1.5 rounded-lg text-[#A8B8C9] hover:text-white hover:bg-[#102B48] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <p className="text-sm text-[#A8B8C9] leading-relaxed">
            Sign in with your verified Google account to submit a project enquiry, compare
            quotations, or book a service with {provider.displayName}.
          </p>
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-[#A8B8C9] border border-[#1B3A58] hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate({ page: 'auth' });
              }}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] cursor-pointer"
            >
              Continue to Sign In
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      if (mode === 'enquiry') {
        const parsed = enquiryFormSchema.safeParse({
          title,
          description,
          categoryId,
          budgetMinNgn: Number(budgetMinNgn),
          budgetMaxNgn: Number(budgetMaxNgn),
          desiredCompletionDate: desiredDate,
          technicalRequirements,
          preferredContact,
        });
        if (!parsed.success) {
          setErrorMsg(parsed.error.issues[0]?.message || 'Please check your enquiry fields.');
          setSubmitting(false);
          return;
        }
        const id = await submitEnquiry({
          customerUid: firebaseUser.uid,
          customerName: profile?.displayName || firebaseUser.displayName || 'Customer',
          providerId: provider.id,
          providerUid: provider.ownerUid,
          providerName: provider.displayName,
          serviceId: service?.id || '',
          categoryId: parsed.data.categoryId,
          title: parsed.data.title,
          description: parsed.data.description,
          budgetMinNgn: parsed.data.budgetMinNgn,
          budgetMaxNgn: parsed.data.budgetMaxNgn,
          desiredCompletionDate: parsed.data.desiredCompletionDate,
          technicalRequirements: parsed.data.technicalRequirements,
          preferredContact: parsed.data.preferredContact,
        });
        setSuccessInfo({ id, kind: 'enquiry', summaryTitle: parsed.data.title });
      } else if (service) {
        const amount = selectedPackage?.priceNgn || service.minPriceNgn;
        const deliveryDays = selectedPackage?.deliveryDays || service.deliveryDays;
        const projectId = await createDirectBookingProject({
          service,
          customerUid: firebaseUser.uid,
          customerName: profile?.displayName || firebaseUser.displayName || 'Customer',
          scheduledStartDate: desiredDate,
          packageTier: selectedPackage?.tier,
          amountNgn: amount,
          deliveryDays,
        });
        setSuccessInfo({
          id: projectId,
          kind: 'booking',
          summaryTitle: `${service.title}${selectedPackage ? ` (${selectedPackage.tier})` : ''}`,
        });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to complete request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#061426]/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={mode === 'booking' ? 'Book Service & Schedule Kickoff' : 'Request Project Quotation'}
        className="bg-[#0D223A] border border-[#1B3A58] rounded-xl max-w-2xl w-full p-6 my-8 space-y-5"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#1B3A58] pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              {mode === 'booking' ? 'Book Service & Schedule Kickoff' : 'Request Project Quotation'}
            </h2>
            <p className="text-xs text-[#A8B8C9] mt-1">
              Provider: {provider.displayName}
              {service ? ` · ${service.title}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#A8B8C9] hover:text-white hover:bg-[#102B48] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {successInfo ? (
          <div className="py-6 space-y-4">
            <div className="flex items-center gap-3 text-[#20C997]">
              <CheckCircle2 className="w-6 h-6 shrink-0" />
              <h3 className="font-display text-lg font-semibold text-white">
                {successInfo.kind === 'booking'
                  ? 'Booking Created Successfully'
                  : 'Enquiry Submitted to Provider'}
              </h3>
            </div>
            <p className="text-sm text-[#A8B8C9] leading-relaxed">
              {successInfo.kind === 'booking'
                ? 'Your project workspace and conversation thread are now active. Proceed to your Workspace to complete payment or review milestones.'
                : 'Your structured enquiry has been recorded. You will receive an in-app notification once the provider submits a formal quotation.'}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate({
                    page: 'workspace',
                    tab: successInfo.kind === 'booking' ? 'projects' : 'enquiries',
                  });
                }}
                className="px-5 py-2.5 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] cursor-pointer"
              >
                Open in Workspace
              </button>
              {(provider.accountType === 'official' || preferredContact === 'whatsapp') && (
                <a
                  href={`${OFFICIAL_CONTACT.whatsappHref}?text=${encodeURIComponent(
                    `Hello Digital Pen Tech, I just created a ${successInfo.kind} (Ref: ${successInfo.id}) for "${successInfo.summaryTitle}".`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-lg text-sm font-medium text-white bg-[#20C997]/20 border border-[#20C997]/60 hover:bg-[#20C997]/30 inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4 text-[#20C997]" />
                  WhatsApp Brief ({OFFICIAL_CONTACT.whatsappDisplay})
                </a>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-lg text-sm font-medium text-[#A8B8C9] border border-[#1B3A58] hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {service && (
              <div className="flex items-center gap-1 p-1 bg-[#061426] rounded-lg w-fit">
                <button
                  type="button"
                  onClick={() => setMode('enquiry')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    mode === 'enquiry'
                      ? 'bg-[#102B48] text-[#00BFFF]'
                      : 'text-[#A8B8C9] hover:text-white'
                  }`}
                >
                  Request Custom Quote
                </button>
                <button
                  type="button"
                  onClick={() => setMode('booking')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    mode === 'booking'
                      ? 'bg-[#102B48] text-[#00BFFF]'
                      : 'text-[#A8B8C9] hover:text-white'
                  }`}
                >
                  Direct Booking ({formatNgn(selectedPackage?.priceNgn || service.minPriceNgn)})
                </button>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-lg bg-[#EF5350]/10 border border-[#EF5350]/40 text-xs text-[#EF5350]">
                {errorMsg}
              </div>
            )}

            {mode === 'booking' && service ? (
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-[#0A1D32] space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#A8B8C9]">Selected Scope</span>
                    <span className="font-medium text-white">
                      {service.title} {selectedPackage ? `(${selectedPackage.tier})` : ''}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A8B8C9]">Estimated Delivery</span>
                    <span className="font-mono tabular-nums text-white">
                      {selectedPackage?.deliveryDays || service.deliveryDays} days
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A8B8C9]">Project Total (NGN)</span>
                    <span className="font-mono tabular-nums font-semibold text-[#00BFFF]">
                      {formatNgn(selectedPackage?.priceNgn || service.minPriceNgn)}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#A8B8C9] mb-1.5">
                    Preferred Kickoff Date (Africa/Lagos)
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-[#A8B8C9] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      min={todayIsoLagos()}
                      value={desiredDate}
                      onChange={(e) => setDesiredDate(e.target.value)}
                      required
                      className="w-full pl-10 pr-3 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white focus:border-[#00BFFF] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#A8B8C9] mb-1.5">
                      Project Title
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                      minLength={4}
                      maxLength={160}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white focus:border-[#00BFFF] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#A8B8C9] mb-1.5">
                      Service Category
                    </label>
                    <select
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white focus:border-[#00BFFF] focus:outline-none"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#A8B8C9] mb-1.5">
                      Preferred Communication
                    </label>
                    <select
                      value={preferredContact}
                      onChange={(e) =>
                        setPreferredContact(
                          e.target.value as 'platform_message' | 'email' | 'whatsapp'
                        )
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white focus:border-[#00BFFF] focus:outline-none"
                    >
                      <option value="platform_message">Platform Messaging</option>
                      <option value="email">Email</option>
                      <option value="whatsapp">WhatsApp</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#A8B8C9] mb-1.5">
                      Minimum Budget (NGN)
                    </label>
                    <input
                      type="number"
                      min={1000}
                      value={budgetMinNgn}
                      onChange={(e) => setBudgetMinNgn(Number(e.target.value))}
                      required
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm font-mono tabular-nums text-white focus:border-[#00BFFF] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#A8B8C9] mb-1.5">
                      Maximum Budget (NGN)
                    </label>
                    <input
                      type="number"
                      min={1000}
                      value={budgetMaxNgn}
                      onChange={(e) => setBudgetMaxNgn(Number(e.target.value))}
                      required
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm font-mono tabular-nums text-white focus:border-[#00BFFF] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#A8B8C9] mb-1.5">
                      Target Completion Date
                    </label>
                    <input
                      type="date"
                      min={todayIsoLagos()}
                      value={desiredDate}
                      onChange={(e) => setDesiredDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white focus:border-[#00BFFF] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#A8B8C9] mb-1.5">
                    Project Scope & Business Objectives
                  </label>
                  <textarea
                    rows={3}
                    required
                    minLength={10}
                    maxLength={3000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Outline the system you need, target users, and core deliverables..."
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white placeholder-[#A8B8C9]/50 focus:border-[#00BFFF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#A8B8C9] mb-1.5">
                    Technical Requirements (Optional)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={2000}
                    value={technicalRequirements}
                    onChange={(e) => setTechnicalRequirements(e.target.value)}
                    placeholder="Preferred stack, integrations (e.g. Paystack), user roles, hosting constraints..."
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white placeholder-[#A8B8C9]/50 focus:border-[#00BFFF] focus:outline-none"
                  />
                </div>
              </>
            )}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#1B3A58]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-sm font-medium text-[#A8B8C9] border border-[#1B3A58] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Submitting...'
                  : mode === 'booking'
                    ? 'Confirm Booking'
                    : 'Submit Enquiry'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
