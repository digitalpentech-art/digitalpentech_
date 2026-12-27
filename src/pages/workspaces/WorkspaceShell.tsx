import React, { useState } from 'react';
import { LogOut, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { AuthView } from '../../components/AuthView';
import { AccessControlGuard, AccountSuspendedBanner } from '../../components/AccessControlGuard';
import { formatRoleLabel } from '../../lib/accessControl';
import { AdminWorkspace } from './AdminWorkspace';
import { CustomerWorkspace } from './CustomerWorkspace';
import { ProviderWorkspace } from './ProviderWorkspace';

export const WorkspaceShell: React.FC<{ initialTab?: string }> = ({ initialTab }) => {
  const { firebaseUser, profile, loading, isAdmin, logout, switchAccountRole } = useAuth();
  const { unreadCount } = useMarketplace();

  const isSuspended = profile?.accountStatus === 'suspended';

  const defaultView: 'customer' | 'provider' | 'admin' =
    isAdmin && profile?.role === 'admin'
      ? 'admin'
      : profile?.role === 'provider_individual' || profile?.role === 'provider_business'
        ? 'provider'
        : 'customer';

  const [viewMode, setViewMode] = useState<'customer' | 'provider' | 'admin'>(defaultView);

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 text-sm text-[#A8B8C9]">
        Loading your Digital Pen Tech workspace...
      </div>
    );
  }

  if (!firebaseUser) {
    return <AuthView />;
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 space-y-6">
      {/* Account Suspended Alert Banner */}
      {isSuspended && <AccountSuspendedBanner />}

      {/* Workspace Top Switcher */}
      <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#00BFFF] font-medium">{profile?.email || firebaseUser.email}</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#061426] text-[#A8B8C9] border border-[#1B3A58]">
              {formatRoleLabel(profile?.role)}
            </span>
            {unreadCount > 0 && (
              <span className="text-[#20C997] font-semibold">· {unreadCount} unread notifications</span>
            )}
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-white mt-1">
            {viewMode === 'admin'
              ? 'Administration Control Panel'
              : viewMode === 'provider'
                ? 'Service Provider Workspace'
                : 'Customer Project Workspace'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#061426] rounded-lg border border-[#1B3A58]">
            <button
              type="button"
              onClick={async () => {
                setViewMode('customer');
                if (!isAdmin && profile?.role !== 'customer') await switchAccountRole('customer');
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                viewMode === 'customer' ? 'bg-[#102B48] text-[#00BFFF]' : 'text-[#A8B8C9]'
              }`}
            >
              Customer
            </button>
            <button
              type="button"
              onClick={async () => {
                setViewMode('provider');
                if (
                  !isAdmin &&
                  profile?.role !== 'provider_individual' &&
                  profile?.role !== 'provider_business'
                ) {
                  await switchAccountRole('provider_individual');
                }
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                viewMode === 'provider' ? 'bg-[#102B48] text-[#00BFFF]' : 'text-[#A8B8C9]'
              }`}
            >
              Provider
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setViewMode('admin')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  viewMode === 'admin' ? 'bg-[#102B48] text-[#00BFFF]' : 'text-[#A8B8C9]'
                }`}
              >
                Admin
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => void logout()}
            className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#A8B8C9] bg-[#0A1D32] border border-[#1B3A58] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {viewMode === 'admin' ? (
        <AccessControlGuard requiredRole="admin" actionName="access administrator tools">
          <AdminWorkspace />
        </AccessControlGuard>
      ) : viewMode === 'provider' ? (
        <AccessControlGuard requiredPermission="access_provider_workspace" actionName="manage provider services and quotations">
          <ProviderWorkspace initialTab={initialTab} />
        </AccessControlGuard>
      ) : (
        <CustomerWorkspace initialTab={initialTab} />
      )}
    </div>
  );
};
