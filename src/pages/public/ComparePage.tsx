import React, { useMemo } from 'react';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { formatNgn } from '../../lib/formatters';

export const ComparePage: React.FC = () => {
  const {
    services,
    providers,
    categories,
    compareIds,
    toggleCompare,
    clearCompare,
    navigate,
  } = useMarketplace();

  const selectedServices = useMemo(
    () =>
      compareIds
        .map((id) => services.find((s) => s.id === id))
        .filter((s): s is NonNullable<typeof s> => Boolean(s)),
    [compareIds, services]
  );

  const availableToAdd = useMemo(
    () => services.filter((s) => !compareIds.includes(s.id)),
    [services, compareIds]
  );

  const providerMap = useMemo(() => new Map(providers.map((p) => [p.id, p])), [providers]);
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);

  const lowestPrice = useMemo(() => {
    if (selectedServices.length < 2) return null;
    return Math.min(...selectedServices.map((s) => s.minPriceNgn));
  }, [selectedServices]);

  const fastestDays = useMemo(() => {
    if (selectedServices.length < 2) return null;
    return Math.min(...selectedServices.map((s) => s.deliveryDays));
  }, [selectedServices]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#1B3A58] pb-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Provider & Service Comparison Engine
          </h1>
          <p className="text-sm text-[#A8B8C9]">
            Select up to 3 marketplace services to compare verified credentials, NGN pricing,
            packages, and delivery timelines side by side.
          </p>
        </div>
        {selectedServices.length > 0 && (
          <button
            type="button"
            onClick={clearCompare}
            className="px-4 py-2 rounded-lg text-xs font-medium text-[#A8B8C9] border border-[#1B3A58] hover:text-white cursor-pointer"
          >
            Clear All ({selectedServices.length}/3)
          </button>
        )}
      </div>

      {selectedServices.length < 3 && availableToAdd.length > 0 && (
        <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 space-y-3">
          <div className="text-xs font-medium text-[#00BFFF]">
            Add Service to Comparison ({selectedServices.length}/3 selected)
          </div>
          <div className="flex flex-wrap gap-2">
            {availableToAdd.slice(0, 8).map((svc) => (
              <button
                key={svc.id}
                type="button"
                onClick={() => toggleCompare(svc.id)}
                className="px-3 py-1.5 rounded-lg text-xs text-[#EAF4FF] bg-[#0A1D32] border border-[#1B3A58] hover:border-[#00BFFF] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#00BFFF]" />
                {svc.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {selectedServices.length === 0 ? (
        <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-12 text-center space-y-4">
          <h2 className="font-display text-lg font-bold text-white">
            No services selected for comparison
          </h2>
          <p className="text-sm text-[#A8B8C9] max-w-md mx-auto">
            Pick services above or browse the marketplace catalogue and click Compare on any listing.
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'services' })}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] cursor-pointer"
          >
            Browse Services
          </button>
        </div>
      ) : (
        <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-[#1B3A58] bg-[#0A1D32]">
                <th className="p-4 text-xs font-semibold text-[#A8B8C9] w-52">Comparison Metric</th>
                {selectedServices.map((svc) => (
                  <th key={svc.id} className="p-4 align-top">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs text-[#00BFFF] font-normal">
                          {categoryMap.get(svc.categoryId) || 'Service'}
                        </div>
                        <div className="font-display text-base font-bold text-white mt-0.5">
                          {svc.title}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleCompare(svc.id)}
                        aria-label="Remove from comparison"
                        className="p-1.5 rounded-md text-[#A8B8C9] hover:text-[#EF5350] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1B3A58] text-sm">
              <tr>
                <td className="p-4 text-xs font-medium text-[#A8B8C9]">Provider & Verification</td>
                {selectedServices.map((svc) => {
                  const p = providerMap.get(svc.providerId);
                  return (
                    <td key={svc.id} className="p-4 text-white">
                      <button
                        type="button"
                        onClick={() =>
                          navigate({ page: 'provider_detail', providerId: svc.providerId })
                        }
                        className="font-semibold hover:text-[#00BFFF] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {svc.providerName}
                        {p?.isVerified && <CheckCircle2 className="w-4 h-4 text-[#20C997]" />}
                      </button>
                      <div className="text-xs text-[#A8B8C9] mt-0.5 capitalize">
                        {p?.accountType || 'provider'} · {p?.location || 'Nigeria'}
                      </div>
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="p-4 text-xs font-medium text-[#A8B8C9]">Pricing (NGN)</td>
                {selectedServices.map((svc) => {
                  const isBest = lowestPrice !== null && svc.minPriceNgn === lowestPrice;
                  return (
                    <td key={svc.id} className="p-4 font-mono tabular-nums">
                      <span className={`font-bold ${isBest ? 'text-[#20C997]' : 'text-white'}`}>
                        {formatNgn(svc.minPriceNgn)}
                      </span>
                      {isBest && (
                        <span className="block text-xs font-sans text-[#20C997] mt-0.5">
                          Lowest Starting Price
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="p-4 text-xs font-medium text-[#A8B8C9]">Estimated Delivery</td>
                {selectedServices.map((svc) => {
                  const isFastest = fastestDays !== null && svc.deliveryDays === fastestDays;
                  return (
                    <td key={svc.id} className="p-4 font-mono tabular-nums">
                      <span className={`font-semibold ${isFastest ? 'text-[#00BFFF]' : 'text-white'}`}>
                        {svc.deliveryDays} days
                      </span>
                      {isFastest && (
                        <span className="block text-xs font-sans text-[#00BFFF] mt-0.5">
                          Fastest Delivery
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="p-4 text-xs font-medium text-[#A8B8C9]">Packages Available</td>
                {selectedServices.map((svc) => (
                  <td key={svc.id} className="p-4 text-xs text-[#EAF4FF]">
                    {svc.packages && svc.packages.length > 0
                      ? svc.packages.map((pk) => `${pk.tier} (${formatNgn(pk.priceNgn)})`).join(' · ')
                      : 'Custom / Standard Scope'}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-4 text-xs font-medium text-[#A8B8C9]">Provider Experience</td>
                {selectedServices.map((svc) => {
                  const p = providerMap.get(svc.providerId);
                  return (
                    <td key={svc.id} className="p-4 font-mono tabular-nums text-white">
                      {p?.experienceYears ? `${p.experienceYears} years` : 'Listed on profile'}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="p-4 text-xs font-medium text-[#A8B8C9]">Verified Rating</td>
                {selectedServices.map((svc) => {
                  const p = providerMap.get(svc.providerId);
                  return (
                    <td key={svc.id} className="p-4 font-mono tabular-nums text-white">
                      {p && p.reviewCount > 0
                        ? `${p.avgRating.toFixed(1)} / 5.0 (${p.reviewCount} reviews)`
                        : 'No completed reviews yet'}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="p-4 text-xs font-medium text-[#A8B8C9]">Summary</td>
                {selectedServices.map((svc) => (
                  <td key={svc.id} className="p-4 text-xs text-[#A8B8C9] leading-relaxed">
                    {svc.shortDescription}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-4 text-xs font-medium text-[#A8B8C9]">Action</td>
                {selectedServices.map((svc) => (
                  <td key={svc.id} className="p-4">
                    <button
                      type="button"
                      onClick={() => navigate({ page: 'service_detail', serviceId: svc.id })}
                      className="px-4 py-2 rounded-lg text-xs font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] cursor-pointer"
                    >
                      Select & Request Quote
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
