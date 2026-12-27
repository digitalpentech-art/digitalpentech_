import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Scale, Search } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { computeTransparentRankScore } from '../../lib/firestoreRepo';
import { formatNgn } from '../../lib/formatters';
import { ImageWithFallback } from '../../components/ImageWithFallback';

type SortOption =
  | 'recommended'
  | 'highest_rated'
  | 'lowest_price'
  | 'highest_price'
  | 'most_reviewed'
  | 'fastest_delivery'
  | 'newest';

export const ServicesMarketplacePage: React.FC<{ initialCategoryId?: string }> = ({
  initialCategoryId,
}) => {
  const {
    categories,
    services,
    providers,
    navigate,
    compareIds,
    toggleCompare,
  } = useMarketplace();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCategoryId || 'all');
  const [accountTypeFilter, setAccountTypeFilter] = useState<'all' | 'official' | 'individual' | 'business'>('all');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [maxDeliveryDays, setMaxDeliveryDays] = useState<number>(365);
  const [maxPriceNgn, setMaxPriceNgn] = useState<string>('');
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [page, setPage] = useState(1);
  const [compareNotice, setCompareNotice] = useState('');

  const pageSize = 9;
  const providerMap = useMemo(
    () => new Map(providers.map((p) => [p.id, p])),
    [providers]
  );
  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const maxPrice = maxPriceNgn ? Number(maxPriceNgn) : Infinity;

    const list = services.filter((svc) => {
      const prov = providerMap.get(svc.providerId);
      if (selectedCategory !== 'all' && svc.categoryId !== selectedCategory) return false;
      if (accountTypeFilter !== 'all' && prov?.accountType !== accountTypeFilter) return false;
      if (verifiedOnly && !prov?.isVerified) return false;
      if (availableOnly && prov?.availabilityStatus !== 'available') return false;
      if (svc.deliveryDays > maxDeliveryDays) return false;
      if (svc.minPriceNgn > maxPrice) return false;
      if (minRating > 0 && (prov?.avgRating || 0) < minRating) return false;

      if (q) {
        const catName = categoryMap.get(svc.categoryId)?.name.toLowerCase() || '';
        const skills = (prov?.skills || []).join(' ').toLowerCase();
        const location = (prov?.location || '').toLowerCase();
        const haystack = `${svc.title} ${svc.shortDescription} ${svc.providerName} ${catName} ${skills} ${location}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      const pa = providerMap.get(a.providerId);
      const pb = providerMap.get(b.providerId);
      switch (sortBy) {
        case 'lowest_price':
          return a.minPriceNgn - b.minPriceNgn;
        case 'highest_price':
          return b.minPriceNgn - a.minPriceNgn;
        case 'fastest_delivery':
          return a.deliveryDays - b.deliveryDays;
        case 'highest_rated':
          return (pb?.avgRating || 0) - (pa?.avgRating || 0);
        case 'most_reviewed':
          return (pb?.reviewCount || 0) - (pa?.reviewCount || 0);
        case 'newest':
          return String(b.id).localeCompare(String(a.id));
        case 'recommended':
        default:
          return computeTransparentRankScore(b, pb) - computeTransparentRankScore(a, pa);
      }
    });

    return sorted;
  }, [
    services,
    providerMap,
    categoryMap,
    searchQuery,
    selectedCategory,
    accountTypeFilter,
    verifiedOnly,
    availableOnly,
    maxDeliveryDays,
    maxPriceNgn,
    minRating,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleToggleCompare = (serviceId: string) => {
    const res = toggleCompare(serviceId);
    if (!res.ok && res.reason) {
      setCompareNotice(res.reason);
      setTimeout(() => setCompareNotice(''), 3000);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#1B3A58] pb-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Service Catalogue & Marketplace
          </h1>
          <p className="text-sm text-[#A8B8C9]">
            Search Digital Pen Tech direct solutions and approved independent provider services.
          </p>
        </div>
        {compareIds.length > 0 && (
          <button
            type="button"
            onClick={() => navigate({ page: 'compare' })}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] inline-flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <Scale className="w-4 h-4" />
            Compare Selected ({compareIds.length}/3)
          </button>
        )}
      </div>

      {compareNotice && (
        <div className="p-3 rounded-lg bg-[#F0B44D]/10 border border-[#F0B44D]/40 text-xs text-[#F0B44D]">
          {compareNotice}
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#A8B8C9] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search service, provider, skill, or location..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white placeholder-[#A8B8C9]/60 focus:border-[#00BFFF] focus:outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by category"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white focus:border-[#00BFFF] focus:outline-none"
            >
              <option value="all">All Service Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort services"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white focus:border-[#00BFFF] focus:outline-none"
            >
              <option value="recommended">Sort: Recommended</option>
              <option value="lowest_price">Sort: Lowest Price</option>
              <option value="highest_price">Sort: Highest Price</option>
              <option value="fastest_delivery">Sort: Fastest Delivery</option>
              <option value="highest_rated">Sort: Highest Rated</option>
              <option value="most_reviewed">Sort: Most Reviewed</option>
              <option value="newest">Sort: Newest</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2 border-t border-[#1B3A58]">
          <select
            value={accountTypeFilter}
            onChange={(e) => {
              setAccountTypeFilter(e.target.value as typeof accountTypeFilter);
              setPage(1);
            }}
            aria-label="Provider type"
            className="px-3 py-2 rounded-lg bg-[#061426] border border-[#1B3A58] text-xs text-white focus:border-[#00BFFF] focus:outline-none"
          >
            <option value="all">All Provider Types</option>
            <option value="official">Digital Pen Tech</option>
            <option value="business">Registered Agencies</option>
            <option value="individual">Freelancers</option>
          </select>

          <select
            value={maxDeliveryDays}
            onChange={(e) => {
              setMaxDeliveryDays(Number(e.target.value));
              setPage(1);
            }}
            aria-label="Delivery time"
            className="px-3 py-2 rounded-lg bg-[#061426] border border-[#1B3A58] text-xs text-white focus:border-[#00BFFF] focus:outline-none"
          >
            <option value={365}>Any Delivery Time</option>
            <option value={7}>Up to 7 days</option>
            <option value={14}>Up to 14 days</option>
            <option value={30}>Up to 30 days</option>
          </select>

          <input
            type="number"
            min={0}
            value={maxPriceNgn}
            onChange={(e) => {
              setMaxPriceNgn(e.target.value);
              setPage(1);
            }}
            placeholder="Max price (NGN)"
            className="px-3 py-2 rounded-lg bg-[#061426] border border-[#1B3A58] text-xs font-mono tabular-nums text-white placeholder-[#A8B8C9]/60 focus:border-[#00BFFF] focus:outline-none"
          />

          <select
            value={minRating}
            onChange={(e) => {
              setMinRating(Number(e.target.value));
              setPage(1);
            }}
            aria-label="Minimum rating"
            className="px-3 py-2 rounded-lg bg-[#061426] border border-[#1B3A58] text-xs text-white focus:border-[#00BFFF] focus:outline-none"
          >
            <option value={0}>Any Rating</option>
            <option value={4}>4.0+ Verified Rating</option>
            <option value={4.5}>4.5+ Verified Rating</option>
          </select>

          <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#061426] border border-[#1B3A58] text-xs text-[#EAF4FF] cursor-pointer">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => {
                setVerifiedOnly(e.target.checked);
                setPage(1);
              }}
              className="accent-[#00BFFF]"
            />
            Verified Only
          </label>

          <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#061426] border border-[#1B3A58] text-xs text-[#EAF4FF] cursor-pointer">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => {
                setAvailableOnly(e.target.checked);
                setPage(1);
              }}
              className="accent-[#00BFFF]"
            />
            Available Now
          </label>
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-[#A8B8C9]">
        <span className="tabular-nums">
          Showing {paginated.length} of {filtered.length} matching services
        </span>
        {(searchQuery || selectedCategory !== 'all' || accountTypeFilter !== 'all' || verifiedOnly || availableOnly || maxPriceNgn || maxDeliveryDays < 365 || minRating > 0) && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
              setAccountTypeFilter('all');
              setVerifiedOnly(false);
              setAvailableOnly(false);
              setMaxDeliveryDays(365);
              setMaxPriceNgn('');
              setMinRating(0);
              setPage(1);
            }}
            className="text-[#00BFFF] hover:underline cursor-pointer"
          >
            Reset all filters
          </button>
        )}
      </div>

      {/* Service Grid */}
      {paginated.length === 0 ? (
        <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-12 text-center space-y-3">
          <h2 className="font-display text-lg font-bold text-white">No services match your filters</h2>
          <p className="text-sm text-[#A8B8C9]">
            Adjust your search keywords, category, or price ceiling to view more services.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {paginated.map((svc) => {
            const prov = providerMap.get(svc.providerId);
            const cat = categoryMap.get(svc.categoryId);
            const inCompare = compareIds.includes(svc.id);

            return (
              <div
                key={svc.id}
                className={`bg-[#0D223A] border rounded-xl overflow-hidden flex flex-col justify-between transition-colors ${
                  inCompare ? 'border-[#00BFFF]' : 'border-[#1B3A58]'
                }`}
              >
                <div>
                  <div className="h-44 border-b border-[#1B3A58] overflow-hidden">
                    <ImageWithFallback
                      src={svc.imageUrl || cat?.imageUrl}
                      alt={svc.title}
                      className="w-full h-full object-cover"
                      fallbackTitle={svc.title}
                    />
                  </div>
                  <div className="p-5 space-y-2.5">
                    <div className="text-xs text-[#A8B8C9]">
                      {cat?.name || 'Digital Service'} · {svc.deliveryDays}d delivery
                    </div>
                    <h2 className="font-display text-lg font-bold text-white leading-snug">
                      {svc.title}
                    </h2>
                    <div className="text-xs text-[#00BFFF]">
                      {svc.providerName}
                      {prov?.isVerified ? ' · Verified Provider' : ''}
                      {prov && prov.reviewCount > 0
                        ? ` · ${prov.avgRating.toFixed(1)} (${prov.reviewCount})`
                        : ''}
                    </div>
                    <p className="text-sm text-[#A8B8C9] line-clamp-3 leading-relaxed">
                      {svc.shortDescription}
                    </p>
                  </div>
                </div>

                <div className="p-5 pt-4 border-t border-[#1B3A58] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-[#A8B8C9] capitalize">
                      {svc.pricingModel.replace('_', ' ')}
                    </div>
                    <div className="font-mono tabular-nums text-base font-bold text-white">
                      {formatNgn(svc.minPriceNgn)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleCompare(svc.id)}
                      title="Compare service"
                      className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors inline-flex items-center gap-1 cursor-pointer ${
                        inCompare
                          ? 'bg-[#00BFFF]/15 border-[#00BFFF] text-[#00BFFF]'
                          : 'bg-[#0A1D32] border-[#1B3A58] text-[#A8B8C9] hover:text-white'
                      }`}
                    >
                      {inCompare ? <Check className="w-3.5 h-3.5" /> : <Scale className="w-3.5 h-3.5" />}
                      {inCompare ? 'Added' : 'Compare'}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate({ page: 'service_detail', serviceId: svc.id })}
                      className="px-3.5 py-2 rounded-lg text-xs font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] inline-flex items-center gap-1 cursor-pointer"
                    >
                      Details
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#0D223A] border border-[#1B3A58] text-[#EAF4FF] disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <span className="text-xs font-mono tabular-nums text-[#A8B8C9] px-3">
            Page {currentPage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#0D223A] border border-[#1B3A58] text-[#EAF4FF] disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};
