import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysIso,
  calculateCommission,
  formatNgn,
  generateSafeId,
  sanitizeExternalUrl,
  sanitizeSafeImageSrc,
  slugify,
} from '../src/lib/formatters.ts';
import { computeTransparentRankScore } from '../src/lib/ranking.ts';
import { buildPrintableInvoiceHtml, escapeHtml } from '../src/lib/invoiceGenerator.ts';
import {
  contactFormSchema,
  enquiryFormSchema,
  PaymentRecord,
  serviceFormSchema,
  ServiceListing,
  ServiceProvider,
} from '../src/types/marketplace.ts';
import { OFFICIAL_CONTACT } from '../src/lib/constants.ts';
import {
  buildOfficialPortfolios,
  buildOfficialServices,
  OFFICIAL_CATEGORIES,
  WHY_PARTNER_PILLARS,
} from '../src/lib/officialCatalogue.ts';
import { DIRTY_DOZEN_ASSERTIONS } from '../firestore.rules.test.ts';

test('calculateCommission computes exact integer-kobo math without drift', () => {
  const tenPercent = calculateCommission(250_000, 10);
  assert.equal(tenPercent.grossAmountNgn, 250_000);
  assert.equal(tenPercent.commissionNgn, 25_000);
  assert.equal(tenPercent.providerNetNgn, 225_000);
  assert.equal(tenPercent.commissionNgn + tenPercent.providerNetNgn, tenPercent.grossAmountNgn);

  const zeroPercent = calculateCommission(150_000, 0);
  assert.equal(zeroPercent.commissionNgn, 0);
  assert.equal(zeroPercent.providerNetNgn, 150_000);

  const oddAmount = calculateCommission(12_345, 7);
  assert.equal(oddAmount.commissionNgn + oddAmount.providerNetNgn, 12_345);

  const clampedHigh = calculateCommission(100_000, 95);
  assert.equal(clampedHigh.commissionPercent, 50);
  assert.equal(clampedHigh.commissionNgn, 50_000);
  assert.equal(clampedHigh.providerNetNgn, 50_000);

  const negativeInput = calculateCommission(-5000, -10);
  assert.equal(negativeInput.grossAmountNgn, 0);
  assert.equal(negativeInput.commissionPercent, 0);
});

test('formatNgn formats NGN amounts cleanly without decimals', () => {
  const out = formatNgn(350_000);
  assert.match(out, /350,000/);
  assert.equal(formatNgn(Number.NaN).includes('0'), true);
});

test('sanitizeExternalUrl blocks dangerous schemes and preserves safe URLs', () => {
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeExternalUrl('vbscript:msgbox(1)'), '');
  assert.equal(sanitizeExternalUrl('https://digitalpentech.example/app'), 'https://digitalpentech.example/app');
  assert.equal(sanitizeExternalUrl('/src/assets/images/hero.jpg'), '/src/assets/images/hero.jpg');
  assert.equal(sanitizeExternalUrl(''), '');

  assert.equal(
    sanitizeSafeImageSrc('data:image/jpeg;base64,/9j/4AAQSkZJRg=='),
    'data:image/jpeg;base64,/9j/4AAQSkZJRg=='
  );
  assert.equal(sanitizeSafeImageSrc('data:image/svg+xml;base64,PHN2Zz4='), '');
  assert.equal(sanitizeSafeImageSrc('javascript:alert(1)'), '');
});

test('slugify and generateSafeId produce URL-safe bounded identifiers', () => {
  assert.equal(slugify('Custom School & CBT Portal!'), 'custom-school-cbt-portal');
  const id = generateSafeId('proj');
  assert.match(id, /^proj_[a-zA-Z0-9]+$/);
  assert.ok(id.length <= 42);
});

test('addDaysIso advances ISO calendar dates reliably', () => {
  assert.equal(addDaysIso('2026-03-01', 14), '2026-03-15');
  assert.equal(addDaysIso('2026-03-25', 10), '2026-04-04');
});

