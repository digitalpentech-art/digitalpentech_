import React from 'react';
import { ArrowRight, CheckCircle2, Layers, Scale, ShieldCheck } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { formatNgn } from '../../lib/formatters';
import { BRAND_IMAGES, OFFICIAL_CONTACT, WHY_PARTNER_PILLARS } from '../../lib/seedData';
import { ImageWithFallback } from '../../components/ImageWithFallback';

export const HomePage: React.FC = () => {
  const { categories, services, providers, navigate, settings } = useMarketplace();

  const howItWorks = [
    {
      step: '01',
      title: 'Discover a service',
      desc: 'Explore Digital Pen Tech direct services or search independent software specialists by category and budget.',
    },
    {
      step: '02',
      title: 'Compare providers',
      desc: 'Evaluate up to three providers side by side across verification status, pricing, packages, and delivery timelines.',
    },
    {
      step: '03',
      title: 'Request a quotation',
      desc: 'Submit your project brief, technical specifications, and target timeline in NGN to receive itemised proposals.',
    },
    {
      step: '04',
      title: 'Select your provider',
      desc: 'Accept the quotation that fits your goals to generate a milestone-tracked project and dedicated workspace.',
    },
    {
      step: '05',
      title: 'Track your project',
      desc: 'Monitor milestone progress, review submitted deliverables, communicate securely, and settle invoices cleanly.',
    },
    {
      step: '06',
      title: 'Review your experience',
      desc: 'Submit a verified project review upon completion so future clients benefit from real delivery records.',
    },
  ];

  const featuredServices = services.slice(0, 9);

  return (
    <div className="bg-[#061426]">
      {settings.announcementBanner && (
        <div className="bg-[#0A1D32] border-b border-[#1B3A58] py-2 px-4 text-center text-xs text-[#EAF4FF]">
          {settings.announcementBanner}
        </div>
      )}

      {/* Hero Section */}
      <section className="relative dpt-grid-bg border-b border-[#1B3A58]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs font-mono text-[#00BFFF]">
                Digital Pen Tech · Nigeria · NGN Marketplace
              </p>
              <h1
                className="font-display font-extrabold tracking-tight leading-[1.08] dpt-gradient-text"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)', textWrap: 'balance' }}
              >
                ENGINEERING THE FUTURE.
              </h1>
              <p className="text-base sm:text-lg text-[#A8B8C9] max-w-xl leading-relaxed">
                From powerful software solutions to professional digital services, Digital Pen Tech
                turns your ideas into practical digital realities.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => navigate({ page: 'services' })}
                  className="px-6 py-3 rounded-lg text-sm font-semibold text-[#061426] dpt-cta-gradient hover:opacity-95 transition-opacity inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  Explore Our Services
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'providers' })}
                  className="px-6 py-3 rounded-lg text-sm font-semibold text-[#EAF4FF] bg-[#0D223A] border border-[#1B3A58] hover:border-[#00BFFF] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Find a Service Provider
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] rounded-xl overflow-hidden border border-[#1B3A58] bg-[#0D223A]">
                <ImageWithFallback
                  src={BRAND_IMAGES.hero}
                  alt="Digital Pen Tech software engineering workstation"
                  className="w-full h-full lg:h-full object-cover"
                  fallbackTitle="Digital Pen Tech Engineering Studio"
                />
              </div>
            </div>
          </div>

          {/* Full-width 4-column platform strip below hero split */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5">
              <div className="text-xs text-[#A8B8C9]">Direct Service Pillars</div>
              <div className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
                {categories.length}
              </div>
              <div className="mt-1 text-xs text-[#00BFFF]">Official engineering tracks</div>
            </div>
            <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5">
              <div className="text-xs text-[#A8B8C9]">Registered Providers</div>
              <div className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
                {providers.length}
              </div>
              <div className="mt-1 text-xs text-[#A8B8C9]">Flagship, agencies & freelancers</div>
            </div>
            <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5">
              <div className="text-xs text-[#A8B8C9]">Published Services</div>
              <div className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
                {services.length}
              </div>
              <div className="mt-1 text-xs text-[#A8B8C9]">Approved marketplace listings</div>
            </div>
            <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5">
              <div className="text-xs text-[#A8B8C9]">Settlement Currency</div>
              <div className="mt-1 font-display text-2xl font-bold text-white font-mono">
                {OFFICIAL_CONTACT.currency}
              </div>
              <div className="mt-1 text-xs text-[#A8B8C9]">Africa/Lagos timezone</div>
            </div>
          </div>
        </div>
      </section>

      {/* Nine Official Service Categories */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-20 border-b border-[#1B3A58]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Direct Digital Pen Tech Engineering Services
            </h2>
            <p className="text-sm sm:text-base text-[#A8B8C9]">
              Nine specialised engineering solutions led by Digital Pen Tech and open to vetted
              independent engineers across Nigeria — from student projects to enterprise software.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'services' })}
            className="text-sm font-semibold text-[#00BFFF] hover:text-[#19C8FF] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            Browse full catalogue
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat, idx) => (
            <div
              key={cat.id}
              className="bg-[#0D223A] border border-[#1B3A58] hover:border-[#00BFFF]/70 rounded-xl overflow-hidden flex flex-col transition-colors"
            >
              <div className="h-44 overflow-hidden border-b border-[#1B3A58]">
                <ImageWithFallback
                  src={cat.imageUrl}
                  alt={cat.name}
                  className="w-full h-full object-cover"
                  fallbackTitle={cat.name}
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="text-xs font-mono text-[#00BFFF]">
                    {String(idx + 1).padStart(2, '0')}. Service Practice
                  </div>
                  <h3 className="font-display text-lg font-bold text-white">{cat.name}</h3>
                  <p className="text-sm text-[#A8B8C9] leading-relaxed">{cat.description}</p>
                  {cat.capabilities && cat.capabilities.length > 0 && (
                    <p className="text-xs text-[#A8B8C9] pt-1">
                      {cat.capabilities.slice(0, 4).join(' · ')}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => navigate({ page: 'services', categoryId: cat.id })}
                  className="w-full py-2.5 px-4 rounded-lg text-sm font-medium text-[#EAF4FF] bg-[#0A1D32] hover:bg-[#102B48] hover:text-[#00BFFF] transition-colors flex items-center justify-between cursor-pointer"
                >
                  <span>Explore Category</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Marketplace Discovery & Comparison */}
      <section className="bg-[#0A1D32] border-b border-[#1B3A58]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mb-10">
            <div className="lg:col-span-7 space-y-3">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Explore & Compare Marketplace Services
              </h2>
              <p className="text-sm sm:text-base text-[#A8B8C9]">
                Compare Digital Pen Tech flagship offerings alongside independent developers and
                registered Nigerian tech agencies using transparent pricing and verified delivery
                metrics.
              </p>
            </div>
            <div className="lg:col-span-5 flex lg:justify-end gap-3">
              <button
                type="button"
                onClick={() => navigate({ page: 'compare' })}
                className="px-5 py-2.5 rounded-lg text-sm font-semibold text-[#EAF4FF] bg-[#0D223A] border border-[#1B3A58] hover:border-[#00BFFF] inline-flex items-center gap-2 cursor-pointer"
              >
                <Scale className="w-4 h-4 text-[#00BFFF]" />
                Compare Providers
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'providers' })}
                className="px-5 py-2.5 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] inline-flex items-center gap-2 cursor-pointer"
              >
                Provider Directory
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredServices.map((svc) => (
              <div
                key={svc.id}
                className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-2">
                  <div className="text-xs text-[#A8B8C9]">
                    {svc.providerName} · {svc.deliveryDays} days delivery
                  </div>
                  <h3 className="font-display text-lg font-bold text-white leading-snug">
                    {svc.title}
                  </h3>
                  <p className="text-sm text-[#A8B8C9] line-clamp-3">{svc.shortDescription}</p>
                </div>

                <div className="pt-4 border-t border-[#1B3A58] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-[#A8B8C9]">Starting from</div>
                    <div className="font-mono tabular-nums text-base font-bold text-[#00BFFF]">
                      {formatNgn(svc.minPriceNgn)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'service_detail', serviceId: svc.id })}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#102B48] border border-[#1B3A58] hover:border-[#00BFFF] cursor-pointer"
                  >
                    View Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-20 border-b border-[#1B3A58]">
        <div className="max-w-2xl space-y-2 mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            How Digital Pen Tech Works
          </h2>
          <p className="text-sm sm:text-base text-[#A8B8C9]">
            A structured, transparent software delivery workflow from initial discovery to verified
            project handover.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {howItWorks.map((item) => (
            <div
              key={item.step}
              className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-2.5"
            >
              <div className="font-mono text-sm font-semibold text-[#00BFFF]">
                Step {item.step}
              </div>
              <h3 className="font-display text-lg font-bold text-white">{item.title}</h3>
              <p className="text-sm text-[#A8B8C9] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Why Partner With Digital Pen Tech & Verifiable Standards */}
      <section className="bg-[#0A1D32] border-b border-[#1B3A58]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 space-y-10">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Why Partner With Digital Pen Tech?
            </h2>
            <p className="text-sm sm:text-base text-[#A8B8C9]">
              From student capstone prototypes to enterprise systems — engineered with measurable
              accountability and dedicated technical support.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {WHY_PARTNER_PILLARS.map((pillar) => (
              <div
                key={pillar.title}
                className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 space-y-2"
              >
                <div className="flex items-center gap-2 text-[#00BFFF]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <h3 className="font-display text-sm font-bold text-white">{pillar.title}</h3>
                </div>
                <p className="text-xs text-[#A8B8C9] leading-relaxed">{pillar.desc}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-2">
              <ShieldCheck className="w-6 h-6 text-[#00BFFF]" />
              <h3 className="font-display text-base font-bold text-white">
                Verified Project Reviews Only
              </h3>
              <p className="text-sm text-[#A8B8C9] leading-relaxed">
                Ratings and reviews can only be submitted by authenticated customers after a booked
                project reaches verified completion.
              </p>
            </div>

            <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-2">
              <Layers className="w-6 h-6 text-[#00BFFF]" />
              <h3 className="font-display text-base font-bold text-white">
                Milestone & Quotation Integrity
              </h3>
              <p className="text-sm text-[#A8B8C9] leading-relaxed">
                Itemised NGN quotations, provider calendar conflict checks, and structured milestone
                sign-offs keep every engagement accountable.
              </p>
            </div>

            <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-2">
              <CheckCircle2 className="w-6 h-6 text-[#00BFFF]" />
              <h3 className="font-display text-base font-bold text-white">
                Original Solutions & Academic Integrity
              </h3>
              <p className="text-sm text-[#A8B8C9] leading-relaxed">
                Final-year project development includes structured architecture, implementation
                walkthroughs, documentation support, and defence prep so students own their work.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-20">
        <div className="bg-[#0D223A] border border-[#1B3A58] rounded-2xl p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-3">
            <h2
              className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              From Student Projects to Business Solutions — We Build It All.
            </h2>
            <p className="text-sm sm:text-base text-[#A8B8C9]">
              We code your ideas into reality. Reach Digital Pen Tech directly at{' '}
              {OFFICIAL_CONTACT.email} or WhatsApp{' '}
              <span className="font-mono text-[#EAF4FF]">{OFFICIAL_CONTACT.whatsappDisplay}</span>,
              or start a marketplace quotation in minutes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate({ page: 'contact' })}
              className="px-6 py-3 rounded-lg text-sm font-semibold text-[#EAF4FF] bg-[#0A1D32] border border-[#1B3A58] hover:border-[#00BFFF] cursor-pointer"
            >
              Contact Digital Pen Tech
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'services' })}
              className="px-6 py-3 rounded-lg text-sm font-semibold text-[#061426] dpt-cta-gradient hover:opacity-95 cursor-pointer"
            >
              Start a Project
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
