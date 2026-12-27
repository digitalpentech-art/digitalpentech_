import React from 'react';
import { AlertTriangle, Lock, ShieldAlert, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import {
  checkPermission,
  formatRoleLabel,
  PermissionAction,
  PermissionCheckResult,
} from '../lib/accessControl';
import { UserRole } from '../types/marketplace';

export function useAccessControl() {
  const { firebaseUser, profile, isAdmin } = useAuth();

  const userPrincipal = {
    uid: firebaseUser?.uid,
    email: profile?.email || firebaseUser?.email,
    emailVerified: firebaseUser?.emailVerified,
    role: profile?.role,
    accountStatus: profile?.accountStatus || 'active',
  };

  const hasPermission = (action: PermissionAction): boolean => {
    return checkPermission(userPrincipal, action).allowed;
  };

  const evaluatePermission = (action: PermissionAction): PermissionCheckResult => {
    return checkPermission(userPrincipal, action);
  };

  return {
    isAuthenticated: Boolean(firebaseUser),
    isEmailVerified: Boolean(firebaseUser?.emailVerified),
    isAdmin,
    isProvider:
      profile?.role === 'provider_individual' ||
      profile?.role === 'provider_business' ||
      isAdmin,
    isCustomer: profile?.role === 'customer' || !profile?.role,
    isSuspended: profile?.accountStatus === 'suspended',
    role: profile?.role || 'customer',
    accountStatus: profile?.accountStatus || 'active',
    hasPermission,
    evaluatePermission,
  };
}

export const AccountSuspendedBanner: React.FC = () => {
  return (
    <div className="p-4 rounded-xl bg-[#EF5350]/15 border border-[#EF5350]/40 flex items-start gap-3.5 text-white">
      <ShieldAlert className="w-5 h-5 text-[#EF5350] shrink-0 mt-0.5" />
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <h4 className="text-sm font-bold text-[#EF5350]">Account Suspended: Write Privileges Restricted</h4>
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#EF5350] text-[#061426]">
            SUSPENDED
          </span>
        </div>
        <p className="text-xs text-[#A8B8C9] leading-relaxed">
          Your account has been temporarily flagged and restricted from publishing services, accepting quotations, or withdrawing funds.
          To resolve compliance status, contact the administrative desk at{' '}
          <a href="mailto:digitalpentech@gmail.com" className="text-[#00BFFF] underline">
            digitalpentech@gmail.com
          </a>{' '}
          or via official WhatsApp at <strong>+234 806 925 6356</strong>.
        </p>
      </div>
    </div>
  );
};

interface AccessControlGuardProps {
  requiredPermission?: PermissionAction;
  requiredRole?: UserRole | UserRole[];
  actionName?: string;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

export const AccessControlGuard: React.FC<AccessControlGuardProps> = ({
  requiredPermission,
  requiredRole,
  actionName,
  fallback,
  children,
}) => {
  const { firebaseUser, profile, isAdmin, signInWithGoogle, switchAccountRole } = useAuth();
  const { navigate } = useMarketplace();

  const userPrincipal = {
    uid: firebaseUser?.uid,
    email: profile?.email || firebaseUser?.email,
    emailVerified: firebaseUser?.emailVerified,
    role: profile?.role,
    accountStatus: profile?.accountStatus || 'active',
  };

  // 1. Evaluate permission if specified
  if (requiredPermission) {
    const permResult = checkPermission(userPrincipal, requiredPermission);
    if (!permResult.allowed) {
      if (fallback) return <>{fallback}</>;

      if (permResult.reason === 'UNAUTHENTICATED') {
        return (
          <div className="max-w-xl mx-auto p-8 rounded-2xl bg-[#0D223A] border border-[#1B3A58] text-center space-y-5">
            <div className="w-12 h-12 rounded-xl bg-[#00BFFF]/10 border border-[#00BFFF]/30 flex items-center justify-center mx-auto text-[#00BFFF]">
              <Lock className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-display text-xl font-bold text-white">Authentication Required</h3>
              <p className="text-xs text-[#A8B8C9] leading-relaxed">
                {permResult.message || `You must sign in with a verified Google account to ${actionName || 'access this protected area'}.`}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="w-full sm:w-auto px-6 py-2.5 rounded-lg text-xs font-semibold text-[#061426] dpt-cta-gradient hover:opacity-95 cursor-pointer"
              >
                Sign In with Google
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'home' })}
                className="w-full sm:w-auto px-4 py-2.5 rounded-lg text-xs font-medium text-[#A8B8C9] bg-[#0A1D32] border border-[#1B3A58] hover:text-white cursor-pointer"
              >
                Return to Home
              </button>
            </div>
          </div>
        );
      }

      if (permResult.reason === 'ACCOUNT_SUSPENDED') {
        return (
          <div className="max-w-xl mx-auto p-8 rounded-2xl bg-[#0D223A] border border-[#EF5350]/40 text-center space-y-5">
            <div className="w-12 h-12 rounded-xl bg-[#EF5350]/15 border border-[#EF5350]/30 flex items-center justify-center mx-auto text-[#EF5350]">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-display text-xl font-bold text-white">Account Suspended</h3>
              <p className="text-xs text-[#A8B8C9] leading-relaxed">
                Your account is currently restricted from performing mutating actions or managing listings.
                Please contact Digital Pen Tech compliance for review.
              </p>
            </div>
            <a
              href="mailto:digitalpentech@gmail.com"
              className="inline-block px-5 py-2 rounded-lg text-xs font-semibold text-white bg-[#EF5350]/80 hover:bg-[#EF5350]"
            >
              Contact Support Desk
            </a>
          </div>
        );
      }

      if (permResult.reason === 'ROLE_UNAUTHORIZED') {
        return (
          <div className="max-w-xl mx-auto p-8 rounded-2xl bg-[#0D223A] border border-[#1B3A58] text-center space-y-5">
            <div className="w-12 h-12 rounded-xl bg-[#F0B44D]/10 border border-[#F0B44D]/30 flex items-center justify-center mx-auto text-[#F0B44D]">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-display text-xl font-bold text-white">Role Authorization Required</h3>
              <p className="text-xs text-[#A8B8C9] leading-relaxed">
                {permResult.message}
              </p>
              <p className="text-xs text-[#718294]">
                Current active role: <strong className="text-white">{formatRoleLabel(profile?.role)}</strong>
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {profile?.role === 'customer' && (
                <button
                  type="button"
                  onClick={() => void switchAccountRole('provider_individual')}
                  className="px-5 py-2.5 rounded-lg text-xs font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] cursor-pointer"
                >
                  Switch to Freelancer Account
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate({ page: 'workspace' })}
                className="px-4 py-2.5 rounded-lg text-xs font-medium text-[#A8B8C9] bg-[#0A1D32] border border-[#1B3A58] hover:text-white cursor-pointer"
              >
                Return to Workspace
              </button>
            </div>
          </div>
        );
      }
    }
  }

  // 2. Direct Role Requirements check
  if (requiredRole) {
    const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    const isRoleMatched =
      (roles.includes('admin') && isAdmin) ||
      (profile?.role && roles.includes(profile.role));

    if (!isRoleMatched) {
      if (fallback) return <>{fallback}</>;

      return (
        <div className="max-w-xl mx-auto p-8 rounded-2xl bg-[#0D223A] border border-[#1B3A58] text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-[#EF5350]/10 border border-[#EF5350]/30 flex items-center justify-center mx-auto text-[#EF5350]">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h3 className="font-display text-xl font-bold text-white">Privileged Access Denied</h3>
            <p className="text-xs text-[#A8B8C9] leading-relaxed">
              This area is strictly restricted to {roles.map(r => formatRoleLabel(r)).join(' or ')}. Your current role is {formatRoleLabel(profile?.role)}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'workspace' })}
            className="px-5 py-2.5 rounded-lg text-xs font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] cursor-pointer"
          >
            Go to My Workspace
          </button>
        </div>
      );
    }
  }

  return <>{children}</>;
};