test('enquiryFormSchema enforces budget bounds and required fields', () => {
  const valid = enquiryFormSchema.safeParse({
    title: 'Hospital ERP & Billing Portal',
    description: 'Build multi-branch electronic records and NGN invoicing system.',
    categoryId: 'cat_custom_software',
    budgetMinNgn: 400_000,
    budgetMaxNgn: 900_000,
    desiredCompletionDate: '2026-06-30',
    technicalRequirements: 'Role-based access and offline backup sync.',
    preferredContact: 'platform_message',
  });
  assert.equal(valid.success, true);

  const invertedBudget = enquiryFormSchema.safeParse({
    title: 'Hospital ERP',
    description: 'Build multi-branch records and invoicing.',
    categoryId: 'cat_custom_software',
    budgetMinNgn: 900_000,
    budgetMaxNgn: 300_000,
    preferredContact: 'email',
  });
  assert.equal(invertedBudget.success, false);
});

test('serviceFormSchema and contactFormSchema validate marketplace inputs', () => {
  const svcOk = serviceFormSchema.safeParse({
    title: 'School CBT Assessment Platform',
    categoryId: 'cat_cbt_testing',
    shortDescription: 'Timed exam engine with automatic grading and exports.',
    detailedDescription: 'Complete web-based CBT platform built for Nigerian schools and training institutes.',
    pricingModel: 'starting_from',
    minPriceNgn: 250_000,
    deliveryDays: 21,
  });
  assert.equal(svcOk.success, true);

  const contactBad = contactFormSchema.safeParse({
    name: 'A',
    email: 'not-an-email',
    subject: 'Hi',
    message: 'Short',
  });
  assert.equal(contactBad.success, false);
});

test('computeTransparentRankScore prioritizes verified flagship and reviewed listings', () => {
  const baseService: ServiceListing = {
    id: 's1',
    providerId: 'p1',
    providerUid: 'u1',
    providerName: 'Test Provider',
    categoryId: 'cat_web_mobile',
    title: 'Web Platform',
    slug: 'web-platform',
    shortDescription: 'Full-stack web development service.',
    detailedDescription: 'Detailed full-stack web development service description.',
    pricingModel: 'starting_from',
    minPriceNgn: 200_000,
    deliveryDays: 14,
    status: 'active',
    approvalStatus: 'approved',
    isFeatured: false,
  };

  const unverifiedProvider: ServiceProvider = {
    id: 'p1',
    ownerUid: 'u1',
    accountType: 'individual',
    displayName: 'New Dev',
    tagline: 'Web Developer',
    bio: 'Building web apps across Nigeria.',
    location: 'Abuja',
    primaryCategoryId: 'cat_web_mobile',
    availabilityStatus: 'limited',
    isVerified: false,
    isFeatured: false,
    isFlagship: false,
    avgRating: 0,
    reviewCount: 0,
    completedProjectsCount: 0,
  };

  const verifiedFlagship: ServiceProvider = {
    ...unverifiedProvider,
    id: 'p_official',
    accountType: 'official',
    displayName: 'Digital Pen Tech',
    availabilityStatus: 'available',
    isVerified: true,
    isFeatured: true,
    isFlagship: true,
    avgRating: 5,
    reviewCount: 12,
  };

  const lowScore = computeTransparentRankScore(baseService, unverifiedProvider);
  const highScore = computeTransparentRankScore(
    { ...baseService, isFeatured: true },
    verifiedFlagship
  );

  assert.equal(lowScore, 0);
  assert.ok(highScore > lowScore);
});

test('Dirty Dozen security rule matrix defines all 12 adversarial checks', () => {
  assert.equal(DIRTY_DOZEN_ASSERTIONS.length, 12);
  for (const item of DIRTY_DOZEN_ASSERTIONS) {
    assert.equal(item.expectedOutcome, 'PERMISSION_DENIED');
    assert.ok(item.enforcingGate.length > 0);
  }
});

