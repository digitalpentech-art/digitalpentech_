import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  Layers,
  Lock,
  Maximize2,
  Minimize2,
  Shield,
  ShieldAlert,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { sanitizeExternalUrl, sanitizeSafeImageSrc } from '../lib/formatters';
import { ProviderPortfolio } from '../types/marketplace';

interface ProjectShowcaseModalProps {
  portfolio: ProviderPortfolio | null;
  categoryName?: string;
  onClose: () => void;
  onRequestQuote?: (portfolio: ProviderPortfolio) => void;
}

export const ProjectShowcaseModal: React.FC<ProjectShowcaseModalProps> = ({
  portfolio,
  categoryName,
  onClose,
  onRequestQuote,
}) => {
  const [activeTab, setActiveTab] = useState<'architecture' | 'gallery' | 'sandbox'>('architecture');
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [sandboxExpanded, setSandboxExpanded] = useState(false);

  useEffect(() => {
    if (!portfolio) return;
    setSelectedImageIdx(0);
    setActiveTab('architecture');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [portfolio, onClose]);

  if (!portfolio) return null;

  const safeUrl = sanitizeExternalUrl(portfolio.projectUrl);
  const isRepoUrl = Boolean(
    safeUrl &&
      (safeUrl.includes('github.com/') ||
        safeUrl.includes('gitlab.com/') ||
        safeUrl.includes('bitbucket.org/'))
  );

  const images = (portfolio.previewImages || [])
    .map((src) => sanitizeSafeImageSrc(src))
    .filter(Boolean) as string[];

  return (
    <div className="fixed inset-0 z-50 bg-[#061426]/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div
        className={`bg-[#0D223A] border border-[#1B3A58] rounded-2xl w-full max-h-[92vh] flex flex-col shadow-2xl transition-all ${
          sandboxExpanded ? 'max-w-7xl h-[90vh]' : 'max-w-4xl'
        }`}
      >
        {/* Modal Top Header */}
        <div className="p-5 sm:p-6 border-b border-[#1B3A58] flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-[#00BFFF]/15 border border-[#00BFFF]/30 text-[#00BFFF] font-medium">
                {categoryName || 'Engineering Showcase'}
              </span>
              {portfolio.clientType && (
                <span className="text-[#A8B8C9]">· {portfolio.clientType}</span>
              )}
              {portfolio.completionDate && (
                <span className="text-[#A8B8C9]">· Delivered {portfolio.completionDate}</span>
              )}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
              {portfolio.title}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === 'sandbox' && safeUrl && !isRepoUrl && (
              <button
                type="button"
                onClick={() => setSandboxExpanded(!sandboxExpanded)}
                className="p-2 rounded-lg bg-[#0A1D32] border border-[#1B3A58] text-[#A8B8C9] hover:text-white cursor-pointer"
                aria-label={sandboxExpanded ? 'Exit full screen' : 'Expand full screen'}
              >
                {sandboxExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-[#0A1D32] border border-[#1B3A58] text-[#A8B8C9] hover:text-white cursor-pointer"
              aria-label="Close showcase modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* IP Protection Safeguard Banner */}
        <div className="bg-[#102B48]/70 border-b border-[#1B3A58] px-5 sm:px-6 py-2.5 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[#00BFFF]">
            <Shield className="w-4 h-4 shrink-0 text-[#20C997]" />
            <span>
              <strong>Digital Pen Tech IP Safeguard:</strong> Source code is protected under commercial
              software license. Raw repositories are kept private to protect business exclusivity.
            </span>
          </div>
          <span className="hidden sm:inline-flex px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-[#20C997]/15 text-[#20C997] border border-[#20C997]/30 shrink-0">
            Protected IP
          </span>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-[#1B3A58] px-5 sm:px-6 gap-2 sm:gap-4 overflow-x-auto text-xs sm:text-sm font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('architecture')}
            className={`py-3 px-3 border-b-2 flex items-center gap-2 cursor-pointer transition-colors ${
              activeTab === 'architecture'
                ? 'border-[#00BFFF] text-[#00BFFF]'
                : 'border-transparent text-[#A8B8C9] hover:text-white'
            }`}
          >
            <Layers className="w-4 h-4" />
            Architecture & System Design
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('gallery')}
            className={`py-3 px-3 border-b-2 flex items-center gap-2 cursor-pointer transition-colors ${
              activeTab === 'gallery'
                ? 'border-[#00BFFF] text-[#00BFFF]'
                : 'border-transparent text-[#A8B8C9] hover:text-white'
            }`}
          >
            <Eye className="w-4 h-4" />
            Screenshots Walkthrough ({images.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sandbox')}
            className={`py-3 px-3 border-b-2 flex items-center gap-2 cursor-pointer transition-colors ${
              activeTab === 'sandbox'
                ? 'border-[#00BFFF] text-[#00BFFF]'
                : 'border-transparent text-[#A8B8C9] hover:text-white'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            Live Sandbox Preview
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {activeTab === 'architecture' && (
            <div className="space-y-6">
              {/* Executive Summary */}
              <div className="space-y-2">
                <h3 className="font-display text-base font-bold text-white">System Overview</h3>
                <p className="text-sm text-[#EAF4FF] leading-relaxed">{portfolio.description}</p>
              </div>

              {/* Achievements & Outcomes */}
              {portfolio.achievements && (
                <div className="p-4 rounded-xl bg-[#20C997]/10 border border-[#20C997]/30 space-y-1">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#20C997] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    Verified Business Impact & Outcomes
                  </div>
                  <div className="text-sm text-white font-medium">{portfolio.achievements}</div>
                </div>
              )}

              {/* Architecture Blueprint Grid */}
              <div className="space-y-3">
                <h3 className="font-display text-base font-bold text-white">
                  Technical Architecture Blueprint
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[#061426] border border-[#1B3A58] space-y-2">
                    <div className="text-xs font-bold text-[#00BFFF] flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5" />
                      Client & Presentation Tier
                    </div>
                    <p className="text-xs text-[#A8B8C9] leading-relaxed">
                      Responsive single-page application with modular state boundaries, progressive
                      caching, accessible semantic HTML, and zero unnecessary re-renders.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#061426] border border-[#1B3A58] space-y-2">
                    <div className="text-xs font-bold text-[#00BFFF] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      API & Logic Gateway
                    </div>
                    <p className="text-xs text-[#A8B8C9] leading-relaxed">
                      Server-side validation with integer-precision currency mathematics, rate limiting,
                      and audited transactional boundaries.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#061426] border border-[#1B3A58] space-y-2">
                    <div className="text-xs font-bold text-[#00BFFF] flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" />
                      Security & Intellectual Property
                    </div>
                    <p className="text-xs text-[#A8B8C9] leading-relaxed">
                      Strict role-based access control, PII isolation, and proprietary licensing with
                      end-to-end audit log tracking.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#061426] border border-[#1B3A58] space-y-2">
                    <div className="text-xs font-bold text-[#00BFFF] flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5" />
                      Production Handover & SLA
                    </div>
                    <p className="text-xs text-[#A8B8C9] leading-relaxed">
                      Full Docker containerization, cloud deployment automation, architecture documentation,
                      and direct post-launch warranty.
                    </p>
                  </div>
                </div>
              </div>

              {/* Verified Tech Stack */}
              {portfolio.technologies && portfolio.technologies.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-display text-sm font-bold text-[#A8B8C9]">
                    Verified Engineering Stack
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {portfolio.technologies.map((t, i) => (
                      <span
                        key={i}
                        className="px-3 py-1 rounded-lg text-xs font-mono font-medium text-white bg-[#0A1D32] border border-[#1B3A58]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'gallery' && (
            <div className="space-y-4">
              {images.length === 0 ? (
                <div className="p-10 rounded-xl bg-[#061426] border border-[#1B3A58] text-center space-y-2">
                  <Eye className="w-8 h-8 text-[#A8B8C9] mx-auto" />
                  <p className="text-sm text-white font-medium">No screenshots uploaded for this project yet.</p>
                  <p className="text-xs text-[#A8B8C9]">
                    The architecture and engineering overview above details the project specification.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Big Image Viewer */}
                  <div className="rounded-xl overflow-hidden border border-[#1B3A58] bg-[#061426] aspect-[16/10] max-h-[500px] flex items-center justify-center">
                    <img
                      src={images[selectedImageIdx] || images[0]}
                      alt={`${portfolio.title} preview ${selectedImageIdx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  </div>

                  {/* Thumbnail Row */}
                  <div className="flex items-center gap-3 overflow-x-auto pb-2">
                    {images.map((imgSrc, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setSelectedImageIdx(i)}
                        className={`w-20 sm:w-24 aspect-[16/10] rounded-lg overflow-hidden border shrink-0 cursor-pointer transition-colors ${
                          selectedImageIdx === i
                            ? 'border-[#00BFFF] ring-2 ring-[#00BFFF]/40'
                            : 'border-[#1B3A58] hover:border-[#A8B8C9]'
                        }`}
                      >
                        <img
                          src={imgSrc}
                          alt={`Thumbnail ${i + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'sandbox' && (
            <div className="space-y-4">
              {isRepoUrl ? (
                <div className="p-6 rounded-xl bg-[#F0B44D]/10 border border-[#F0B44D]/40 space-y-3">
                  <div className="flex items-center gap-2 text-[#F0B44D] font-bold text-sm">
                    <ShieldAlert className="w-5 h-5 shrink-0" />
                    Source Code Repository Protected
                  </div>
                  <p className="text-xs text-[#EAF4FF] leading-relaxed">
                    This project&apos;s source code is proprietary intellectual property. Direct public repository
                    clones are restricted to protect client exclusivity. To inspect a live deployment or schedule
                    a private walkthrough, please submit a quotation request below.
                  </p>
                </div>
              ) : safeUrl ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#A8B8C9]">
                    <span>Hosted Read-Only Environment:</span>
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#00BFFF] hover:underline inline-flex items-center gap-1"
                    >
                      Open in New Tab <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <div className="rounded-xl overflow-hidden border border-[#1B3A58] bg-[#061426] h-[450px]">
                    <iframe
                      src={safeUrl}
                      title={`${portfolio.title} live demo sandbox`}
                      sandbox="allow-scripts allow-same-origin allow-forms"
                      className="w-full h-full border-0"
                    />
                  </div>
                </div>
              ) : (
                <div className="p-8 rounded-xl bg-[#061426] border border-[#1B3A58] text-center space-y-3">
                  <Lock className="w-8 h-8 text-[#00BFFF] mx-auto" />
                  <h4 className="font-display text-base font-bold text-white">
                    Private Client Environment
                  </h4>
                  <p className="text-xs text-[#A8B8C9] max-w-md mx-auto leading-relaxed">
                    This software solution was engineered under a commercial non-disclosure SLA. Live
                    demonstration sandboxes can be provisioned on a staging domain upon request.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Bottom Action Bar */}
        <div className="p-5 sm:p-6 border-t border-[#1B3A58] bg-[#0A1D32] rounded-b-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-[#A8B8C9] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#20C997]" />
            <span>Verified Digital Pen Tech Engineering Handover</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-[#A8B8C9] hover:text-white bg-[#061426] border border-[#1B3A58] cursor-pointer"
            >
              Close
            </button>
            {onRequestQuote && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestQuote(portfolio);
                }}
                className="px-5 py-2 rounded-lg text-xs font-semibold text-[#061426] dpt-cta-gradient hover:opacity-95 cursor-pointer"
              >
                Request Similar Solution
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
