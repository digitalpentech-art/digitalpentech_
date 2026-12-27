import React, { useState } from 'react';
import { Briefcase, ShieldCheck, User, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { BrandMark } from './BrandMark';

export const AuthView: React.FC = () => {
  const { firebaseUser, profile, signInWithGoogle, switchAccountRole } = useAuth();
  const { navigate } = useMarketplace();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSignIn = async () => {
    setError('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in cancelled or failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSelectRole = async (
    role: 'customer' | 'provider_individual' | 'provider_business'
  ) => {
    setBusy(true);
    try {
      await switchAccountRole(role);
      navigate({ page: 'workspace' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to set workspace role.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
      <div className="bg-[#0D223A] border border-[#1B3A58] rounded-2xl p-8 sm:p-10 space-y-6">
        <div className="flex items-center gap-3">
          <BrandMark className="w-9 h-9" />
          <div>
            <h1 className="font-display text-2xl font-bold text-white">
              {firebaseUser ? 'Select Your Active Workspace' : 'Sign In to Digital Pen Tech'}
            </h1>
            <p className="text-xs text-[#A8B8C9]">
              Verified identity access for customers, independent engineers, and agencies.
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-[#EF5350]/10 border border-[#EF5350]/40 text-xs text-[#EF5350]">
            {error}
          </div>
        )}

        {!firebaseUser ? (
          <div className="space-y-5 pt-2">
            <p className="text-sm text-[#A8B8C9] leading-relaxed">
              Sign in with your verified Google account to request quotations, manage bookings,
              publish software services, message providers, and track project milestones.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={handleSignIn}
              className="w-full py-3.5 px-6 rounded-lg text-sm font-semibold text-[#061426] dpt-cta-gradient hover:opacity-95 disabled:opacity-60 cursor-pointer"
            >
              {busy ? 'Connecting...' : 'Continue with Google'}
            </button>
            <div className="flex items-center gap-2 text-xs text-[#A8B8C9]">
              <ShieldCheck className="w-4 h-4 text-[#20C997] shrink-0" />
              <span>Email verification is enforced automatically for all marketplace writes.</span>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <p className="text-sm text-[#A8B8C9]">
              Signed in as <strong className="text-white">{profile?.email || firebaseUser.email}</strong>.
              Choose how you want to operate in the marketplace:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleSelectRole('customer')}
                className="p-5 rounded-xl bg-[#0A1D32] hover:bg-[#102B48] ring-1 ring-[#1B3A58] hover:ring-[#00BFFF] text-left space-y-2 cursor-pointer"
              >
                <User className="w-5 h-5 text-[#00BFFF]" />
                <div className="font-display text-sm font-bold text-white">Customer</div>
                <p className="text-xs text-[#A8B8C9]">
                  Hire providers, request quotes, track milestones, and pay invoices.
                </p>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => handleSelectRole('provider_individual')}
                className="p-5 rounded-xl bg-[#0A1D32] hover:bg-[#102B48] ring-1 ring-[#1B3A58] hover:ring-[#00BFFF] text-left space-y-2 cursor-pointer"
              >
                <Briefcase className="w-5 h-5 text-[#00BFFF]" />
                <div className="font-display text-sm font-bold text-white">Freelancer</div>
                <p className="text-xs text-[#A8B8C9]">
                  Publish services, showcase portfolio work, and deliver projects.
                </p>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => handleSelectRole('provider_business')}
                className="p-5 rounded-xl bg-[#0A1D32] hover:bg-[#102B48] ring-1 ring-[#1B3A58] hover:ring-[#00BFFF] text-left space-y-2 cursor-pointer"
              >
                <Users className="w-5 h-5 text-[#00BFFF]" />
                <div className="font-display text-sm font-bold text-white">Business Agency</div>
                <p className="text-xs text-[#A8B8C9]">
                  Manage agency profile, team capacity, multiple services, and payouts.
                </p>
              </button>
            </div>

            <div className="pt-2 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => navigate({ page: 'services' })}
                className="px-5 py-2.5 rounded-lg text-sm font-semibold text-[#EAF4FF] bg-[#102B48] hover:bg-[#14375C] cursor-pointer"
              >
                Browse Services
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'workspace' })}
                className="px-5 py-2.5 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] cursor-pointer"
              >
                Go to Workspace
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