test('buildPrintableInvoiceHtml escapes HTML injection and formats NGN receipt', () => {
  assert.equal(escapeHtml('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');

  const payment: PaymentRecord = {
    id: 'pay_test_1',
    invoiceNumber: 'INV-2026-0001',
    reference: 'DPT_REF_12345',
    projectId: 'proj_1',
    customerUid: 'cust_1',
    providerId: 'dpt-official',
    providerUid: 'admin_1',
    paymentType: 'deposit',
    gateway: 'bank_transfer_verified',
    grossAmountNgn: 175_000,
    commissionPercent: 10,
    commissionNgn: 17_500,
    providerNetNgn: 157_500,
    status: 'verified',
    createdAt: '2026-11-27T08:00:00Z',
  };

  const html = buildPrintableInvoiceHtml(payment, {
    projectTitle: 'School Portal <img src=x onerror=alert(1)>',
    customerName: 'Amina & Co',
  });

  assert.match(html, /INV-2026-0001/);
  assert.match(html, /175,000/);
  assert.match(html, /Digital Pen Tech/);
  assert.equal(html.includes('<img src=x onerror=alert(1)>'), false);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html, /Amina &amp; Co/);
});

test('Official contact WhatsApp matches banner and all 9 solutions obey Firestore schema limits', () => {
  assert.equal(OFFICIAL_CONTACT.whatsappDisplay, '08069256356');
  assert.equal(OFFICIAL_CONTACT.whatsappHref, 'https://wa.me/2348069256356');
  assert.equal(OFFICIAL_CONTACT.email, 'digitalpentech@gmail.com');
  assert.equal(WHY_PARTNER_PILLARS.length, 5);

  assert.equal(OFFICIAL_CATEGORIES.length, 9);
  const categoryIds = new Set<string>();
  for (const cat of OFFICIAL_CATEGORIES) {
    assert.ok(!categoryIds.has(cat.id), `Duplicate category id: ${cat.id}`);
    categoryIds.add(cat.id);
    assert.ok(cat.name.length >= 2 && cat.name.length <= 100);
    assert.ok(cat.slug.length >= 2 && cat.slug.length <= 120);
    assert.ok(cat.description.length >= 10 && cat.description.length <= 600);
    assert.ok((cat.capabilities?.length || 0) <= 10);
  }
  const uniqueCategoryImages = new Set(OFFICIAL_CATEGORIES.map((c) => c.imageUrl));
  assert.equal(uniqueCategoryImages.size, 9);

  const services = buildOfficialServices('admin-uid');
  assert.equal(services.length, 9);
  const coveredCategories = new Set(services.map((s) => s.categoryId));
  assert.equal(coveredCategories.size, 9);
  const uniqueServiceImages = new Set(services.map((s) => s.imageUrl));
  assert.equal(uniqueServiceImages.size, 9);

  for (const svc of services) {
    assert.ok(categoryIds.has(svc.categoryId));
    assert.ok(svc.title.length >= 4 && svc.title.length <= 140);
    assert.ok(svc.slug.length >= 3 && svc.slug.length <= 160);
    assert.ok(svc.shortDescription.length >= 10 && svc.shortDescription.length <= 300);
    assert.ok(svc.detailedDescription.length >= 20 && svc.detailedDescription.length <= 4000);
    assert.ok((svc.features?.length || 0) <= 12);
    assert.ok((svc.deliverables?.length || 0) <= 12);
    assert.ok((svc.requirements?.length || 0) <= 10);
    assert.ok((svc.packages?.length || 0) <= 3);
    assert.equal(svc.status, 'active');
    assert.equal(svc.approvalStatus, 'approved');
  }

  const portfolios = buildOfficialPortfolios('admin-uid');
  assert.equal(portfolios.length, 9);
  const portfolioCategories = new Set(portfolios.map((p) => p.categoryId));
  assert.equal(portfolioCategories.size, 9);
  for (const pf of portfolios) {
    assert.ok(categoryIds.has(pf.categoryId));
    assert.ok(pf.title.length >= 3 && pf.title.length <= 140);
    assert.ok(pf.description.length >= 10 && pf.description.length <= 2000);
    assert.ok((pf.technologies?.length || 0) <= 12);
    assert.ok((pf.achievements?.length || 0) <= 1000);
  }
});

