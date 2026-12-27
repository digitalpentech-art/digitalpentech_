import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { BrandMark } from './BrandMark';

export const Navbar: React.FC = () => {
  const { firebaseUser, profile, isAdmin } = useAuth();
  const { route, navigate } = useMarketplace();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const navItems: { label: string; page: 'home' | 'services' | 'providers' | 'compare' | 'about' }[] = [
    { label: 'Home', page: 'home' },
    { label: 'Services', page: 'services' },
    { label: 'Providers', page: 'providers' },
    { label: 'Compare', page: 'compare' },
    { label: 'About', page: 'about' },
  ];

  const handleNav = (page: 'home' | 'services' | 'providers' | 'compare' | 'about' | 'contact' | 'auth' | 'workspace') => {
    setMobileOpen(false);
    navigate({ page });
  };

  return (
    <header className="sticky top-0 z-40 bg-[#061426]/95 backdrop-blur-md border-b border-[#1B3A58]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer rounded-md"
        >
          <BrandMark className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
          <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            Digital Pen Tech
          </span>
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {navItems.map((item) => {
            const active = route.page === item.page;
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => handleNav(item.page)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#00BFFF] border-[#00BFFF]'
                    : 'text-[#A8B8C9] border-transparent hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action + role status + mobile drawer trigger */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {firebaseUser ? (
            <div className="flex items-center gap-2">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleNav('workspace')}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#00BFFF] bg-[#102B48] border border-[#00BFFF]/40 hover:bg-[#14375C] cursor-pointer"
                >
                  Admin Panel
                </button>
              )}
              {profile?.accountStatus === 'suspended' && (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#EF5350]/20 text-[#EF5350] border border-[#EF5350]/40">
                  Suspended
                </span>
              )}
              <button
                type="button"
                onClick={() => handleNav('workspace')}
                className="px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Workspace
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('auth')}
              className="px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get Started
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden p-1.5 rounded-lg text-[#EAF4FF] hover:bg-[#0D223A] border border-[#1B3A58] shrink-0 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#0A1D32] border-t border-[#1B3A58] px-4 py-3 space-y-1.5">
          {navItems.map((item) => (
            <button
              key={item.page}
              type="button"
              onClick={() => handleNav(item.page)}
              className={`block w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                route.page === item.page
                  ? 'bg-[#0D223A] text-[#00BFFF]'
                  : 'text-[#EAF4FF] hover:bg-[#0D223A]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleNav('contact')}
            className="block w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-[#EAF4FF] hover:bg-[#0D223A] whitespace-nowrap cursor-pointer"
          >
            Contact
          </button>
        </div>
      )}
    </header>
  );
};
