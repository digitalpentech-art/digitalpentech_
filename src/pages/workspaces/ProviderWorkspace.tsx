import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Calendar,
  CheckCircle2,
  DollarSign,
  Eye,
  FileText,
  FolderKanban,
  Layers,
  Lock,
  MessageSquare,
  Plus,
  Receipt,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import {
  deletePortfolioItem,
  requestProviderPayout,
  savePortfolioItem,
  setAvailabilitySlot,
  submitProviderVerification,
  submitQuotation,
  subscribeEnquiriesForUser,
  subscribePaymentsForUser,
  subscribeProjectsForUser,
  subscribeProviderAvailability,
  subscribeProviderPayouts,
  subscribeProviderServices,
  subscribeProviderVerificationsForUser,
  subscribeQuotationsForUser,
  updateProjectAsProvider,
  upsertProviderProfile,
  upsertServiceListing,
} from '../../lib/firestoreRepo';
import {
  formatLagosDate,
  formatNgn,
  generateSafeId,
  sanitizeSafeImageSrc,
  slugify,
  todayIsoLagos,
} from '../../lib/formatters';
import { MessagingPanel } from '../../components/MessagingPanel';
import { PortfolioGalleryPicker } from '../../components/PortfolioGalleryPicker';
import { ProjectShowcaseModal } from '../../components/ProjectShowcaseModal';
import {
  AvailabilityStatus,
  PaymentRecord,
  PayoutRecord,
  PricingModel,
  ProjectRecord,
  ProviderAvailabilitySlot,
  ProviderPortfolio,
  ProviderVerification,
  ServiceEnquiry,
  ServiceListing,
  ServicePackage,
  ServiceProvider,
  ServiceQuotation,
} from '../../types/marketplace';

type ProviderTab =
  | 'overview'
  | 'profile'
  | 'verification'
  | 'services'
  | 'portfolio'
  | 'availability'
  | 'enquiries'
  | 'quotations'
  | 'projects'
  | 'messages'
  | 'earnings'
  | 'reviews';