test('RBAC Access Control enforces authentication, email verification, suspension, and role boundaries', async () => {
  const { checkPermission, formatRoleLabel } = await import('../src/lib/accessControl.ts');

  // 1. Unauthenticated checks
  assert.equal(checkPermission(null, 'book_service').reason, 'UNAUTHENTICATED');
  assert.equal(checkPermission(undefined, 'access_admin_workspace').reason, 'UNAUTHENTICATED');
  assert.equal(checkPermission({ uid: '' }, 'publish_service').allowed, false);

  // 2. Suspended account check (suspension blocks everything, even for admins)
  const suspendedUser = {
    uid: 'u_susp',
    email: 'muhammadibrahimvws@gmail.com',
    emailVerified: true,
    role: 'admin' as const,
    accountStatus: 'suspended' as const,
  };
  const suspendedCheck = checkPermission(suspendedUser, 'access_admin_workspace');
  assert.equal(suspendedCheck.allowed, false);
  assert.equal(suspendedCheck.reason, 'ACCOUNT_SUSPENDED');
  assert.equal(checkPermission(suspendedUser, 'submit_enquiry').allowed, false);

  // 3. Unverified email write block
  const unverifiedProvider = {
    uid: 'u_prov_unverified',
    email: 'dev@example.com',
    emailVerified: false,
    role: 'provider_individual' as const,
    accountStatus: 'active' as const,
  };
  assert.equal(checkPermission(unverifiedProvider, 'publish_service').reason, 'UNVERIFIED_EMAIL');
  assert.equal(checkPermission(unverifiedProvider, 'initiate_escrow').reason, 'UNVERIFIED_EMAIL');

  // 4. Role Authorization Matrix
  const customer = {
    uid: 'u_cust',
    email: 'customer@example.com',
    emailVerified: true,
    role: 'customer' as const,
    accountStatus: 'active' as const,
  };
  // Customer can perform customer actions
  assert.equal(checkPermission(customer, 'access_customer_workspace').allowed, true);
  assert.equal(checkPermission(customer, 'submit_enquiry').allowed, true);
  assert.equal(checkPermission(customer, 'send_message').allowed, true);
  // Customer cannot perform provider or admin actions
  assert.equal(checkPermission(customer, 'publish_service').reason, 'ROLE_UNAUTHORIZED');
  assert.equal(checkPermission(customer, 'access_admin_workspace').reason, 'ROLE_UNAUTHORIZED');
  assert.equal(checkPermission(customer, 'moderate_services').reason, 'ROLE_UNAUTHORIZED');

  const provider = {
    uid: 'u_prov',
    email: 'agency@example.com',
    emailVerified: true,
    role: 'provider_business' as const,
    accountStatus: 'active' as const,
  };
  // Provider can perform provider and customer actions
  assert.equal(checkPermission(provider, 'access_provider_workspace').allowed, true);
  assert.equal(checkPermission(provider, 'publish_service').allowed, true);
  assert.equal(checkPermission(provider, 'request_payout').allowed, true);
  assert.equal(checkPermission(provider, 'submit_enquiry').allowed, true);
  // Provider cannot perform admin actions
  assert.equal(checkPermission(provider, 'access_admin_workspace').reason, 'ROLE_UNAUTHORIZED');

  const admin = {
    uid: 'u_admin',
    email: 'muhammadibrahimvws@gmail.com',
    emailVerified: true,
    role: 'admin' as const,
    accountStatus: 'active' as const,
  };
  // Admin can perform all actions
  assert.equal(checkPermission(admin, 'access_admin_workspace').allowed, true);
  assert.equal(checkPermission(admin, 'moderate_services').allowed, true);
  assert.equal(checkPermission(admin, 'audit_verifications').allowed, true);
  assert.equal(checkPermission(admin, 'publish_service').allowed, true);
  assert.equal(checkPermission(admin, 'access_customer_workspace').allowed, true);

  // Label formatting
  assert.equal(formatRoleLabel('admin'), 'Administrator');
  assert.equal(formatRoleLabel('provider_business'), 'Agency / Business Provider');
  assert.equal(formatRoleLabel('provider_individual'), 'Freelance Engineer');
  assert.equal(formatRoleLabel('customer'), 'Customer');
});

