import React from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import { OFFICIAL_CONTACT } from '../lib/seedData';
import { BrandMark } from './BrandMark';

export const Footer: React.FC = () => {
  const { navigate, categories } = useMarketplace();

  return (
    <footer className="bg-[#0A1D32] border-t border-[#1B3A58] text-[#A8B8C9]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Summary */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <BrandMark className="w-7 h-7 shrink-0" />
              <span className="font-display text-base font-bold text-white">
                {OFFICIAL_CONTACT.businessName}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-[#A8B8C9]">
              Engineering the Future. Official software engineering studio and digital services
              marketplace built for Nigerian businesses, institutions, and builders.
            </p>
            <p className="text-xs font-mono text-[#A8B8C9]">
              Market: {OFFICIAL_CONTACT.market} · Currency: {OFFICIAL_CONTACT.currency} ·{' '}
              {OFFICIAL_CONTACT.timezone}
            </p>
          </div>

          {/* Direct Services */}
          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-white">Direct Services</h3>
            <ul className="space-y-2 text-sm">
              {categories.slice(0, 9).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'services', categoryId: cat.id })}
                    className="text-left hover:text-[#00BFFF] transition-colors cursor-pointer"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Marketplace & Legal */}
          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-white">Platform</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'providers' })}
                  className="hover:text-[#00BFFF] transition-colors cursor-pointer"
                >
                  Provider Directory
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'compare' })}
                  className="hover:text-[#00BFFF] transition-colors cursor-pointer"
                >
                  Compare Providers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'faq' })}
                  className="hover:text-[#00BFFF] transition-colors cursor-pointer"
                >
                  Frequently Asked Questions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'privacy' })}
                  className="hover:text-[#00BFFF] transition-colors cursor-pointer"
                >
                  Privacy Policy (NDPA)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'terms' })}
                  className="hover:text-[#00BFFF] transition-colors cursor-pointer"
                >
                  Terms & Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'api_docs' })}
                  className="hover:text-[#00BFFF] transition-colors cursor-pointer"
                >
                  API & Architecture Docs
                </button>
              </li>
            </ul>
          </div>

          {/* Official Contact */}
          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-white">Official Contact</h3>
            <div className="space-y-2.5 text-sm">
              <div>
                <span className="block text-xs text-[#A8B8C9]">Email</span>
                <a
                  href={`mailto:${OFFICIAL_CONTACT.email}`}
                  className="text-[#EAF4FF] hover:text-[#00BFFF] transition-colors"
                >
                  {OFFICIAL_CONTACT.email}
                </a>
              </div>
              <div>
                <span className="block text-xs text-[#A8B8C9]">WhatsApp</span>
                <a
                  href={OFFICIAL_CONTACT.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#EAF4FF] hover:text-[#00BFFF] transition-colors font-mono tabular-nums"
                >
                  {OFFICIAL_CONTACT.whatsappDisplay}
                </a>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => navigate({ page: 'contact' })}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-[#00BFFF] border border-[#1B3A58] hover:border-[#00BFFF] bg-[#0D223A] transition-colors cursor-pointer"
                >
                  Send Project Enquiry
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#1B3A58] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A8B8C9]">
          <span>
            © {new Date().getFullYear()} {OFFICIAL_CONTACT.businessName}. All rights reserved.
          </span>
          <span>Digital Pen Tech — Engineering the Future.</span>
        </div>
      </div>
    </footer>
  );
};
