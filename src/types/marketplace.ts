import { z } from 'zod';

export type UserRole = 'customer' | 'provider_individual' | 'provider_business' | 'admin';
export type AccountStatus = 'active' | 'suspended';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  phone?: string;
  location?: string;
  accountStatus: AccountStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ServiceCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  capabilities?: string[];
  imageUrl?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ProviderAccountType = 'individual' | 'business' | 'official';
export type AvailabilityStatus = 'available' | 'limited' | 'booked';

export interface ServiceProvider {
  id: string;
  ownerUid: string;
  accountType: ProviderAccountType;
  displayName: string;
  tagline: string;
  bio: string;
  logoUrl?: string;
  websiteUrl?: string;
  location: string;
  primaryCategoryId: string;
  skills?: string[];
  experienceYears?: number;
  hourlyRateNgn?: number;
  startingPriceNgn?: number;
  availabilityStatus: AvailabilityStatus;
  isVerified: boolean;
  isFeatured: boolean;
  isFlagship: boolean;
  avgRating: number;
  reviewCount: number;
  completedProjectsCount: number;
  businessRegRef?: string;
  teamSize?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProviderVerification {
  id: string;
  providerId: string;
  providerUid: string;
  legalName: string;
  registrationType: 'individual_nin' | 'cac_business_name' | 'cac_limited';
  registrationNumber: string;
  portfolioProofUrl?: string;
  notes?: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProviderAvailabilitySlot {
  id: string;
  providerId: string;
  providerUid: string;
  date: string; // YYYY-MM-DD
  status: 'available' | 'blocked' | 'booked';
  note?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type PricingModel = 'fixed' | 'starting_from' | 'hourly' | 'custom_quotation' | 'package';
export type ServiceStatus = 'active' | 'paused' | 'archived';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface ServicePackage {
  tier: 'Basic' | 'Standard' | 'Premium';
  priceNgn: number;
  deliveryDays: number;
  revisions: number;
  deliverables: string[];
  features: string[];
}

export interface ServiceListing {
  id: string;
  providerId: string;
  providerUid: string;
  providerName: string;
  categoryId: string;
  title: string;
  slug: string;
  shortDescription: string;
  detailedDescription: string;
  imageUrl?: string;
  pricingModel: PricingModel;
  minPriceNgn: number;
  maxPriceNgn?: number;
  deliveryDays: number;
  revisionPolicy?: string;
  features?: string[];
  deliverables?: string[];
  requirements?: string[];
  packages?: ServicePackage[];
  status: ServiceStatus;
  approvalStatus: ApprovalStatus;
  isFeatured: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProviderPortfolio {
  id: string;
  providerId: string;
  providerUid: string;
  title: string;
  description: string;
  clientType?: string;
  categoryId: string;
  technologies?: string[];
  previewImages?: string[];
  projectUrl?: string;
  completionDate?: string;
  achievements?: string;
  isFeatured: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FavoriteProvider {
  id: string;
  customerUid: string;
  providerId: string;
  createdAt?: unknown;
}

export interface ServiceEnquiry {
  id: string;
  customerUid: string;
  customerName: string;
  providerId: string;
  providerUid: string;
  providerName: string;
  serviceId?: string;
  categoryId: string;
  title: string;
  description: string;
  budgetMinNgn: number;
  budgetMaxNgn: number;
  desiredCompletionDate?: string;
  technicalRequirements?: string;
  preferredContact: 'platform_message' | 'email' | 'whatsapp';
  status: 'enquiry_submitted' | 'quotation_pending' | 'quotation_submitted' | 'negotiation' | 'closed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface QuotationLineItem {
  label: string;
  amountNgn: number;
}

export interface ServiceQuotation {
  id: string;
  reference: string;
  enquiryId: string;
  customerUid: string;
  providerId: string;
  providerUid: string;
  providerName: string;
  scope: string;
  deliverables?: string[];
  lineItems?: QuotationLineItem[];
  totalAmountNgn: number;
  deliveryDays: number;
  revisionTerms?: string;
  validUntil?: string;
  terms?: string;
  status: 'quotation_submitted' | 'changes_requested' | 'accepted' | 'rejected';
  customerNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ProjectStatus =
  | 'awaiting_payment'
  | 'confirmed'
  | 'in_progress'
  | 'submitted_for_review'
  | 'revision_requested'
  | 'completed'
  | 'cancelled'
  | 'disputed'
  | 'refunded';

export interface ProjectMilestone {
  id: string;
  title: string;
  dueDate: string;
  amountNgn: number;
  status: 'pending' | 'submitted' | 'approved';
}

export interface ProjectRecord {
  id: string;
  title: string;
  customerUid: string;
  customerName: string;
  providerId: string;
  providerUid: string;
  providerName: string;
  serviceId?: string;
  quotationId?: string;
  scheduledStartDate: string;
  targetDeliveryDate: string;
  totalAmountNgn: number;
  paidAmountNgn: number;
  paymentStatus: 'unpaid' | 'deposit_paid' | 'paid_in_full' | 'refunded';
  status: ProjectStatus;
  progressPercent: number;
  milestones?: ProjectMilestone[];
  deliverableNotes?: string;
  deliverableUrl?: string;
  customerFeedback?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ConversationThread {
  id: string;
  customerUid: string;
  customerName: string;
  providerId: string;
  providerUid: string;
  providerName: string;
  projectId?: string;
  subject: string;
  lastMessageText?: string;
  lastMessageAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  senderUid: string;
  senderName: string;
  body: string;
  attachmentUrl?: string;
  createdAt?: unknown;
}

export interface VerifiedReview {
  id: string;
  projectId: string;
  providerId: string;
  serviceId?: string;
  customerUid: string;
  customerName: string;
  overallRating: number;
  qualityRating: number;
  communicationRating: number;
  deliveryRating: number;
  professionalismRating: number;
  comment: string;
  moderationStatus: 'published' | 'flagged' | 'removed';
  createdAt?: unknown;
}

export interface PaymentRecord {
  id: string;
  invoiceNumber: string;
  reference: string;
  projectId: string;
  customerUid: string;
  providerId: string;
  providerUid: string;
  paymentType: 'deposit' | 'milestone' | 'balance' | 'full';
  gateway: 'paystack' | 'bank_transfer_verified';
  grossAmountNgn: number;
  commissionPercent: number;
  commissionNgn: number;
  providerNetNgn: number;
  status: 'pending' | 'verified' | 'refunded' | 'failed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PayoutRecord {
  id: string;
  providerId: string;
  providerUid: string;
  amountNgn: number;
  bankName: string;
  accountName: string;
  accountNumberLast4: string;
  status: 'requested' | 'processing' | 'paid' | 'rejected';
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DisputeRecord {
  id: string;
  projectId?: string;
  customerUid?: string;
  providerUid?: string;
  reporterUid: string;
  reason: string;
  details: string;
  status: 'open' | 'under_review' | 'resolved' | 'dismissed';
  resolutionNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppNotification {
  id: string;
  recipientUid: string;
  title: string;
  body: string;
  eventType: string;
  linkTarget?: string;
  isRead: boolean;
  createdAt?: unknown;
}

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt?: unknown;
}

export interface PlatformSettings {
  id: string;
  commissionPercent: number;
  announcementBanner?: string;
  marketplaceOpen: boolean;
  updatedAt?: unknown;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'reviewed' | 'resolved';
  createdAt?: unknown;
}

// Zod Input Validation Schemas (synchronized with firestore.rules limits)
export const enquiryFormSchema = z.object({
  title: z.string().trim().min(4, 'Project title must be at least 4 characters').max(160),
  description: z.string().trim().min(10, 'Describe your project scope (min 10 chars)').max(3000),
  categoryId: z.string().min(1),
  budgetMinNgn: z.number().int().min(1000).max(500_000_000),
  budgetMaxNgn: z.number().int().min(1000).max(500_000_000),
  desiredCompletionDate: z.string().max(20).optional(),
  technicalRequirements: z.string().trim().max(2000).optional(),
  preferredContact: z.enum(['platform_message', 'email', 'whatsapp']),
}).refine((v) => v.budgetMaxNgn >= v.budgetMinNgn, {
  message: 'Maximum budget must be greater than or equal to minimum budget',
  path: ['budgetMaxNgn'],
});

export const serviceFormSchema = z.object({
  title: z.string().trim().min(4).max(140),
  categoryId: z.string().min(1),
  shortDescription: z.string().trim().min(10).max(300),
  detailedDescription: z.string().trim().min(20).max(4000),
  pricingModel: z.enum(['fixed', 'starting_from', 'hourly', 'custom_quotation', 'package']),
  minPriceNgn: z.number().int().min(1000).max(500_000_000),
  maxPriceNgn: z.number().int().min(0).max(500_000_000).optional(),
  deliveryDays: z.number().int().min(1).max(365),
  revisionPolicy: z.string().trim().max(300).optional(),
});

export const contactFormSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(2000),
});