export const ProviderWorkspace: React.FC<{ initialTab?: string }> = ({ initialTab }) => {
  const { firebaseUser, profile } = useAuth();
  const { categories, providers, portfolios, reviews, navigate } = useMarketplace();

  const [tab, setTab] = useState<ProviderTab>((initialTab as ProviderTab) || 'overview');
  const [ownServices, setOwnServices] = useState<ServiceListing[]>([]);
  const [availability, setAvailability] = useState<ProviderAvailabilitySlot[]>([]);
  const [enquiries, setEnquiries] = useState<ServiceEnquiry[]>([]);
  const [quotations, setQuotations] = useState<ServiceQuotation[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [payouts, setPayouts] = useState<PayoutRecord[]>([]);
  const [verifications, setVerifications] = useState<ProviderVerification[]>([]);
  const [selectedShowcase, setSelectedShowcase] = useState<ProviderPortfolio | null>(null);

  const [banner, setBanner] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const myProvider: ServiceProvider | undefined = useMemo(
    () => providers.find((p) => p.ownerUid === firebaseUser?.uid || p.id === firebaseUser?.uid),
    [providers, firebaseUser]
  );

  const myPortfolios = useMemo(
    () => portfolios.filter((pf) => pf.providerUid === firebaseUser?.uid),
    [portfolios, firebaseUser]
  );

  const myReviews = useMemo(
    () => (myProvider ? reviews.filter((r) => r.providerId === myProvider.id) : []),
    [reviews, myProvider]
  );

  const latestVerification = useMemo(
    () => (verifications.length > 0 ? verifications[0] : null),
    [verifications]
  );

  useEffect(() => {
    if (!firebaseUser) return;
    const u1 = subscribeProviderServices(firebaseUser.uid, setOwnServices);
    const u2 = subscribeEnquiriesForUser(firebaseUser.uid, 'providerUid', setEnquiries);
    const u3 = subscribeQuotationsForUser(firebaseUser.uid, 'providerUid', setQuotations);
    const u4 = subscribeProjectsForUser(firebaseUser.uid, 'providerUid', setProjects);
    const u5 = subscribePaymentsForUser(firebaseUser.uid, 'providerUid', setPayments);
    const u6 = subscribeProviderPayouts(firebaseUser.uid, setPayouts);
    const u7 = subscribeProviderAvailability(
      myProvider?.id || firebaseUser.uid,
      setAvailability
    );
    const u8 = subscribeProviderVerificationsForUser(firebaseUser.uid, setVerifications);
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
      u6();
      u7();
      u8();
    };
  }, [firebaseUser, myProvider?.id]);

  // Provider Profile Form State
  const [accountType, setAccountType] = useState<'individual' | 'business'>(
    profile?.role === 'provider_business' ? 'business' : 'individual'
  );
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [tagline, setTagline] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('Lagos, Nigeria');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [primaryCategoryId, setPrimaryCategoryId] = useState(categories[0]?.id || 'cat-web-mobile');
  const [skillsCsv, setSkillsCsv] = useState('TypeScript, React, Node.js, PostgreSQL');
  const [experienceYears, setExperienceYears] = useState(3);
  const [startingPriceNgn, setStartingPriceNgn] = useState(100000);
  const [availabilityStatus, setAvailabilityStatus] = useState<AvailabilityStatus>('available');
  const [businessRegRef, setBusinessRegRef] = useState('');
  const [teamSize, setTeamSize] = useState(1);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (myProvider) {
      setAccountType(myProvider.accountType === 'business' ? 'business' : 'individual');
      setDisplayName(myProvider.displayName);
      setTagline(myProvider.tagline);
      setBio(myProvider.bio);
      setLocation(myProvider.location);
      setWebsiteUrl(myProvider.websiteUrl || '');
      setPrimaryCategoryId(myProvider.primaryCategoryId || categories[0]?.id || 'cat-web-mobile');
      setSkillsCsv((myProvider.skills || []).join(', '));
      setExperienceYears(myProvider.experienceYears || 2);
      setStartingPriceNgn(myProvider.startingPriceNgn || 100000);
      setAvailabilityStatus(myProvider.availabilityStatus);
      setBusinessRegRef(myProvider.businessRegRef || '');
      setTeamSize(myProvider.teamSize || 1);
    } else if (profile) {
      setDisplayName((prev) => prev || profile.displayName || '');
      if (profile.role === 'provider_business') {
        setAccountType('business');
      }
    }
  }, [myProvider, profile, categories]);

  // Verification Form
  const [legalName, setLegalName] = useState('');
  const [regType, setRegType] = useState<'individual_nin' | 'cac_business_name' | 'cac_limited'>(
    'individual_nin'
  );
  const [regNumber, setRegNumber] = useState('');
  const [proofUrl, setProofUrl] = useState('');

  // Service Form
  const [svcTitle, setSvcTitle] = useState('');
  const [svcCatId, setSvcCatId] = useState(categories[0]?.id || 'cat-web-mobile');
  const [svcShortDesc, setSvcShortDesc] = useState('');
  const [svcDetailDesc, setSvcDetailDesc] = useState('');
  const [svcPricingModel, setSvcPricingModel] = useState<PricingModel>('package');
  const [svcMinPrice, setSvcMinPrice] = useState(120000);
  const [svcDeliveryDays, setSvcDeliveryDays] = useState(14);
  const [svcDeliverablesCsv, setSvcDeliverablesCsv] = useState(
    'Source Code Repository, Live Deployment, Handover Guide'
  );
  const [includePackages, setIncludePackages] = useState(true);

  // Portfolio Form
  const [pfTitle, setPfTitle] = useState('');
  const [pfCatId, setPfCatId] = useState(categories[0]?.id || 'cat-web-mobile');
  const [pfDesc, setPfDesc] = useState('');
  const [pfTechCsv, setPfTechCsv] = useState('React, TypeScript, Tailwind CSS');
  const [pfOutcome, setPfOutcome] = useState('');
  const [pfUrl, setPfUrl] = useState('');
  const [pfImages, setPfImages] = useState<string[]>([]);

  // Availability Slot Form
  const [slotDate, setSlotDate] = useState(todayIsoLagos());
  const [slotStatus, setSlotStatus] = useState<'available' | 'blocked'>('blocked');
  const [slotNote, setSlotNote] = useState('');

  // Quotation Builder Modal
  const [quoteEnquiry, setQuoteEnquiry] = useState<ServiceEnquiry | null>(null);
  const [quoteScope, setQuoteScope] = useState('');
  const [quoteAmount, setQuoteAmount] = useState(150000);
  const [quoteDays, setQuoteDays] = useState(14);
  const [quoteTerms, setQuoteTerms] = useState('50% kickoff deposit, 50% on final handover.');

  // Project Progress Modal
  const [activeProj, setActiveProj] = useState<ProjectRecord | null>(null);
  const [projStatus, setProjStatus] = useState<'in_progress' | 'submitted_for_review'>('in_progress');
  const [projProgress, setProjProgress] = useState(50);
  const [projNotes, setProjNotes] = useState('');
  const [projUrl, setProjUrl] = useState('');

  useEffect(() => {
    if (!quoteEnquiry && !activeProj) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setQuoteEnquiry(null);
        setActiveProj(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quoteEnquiry, activeProj]);

  // Payout Request Form
  const [payoutAmount, setPayoutAmount] = useState(50000);
  const [bankName, setBankName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountLast4, setAccountLast4] = useState('');

  const totalVerifiedNetNgn = useMemo(
    () =>
      payments
        .filter((p) => p.status === 'verified')
        .reduce((acc, cur) => acc + cur.providerNetNgn, 0),
    [payments]
  );

  const totalPaidOutNgn = useMemo(
    () =>
      payouts
        .filter((p) => p.status === 'paid' || p.status === 'processing' || p.status === 'requested')
        .reduce((acc, cur) => acc + cur.amountNgn, 0),
    [payouts]
  );

  const availableEarningsNgn = Math.max(0, totalVerifiedNetNgn - totalPaidOutNgn);

  const formatReadableError = (err: unknown, fallback: string): string => {
    if (!(err instanceof Error)) return fallback;
    try {
      const parsed = JSON.parse(err.message) as { error?: string };
      if (parsed?.error) {
        if (parsed.error.includes('Missing or insufficient permissions')) {
          return 'Unable to save because some fields failed validation or you do not have permission for this record. Please check all required fields and try again.';
        }
        return parsed.error;
      }
    } catch {
      // Plain error message
    }
    return err.message || fallback;
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || savingProfile) return;
    setErrorMsg('');
    setBanner('');

    const trimmedName = displayName.trim();
    const trimmedTagline = tagline.trim();
    const trimmedBio = bio.trim();
    const trimmedLocation = location.trim();
    const trimmedWebsite = websiteUrl.trim();
    const trimmedRegRef = businessRegRef.trim();
    const numericStartingPrice = Number.isFinite(Number(startingPriceNgn))
      ? Number(startingPriceNgn)
      : 0;
    const numericTeamSize =
      accountType === 'business'
        ? Math.round(Number.isFinite(Number(teamSize)) ? Number(teamSize) : 1)
        : 1;
    const safeCategoryId = primaryCategoryId || categories[0]?.id || 'cat-web-mobile';

    if (trimmedName.length < 2 || trimmedName.length > 120) {
      setErrorMsg('Display / Business Name must be between 2 and 120 characters.');
      return;
    }
    if (trimmedTagline.length < 5 || trimmedTagline.length > 180) {
      setErrorMsg('Professional Tagline must be between 5 and 180 characters.');
      return;
    }
    if (trimmedLocation.length < 2 || trimmedLocation.length > 100) {
      setErrorMsg('Location must be between 2 and 100 characters.');
      return;
    }
    if (trimmedBio.length < 10 || trimmedBio.length > 2000) {
      setErrorMsg('Bio & Experience must be between 10 and 2000 characters.');
      return;
    }
    if (trimmedRegRef.length > 100) {
      setErrorMsg('Business Registration Ref must be 100 characters or fewer.');
      return;
    }
    if (numericStartingPrice < 0) {
      setErrorMsg('Starting Price (NGN) cannot be negative.');
      return;
    }
    if (accountType === 'business' && (numericTeamSize < 1 || numericTeamSize > 1000)) {
      setErrorMsg('Team Size must be between 1 and 1000.');
      return;
    }

    setSavingProfile(true);
    try {
      const providerId = myProvider?.id || firebaseUser.uid;
      await upsertProviderProfile(
        providerId,
        {
          id: providerId,
          ownerUid: firebaseUser.uid,
          accountType: myProvider?.isFlagship ? 'official' : accountType,
          displayName: trimmedName,
          tagline: trimmedTagline,
          bio: trimmedBio,
          websiteUrl: trimmedWebsite,
          location: trimmedLocation,
          primaryCategoryId: safeCategoryId,
          skills: skillsCsv
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 15),
          experienceYears: Number.isFinite(Number(experienceYears))
            ? Math.min(80, Math.max(0, Number(experienceYears)))
            : 3,
          startingPriceNgn: numericStartingPrice,
          availabilityStatus,
          isVerified: myProvider?.isVerified || false,
          isFeatured: myProvider?.isFeatured || false,
          isFlagship: myProvider?.isFlagship || false,
          avgRating: myProvider?.avgRating || 0,
          reviewCount: myProvider?.reviewCount || 0,
          completedProjectsCount: myProvider?.completedProjectsCount || 0,
          businessRegRef: trimmedRegRef,
          teamSize: numericTeamSize,
        },
        !myProvider
      );
      setBanner('Provider profile saved to marketplace directory.');
    } catch (err) {
      setErrorMsg(formatReadableError(err, 'Unable to save provider profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePublishService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !myProvider) {
      setErrorMsg('Save your Provider Profile first before publishing services.');
      return;
    }
    setErrorMsg('');
    setBanner('');
    const id = generateSafeId('svc');
    const pkgs: ServicePackage[] = includePackages
      ? [
          {
            tier: 'Basic',
            priceNgn: Number(svcMinPrice),
            deliveryDays: Number(svcDeliveryDays),
            revisions: 2,
            deliverables: ['Core deliverable implementation'],
            features: ['Standard support'],
          },
          {
            tier: 'Standard',
            priceNgn: Math.round(Number(svcMinPrice) * 1.8),
            deliveryDays: Number(svcDeliveryDays) + 7,
            revisions: 3,
            deliverables: ['Full feature set + documentation'],
            features: ['Priority delivery', 'Extended QA'],
          },
          {
            tier: 'Premium',
            priceNgn: Math.round(Number(svcMinPrice) * 2.8),
            deliveryDays: Number(svcDeliveryDays) + 14,
            revisions: 5,
            deliverables: ['Complete production suite + handover'],
            features: ['Full architecture + deployment'],
          },
        ]
      : [];

    try {
      await upsertServiceListing(
        {
          id,
          providerId: myProvider.id,
          providerUid: firebaseUser.uid,
          providerName: myProvider.displayName,
          categoryId: svcCatId,
          title: svcTitle.trim(),
          slug: slugify(svcTitle),
          shortDescription: svcShortDesc.trim(),
          detailedDescription: svcDetailDesc.trim(),
          pricingModel: svcPricingModel,
          minPriceNgn: Number(svcMinPrice),
          maxPriceNgn: includePackages ? Math.round(Number(svcMinPrice) * 2.8) : Number(svcMinPrice),
          deliveryDays: Number(svcDeliveryDays),
          revisionPolicy: 'Structured milestone revisions included.',
          features: ['Clean modular architecture', 'Responsive layout'],
          deliverables: svcDeliverablesCsv
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 12),
          requirements: ['Project brief and brand assets'],
          packages: pkgs,
          status: 'active',
          approvalStatus: 'pending',
          isFeatured: false,
        },
        true
      );
      setSvcTitle('');
      setSvcShortDesc('');
      setSvcDetailDesc('');
      setBanner('Service submitted for administrator approval.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to publish service.');
    }
  };

  const handleCreatePortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !myProvider) {
      setErrorMsg('Create your Provider Profile first.');
      return;
    }
    const id = generateSafeId('pf');
    try {
      await savePortfolioItem(
        {
          id,
          providerId: myProvider.id,
          providerUid: firebaseUser.uid,
          title: pfTitle.trim(),
          description: pfDesc.trim(),
          categoryId: pfCatId,
          technologies: pfTechCsv
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 12),
          previewImages: pfImages,
          projectUrl: pfUrl.trim(),
          achievements: pfOutcome.trim(),
          isFeatured: false,
        },
        true
      );
      setPfTitle('');
      setPfDesc('');
      setPfOutcome('');
      setPfUrl('');
      setPfImages([]);
      setBanner('Portfolio case study published.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to add portfolio item.');
    }
  };

  const handleSendQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteEnquiry || !firebaseUser || !myProvider) return;
    try {
      await submitQuotation({
        enquiryId: quoteEnquiry.id,
        customerUid: quoteEnquiry.customerUid,
        providerId: myProvider.id,
        providerUid: firebaseUser.uid,
        providerName: myProvider.displayName,
        scope: quoteScope.trim(),
        deliverables: ['Architecture & build', 'Testing & handover'],
        lineItems: [{ label: quoteEnquiry.title, amountNgn: Number(quoteAmount) }],
        totalAmountNgn: Number(quoteAmount),
        deliveryDays: Number(quoteDays),
        revisionTerms: 'Up to 3 review cycles.',
        terms: quoteTerms.trim(),
      });
      setQuoteEnquiry(null);
      setQuoteScope('');
      setBanner('Formal quotation sent to customer.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send quotation.');
    }
  };

  const navItems: { id: ProviderTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'profile', label: 'Business Profile', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'verification', label: 'Verification', icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'services', label: `Services (${ownServices.length})`, icon: <Layers className="w-4 h-4" /> },
    { id: 'portfolio', label: `Portfolio (${myPortfolios.length})`, icon: <FileText className="w-4 h-4" /> },
    { id: 'availability', label: 'Availability', icon: <Calendar className="w-4 h-4" /> },
    { id: 'enquiries', label: `Enquiries (${enquiries.length})`, icon: <Receipt className="w-4 h-4" /> },
    { id: 'quotations', label: `Quotations (${quotations.length})`, icon: <FileText className="w-4 h-4" /> },
    { id: 'projects', label: `Projects (${projects.length})`, icon: <CheckCircle2 className="w-4 h-4" /> },
    { id: 'messages', label: 'Messages', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'earnings', label: 'Earnings & Payouts', icon: <DollarSign className="w-4 h-4" /> },
    { id: 'reviews', label: `Reviews (${myReviews.length})`, icon: <Star className="w-4 h-4" /> },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <aside className="lg:col-span-3 bg-[#0D223A] border border-[#1B3A58] rounded-xl p-2 lg:p-3 h-fit flex lg:flex-col gap-1 overflow-x-auto">
        {navItems.map((b) => (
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

      <div className="lg:col-span-9 space-y-6">
        {banner && (
          <div className="p-3.5 rounded-lg bg-[#20C997]/10 border border-[#20C997]/40 text-xs text-[#20C997]">
            {banner}
          </div>
        )}
        {errorMsg && (
          <div className="p-3.5 rounded-lg bg-[#EF5350]/10 border border-[#EF5350]/40 text-xs text-[#EF5350]">
            {errorMsg}
          </div>
        )}

        {!myProvider && tab !== 'profile' && (
          <div className="p-4 rounded-xl bg-[#F0B44D]/10 border border-[#F0B44D]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-[#F0B44D]">
              Complete your Provider Profile first so customers can discover you and request quotes.
            </div>
            <button
              type="button"
              onClick={() => setTab('profile')}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold text-[#061426] bg-[#F0B44D] shrink-0 cursor-pointer"
            >
              Setup Profile
            </button>
          </div>
        )}

        {tab === 'overview' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5">
              <div className="text-xs text-[#A8B8C9]">Published Services</div>
              <div className="font-display text-2xl font-bold text-white tabular-nums mt-1">
                {ownServices.length}
              </div>
            </div>
            <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5">
              <div className="text-xs text-[#A8B8C9]">Incoming Enquiries</div>
              <div className="font-display text-2xl font-bold text-[#00BFFF] tabular-nums mt-1">
                {enquiries.length}
              </div>
            </div>
            <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5">
              <div className="text-xs text-[#A8B8C9]">Active Projects</div>
              <div className="font-display text-2xl font-bold text-white tabular-nums mt-1">
                {projects.filter((p) => p.status !== 'completed' && p.status !== 'cancelled').length}
              </div>
            </div>
            <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5">
              <div className="text-xs text-[#A8B8C9]">Net Verified Earnings</div>
              <div className="font-display text-xl font-bold text-[#20C997] font-mono tabular-nums mt-1">
                {formatNgn(totalVerifiedNetNgn)}
              </div>
            </div>
          </div>
        )}

        {tab === 'profile' && (
          <form
            onSubmit={handleSaveProfile}
            className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-bold text-white">
              Provider & Business Profile
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#A8B8C9] mb-1">Account Type</label>
                <select
                  value={accountType}
                  onChange={(e) => setAccountType(e.target.value as 'individual' | 'business')}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                >
                  <option value="individual">Individual Freelancer</option>
                  <option value="business">Registered Business / Agency</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#A8B8C9] mb-1">
                  Display / Business Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#A8B8C9] mb-1">Professional Tagline</label>
                <input
                  type="text"
                  required
                  minLength={5}
                  maxLength={180}
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="e.g. Full-Stack TypeScript & Enterprise Database Engineer"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A8B8C9] mb-1">Primary Category</label>
                <select
                  value={primaryCategoryId}
                  onChange={(e) => setPrimaryCategoryId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#A8B8C9] mb-1">Location</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A8B8C9] mb-1">Starting Price (NGN)</label>
                <input
                  type="number"
                  min={0}
                  value={startingPriceNgn}
                  onChange={(e) => setStartingPriceNgn(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A8B8C9] mb-1">Availability</label>
                <select
                  value={availabilityStatus}
                  onChange={(e) => setAvailabilityStatus(e.target.value as AvailabilityStatus)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                >
                  <option value="available">Available</option>
                  <option value="limited">Limited Capacity</option>
                  <option value="booked">Fully Booked</option>
                </select>
              </div>
              {accountType === 'business' && (
                <>
                  <div>
                    <label className="block text-xs text-[#A8B8C9] mb-1">
                      Business Registration Ref (Optional)
                    </label>
                    <input
                      type="text"
                      maxLength={100}
                      value={businessRegRef}
                      onChange={(e) => setBusinessRegRef(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#A8B8C9] mb-1">Team Size</label>
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      value={teamSize}
                      onChange={(e) => setTeamSize(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm font-mono text-white"
                    />
                  </div>
                </>
              )}
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#A8B8C9] mb-1">
                  Technical Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={skillsCsv}
                  onChange={(e) => setSkillsCsv(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#A8B8C9] mb-1">Bio & Experience</label>
                <textarea
                  rows={4}
                  required
                  minLength={10}
                  maxLength={2000}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="px-6 py-2.5 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] disabled:opacity-50 cursor-pointer"
            >
              {savingProfile ? 'Saving Profile...' : 'Save Provider Profile'}
            </button>
          </form>
        )}

        {tab === 'verification' && (
          <div className="space-y-6 max-w-2xl">
            {myProvider?.isVerified ? (
              <div className="p-5 rounded-xl bg-[#20C997]/10 border border-[#20C997]/30 flex items-start gap-3.5">
                <ShieldCheck className="w-6 h-6 text-[#20C997] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white">
                      CAC / Identity Verified Provider Status
                    </h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#20C997] text-[#061426]">
                      ACTIVE
                    </span>
                  </div>
                  <p className="text-xs text-[#A8B8C9] leading-relaxed">
                    Your business or individual credentials have been audited and approved by marketplace administrators. Your profile proudly displays the trusted Verified Provider badge across all client searches, service catalogues, and quotation proposals.
                  </p>
                </div>
              </div>
            ) : latestVerification?.status === 'pending' ? (
              <div className="p-5 rounded-xl bg-[#F0B44D]/10 border border-[#F0B44D]/30 flex items-start gap-3.5">
                <AlertTriangle className="w-6 h-6 text-[#F0B44D] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[#F0B44D]">
                      Verification Application Under Audit
                    </h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#F0B44D]/20 text-[#F0B44D] border border-[#F0B44D]/40">
                      PENDING REVIEW
                    </span>
                  </div>
                  <p className="text-xs text-[#A8B8C9] leading-relaxed">
                    Submitted on {formatLagosDate(latestVerification.createdAt)} with {latestVerification.registrationType.replace(/_/g, ' ').toUpperCase()} reference <span className="font-mono text-white">{latestVerification.registrationNumber}</span>. Marketplace administrators are reviewing your records.
                  </p>
                </div>
              </div>
            ) : latestVerification?.status === 'rejected' ? (
              <div className="p-5 rounded-xl bg-[#EF5350]/10 border border-[#EF5350]/30 flex items-start gap-3.5">
                <ShieldAlert className="w-6 h-6 text-[#EF5350] shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[#EF5350]">
                      Verification Review Action Required
                    </h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#EF5350]/20 text-[#EF5350] border border-[#EF5350]/40">
                      ACTION REQUIRED
                    </span>
                  </div>
                  <p className="text-xs text-[#EF5350] font-medium">
                    {latestVerification.adminNote
                      ? `Moderator Audit Note: "${latestVerification.adminNote}"`
                      : 'Submitted credentials could not be validated against official registries.'}
                  </p>
                  <p className="text-xs text-[#A8B8C9]">
                    Please update your registration reference or documentation link and resubmit below.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-5 rounded-xl bg-[#00BFFF]/10 border border-[#00BFFF]/30 flex items-start gap-3.5">
                <ShieldCheck className="w-6 h-6 text-[#00BFFF] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-white">
                    Unlock Enterprise Trust with Official Verification
                  </h3>
                  <p className="text-xs text-[#A8B8C9] leading-relaxed">
                    Verify your CAC Business Registration (RC / BN) or National Identity Number (NIN). Verified providers receive priority placement in searches, eligibility for enterprise escrow contracts, and higher client conversion rates.
                  </p>
                </div>
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!firebaseUser || !myProvider) {
                  setErrorMsg('Save your Provider Profile first.');
                  return;
                }
                try {
                  await submitProviderVerification({
                    providerId: myProvider.id,
                    providerUid: firebaseUser.uid,
                    legalName: legalName.trim(),
                    registrationType: regType,
                    registrationNumber: regNumber.trim(),
                    portfolioProofUrl: proofUrl.trim(),
                  });
                  setBanner('Verification application submitted for admin review.');
                  setLegalName('');
                  setRegNumber('');
                } catch (err) {
                  setErrorMsg(err instanceof Error ? err.message : 'Unable to submit verification.');
                }
              }}
              className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-white">
                {latestVerification?.status === 'rejected'
                  ? 'Resubmit Verification Credentials'
                  : 'Submit Verification Credentials'}
              </h2>
              <p className="text-xs text-[#A8B8C9]">
                Verification records are encrypted and strictly confidential for marketplace audit personnel only.
              </p>
              <div>
                <label className="block text-xs text-[#A8B8C9] mb-1">
                  Legal Individual or Registered Business Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={legalName}
                  onChange={(e) => setLegalName(e.target.value)}
                  placeholder="e.g., TechCraft Solutions Ltd or John Okafor"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#A8B8C9] mb-1">Registration Type</label>
                  <select
                    value={regType}
                    onChange={(e) => setRegType(e.target.value as typeof regType)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                  >
                    <option value="individual_nin">Individual Identity (NIN)</option>
                    <option value="cac_business_name">CAC Business Name (BN)</option>
                    <option value="cac_limited">CAC Limited Liability Company (RC)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#A8B8C9] mb-1">Reference / ID Number</label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    value={regNumber}
                    onChange={(e) => setRegNumber(e.target.value)}
                    placeholder="e.g. RC-1849204 or BN-394820"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm font-mono text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#A8B8C9] mb-1">
                  Supporting Verification Proof URL (Optional)
                </label>
                <input
                  type="url"
                  value={proofUrl}
                  onChange={(e) => setProofUrl(e.target.value)}
                  placeholder="https://cac.gov.ng search receipt, LinkedIn, or official company site"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] cursor-pointer"
              >
                Submit Credentials for Review
              </button>
            </form>
          </div>
        )}

        {tab === 'services' && (
          <div className="space-y-6">
            <form
              onSubmit={handlePublishService}
              className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#00BFFF]" />
                Publish New Service Listing
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  minLength={4}
                  value={svcTitle}
                  onChange={(e) => setSvcTitle(e.target.value)}
                  placeholder="Service Title"
                  className="px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                />
                <select
                  value={svcCatId}
                  onChange={(e) => setSvcCatId(e.target.value)}
                  className="px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={svcPricingModel}
                  onChange={(e) => setSvcPricingModel(e.target.value as PricingModel)}
                  className="px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                >
                  <option value="package">Package Pricing (Basic/Standard/Premium)</option>
                  <option value="fixed">Fixed Price</option>
                  <option value="starting_from">Starting From</option>
                  <option value="hourly">Hourly Rate</option>
                  <option value="custom_quotation">Custom Quotation</option>
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    min={1000}
                    required
                    value={svcMinPrice}
                    onChange={(e) => setSvcMinPrice(Number(e.target.value))}
                    placeholder="Price (NGN)"
                    className="px-3 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm font-mono text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    max={365}
                    required
                    value={svcDeliveryDays}
                    onChange={(e) => setSvcDeliveryDays(Number(e.target.value))}
                    placeholder="Days"
                    className="px-3 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm font-mono text-white"
                  />
                </div>
              </div>
              <input
                type="text"
                required
                minLength={10}
                maxLength={300}
                value={svcShortDesc}
                onChange={(e) => setSvcShortDesc(e.target.value)}
                placeholder="Short summary (10–300 chars)"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
              />
              <textarea
                rows={3}
                required
                minLength={20}
                value={svcDetailDesc}
                onChange={(e) => setSvcDetailDesc(e.target.value)}
                placeholder="Detailed technical description & workflow..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
              />
              <input
                type="text"
                value={svcDeliverablesCsv}
                onChange={(e) => setSvcDeliverablesCsv(e.target.value)}
                placeholder="Deliverables (comma-separated)"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
              />
              <label className="flex items-center gap-2 text-xs text-[#EAF4FF] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includePackages}
                  onChange={(e) => setIncludePackages(e.target.checked)}
                  className="accent-[#00BFFF]"
                />
                Auto-generate Basic / Standard / Premium package tiers from base price
              </label>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] cursor-pointer"
              >
                Submit Service Listing
              </button>
            </form>

            <div className="space-y-3">
              <h3 className="font-display text-lg font-bold text-white">Your Service Listings</h3>
              {ownServices.length === 0 ? (
                <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 text-sm text-[#A8B8C9]">
                  No services published yet. Use the form above to submit your first service listing.
                </div>
              ) : (
                ownServices.map((s) => (
                  <div
                    key={s.id}
                    className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-xs text-[#00BFFF] capitalize">
                        Approval: {s.approvalStatus} · Status: {s.status}
                      </div>
                      <div className="font-display text-base font-bold text-white">{s.title}</div>
                      <div className="font-mono tabular-nums text-xs text-[#A8B8C9] mt-0.5">
                        {formatNgn(s.minPriceNgn)} · {s.deliveryDays}d delivery
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {s.approvalStatus === 'approved' && s.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => navigate({ page: 'service_detail', serviceId: s.id })}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#EAF4FF] bg-[#102B48] hover:bg-[#14375C] cursor-pointer"
                        >
                          View Listing
                        </button>
                      )}
                      {s.status !== 'archived' && (
                        <button
                          type="button"
                          onClick={async () => {
                            const nextStatus = s.status === 'active' ? 'paused' : 'active';
                            setErrorMsg('');
                            try {
                              await upsertServiceListing({ ...s, status: nextStatus }, false);
                              setBanner(`Service "${s.title}" marked ${nextStatus}.`);
                            } catch (err) {
                              setErrorMsg(
                                err instanceof Error ? err.message : 'Unable to update service status.'
                              );
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#00BFFF] bg-[#0A1D32] hover:bg-[#102B48] cursor-pointer"
                        >
                          {s.status === 'active' ? 'Pause' : 'Activate'}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'portfolio' && (
          <div className="space-y-6">
            <form
              onSubmit={handleCreatePortfolio}
              className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-white">Add Portfolio Case Study</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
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
                placeholder="Case study description..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={pfTechCsv}
                  onChange={(e) => setPfTechCsv(e.target.value)}
                  placeholder="Technologies (CSV)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                />
                <input
                  type="text"
                  value={pfOutcome}
                  onChange={(e) => setPfOutcome(e.target.value)}
                  placeholder="Key Achievement"
                  className="px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                />
                <input
                  type="url"
                  value={pfUrl}
                  onChange={(e) => setPfUrl(e.target.value)}
                  placeholder="Live Demo / Preview URL (optional)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                />
              </div>

              {pfUrl &&
                (pfUrl.toLowerCase().includes('github.com') ||
                  pfUrl.toLowerCase().includes('gitlab.com') ||
                  pfUrl.toLowerCase().includes('bitbucket.org')) && (
                  <div className="p-3.5 rounded-lg bg-[#EF5350]/15 border border-[#EF5350]/40 text-xs text-[#EF5350] flex items-center gap-2.5">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-[#EF5350]" />
                    <span>
                      <strong>Intellectual Property Warning:</strong> Exposing raw code repositories allows customers to download and self-host proprietary code. To safeguard your business, provide a hosted live preview sandbox URL or rely on screenshot galleries.
                    </span>
                  </div>
                )}

              <p className="text-[11px] text-[#F0B44D]">
                Protect your code: keep private repositories offline and link only a hosted read-only
                demo or leave the URL blank and showcase screenshots below.
              </p>

              <PortfolioGalleryPicker images={pfImages} onChange={setPfImages} />

              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] cursor-pointer"
              >
                Save Case Study
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myPortfolios.map((pf) => (
                <div
                  key={pf.id}
                  className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-white">{pf.title}</h3>
                      <button
                        type="button"
                        onClick={() => deletePortfolioItem(pf.id)}
                        aria-label="Delete portfolio"
                        className="p-1.5 text-[#A8B8C9] hover:text-[#EF5350] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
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
                              alt={`${pf.title} preview ${i + 1}`}
                              referrerPolicy="no-referrer"
                              className="w-14 h-10 object-cover rounded border border-[#1B3A58]"
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <div className="pt-2 border-t border-[#1B3A58]/60 flex items-center justify-between">
                    <span className="text-[11px] text-[#A8B8C9]">
                      {pf.previewImages?.length || 0} screenshot{(pf.previewImages?.length || 0) !== 1 ? 's' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedShowcase(pf)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#00BFFF] bg-[#00BFFF]/10 border border-[#00BFFF]/30 hover:bg-[#00BFFF]/20 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Inspect Showcase & Sandbox
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'availability' && (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!firebaseUser || !myProvider) return;
                await setAvailabilitySlot({
                  providerId: myProvider.id,
                  providerUid: firebaseUser.uid,
                  date: slotDate,
                  status: slotStatus,
                  note: slotNote,
                });
                setBanner(`Calendar date ${slotDate} marked as ${slotStatus}.`);
              }}
              className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-4 max-w-xl"
            >
              <h2 className="font-display text-lg font-bold text-white">
                Manage Availability Calendar
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  min={todayIsoLagos()}
                  value={slotDate}
                  onChange={(e) => setSlotDate(e.target.value)}
                  className="px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                />
                <select
                  value={slotStatus}
                  onChange={(e) => setSlotStatus(e.target.value as 'available' | 'blocked')}
                  className="px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                >
                  <option value="blocked">Blocked / Unavailable</option>
                  <option value="available">Available</option>
                </select>
              </div>
              <input
                type="text"
                value={slotNote}
                onChange={(e) => setSlotNote(e.target.value)}
                placeholder="Note (optional)"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
              />
              <button
                type="submit"
                className="px-5 py-2 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] cursor-pointer"
              >
                Update Date Slot
              </button>
            </form>

            <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 space-y-2">
              <h3 className="font-display text-base font-bold text-white">Scheduled Slots</h3>
              {availability.length === 0 ? (
                <p className="text-xs text-[#A8B8C9]">No custom availability exceptions set.</p>
              ) : (
                availability.map((s) => (
                  <div
                    key={s.id}
                    className="flex justify-between text-xs py-2 border-b border-[#1B3A58] last:border-b-0"
                  >
                    <span className="font-mono text-white">{s.date}</span>
                    <span className="capitalize text-[#00BFFF]">{s.status}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'enquiries' && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-white">Incoming Project Enquiries</h2>
            {enquiries.length === 0 ? (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9]">
                No enquiries received yet.
              </div>
            ) : (
              enquiries.map((e) => (
                <div key={e.id} className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 space-y-3">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <div className="text-xs text-[#00BFFF]">
                        From {e.customerName} ·{' '}
                        <span className="capitalize">{e.status.replace(/_/g, ' ')}</span>
                      </div>
                      <h3 className="font-display text-base font-bold text-white">{e.title}</h3>
                    </div>
                    <div className="font-mono tabular-nums text-xs text-white">
                      Budget: {formatNgn(e.budgetMinNgn)} – {formatNgn(e.budgetMaxNgn)}
                    </div>
                  </div>
                  <p className="text-sm text-[#A8B8C9]">{e.description}</p>
                  {e.status === 'closed' ? (
                    <span className="inline-block text-xs font-medium text-[#20C997]">
                      Quotation accepted & closed
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setQuoteEnquiry(e);
                        setQuoteAmount(e.budgetMaxNgn);
                      }}
                      className="px-4 py-2 rounded-lg text-xs font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] cursor-pointer"
                    >
                      {e.status === 'quotation_submitted' ? 'Send Revised Quotation' : 'Prepare Quotation'}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'quotations' && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-white">Submitted Quotations</h2>
            {quotations.length === 0 ? (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9]">
                No quotations sent yet.
              </div>
            ) : (
              quotations.map((q) => (
                <div key={q.id} className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 flex justify-between items-center">
                  <div>
                    <div className="text-xs font-mono text-[#00BFFF]">{q.reference}</div>
                    <div className="text-sm text-white">{q.scope.slice(0, 90)}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono tabular-nums font-bold text-white">
                      {formatNgn(q.totalAmountNgn)}
                    </div>
                    <div className="text-xs text-[#A8B8C9] capitalize">{q.status.replace(/_/g, ' ')}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'projects' && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-white">Active Client Projects</h2>
            {projects.length === 0 ? (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9]">
                No projects assigned yet.
              </div>
            ) : (
              projects.map((p) => (
                <div key={p.id} className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 space-y-3">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <div className="text-xs text-[#00BFFF]">
                        Client: {p.customerName} · Due {p.targetDeliveryDate}
                      </div>
                      <h3 className="font-display text-base font-bold text-white">{p.title}</h3>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-white font-bold">{formatNgn(p.totalAmountNgn)}</div>
                      <div className="text-xs text-[#A8B8C9] capitalize">
                        {p.status.replace(/_/g, ' ')} · {p.progressPercent}%
                      </div>
                    </div>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#061426] overflow-hidden">
                    <div
                      className="h-full bg-[#00BFFF] transition-all"
                      style={{ width: `${p.progressPercent}%` }}
                    />
                  </div>
                  {p.milestones && p.milestones.length > 0 && (
                    <div className="p-3 rounded-lg bg-[#0A1D32] space-y-1.5 text-xs">
                      {p.milestones.map((ms) => (
                        <div key={ms.id} className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[#EAF4FF]">
                            {ms.title} <span className="text-[#A8B8C9]">({ms.dueDate})</span>
                          </span>
                          <span className="font-mono tabular-nums text-[#00BFFF]">
                            {formatNgn(ms.amountNgn)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  {p.status !== 'completed' && p.status !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveProj(p);
                        setProjProgress(p.progressPercent);
                        setProjNotes(p.deliverableNotes || '');
                        setProjUrl(p.deliverableUrl || '');
                      }}
                      className="px-4 py-2 rounded-lg text-xs font-semibold text-[#061426] bg-[#00BFFF] cursor-pointer"
                    >
                      Update Progress / Submit Deliverable
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'messages' && <MessagingPanel roleField="providerUid" />}

        {tab === 'earnings' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5">
                <div className="text-xs text-[#A8B8C9]">Verified Net Earnings</div>
                <div className="font-mono tabular-nums text-xl font-bold text-[#20C997] mt-1">
                  {formatNgn(totalVerifiedNetNgn)}
                </div>
              </div>
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5">
                <div className="text-xs text-[#A8B8C9]">Requested / Paid Out</div>
                <div className="font-mono tabular-nums text-xl font-bold text-white mt-1">
                  {formatNgn(totalPaidOutNgn)}
                </div>
              </div>
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5">
                <div className="text-xs text-[#A8B8C9]">Eligible for Payout Request</div>
                <div className="font-mono tabular-nums text-xl font-bold text-[#00BFFF] mt-1">
                  {formatNgn(availableEarningsNgn)}
                </div>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!firebaseUser || !myProvider) return;
                if (payoutAmount > availableEarningsNgn) {
                  setErrorMsg('Payout request exceeds verified available earnings.');
                  return;
                }
                await requestProviderPayout({
                  providerId: myProvider.id,
                  providerUid: firebaseUser.uid,
                  amountNgn: payoutAmount,
                  bankName,
                  accountName,
                  accountNumberLast4: accountLast4,
                });
                setBanner('Payout request queued for admin processing.');
              }}
              className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-4 max-w-xl"
            >
              <h3 className="font-display text-lg font-bold text-white">Request NGN Payout</h3>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min={1000}
                  required
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(Number(e.target.value))}
                  placeholder="Amount (NGN)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm font-mono text-white"
                />
                <input
                  type="text"
                  required
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="Nigerian Bank Name"
                  className="px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                />
                <input
                  type="text"
                  required
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Account Name"
                  className="px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
                />
                <input
                  type="text"
                  required
                  minLength={4}
                  maxLength={4}
                  value={accountLast4}
                  onChange={(e) => setAccountLast4(e.target.value)}
                  placeholder="Account Last 4 Digits"
                  className="px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm font-mono text-white"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] cursor-pointer"
              >
                Submit Payout Request
              </button>
            </form>
          </div>
        )}

        {tab === 'reviews' && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-white">Client Reviews</h2>
            {myReviews.length === 0 ? (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9]">
                No verified reviews yet.
              </div>
            ) : (
              myReviews.map((r) => (
                <div key={r.id} className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-white">{r.customerName}</span>
                    <span className="font-mono text-[#00BFFF]">{r.overallRating.toFixed(1)} / 5</span>
                  </div>
                  <p className="text-sm text-[#A8B8C9]">{r.comment}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Quotation Builder Modal */}
      {quoteEnquiry && (
        <div className="fixed inset-0 z-50 bg-[#061426]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            role="dialog"
            aria-modal="true"
            aria-label={`Submit Quotation — ${quoteEnquiry.title}`}
            onSubmit={handleSendQuote}
            className="bg-[#0D223A] border border-[#1B3A58] rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-lg font-bold text-white">
                Submit Quotation — {quoteEnquiry.title}
              </h3>
              <button
                type="button"
                onClick={() => setQuoteEnquiry(null)}
                aria-label="Close quotation modal"
                className="p-1 rounded-lg text-[#A8B8C9] hover:text-white hover:bg-[#102B48] shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <textarea
              rows={3}
              required
              minLength={10}
              value={quoteScope}
              onChange={(e) => setQuoteScope(e.target.value)}
              placeholder="Itemised scope, architecture milestones, and deliverables..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#A8B8C9] mb-1">Total Quote (NGN)</label>
                <input
                  type="number"
                  min={1000}
                  required
                  value={quoteAmount}
                  onChange={(e) => setQuoteAmount(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A8B8C9] mb-1">Delivery Days</label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  required
                  value={quoteDays}
                  onChange={(e) => setQuoteDays(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm font-mono text-white"
                />
              </div>
            </div>
            <input
              type="text"
              value={quoteTerms}
              onChange={(e) => setQuoteTerms(e.target.value)}
              placeholder="Payment & revision terms"
              className="w-full px-3.5 py-2 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setQuoteEnquiry(null)}
                className="px-4 py-2 rounded-lg text-xs text-[#A8B8C9] border border-[#1B3A58] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg text-xs font-semibold text-[#061426] bg-[#00BFFF] cursor-pointer"
              >
                Send Quotation
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Project Delivery Update Modal */}
      {activeProj && (
        <div className="fixed inset-0 z-50 bg-[#061426]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            role="dialog"
            aria-modal="true"
            aria-label={`Update Project — ${activeProj.title}`}
            onSubmit={async (e) => {
              e.preventDefault();
              await updateProjectAsProvider(activeProj.id, {
                status: projStatus,
                progressPercent: projProgress,
                deliverableNotes: projNotes,
                deliverableUrl: projUrl,
                milestones: activeProj.milestones,
                customerUid: activeProj.customerUid,
                projectTitle: activeProj.title,
              });
              setActiveProj(null);
              setBanner('Project progress updated and customer notified.');
            }}
            className="bg-[#0D223A] border border-[#1B3A58] rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-lg font-bold text-white">
                Update Project — {activeProj.title}
              </h3>
              <button
                type="button"
                onClick={() => setActiveProj(null)}
                aria-label="Close project update modal"
                className="p-1 rounded-lg text-[#A8B8C9] hover:text-white hover:bg-[#102B48] shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <select
              value={projStatus}
              onChange={(e) =>
                setProjStatus(e.target.value as 'in_progress' | 'submitted_for_review')
              }
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
            >
              <option value="in_progress">In Progress</option>
              <option value="submitted_for_review">Submit Deliverable for Customer Review</option>
            </select>
            <div>
              <label className="block text-xs text-[#A8B8C9] mb-1">
                Progress ({projProgress}%)
              </label>
              <input
                type="range"
                min={0}
                max={100}
                value={projProgress}
                onChange={(e) => setProjProgress(Number(e.target.value))}
                className="w-full accent-[#00BFFF]"
              />
            </div>
            <textarea
              rows={3}
              value={projNotes}
              onChange={(e) => setProjNotes(e.target.value)}
              placeholder="Milestone notes & handover instructions..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
            />
            <input
              type="url"
              value={projUrl}
              onChange={(e) => setProjUrl(e.target.value)}
              placeholder="Staging / Repository / Deliverable URL"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveProj(null)}
                className="px-4 py-2 rounded-lg text-xs text-[#A8B8C9] border border-[#1B3A58] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg text-xs font-semibold text-[#061426] bg-[#00BFFF] cursor-pointer"
              >
                Save Update
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedShowcase && (
        <ProjectShowcaseModal
          portfolio={selectedShowcase}
          categoryName={categories.find((c) => c.id === selectedShowcase.categoryId)?.name}
          onClose={() => setSelectedShowcase(null)}
        />
      )}
    </div>
  );
};

