/**
 * Access Control & Role-Based Authorization Engine (RBAC)
 * Digital Pen Tech Engineering Studio & Marketplace
 */

import { isOfficialAdminEmail } from './seedData';
import { UserProfile, UserRole } from '../types/marketplace';

export type PermissionAction =
  | 'access_admin_workspace'
  | 'access_provider_workspace'
  | 'access_customer_workspace'
  | 'publish_service'
  | 'submit_quotation'
  | 'request_payout'
  | 'manage_availability'
  | 'submit_verification'
  | 'book_service'
  | 'submit_enquiry'
  | 'initiate_escrow'
  | 'send_message'
  | 'submit_review'
  | 'moderate_services'
  | 'audit_verifications'
  | 'reconcile_payments';

export type AccessDenialReason =
  | 'UNAUTHENTICATED'
  | 'UNVERIFIED_EMAIL'
  | 'ACCOUNT_SUSPENDED'
  | 'ROLE_UNAUTHORIZED';

export interface PermissionCheckResult {
  allowed: boolean;
  reason?: AccessDenialReason;
  message?: string;
}

export interface AuthPrincipal {
  uid?: string;
  email?: string | null;
  emailVerified?: boolean;
  role?: UserRole;
  accountStatus?: 'active' | 'suspended';
}

/**
 * Pure evaluation of access permissions for any actor and action.
 */
export function checkPermission(
  user: AuthPrincipal | null | undefined,
  action: PermissionAction
): PermissionCheckResult {
  // 1. Authentication check
  if (!user || !user.uid) {
    return {
      allowed: false,
      reason: 'UNAUTHENTICATED',
      message: 'You must sign in with your verified account to access this feature.',
    };
  }

  // 2. Account Status check (Suspension overrides all privileges)
  if (user.accountStatus === 'suspended') {
    return {
      allowed: false,
      reason: 'ACCOUNT_SUSPENDED',
      message:
        'Your account has been suspended from performing marketplace actions. Contact digitalpentech@gmail.com for review.',
    };
  }

  const isAdmin =
    user.role === 'admin' ||
    (Boolean(user.email) && isOfficialAdminEmail(user.email!));

  const isProvider =
    user.role === 'provider_individual' ||
    user.role === 'provider_business' ||
    isAdmin;

  // 3. Email verification required for write/sensitive operations
  const requiresVerifiedEmail: PermissionAction[] = [
    'publish_service',
    'submit_quotation',
    'request_payout',
    'submit_verification',
    'initiate_escrow',
    'submit_review',
  ];

  if (requiresVerifiedEmail.includes(action) && user.emailVerified === false) {
    return {
      allowed: false,
      reason: 'UNVERIFIED_EMAIL',
      message: 'Your Google email must be verified to complete this action.',
    };
  }

  // 4. Role Authorization Matrix
  switch (action) {
    case 'access_admin_workspace':
    case 'moderate_services':
    case 'audit_verifications':
    case 'reconcile_payments':
      if (!isAdmin) {
        return {
          allowed: false,
          reason: 'ROLE_UNAUTHORIZED',
          message: 'Access restricted to authorized Digital Pen Tech administrators.',
        };
      }
      return { allowed: true };

    case 'access_provider_workspace':
    case 'publish_service':
    case 'submit_quotation':
    case 'request_payout':
    case 'manage_availability':
    case 'submit_verification':
      if (!isProvider) {
        return {
          allowed: false,
          reason: 'ROLE_UNAUTHORIZED',
          message: 'You must register or switch to a Service Provider or Agency account to access these capabilities.',
        };
      }
      return { allowed: true };

    case 'access_customer_workspace':
    case 'book_service':
    case 'submit_enquiry':
    case 'initiate_escrow':
    case 'send_message':
    case 'submit_review':
      // Any authenticated, non-suspended user has customer capabilities
      return { allowed: true };

    default:
      return { allowed: false, reason: 'ROLE_UNAUTHORIZED', message: 'Action not authorized.' };
  }
}

/**
 * Format human-readable role badge labels.
 */
export function formatRoleLabel(role?: UserRole): string {
  switch (role) {
    case 'admin':
      return 'Administrator';
    case 'provider_business':
      return 'Agency / Business Provider';
    case 'provider_individual':
      return 'Freelance Engineer';
    case 'customer':
      return 'Customer';
    default:
      return 'Guest User';
  }
}
