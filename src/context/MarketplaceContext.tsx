import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  subscribeApprovedServices,
  subscribeCategories,
  subscribePlatformSettings,
  subscribePortfolios,
  subscribeProviders,
  subscribePublishedReviews,
  subscribeUserFavorites,
  subscribeUserNotifications,
} from '../lib/firestoreRepo';
import {
  buildOfficialPortfolios,
  buildOfficialProvider,
  buildOfficialServices,
  DEFAULT_PLATFORM_SETTINGS,
  OFFICIAL_CATEGORIES,
} from '../lib/seedData';
import {
  AppNotification,
  FavoriteProvider,
  PlatformSettings,
  ProviderPortfolio,
  ServiceCategory,
  ServiceListing,
  ServiceProvider,
  VerifiedReview,
} from '../types/marketplace';
import { useAuth } from './AuthContext';

export type AppRoute =
  | { page: 'home' }
  | { page: 'services'; categoryId?: string }
  | { page: 'service_detail'; serviceId: string }
  | { page: 'providers'; categoryId?: string }
  | { page: 'provider_detail'; providerId: string }
  | { page: 'compare' }
  | { page: 'about' }
  | { page: 'contact' }
  | { page: 'faq' }
  | { page: 'privacy' }
  | { page: 'terms' }
  | { page: 'api_docs' }
  | { page: 'auth' }
  | { page: 'workspace'; tab?: string };

interface MarketplaceContextValue {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  categories: ServiceCategory[];
  providers: ServiceProvider[];
  services: ServiceListing[];
  reviews: VerifiedReview[];
  portfolios: ProviderPortfolio[];
  settings: PlatformSettings;
  favorites: FavoriteProvider[];
  notifications: AppNotification[];
  unreadCount: number;
  compareIds: string[];
  toggleCompare: (serviceId: string) => { ok: boolean; reason?: string };
  clearCompare: () => void;
  compareDrawerOpen: boolean;
  setCompareDrawerOpen: (open: boolean) => void;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

export const MarketplaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { firebaseUser } = useAuth();
  const [route, setRoute] = useState<AppRoute>({ page: 'home' });
  const [dbCategories, setDbCategories] = useState<ServiceCategory[]>([]);
  const [dbProviders, setDbProviders] = useState<ServiceProvider[]>([]);
  const [dbServices, setDbServices] = useState<ServiceListing[]>([]);
  const [reviews, setReviews] = useState<VerifiedReview[]>([]);
  const [dbPortfolios, setDbPortfolios] = useState<ProviderPortfolio[]>([]);
  const [dbSettings, setDbSettings] = useState<PlatformSettings | null>(null);
  const [favorites, setFavorites] = useState<FavoriteProvider[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareDrawerOpen, setCompareDrawerOpen] = useState(false);

  useEffect(() => {
    const unsubs = [
      subscribeCategories(setDbCategories),
      subscribeProviders(setDbProviders),
      subscribeApprovedServices(setDbServices),
      subscribePublishedReviews(setReviews),
      subscribePortfolios(setDbPortfolios),
      subscribePlatformSettings(setDbSettings),
    ];
    return () => {
      unsubs.forEach((u) => u());
    };
  }, []);

  useEffect(() => {
    if (!firebaseUser) {
      setFavorites([]);
      setNotifications([]);
      return;
    }
    const u1 = subscribeUserFavorites(firebaseUser.uid, setFavorites);
    const u2 = subscribeUserNotifications(firebaseUser.uid, setNotifications);
    return () => {
      u1();
      u2();
    };
  }, [firebaseUser]);

  const categories = useMemo(
    () => (dbCategories.length > 0 ? dbCategories : OFFICIAL_CATEGORIES),
    [dbCategories]
  );

  // Ensure Digital Pen Tech's own official flagship company profile & direct services
  // are visible even before an admin first signs in to commit the seed records.
  const providers = useMemo(() => {
    if (dbProviders.length > 0) return dbProviders;
    return [buildOfficialProvider('dpt-official-owner')];
  }, [dbProviders]);

  const services = useMemo(() => {
    if (dbServices.length > 0) return dbServices;
    return buildOfficialServices('dpt-official-owner');
  }, [dbServices]);

  const portfolios = useMemo(() => {
    if (dbPortfolios.length > 0) return dbPortfolios;
    return buildOfficialPortfolios('dpt-official-owner');
  }, [dbPortfolios]);

  const settings = dbSettings || DEFAULT_PLATFORM_SETTINGS;
  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const navigate = (next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleCompare = (serviceId: string): { ok: boolean; reason?: string } => {
    if (compareIds.includes(serviceId)) {
      setCompareIds((prev) => prev.filter((id) => id !== serviceId));
      return { ok: true };
    }
    if (compareIds.length >= 3) {
      return { ok: false, reason: 'You can compare up to 3 services side by side.' };
    }
    setCompareIds((prev) => [...prev, serviceId]);
    return { ok: true };
  };

  const clearCompare = () => setCompareIds([]);

  return (
    <MarketplaceContext.Provider
      value={{
        route,
        navigate,
        categories,
        providers,
        services,
        reviews,
        portfolios,
        settings,
        favorites,
        notifications,
        unreadCount,
        compareIds,
        toggleCompare,
        clearCompare,
        compareDrawerOpen,
        setCompareDrawerOpen,
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
};

export function useMarketplace(): MarketplaceContextValue {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) throw new Error('useMarketplace must be used inside MarketplaceProvider');
  return ctx;
}
