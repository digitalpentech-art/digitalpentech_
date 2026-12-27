import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ExternalLink,
  Eye,
  Globe,
  Lock,
  MessageSquare,
  Shield,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import {
  startOrOpenConversation,
  subscribeProviderAvailability,
  toggleFavoriteProvider,
} from '../../lib/firestoreRepo';
import { formatNgn, sanitizeExternalUrl, sanitizeSafeImageSrc } from '../../lib/formatters';
import { EnquiryBookingModal } from '../../components/EnquiryBookingModal';
import { ProjectShowcaseModal } from '../../components/ProjectShowcaseModal';
import { ProviderAvailabilitySlot, ProviderPortfolio } from '../../types/marketplace';

export const ProviderProfilePage: React.FC<{ providerId: string }> = ({ providerId }) => {
  const { firebaseUser, profile } = useAuth();
  const { providers, services, portfolios, reviews, categories, favorites, navigate } =
    useMarketplace();

  const provider = providers.find((p) => p.id === providerId);
  const [availability, setAvailability] = useState<ProviderAvailabilitySlot[]>([]);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string } | null>(null);
  const [selectedShowcase, setSelectedShowcase] = useState<ProviderPortfolio | null>(null);

  useEffect(() => {
    const unsub = subscribeProviderAvailability(providerId, setAvailability);
    return () => unsub();
  }, [providerId]);

  useEffect(() => {
    if (!lightboxImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxImage(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxImage]);

  const providerServices = useMemo(
    () => services.filter((s) => s.providerId === providerId),
    [services, providerId]
  );
  const providerPortfolios = useMemo(
    () => portfolios.filter((pf) => pf.providerId === providerId),
    [portfolios, providerId]
  );
  const providerReviews = useMemo(
    () => reviews.filter((r) => r.providerId === providerId),
    [reviews, providerId]
  );
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const isSaved = favorites.some((f) => f.providerId === providerId);

  if (!provider) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-white">Provider Profile Not Found</h1>
        <button
          type="button"
          onClick={() => navigate({ page: 'providers' })}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] cursor-pointer"
        >
          Back to Directory
        </button>
      </div>
    );
  }

  const safeWebsite = sanitizeExternalUrl(provider.websiteUrl);

  const handleOpenChat = async () => {
    if (!firebaseUser) {
      navigate({ page: 'auth' });
      return;
    }
    await startOrOpenConversation({
      customerUid: firebaseUser.uid,
      customerName: profile?.displayName || firebaseUser.displayName || 'Customer',
      providerId: provider.id,
      providerUid: provider.ownerUid,
      providerName: provider.displayName,
      subject: `Enquiry with ${provider.displayName}`,
    });
    navigate({ page: 'workspace', tab: 'messages' });
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-10">
      <button
        type="button"
        onClick={() => navigate({ page: 'providers' })}
        className="inline-flex items-center gap-2 text-sm text-[#A8B8C9] hover:text-[#00BFFF] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Provider Directory
      </button>

      {/* Header Card */}
      <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-3 max-w-3xl">
          <div className="text-xs text-[#00BFFF]">
            {provider.accountType === 'official'
              ? 'Digital Pen Tech Official Flagship'
              : provider.accountType === 'business'
                ? 'Registered Business Provider'
                : 'Independent Service Provider'}
            {' · '}
            {provider.location}
            {' · '}
            Availability: <span className="capitalize">{provider.availabilityStatus}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-2">
            {provider.displayName}
            {provider.isVerified && <CheckCircle2 className="w-5 h-5 text-[#20C997]" />}
          </h1>
          <p className="text-sm sm:text-base text-[#EAF4FF]">{provider.tagline}</p>
          <p className="text-sm text-[#A8B8C9] leading-relaxed">{provider.bio}</p>

          <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-[#A8B8C9] tabular-nums">
            <span>
              Category:{' '}
              <strong className="text-white">
                {categoryMap.get(provider.primaryCategoryId) || 'Software'}
              </strong>
            </span>
            {provider.experienceYears !== undefined && (
              <span>
                Experience: <strong className="text-white">{provider.experienceYears} yrs</strong>
              </span>
            )}
            <span>
              Rating:{' '}
              <strong className="text-white">
                {provider.reviewCount > 0
                  ? `${provider.avgRating.toFixed(1)} (${provider.reviewCount} reviews)`
                  : 'No reviews yet'}
              </strong>
            </span>
            {safeWebsite && (
              <a
                href={safeWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#00BFFF] hover:underline"
              >
                <Globe className="w-3.5 h-3.5" />
                Website
              </a>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setEnquiryOpen(true)}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold text-[#061426] dpt-cta-gradient hover:opacity-95 cursor-pointer"
          >
            Request Quotation
          </button>
          <button
            type="button"
            onClick={handleOpenChat}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#0A1D32] border border-[#1B3A58] hover:border-[#00BFFF] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 text-[#00BFFF]" />
            Message Provider
          </button>
          <button
            type="button"
            onClick={() => {
              if (!firebaseUser) navigate({ page: 'auth' });
              else void toggleFavoriteProvider(firebaseUser.uid, provider.id, isSaved);
            }}
            className={`px-5 py-2 rounded-lg text-xs font-medium border inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              isSaved
                ? 'bg-[#00BFFF]/15 border-[#00BFFF] text-[#00BFFF]'
                : 'bg-[#0A1D32] border-[#1B3A58] text-[#A8B8C9] hover:text-white'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            {isSaved ? 'Saved Provider' : 'Save Provider'}
          </button>
        </div>
      </div>

      {/* Skills & Availability */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-white">Core Technical Capabilities</h2>
          <p className="text-sm text-[#EAF4FF] leading-relaxed">
            {(provider.skills && provider.skills.length > 0
              ? provider.skills
              : ['Full-Stack Web Engineering', 'Database Systems']
            ).join(' · ')}
          </p>
        </div>

        <div className="lg:col-span-5 bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-white">Availability Calendar</h2>
          {availability.length === 0 ? (
            <p className="text-sm text-[#A8B8C9]">
              Status: <span className="text-white capitalize">{provider.availabilityStatus}</span>.
              No blocked dates scheduled.
            </p>
          ) : (
            <div className="space-y-1.5 text-xs">
              {availability.slice(0, 6).map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-center justify-between py-1.5 border-b border-[#1B3A58] last:border-b-0"
                >
                  <span className="font-mono text-white">{slot.date}</span>
                  <span
                    className={`capitalize ${
                      slot.status === 'available'
                        ? 'text-[#20C997]'
                        : slot.status === 'booked'
                          ? 'text-[#F0B44D]'
                          : 'text-[#EF5350]'
                    }`}
                  >
                    {slot.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Published Services */}
      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold text-white">
          Published Services ({providerServices.length})
        </h2>
        {providerServices.length === 0 ? (
          <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9]">
            No active public services listed yet. Use Request Quotation to propose a custom project.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {providerServices.map((svc) => (
              <div
                key={svc.id}
                className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="text-xs text-[#A8B8C9]">
                    {categoryMap.get(svc.categoryId) || 'Service'} · {svc.deliveryDays} days
                  </div>
                  <h3 className="font-display text-base font-bold text-white">{svc.title}</h3>
                  <p className="text-sm text-[#A8B8C9] line-clamp-3">{svc.shortDescription}</p>
                </div>
                <div className="pt-3 border-t border-[#1B3A58] flex items-center justify-between">
                  <span className="font-mono tabular-nums font-bold text-[#00BFFF]">
                    {formatNgn(svc.minPriceNgn)}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'service_detail', serviceId: svc.id })}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#102B48] border border-[#1B3A58] hover:border-[#00BFFF] cursor-pointer"
                  >
                    View Service
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Portfolio Case Studies */}
      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold text-white">
          Portfolio Case Studies ({providerPortfolios.length})
        </h2>
        {providerPortfolios.length === 0 ? (
          <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9]">
            No public portfolio case studies published yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {providerPortfolios.map((pf) => {
              const safeUrl = sanitizeExternalUrl(pf.projectUrl);
              const safeGallery = (pf.previewImages || [])
                .map((img) => sanitizeSafeImageSrc(img))
                .filter(Boolean);
              return (
                <div
                  key={pf.id}
                  className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-3"
                >
                  <div className="text-xs text-[#00BFFF]">
                    {categoryMap.get(pf.categoryId) || 'Case Study'}
                    {pf.completionDate ? ` · ${pf.completionDate}` : ''}
                  </div>
                  <h3 className="font-display text-lg font-bold text-white">{pf.title}</h3>

                  {safeGallery.length > 0 && (
                    <div
                      className={`grid gap-2.5 pt-1 ${
                        safeGallery.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                      }`}
                    >
                      {safeGallery.map((imgSrc, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            setLightboxImage({
                              src: imgSrc,
                              title: `${pf.title} — Screenshot ${idx + 1}`,
                            })
                          }
                          className="rounded-lg overflow-hidden border border-[#1B3A58] hover:border-[#00BFFF] aspect-[16/10] bg-[#061426] cursor-pointer transition-colors"
                        >
                          <img
                            src={imgSrc}
                            alt={`${pf.title} screenshot ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}

                  <p className="text-sm text-[#A8B8C9] leading-relaxed">{pf.description}</p>
                  {pf.achievements && (
                    <p className="text-xs text-[#20C997]">Outcome: {pf.achievements}</p>
                  )}
                  {pf.technologies && pf.technologies.length > 0 && (
                    <p className="text-xs font-mono text-[#A8B8C9]">
                      Stack: {pf.technologies.join(', ')}
                    </p>
                  )}
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#1B3A58]">
                    <button
                      type="button"
                      onClick={() => setSelectedShowcase(pf)}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-[#00BFFF] bg-[#102B48] hover:bg-[#14375C] border border-[#1B3A58] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Inspect Architecture & Showcase
                    </button>

                    {safeUrl ? (
                      safeUrl.includes('github.com') || safeUrl.includes('gitlab.com') ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#20C997] bg-[#20C997]/10 px-2.5 py-1 rounded-md border border-[#20C997]/30">
                          <Lock className="w-3 h-3" />
                          Proprietary Code Protected
                        </span>
                      ) : (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs text-[#A8B8C9] hover:text-white"
                        >
                          Live Web Demo
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Verified Reviews */}
      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold text-white">
          Verified Reviews ({providerReviews.length})
        </h2>
        {providerReviews.length === 0 ? (
          <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 text-sm text-[#A8B8C9]">
            No verified customer reviews yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {providerReviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">{rev.customerName}</span>
                  <span className="font-mono tabular-nums text-[#00BFFF]">
                    {rev.overallRating.toFixed(1)} / 5.0
                  </span>
                </div>
                <p className="text-sm text-[#A8B8C9]">{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {enquiryOpen && (
        <EnquiryBookingModal
          mode="enquiry"
          provider={provider}
          onClose={() => setEnquiryOpen(false)}
        />
      )}

      {selectedShowcase && (
        <ProjectShowcaseModal
          portfolio={selectedShowcase}
          categoryName={categoryMap.get(selectedShowcase.categoryId)}
          onClose={() => setSelectedShowcase(null)}
          onRequestQuote={() => {
            setSelectedShowcase(null);
            setEnquiryOpen(true);
          }}
        />
      )}

      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-[#061426]/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={lightboxImage.title}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#0D223A] border border-[#1B3A58] rounded-xl max-w-4xl w-full p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="text-sm font-semibold text-white truncate">{lightboxImage.title}</div>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="Close screenshot preview"
                className="p-1.5 rounded-lg text-[#A8B8C9] hover:text-white hover:bg-[#102B48] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={lightboxImage.src}
              alt={lightboxImage.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-[75vh] object-contain rounded-lg bg-[#061426]"
            />
          </div>
        </div>
      )}
    </div>
  );
};
