import React from 'react';
import { Scale, X } from 'lucide-react';
import { AuthView } from './components/AuthView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AuthProvider } from './context/AuthContext';
import { MarketplaceProvider, useMarketplace } from './context/MarketplaceContext';
import { ComparePage } from './pages/public/ComparePage';
import {
  AboutPage,
  ApiDocsPage,
  ContactPage,
  FaqPage,
  PrivacyPage,
  TermsPage,
} from './pages/public/CompanyInfoPages';
import { HomePage } from './pages/public/HomePage';
import { ProviderProfilePage } from './pages/public/ProviderProfilePage';
import { ProvidersDirectoryPage } from './pages/public/ProvidersDirectoryPage';
import { ServiceDetailPage } from './pages/public/ServiceDetailPage';
import { ServicesMarketplacePage } from './pages/public/ServicesMarketplacePage';
import { WorkspaceShell } from './pages/workspaces/WorkspaceShell';

const AppRouter: React.FC = () => {
  const { route, compareIds, clearCompare, navigate } = useMarketplace();

  const renderPage = () => {
    switch (route.page) {
      case 'home':
        return <HomePage />;
      case 'services':
        return (
          <ServicesMarketplacePage
            key={route.categoryId || 'all'}
            initialCategoryId={route.categoryId}
          />
        );
      case 'service_detail':
        return <ServiceDetailPage key={route.serviceId} serviceId={route.serviceId} />;
      case 'providers':
        return (
          <ProvidersDirectoryPage
            key={route.categoryId || 'all'}
            initialCategoryId={route.categoryId}
          />
        );
      case 'provider_detail':
        return <ProviderProfilePage key={route.providerId} providerId={route.providerId} />;
      case 'compare':
        return <ComparePage />;
      case 'about':
        return <AboutPage />;
      case 'contact':
        return <ContactPage />;
      case 'faq':
        return <FaqPage />;
      case 'privacy':
        return <PrivacyPage />;
      case 'terms':
        return <TermsPage />;
      case 'api_docs':
        return <ApiDocsPage />;
      case 'auth':
        return <AuthView />;
      case 'workspace':
        return <WorkspaceShell initialTab={route.tab} />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#061426] text-[#EAF4FF]">
      <Navbar />
      <main className="flex-1">{renderPage()}</main>

      {compareIds.length > 0 && route.page !== 'compare' && (
        <div className="sticky bottom-2 z-30 max-w-md mx-auto px-3 sm:px-4 w-full pointer-events-none">
          <div className="pointer-events-auto bg-[#102B48] border border-[#00BFFF]/70 rounded-xl px-3.5 py-1.5 sm:px-4 sm:py-2 shadow-xl flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-xs font-medium text-white tabular-nums whitespace-nowrap">
              <Scale className="w-4 h-4 text-[#00BFFF] shrink-0" />
              <span>{compareIds.length}/3 selected</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => navigate({ page: 'compare' })}
                className="px-3 py-1 rounded-lg text-xs font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Compare
              </button>
              <button
                type="button"
                onClick={clearCompare}
                aria-label="Clear comparison selection"
                className="p-1 rounded-lg text-[#A8B8C9] hover:text-white shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <MarketplaceProvider>
          <AppRouter />
        </MarketplaceProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
