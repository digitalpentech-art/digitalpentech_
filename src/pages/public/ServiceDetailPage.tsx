import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Scale, ShieldCheck } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { formatNgn } from '../../lib/formatters';
import { EnquiryBookingModal } from '../../components/EnquiryBookingModal';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import { ServicePackage } from '../../types/marketplace';

export const ServiceDetailPage: React.FC<{ serviceId: string }> = ({ serviceId }) => {
  const {
    services,
    providers,
    categories,
    reviews,
    navigate,
    compareIds,
    toggleCompare,
  } = useMarketplace();

  const service = services.find((s) => s.id === serviceId);
  const provider = service ? providers.find((p) => p.id === service.providerId) : undefined;
  const category = service ? categories.find((c) => c.id === service.categoryId) : undefined;
  const serviceReviews = useMemo(
    () =>
      reviews.filter(
        (r) => r.serviceId === serviceId || (provider && r.providerId === provider.id)
      ),
    [reviews, serviceId, provider]
  );

  const [selectedPkgIndex, setSelectedPkgIndex] = useState(0);
  const [modalMode, setModalMode] = useState<'enquiry' | 'booking' | null>(null);

  if (!service || !provider) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-white">Service Not Found</h1>
        <p className="text-sm text-[#A8B8C9]">
          This listing may have been archived or is pending approval.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'services' })}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] cursor-pointer"
        >
          Back to Services
        </button>
      </div>
    );
  }

  const packages: ServicePackage[] = service.packages || [];
  const activePackage = packages[selectedPkgIndex];
  const inCompare = compareIds.includes(service.id);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-10">
      <button
        type="button"
        onClick={() => navigate({ page: 'services' })}
        className="inline-flex items-center gap-2 text-sm text-[#A8B8C9] hover:text-[#00BFFF] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Service Catalogue
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Details Column */}
        <div className="lg:col-span-8 space-y-8">
          <div className="space-y-3">
            <div className="text-xs text-[#00BFFF]">
              {category?.name || 'Service'} · {service.pricingModel.replace('_', ' ')}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {service.title}
            </h1>
            <p className="text-sm text-[#A8B8C9]">
              Offered by{' '}
              <button
                type="button"
                onClick={() => navigate({ page: 'provider_detail', providerId: provider.id })}
                className="text-white font-semibold hover:text-[#00BFFF] underline cursor-pointer"
              >
                {provider.displayName}
              </button>
              {provider.isVerified ? ' · Verified Provider' : ''} · {provider.location}
            </p>
          </div>

          <div className="h-72 sm:h-96 rounded-xl overflow-hidden border border-[#1B3A58]">
            <ImageWithFallback
              src={service.imageUrl || category?.imageUrl}
              alt={service.title}
              className="w-full h-full object-cover"
              fallbackTitle={service.title}
            />
          </div>

          <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-white">Service Overview</h2>
            <p className="text-sm sm:text-base text-[#EAF4FF] leading-relaxed whitespace-pre-line">
              {service.detailedDescription}
            </p>
            {service.revisionPolicy && (
              <div className="pt-3 border-t border-[#1B3A58] text-xs text-[#A8B8C9]">
                Revision Policy: <span className="text-white">{service.revisionPolicy}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {service.features && service.features.length > 0 && (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-3">
                <h3 className="font-display text-base font-bold text-white">Included Features</h3>
                <ul className="space-y-2 text-sm text-[#A8B8C9]">
                  {service.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#20C997] shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {service.deliverables && service.deliverables.length > 0 && (
              <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-3">
                <h3 className="font-display text-base font-bold text-white">Final Deliverables</h3>
                <ul className="space-y-2 text-sm text-[#A8B8C9]">
                  {service.deliverables.map((d, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#00BFFF] shrink-0 mt-0.5" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {service.requirements && service.requirements.length > 0 && (
            <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-3">
              <h3 className="font-display text-base font-bold text-white">
                What We Need From You to Start
              </h3>
              <ul className="list-disc list-inside space-y-1.5 text-sm text-[#A8B8C9]">
                {service.requirements.map((req, i) => (
                  <li key={i}>{req}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Verified Reviews */}
          <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-white">
              Verified Client Reviews ({serviceReviews.length})
            </h3>
            {serviceReviews.length === 0 ? (
              <p className="text-sm text-[#A8B8C9]">
                No completed-project reviews recorded yet for this listing. Reviews unlock only
                after verified project completion.
              </p>
            ) : (
              <div className="divide-y divide-[#1B3A58]">
                {serviceReviews.map((rev) => (
                  <div key={rev.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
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
        </div>

        {/* Right Sticky Pricing & Action Column */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-5 sticky top-24">
            {packages.length > 0 ? (
              <>
                <div className="flex items-center gap-1 p-1 bg-[#061426] rounded-lg">
                  {packages.map((pkg, idx) => (
                    <button
                      key={pkg.tier}
                      type="button"
                      onClick={() => setSelectedPkgIndex(idx)}
                      className={`flex-1 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                        selectedPkgIndex === idx
                          ? 'bg-[#102B48] text-[#00BFFF]'
                          : 'text-[#A8B8C9] hover:text-white'
                      }`}
                    >
                      {pkg.tier}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-[#A8B8C9]">{activePackage.tier} Package</span>
                    <span className="font-mono tabular-nums text-2xl font-bold text-white">
                      {formatNgn(activePackage.priceNgn)}
                    </span>
                  </div>
                  <div className="text-xs text-[#A8B8C9] tabular-nums">
                    {activePackage.deliveryDays} days delivery · {activePackage.revisions} revisions
                  </div>
                  <ul className="space-y-1.5 pt-2 text-xs text-[#EAF4FF]">
                    {activePackage.deliverables.map((d, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-[#00BFFF] shrink-0 mt-0.5" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <div className="text-xs text-[#A8B8C9] capitalize">
                  {service.pricingModel.replace('_', ' ')}
                </div>
                <div className="font-mono tabular-nums text-2xl font-bold text-white">
                  {formatNgn(service.minPriceNgn)}
                  {service.maxPriceNgn && service.maxPriceNgn > service.minPriceNgn
                    ? ` – ${formatNgn(service.maxPriceNgn)}`
                    : ''}
                </div>
                <div className="text-xs text-[#A8B8C9] tabular-nums">
                  Estimated delivery: {service.deliveryDays} days
                </div>
              </div>
            )}

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => setModalMode('booking')}
                className="w-full py-3 rounded-lg text-sm font-semibold text-[#061426] dpt-cta-gradient hover:opacity-95 cursor-pointer"
              >
                Book Service Now
              </button>
              <button
                type="button"
                onClick={() => setModalMode('enquiry')}
                className="w-full py-2.5 rounded-lg text-sm font-semibold text-white bg-[#102B48] hover:bg-[#14375C] transition-colors cursor-pointer"
              >
                Request Custom Quotation
              </button>
              <button
                type="button"
                onClick={() => toggleCompare(service.id)}
                className="w-full py-2 rounded-lg text-xs font-medium text-[#A8B8C9] hover:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Scale className="w-3.5 h-3.5 text-[#00BFFF]" />
                {inCompare ? 'Remove from Comparison' : 'Add to Comparison'}
              </button>
            </div>

            <div className="pt-4 border-t border-[#1B3A58] flex items-center gap-2.5 text-xs text-[#A8B8C9]">
              <ShieldCheck className="w-4 h-4 text-[#20C997] shrink-0" />
              <span>Protected milestone tracking and verified invoice records in NGN.</span>
            </div>
          </div>
        </div>
      </div>

      {modalMode && (
        <EnquiryBookingModal
          mode={modalMode}
          provider={provider}
          service={service}
          selectedPackage={activePackage}
          onClose={() => setModalMode(null)}
        />
      )}
    </div>
  );
};
