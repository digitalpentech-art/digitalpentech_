import React, { useMemo, useState } from 'react';
import { ArrowRight, Bookmark, CheckCircle2, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { toggleFavoriteProvider } from '../../lib/firestoreRepo';
import { formatNgn } from '../../lib/formatters';

export const ProvidersDirectoryPage: React.FC<{ initialCategoryId?: string }> = ({
  initialCategoryId,
}) => {
  const { firebaseUser } = useAuth();
  const { providers, categories, services, favorites, navigate } = useMarketplace();

  const [queryText, setQueryText] = useState('');
  const [accountType, setAccountType] = useState<'all' | 'official' | 'business' | 'individual'>('all');
  const [categoryId, setCategoryId] = useState(initialCategoryId || 'all');
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const favSet = useMemo(() => new Set(favorites.map((f) => f.providerId)), [favorites]);
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return providers.filter((p) => {
      if (accountType !== 'all' && p.accountType !== accountType) return false;
      if (categoryId !== 'all' && p.primaryCategoryId !== categoryId) return false;
      if (verifiedOnly && !p.isVerified) return false;
      if (q) {
        const skills = (p.skills || []).join(' ').toLowerCase();
        const hay = `${p.displayName} ${p.tagline} ${p.bio} ${p.location} ${skills}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [providers, accountType, categoryId, verifiedOnly, queryText]);

  const handleToggleFav = async (providerId: string) => {
    if (!firebaseUser) {
      navigate({ page: 'auth' });
      return;
    }
    await toggleFavoriteProvider(firebaseUser.uid, providerId, favSet.has(providerId));
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#1B3A58] pb-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Verified Service Providers
          </h1>
          <p className="text-sm text-[#A8B8C9]">
            Discover Digital Pen Tech&apos;s flagship engineering unit alongside independent
            Nigerian software developers and registered digital agencies.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ page: firebaseUser ? 'workspace' : 'auth' })}
          className="px-4 py-2 rounded-lg text-xs font-semibold text-[#00BFFF] bg-[#0D223A] border border-[#1B3A58] hover:border-[#00BFFF] whitespace-nowrap cursor-pointer"
        >
          List as a Service Provider
        </button>
      </div>

      {/* Filters */}
      <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-[#A8B8C9] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search by provider name, stack, or location..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white placeholder-[#A8B8C9]/60 focus:border-[#00BFFF] focus:outline-none"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            aria-label="Primary category"
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white focus:border-[#00BFFF] focus:outline-none"
          >
            <option value="all">All Specialisations</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={accountType}
            onChange={(e) => setAccountType(e.target.value as typeof accountType)}
            aria-label="Provider account type"
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white focus:border-[#00BFFF] focus:outline-none"
          >
            <option value="all">All Types</option>
            <option value="official">Official Flagship</option>
            <option value="business">Business Agency</option>
            <option value="individual">Freelancer</option>
          </select>
        </div>

        <label className="md:col-span-2 flex items-center gap-2 px-3 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-xs text-[#EAF4FF] cursor-pointer">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(e) => setVerifiedOnly(e.target.checked)}
            className="accent-[#00BFFF]"
          />
          Verified Only
        </label>
      </div>

      {/* Directory Grid */}
      {filtered.length === 0 ? (
        <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-12 text-center space-y-2">
          <h2 className="font-display text-lg font-bold text-white">No providers match</h2>
          <p className="text-sm text-[#A8B8C9]">Try clearing filters to view all registered providers.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((prov) => {
            const serviceCount = services.filter((s) => s.providerId === prov.id).length;
            const saved = favSet.has(prov.id);

            return (
              <div
                key={prov.id}
                className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-[#00BFFF] capitalize">
                        {prov.accountType === 'official'
                          ? 'Official Platform Studio'
                          : prov.accountType === 'business'
                            ? 'Registered Business'
                            : 'Independent Engineer'}
                        {prov.isVerified ? ' · Verified' : ''}
                      </div>
                      <h2 className="font-display text-lg font-bold text-white mt-0.5 flex items-center gap-1.5">
                        {prov.displayName}
                        {prov.isVerified && <CheckCircle2 className="w-4 h-4 text-[#20C997] shrink-0" />}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleFav(prov.id)}
                      aria-label={saved ? 'Remove from saved providers' : 'Save provider'}
                      className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                        saved
                          ? 'bg-[#00BFFF]/15 border-[#00BFFF] text-[#00BFFF]'
                          : 'bg-[#0A1D32] border-[#1B3A58] text-[#A8B8C9] hover:text-white'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs text-[#A8B8C9]">
                    {categoryMap.get(prov.primaryCategoryId) || 'Digital Services'} · {prov.location}
                  </p>
                  <p className="text-sm text-[#EAF4FF] line-clamp-2">{prov.tagline}</p>

                  {prov.skills && prov.skills.length > 0 && (
                    <p className="text-xs text-[#A8B8C9] pt-1">
                      {prov.skills.slice(0, 5).join(' · ')}
                    </p>
                  )}
                </div>

                <div className="pt-4 border-t border-[#1B3A58] flex items-center justify-between gap-3">
                  <div className="text-xs text-[#A8B8C9] tabular-nums">
                    <div>
                      {prov.startingPriceNgn ? `From ${formatNgn(prov.startingPriceNgn)}` : 'Custom Quote'}
                    </div>
                    <div className="text-[#EAF4FF]">
                      {serviceCount} service{serviceCount === 1 ? '' : 's'} ·{' '}
                      {prov.reviewCount > 0 ? `${prov.avgRating.toFixed(1)} (${prov.reviewCount})` : 'New'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'provider_detail', providerId: prov.id })}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] inline-flex items-center gap-1 cursor-pointer"
                  >
                    Profile
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
