import { ServiceListing, ServiceProvider } from '../types/marketplace';

/**
 * Transparent ranking function used for "Recommended" marketplace sort.
 * Factors: Featured listing, Digital Pen Tech flagship, verified status, verified ratings, review volume, availability.
 */
export function computeTransparentRankScore(
  service: ServiceListing,
  provider?: ServiceProvider
): number {
  let score = 0;
  if (service.isFeatured) score += 25;
  if (provider?.isFlagship) score += 20;
  if (provider?.isVerified) score += 15;
  if (provider && provider.reviewCount > 0) {
    score += provider.avgRating * 8 + Math.min(provider.reviewCount, 20);
  }
  if (provider?.availabilityStatus === 'available') score += 5;
  return score;
}
