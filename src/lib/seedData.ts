import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { ADMIN_EMAILS, db } from './firebase';
import { OFFICIAL_CONTACT } from './constants';
import {
  BRAND_IMAGES,
  buildOfficialPortfolios,
  buildOfficialProvider,
  buildOfficialServices,
  DEFAULT_PLATFORM_SETTINGS,
  OFFICIAL_CATEGORIES,
  WHY_PARTNER_PILLARS,
} from './officialCatalogue';

export {
  BRAND_IMAGES,
  buildOfficialPortfolios,
  buildOfficialProvider,
  buildOfficialServices,
  DEFAULT_PLATFORM_SETTINGS,
  OFFICIAL_CATEGORIES,
  OFFICIAL_CONTACT,
  WHY_PARTNER_PILLARS,
};

export function isOfficialAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return (ADMIN_EMAILS as readonly string[]).includes(email.toLowerCase());
}

const LEGACY_CATEGORY_NAMES = new Set([
  'Web & Mobile Development',
  'Business Automation & Databases',
  'Final-Year Project Mentoring & Technical Support',
  'UI/UX Design & Digital Consulting',
  'CBT & Examination Systems',
]);

/**
 * Idempotently seeds Digital Pen Tech's 9 official categories, flagship provider profile,
 * 9 official flagship services, portfolios, and public platform settings into Firestore when an admin signs in.
 * Preserves createdAt and providerUid when upgrading legacy 6-category entries or during manual Admin sync.
 */
export async function ensureOfficialSeeded(
  adminUid: string,
  adminEmail: string,
  forceSync = false
): Promise<void> {
  if (!isOfficialAdminEmail(adminEmail)) return;

  try {
    const settingsRef = doc(db, 'platformSettings', 'public');
    const settingsSnap = await getDoc(settingsRef);
    if (!settingsSnap.exists()) {
      await setDoc(settingsRef, {
        ...DEFAULT_PLATFORM_SETTINGS,
        updatedAt: serverTimestamp(),
      });
    }

    for (const cat of OFFICIAL_CATEGORIES) {
      const catRef = doc(db, 'categories', cat.id);
      const catSnap = await getDoc(catRef);
      if (!catSnap.exists()) {
        await setDoc(catRef, {
          ...cat,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const existing = catSnap.data();
        if (
          forceSync ||
          LEGACY_CATEGORY_NAMES.has(String(existing?.name || '')) ||
          existing?.imageUrl !== cat.imageUrl
        ) {
          await updateDoc(catRef, {
            name: cat.name,
            slug: cat.slug,
            description: cat.description,
            capabilities: cat.capabilities || [],
            imageUrl: cat.imageUrl || '',
            sortOrder: cat.sortOrder,
            isActive: cat.isActive,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    const providerRef = doc(db, 'providers', 'dpt-official');
    const providerSnap = await getDoc(providerRef);
    const officialProvider = buildOfficialProvider(adminUid);
    if (!providerSnap.exists()) {
      await setDoc(providerRef, {
        ...officialProvider,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (forceSync) {
      await updateDoc(providerRef, {
        tagline: officialProvider.tagline,
        bio: officialProvider.bio,
        skills: officialProvider.skills,
        startingPriceNgn: officialProvider.startingPriceNgn,
        updatedAt: serverTimestamp(),
      });
    }

const LEGACY_SERVICE_TITLES = new Set([
  'Production Business Web & PWA Engineering',
  'Database Architecture & Workflow Automation',
  'Final-Year Software Project Mentoring & Technical Coaching',
  'UI/UX Design Systems & Digital Product Consulting',
]);

    for (const svc of buildOfficialServices(adminUid)) {
      const svcRef = doc(db, 'services', svc.id);
      const svcSnap = await getDoc(svcRef);
      if (!svcSnap.exists()) {
        await setDoc(svcRef, {
          ...svc,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const existing = svcSnap.data();
        const isLegacyService =
          LEGACY_SERVICE_TITLES.has(String(existing?.title || '')) ||
          (svc.id === 'svc-dpt-fyp-mentoring' && existing?.pricingModel === 'hourly') ||
          existing?.imageUrl !== svc.imageUrl;
        if (forceSync || isLegacyService) {
          await updateDoc(svcRef, {
            categoryId: svc.categoryId,
            title: svc.title,
            slug: svc.slug,
            shortDescription: svc.shortDescription,
            detailedDescription: svc.detailedDescription,
            imageUrl: svc.imageUrl || '',
            pricingModel: svc.pricingModel,
            minPriceNgn: svc.minPriceNgn,
            maxPriceNgn: svc.maxPriceNgn ?? 0,
            deliveryDays: svc.deliveryDays,
            revisionPolicy: svc.revisionPolicy || '',
            features: svc.features || [],
            deliverables: svc.deliverables || [],
            requirements: svc.requirements || [],
            packages: svc.packages || [],
            isFeatured: svc.isFeatured,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    for (const pf of buildOfficialPortfolios(adminUid)) {
      const pfRef = doc(db, 'portfolios', pf.id);
      const pfSnap = await getDoc(pfRef);
      if (!pfSnap.exists()) {
        await setDoc(pfRef, {
          ...pf,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (err) {
    console.error('Official catalogue seeding skipped or failed:', err);
  }
}
