import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  AppNotification,
  AuditLogEntry,
  ChatMessage,
  ContactMessage,
  ConversationThread,
  DisputeRecord,
  FavoriteProvider,
  PaymentRecord,
  PayoutRecord,
  PlatformSettings,
  ProjectRecord,
  ProviderAvailabilitySlot,
  ProviderPortfolio,
  ProviderVerification,
  ServiceCategory,
  ServiceEnquiry,
  ServiceListing,
  ServiceProvider,
  ServiceQuotation,
  UserProfile,
  VerifiedReview,
} from '../types/marketplace';
import { addDaysIso, calculateCommission, generateSafeId, todayIsoLagos } from './formatters';
import { computeTransparentRankScore } from './ranking';
import { dispatchTransactionalAlert } from './alerts';

export { computeTransparentRankScore };

// -----------------------------------------------------------------------------
// Real-time Public Subscriptions
// -----------------------------------------------------------------------------

export function subscribeCategories(cb: (rows: ServiceCategory[]) => void): Unsubscribe {
  const q = query(collection(db, 'categories'), orderBy('sortOrder', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => ({ ...(d.data() as ServiceCategory), id: d.id })));
    },
    (err) => {
      // Categories may not be seeded yet or offline; fail gracefully without crashing guest view
      console.warn('Categories listener warning:', err.message);
    }
  );
}

export function subscribeProviders(cb: (rows: ServiceProvider[]) => void): Unsubscribe {
  return onSnapshot(
    collection(db, 'providers'),
    (snap) => {
      cb(snap.docs.map((d) => ({ ...(d.data() as ServiceProvider), id: d.id })));
    },
    (err) => {
      console.warn('Providers listener warning:', err.message);
    }
  );
}

export function subscribeApprovedServices(cb: (rows: ServiceListing[]) => void): Unsubscribe {
  const q = query(
    collection(db, 'services'),
    where('approvalStatus', '==', 'approved'),
    where('status', '==', 'active')
  );
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => ({ ...(d.data() as ServiceListing), id: d.id })));
    },
    (err) => {
      console.warn('Approved services listener warning:', err.message);
    }
  );
}

export function subscribePublishedReviews(cb: (rows: VerifiedReview[]) => void): Unsubscribe {
  const q = query(collection(db, 'reviews'), where('moderationStatus', '==', 'published'));
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => ({ ...(d.data() as VerifiedReview), id: d.id })));
    },
    (err) => {
      console.warn('Reviews listener warning:', err.message);
    }
  );
}

export function subscribePortfolios(cb: (rows: ProviderPortfolio[]) => void): Unsubscribe {
  return onSnapshot(
    collection(db, 'portfolios'),
    (snap) => {
      cb(snap.docs.map((d) => ({ ...(d.data() as ProviderPortfolio), id: d.id })));
    },
    (err) => {
      console.warn('Portfolios listener warning:', err.message);
    }
  );
}

export function subscribePlatformSettings(cb: (settings: PlatformSettings | null) => void): Unsubscribe {
  return onSnapshot(
    doc(db, 'platformSettings', 'public'),
    (snap) => {
      cb(snap.exists() ? (snap.data() as PlatformSettings) : null);
    },
    (err) => {
      console.warn('Platform settings listener warning:', err.message);
    }
  );
}

// -----------------------------------------------------------------------------
// Authenticated User-Scoped Subscriptions
// -----------------------------------------------------------------------------

export function subscribeUserNotifications(
  uid: string,
  cb: (rows: AppNotification[]) => void
): Unsubscribe {
  const q = query(collection(db, 'notifications'), where('recipientUid', '==', uid));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as AppNotification), id: d.id }))),
    (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
  );
}

export function subscribeUserFavorites(
  uid: string,
  cb: (rows: FavoriteProvider[]) => void
): Unsubscribe {
  const q = query(collection(db, 'favorites'), where('customerUid', '==', uid));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as FavoriteProvider), id: d.id }))),
    (err) => handleFirestoreError(err, OperationType.LIST, 'favorites')
  );
}

export function subscribeEnquiriesForUser(
  uid: string,
  roleField: 'customerUid' | 'providerUid',
  cb: (rows: ServiceEnquiry[]) => void
): Unsubscribe {
  const q = query(collection(db, 'enquiries'), where(roleField, '==', uid));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as ServiceEnquiry), id: d.id }))),
    (err) => handleFirestoreError(err, OperationType.LIST, 'enquiries')
  );
}

export function subscribeQuotationsForUser(
  uid: string,
  roleField: 'customerUid' | 'providerUid',
  cb: (rows: ServiceQuotation[]) => void
): Unsubscribe {
  const q = query(collection(db, 'quotations'), where(roleField, '==', uid));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as ServiceQuotation), id: d.id }))),
    (err) => handleFirestoreError(err, OperationType.LIST, 'quotations')
  );
}

export function subscribeProjectsForUser(
  uid: string,
  roleField: 'customerUid' | 'providerUid',
  cb: (rows: ProjectRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'projects'), where(roleField, '==', uid));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as ProjectRecord), id: d.id }))),
    (err) => handleFirestoreError(err, OperationType.LIST, 'projects')
  );
}

export function subscribeConversationsForUser(
  uid: string,
  roleField: 'customerUid' | 'providerUid',
  cb: (rows: ConversationThread[]) => void
): Unsubscribe {
  const q = query(collection(db, 'conversations'), where(roleField, '==', uid));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as ConversationThread), id: d.id }))),
    (err) => handleFirestoreError(err, OperationType.LIST, 'conversations')
  );
}

export function subscribeConversationMessages(
  conversationId: string,
  cb: (rows: ChatMessage[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'conversations', conversationId, 'messages'),
    orderBy('createdAt', 'asc')
  );
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as ChatMessage), id: d.id }))),
    (err) => handleFirestoreError(err, OperationType.LIST, `conversations/${conversationId}/messages`)
  );
}

export function subscribePaymentsForUser(
  uid: string,
  roleField: 'customerUid' | 'providerUid',
  cb: (rows: PaymentRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'payments'), where(roleField, '==', uid));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as PaymentRecord), id: d.id }))),
    (err) => handleFirestoreError(err, OperationType.LIST, 'payments')
  );
}

export function subscribeProviderServices(
  providerUid: string,
  cb: (rows: ServiceListing[]) => void
): Unsubscribe {
  const q = query(collection(db, 'services'), where('providerUid', '==', providerUid));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as ServiceListing), id: d.id }))),
    (err) => handleFirestoreError(err, OperationType.LIST, 'services')
  );
}

export function subscribeProviderAvailability(
  providerId: string,
  cb: (rows: ProviderAvailabilitySlot[]) => void
): Unsubscribe {
  const q = query(collection(db, 'providerAvailability'), where('providerId', '==', providerId));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as ProviderAvailabilitySlot), id: d.id }))),
    (err) => console.warn('Availability listener warning:', err.message)
  );
}

export function subscribeProviderPayouts(
  providerUid: string,
  cb: (rows: PayoutRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'payouts'), where('providerUid', '==', providerUid));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as PayoutRecord), id: d.id }))),
    (err) => handleFirestoreError(err, OperationType.LIST, 'payouts')
  );
}

export function subscribeProviderVerificationsForUser(
  uid: string,
  cb: (rows: ProviderVerification[]) => void
): Unsubscribe {
  const q = query(collection(db, 'providerVerifications'), where('providerUid', '==', uid));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as ProviderVerification), id: d.id }))),
    (err) => handleFirestoreError(err, OperationType.LIST, 'providerVerifications')
  );
}

// -----------------------------------------------------------------------------
// Mutations & Transactional Workflows
// -----------------------------------------------------------------------------

export async function createNotification(input: {
  recipientUid: string;
  title: string;
  body: string;
  eventType: string;
  linkTarget?: string;
}): Promise<void> {
  const id = generateSafeId('notif');
  try {
    await setDoc(doc(db, 'notifications', id), {
      id,
      recipientUid: input.recipientUid,
      title: input.title.slice(0, 140),
      body: input.body.slice(0, 500),
      eventType: input.eventType.slice(0, 60),
      linkTarget: input.linkTarget || '',
      isRead: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `notifications/${id}`);
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', id), { isRead: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `notifications/${id}`);
  }
}

export async function toggleFavoriteProvider(
  customerUid: string,
  providerId: string,
  currentlySaved: boolean
): Promise<void> {
  const id = `${customerUid}_${providerId}`;
  try {
    if (currentlySaved) {
      await deleteDoc(doc(db, 'favorites', id));
    } else {
      await setDoc(doc(db, 'favorites', id), {
        id,
        customerUid,
        providerId,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `favorites/${id}`);
  }
}

export async function submitContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<string> {
  const id = generateSafeId('contact');
  try {
    await setDoc(doc(db, 'contactMessages', id), {
      id,
      name: input.name.trim(),
      email: input.email.trim(),
      subject: input.subject.trim(),
      message: input.message.trim(),
      status: 'new',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `contactMessages/${id}`);
  }
}

export async function upsertProviderProfile(
  providerId: string,
  data: Omit<ServiceProvider, 'createdAt' | 'updatedAt'>,
  _isNew?: boolean
): Promise<void> {
  const safeDisplayName = data.displayName.trim().slice(0, 120);
  const safeTagline = data.tagline.trim().slice(0, 180);
  const safeBio = data.bio.trim().slice(0, 2000);
  const safeLocation = data.location.trim().slice(0, 100);
  const safeLogoUrl = (data.logoUrl || '').trim().slice(0, 500);
  const safeWebsiteUrl = (data.websiteUrl || '').trim().slice(0, 300);
  const safeBusinessRegRef = (data.businessRegRef || '').trim().slice(0, 100);
  const safePrimaryCategoryId = /^[a-zA-Z0-9_-]{1,128}$/.test(data.primaryCategoryId || '')
    ? data.primaryCategoryId
    : 'cat-web-mobile';
  const safeSkills = (data.skills || [])
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 15);
  const safeExperienceYears = Number.isFinite(data.experienceYears)
    ? Math.min(80, Math.max(0, Number(data.experienceYears)))
    : 0;
  const safeHourlyRateNgn = Number.isFinite(data.hourlyRateNgn)
    ? Math.max(0, Number(data.hourlyRateNgn))
    : 0;
  const safeStartingPriceNgn = Number.isFinite(data.startingPriceNgn)
    ? Math.max(0, Number(data.startingPriceNgn))
    : 0;
  const safeTeamSize = Number.isFinite(data.teamSize)
    ? Math.min(1000, Math.max(1, Math.round(Number(data.teamSize))))
    : 1;

  try {
    const providerRef = doc(db, 'providers', providerId);
    const existingSnap = await getDoc(providerRef);

    if (!existingSnap.exists()) {
      await setDoc(providerRef, {
        ...data,
        id: providerId,
        displayName: safeDisplayName,
        tagline: safeTagline,
        bio: safeBio,
        logoUrl: safeLogoUrl,
        websiteUrl: safeWebsiteUrl,
        location: safeLocation,
        primaryCategoryId: safePrimaryCategoryId,
        skills: safeSkills,
        experienceYears: safeExperienceYears,
        hourlyRateNgn: safeHourlyRateNgn,
        startingPriceNgn: safeStartingPriceNgn,
        businessRegRef: safeBusinessRegRef,
        teamSize: safeTeamSize,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(providerRef, {
        accountType: data.accountType,
        displayName: safeDisplayName,
        tagline: safeTagline,
        bio: safeBio,
        logoUrl: safeLogoUrl,
        websiteUrl: safeWebsiteUrl,
        location: safeLocation,
        primaryCategoryId: safePrimaryCategoryId,
        skills: safeSkills,
        experienceYears: safeExperienceYears,
        hourlyRateNgn: safeHourlyRateNgn,
        startingPriceNgn: safeStartingPriceNgn,
        availabilityStatus: data.availabilityStatus,
        businessRegRef: safeBusinessRegRef,
        teamSize: safeTeamSize,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `providers/${providerId}`);
  }
}

export async function submitProviderVerification(
  input: Omit<ProviderVerification, 'id' | 'status' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = generateSafeId('verif');
  try {
    await setDoc(doc(db, 'providerVerifications', id), {
      ...input,
      id,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `providerVerifications/${id}`);
  }
}

export async function upsertServiceListing(
  data: Omit<ServiceListing, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  try {
    if (isNew) {
      await setDoc(doc(db, 'services', data.id), {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'services', data.id), {
        categoryId: data.categoryId,
        title: data.title,
        slug: data.slug,
        shortDescription: data.shortDescription,
        detailedDescription: data.detailedDescription,
        imageUrl: data.imageUrl || '',
        pricingModel: data.pricingModel,
        minPriceNgn: data.minPriceNgn,
        maxPriceNgn: data.maxPriceNgn ?? data.minPriceNgn,
        deliveryDays: data.deliveryDays,
        revisionPolicy: data.revisionPolicy || '',
        features: data.features || [],
        deliverables: data.deliverables || [],
        requirements: data.requirements || [],
        packages: data.packages || [],
        status: data.status,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `services/${data.id}`);
  }
}

export async function savePortfolioItem(
  data: Omit<ProviderPortfolio, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  try {
    if (isNew) {
      await setDoc(doc(db, 'portfolios', data.id), {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'portfolios', data.id), {
        title: data.title,
        description: data.description,
        clientType: data.clientType || '',
        categoryId: data.categoryId,
        technologies: data.technologies || [],
        previewImages: data.previewImages || [],
        projectUrl: data.projectUrl || '',
        completionDate: data.completionDate || '',
        achievements: data.achievements || '',
        isFeatured: data.isFeatured,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `portfolios/${data.id}`);
  }
}

export async function deletePortfolioItem(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'portfolios', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `portfolios/${id}`);
  }
}

export async function setAvailabilitySlot(
  slot: Omit<ProviderAvailabilitySlot, 'id' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const id = `${slot.providerId}_${slot.date}`;
  try {
    const ref = doc(db, 'providerAvailability', id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        status: slot.status,
        note: slot.note || '',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...slot,
        id,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `providerAvailability/${id}`);
  }
}

export async function submitEnquiry(
  input: Omit<ServiceEnquiry, 'id' | 'status' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = generateSafeId('enq');
  try {
    await setDoc(doc(db, 'enquiries', id), {
      ...input,
      id,
      status: 'enquiry_submitted',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      recipientUid: input.providerUid,
      title: 'New Project Enquiry',
      body: `${input.customerName} submitted "${input.title}"`,
      eventType: 'enquiry_submitted',
      linkTarget: 'enquiries',
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `enquiries/${id}`);
  }
}

export async function submitQuotation(
  input: Omit<ServiceQuotation, 'id' | 'reference' | 'status' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = generateSafeId('quote');
  const reference = `DPT-Q-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'quotations', id), {
      ...input,
      id,
      reference,
      status: 'quotation_submitted',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'enquiries', input.enquiryId), {
      status: 'quotation_submitted',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    await createNotification({
      recipientUid: input.customerUid,
      title: 'New Quotation Received',
      body: `${input.providerName} sent quotation ${reference}`,
      eventType: 'quotation_submitted',
      linkTarget: 'quotations',
    });

    void dispatchTransactionalAlert({
      recipientName: 'Customer',
      alertType: 'quotation_received',
      title: `Formal Quotation Received (${reference})`,
      body: `${input.providerName} submitted an itemized quotation of NGN ${input.totalAmountNgn.toLocaleString()} for delivery in ${input.deliveryDays} days.`,
      actionUrl: '/#workspace',
    });

    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `quotations/${id}`);
  }
}

export async function respondToQuotation(params: {
  quotation: ServiceQuotation;
  customerName: string;
  action: 'accepted' | 'rejected' | 'changes_requested';
  customerNote?: string;
  scheduledStartDate?: string;
}): Promise<string | null> {
  const { quotation, customerName, action, customerNote, scheduledStartDate } = params;
  const startIso = scheduledStartDate || todayIsoLagos();

  if (startIso < todayIsoLagos()) {
    throw new Error('Past-date bookings are not permitted.');
  }

  try {
    if (action !== 'accepted') {
      await updateDoc(doc(db, 'quotations', quotation.id), {
        status: action,
        customerNote: customerNote || '',
        updatedAt: serverTimestamp(),
      });
      if (action === 'changes_requested') {
        await updateDoc(doc(db, 'enquiries', quotation.enquiryId), {
          status: 'negotiation',
          updatedAt: serverTimestamp(),
        });
      }
      await createNotification({
        recipientUid: quotation.providerUid,
        title: action === 'rejected' ? 'Quotation Declined' : 'Quotation Revision Requested',
        body: `${customerName} responded to ${quotation.reference}`,
        eventType: `quotation_${action}`,
        linkTarget: 'quotations',
      });
      return null;
    }

    // Check provider availability slot conflict before creating project
    const slotId = `${quotation.providerId}_${startIso}`;
    const slotSnap = await getDoc(doc(db, 'providerAvailability', slotId));
    if (slotSnap.exists()) {
      const slotData = slotSnap.data() as ProviderAvailabilitySlot;
      if (slotData.status === 'blocked' || slotData.status === 'booked') {
        throw new Error(
          `Selected start date (${startIso}) is unavailable on the provider's calendar.`
        );
      }
    }

    const projectId = generateSafeId('proj');
    const convId = generateSafeId('conv');
    const targetIso = addDaysIso(startIso, quotation.deliveryDays);

    await runTransaction(db, async (tx) => {
      const qRef = doc(db, 'quotations', quotation.id);
      const qSnap = await tx.get(qRef);
      if (!qSnap.exists()) throw new Error('Quotation record missing.');
      if ((qSnap.data() as ServiceQuotation).status !== 'quotation_submitted') {
        throw new Error('Quotation is no longer open for acceptance.');
      }

      tx.update(qRef, {
        status: 'accepted',
        customerNote: customerNote || 'Accepted by customer',
        updatedAt: serverTimestamp(),
      });

      tx.update(doc(db, 'enquiries', quotation.enquiryId), {
        status: 'closed',
        updatedAt: serverTimestamp(),
      });

      const half = Math.round(quotation.totalAmountNgn / 2);
      const remainder = quotation.totalAmountNgn - half;

      tx.set(doc(db, 'projects', projectId), {
        id: projectId,
        title: `Project — ${quotation.reference}`,
        customerUid: quotation.customerUid,
        customerName,
        providerId: quotation.providerId,
        providerUid: quotation.providerUid,
        providerName: quotation.providerName,
        quotationId: quotation.id,
        scheduledStartDate: startIso,
        targetDeliveryDate: targetIso,
        totalAmountNgn: quotation.totalAmountNgn,
        paidAmountNgn: 0,
        paymentStatus: 'unpaid',
        status: 'awaiting_payment',
        progressPercent: 0,
        milestones: [
          {
            id: 'ms-1',
            title: 'Architecture & Initial Delivery',
            dueDate: addDaysIso(startIso, Math.max(1, Math.floor(quotation.deliveryDays / 2))),
            amountNgn: half,
            status: 'pending',
          },
          {
            id: 'ms-2',
            title: 'Final Handover & Acceptance',
            dueDate: targetIso,
            amountNgn: remainder,
            status: 'pending',
          },
        ],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(doc(db, 'conversations', convId), {
        id: convId,
        customerUid: quotation.customerUid,
        customerName,
        providerId: quotation.providerId,
        providerUid: quotation.providerUid,
        providerName: quotation.providerName,
        projectId,
        subject: `Project Workspace: ${quotation.reference}`,
        lastMessageText: 'Quotation accepted and project workspace created.',
        lastMessageAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await createNotification({
      recipientUid: quotation.providerUid,
      title: 'Quotation Accepted & Project Created',
      body: `${customerName} accepted ${quotation.reference}.`,
      eventType: 'quotation_accepted',
      linkTarget: 'projects',
    });

    void dispatchTransactionalAlert({
      recipientName: quotation.providerName,
      alertType: 'quotation_accepted',
      title: `Quotation Accepted (${quotation.reference})`,
      body: `${customerName} accepted quotation ${quotation.reference}. Project workspace has been initialized.`,
      actionUrl: '/#workspace',
    });

    return projectId;
  } catch (err) {
    if (err instanceof Error && (err.message.includes('unavailable') || err.message.includes('Past-date'))) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `quotations/${quotation.id}`);
  }
}

export async function createDirectBookingProject(params: {
  service: ServiceListing;
  customerUid: string;
  customerName: string;
  scheduledStartDate: string;
  packageTier?: string;
  amountNgn: number;
  deliveryDays: number;
}): Promise<string> {
  if (params.scheduledStartDate < todayIsoLagos()) {
    throw new Error('Cannot create a booking in the past.');
  }

  const slotSnap = await getDoc(
    doc(db, 'providerAvailability', `${params.service.providerId}_${params.scheduledStartDate}`)
  );
  if (slotSnap.exists()) {
    const slot = slotSnap.data() as ProviderAvailabilitySlot;
    if (slot.status === 'blocked' || slot.status === 'booked') {
      throw new Error(`Date ${params.scheduledStartDate} is blocked or already booked.`);
    }
  }

  const projectId = generateSafeId('proj');
  const convId = generateSafeId('conv');
  const targetIso = addDaysIso(params.scheduledStartDate, params.deliveryDays);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'projects', projectId), {
      id: projectId,
      title: params.packageTier
        ? `${params.service.title} (${params.packageTier})`
        : params.service.title,
      customerUid: params.customerUid,
      customerName: params.customerName,
      providerId: params.service.providerId,
      providerUid: params.service.providerUid,
      providerName: params.service.providerName,
      serviceId: params.service.id,
      scheduledStartDate: params.scheduledStartDate,
      targetDeliveryDate: targetIso,
      totalAmountNgn: params.amountNgn,
      paidAmountNgn: 0,
      paymentStatus: 'unpaid',
      status: 'awaiting_payment',
      progressPercent: 0,
      milestones: [
        {
          id: 'ms-1',
          title: 'Kickoff & Core Implementation',
          dueDate: addDaysIso(params.scheduledStartDate, Math.max(1, Math.floor(params.deliveryDays / 2))),
          amountNgn: Math.round(params.amountNgn / 2),
          status: 'pending',
        },
        {
          id: 'ms-2',
          title: 'Final Review & Delivery',
          dueDate: targetIso,
          amountNgn: params.amountNgn - Math.round(params.amountNgn / 2),
          status: 'pending',
        },
      ],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'conversations', convId), {
      id: convId,
      customerUid: params.customerUid,
      customerName: params.customerName,
      providerId: params.service.providerId,
      providerUid: params.service.providerUid,
      providerName: params.service.providerName,
      projectId,
      subject: params.service.title,
      lastMessageText: 'Booking created. Awaiting payment confirmation.',
      lastMessageAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    await createNotification({
      recipientUid: params.service.providerUid,
      title: 'New Service Booking',
      body: `${params.customerName} booked ${params.service.title}.`,
      eventType: 'booking_created',
      linkTarget: 'projects',
    });

    return projectId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `projects/${projectId}`);
  }
}

export async function updateProjectAsProvider(
  projectId: string,
  payload: {
    status: 'in_progress' | 'submitted_for_review' | 'disputed';
    progressPercent: number;
    deliverableNotes?: string;
    deliverableUrl?: string;
    milestones?: ProjectRecord['milestones'];
    customerUid: string;
    projectTitle: string;
  }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'projects', projectId), {
      status: payload.status,
      progressPercent: payload.progressPercent,
      deliverableNotes: payload.deliverableNotes || '',
      deliverableUrl: payload.deliverableUrl || '',
      milestones: payload.milestones || [],
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      recipientUid: payload.customerUid,
      title:
        payload.status === 'submitted_for_review'
          ? 'Deliverable Submitted for Review'
          : 'Project Progress Updated',
      body: `${payload.projectTitle} is now ${payload.progressPercent}% complete.`,
      eventType: 'milestone_update',
      linkTarget: 'projects',
    });

    if (payload.status === 'submitted_for_review') {
      void dispatchTransactionalAlert({
        recipientName: 'Customer',
        alertType: 'milestone_completed',
        title: `Deliverable Submitted: ${payload.projectTitle}`,
        body: `Milestone deliverable submitted for your review. Current progress: ${payload.progressPercent}%.`,
        actionUrl: '/#workspace',
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `projects/${projectId}`);
  }
}

export async function updateProjectAsCustomer(
  projectId: string,
  payload: {
    status: 'confirmed' | 'revision_requested' | 'completed' | 'cancelled' | 'disputed';
    paymentStatus?: ProjectRecord['paymentStatus'];
    paidAmountNgn?: number;
    milestones?: ProjectRecord['milestones'];
    customerFeedback?: string;
    providerUid: string;
    projectTitle: string;
  }
): Promise<void> {
  try {
    const updatePayload: Record<string, unknown> = {
      status: payload.status,
      customerFeedback: payload.customerFeedback || '',
      updatedAt: serverTimestamp(),
    };
    if (payload.paymentStatus) updatePayload.paymentStatus = payload.paymentStatus;
    if (typeof payload.paidAmountNgn === 'number') updatePayload.paidAmountNgn = payload.paidAmountNgn;
    if (payload.milestones) updatePayload.milestones = payload.milestones;

    await updateDoc(doc(db, 'projects', projectId), updatePayload);
    await createNotification({
      recipientUid: payload.providerUid,
      title: `Project ${payload.status.replace(/_/g, ' ')}`,
      body: `Customer updated "${payload.projectTitle}" to ${payload.status.replace(/_/g, ' ')}.`,
      eventType: 'project_status_change',
      linkTarget: 'projects',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `projects/${projectId}`);
  }
}

export async function sendConversationMessage(params: {
  conversation: ConversationThread;
  senderUid: string;
  senderName: string;
  body: string;
  attachmentUrl?: string;
}): Promise<void> {
  const msgId = generateSafeId('msg');
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'conversations', params.conversation.id, 'messages', msgId), {
      id: msgId,
      senderUid: params.senderUid,
      senderName: params.senderName,
      body: params.body.trim(),
      attachmentUrl: params.attachmentUrl || '',
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'conversations', params.conversation.id), {
      lastMessageText: params.body.trim().slice(0, 180),
      lastMessageAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    const recipientUid =
      params.senderUid === params.conversation.customerUid
        ? params.conversation.providerUid
        : params.conversation.customerUid;

    await createNotification({
      recipientUid,
      title: `New message from ${params.senderName}`,
      body: params.body.trim().slice(0, 120),
      eventType: 'new_message',
      linkTarget: 'messages',
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.CREATE,
      `conversations/${params.conversation.id}/messages/${msgId}`
    );
  }
}

export async function startOrOpenConversation(params: {
  customerUid: string;
  customerName: string;
  providerId: string;
  providerUid: string;
  providerName: string;
  subject: string;
  projectId?: string;
}): Promise<string> {
  const existing = await getDocs(
    query(
      collection(db, 'conversations'),
      where('customerUid', '==', params.customerUid),
      where('providerId', '==', params.providerId)
    )
  );
  if (!existing.empty) {
    return existing.docs[0].id;
  }
  const id = generateSafeId('conv');
  try {
    await setDoc(doc(db, 'conversations', id), {
      id,
      customerUid: params.customerUid,
      customerName: params.customerName,
      providerId: params.providerId,
      providerUid: params.providerUid,
      providerName: params.providerName,
      projectId: params.projectId || '',
      subject: params.subject,
      lastMessageText: 'Conversation opened.',
      lastMessageAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `conversations/${id}`);
  }
}

export async function recordPendingPayment(params: {
  project: ProjectRecord;
  paymentType: PaymentRecord['paymentType'];
  gateway: PaymentRecord['gateway'];
  grossAmountNgn: number;
  commissionPercent: number;
  reference: string;
}): Promise<PaymentRecord> {
  const id = generateSafeId('pay');
  const invoiceNumber = `INV-DPT-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  const calc = calculateCommission(params.grossAmountNgn, params.commissionPercent);

  const record: PaymentRecord = {
    id,
    invoiceNumber,
    reference: params.reference,
    projectId: params.project.id,
    customerUid: params.project.customerUid,
    providerId: params.project.providerId,
    providerUid: params.project.providerUid,
    paymentType: params.paymentType,
    gateway: params.gateway,
    grossAmountNgn: calc.grossAmountNgn,
    commissionPercent: calc.commissionPercent,
    commissionNgn: calc.commissionNgn,
    providerNetNgn: calc.providerNetNgn,
    status: 'pending',
  };

  try {
    await setDoc(doc(db, 'payments', id), {
      ...record,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return record;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `payments/${id}`);
  }
}

export async function submitVerifiedReview(params: {
  project: ProjectRecord;
  customerUid: string;
  customerName: string;
  qualityRating: number;
  communicationRating: number;
  deliveryRating: number;
  professionalismRating: number;
  comment: string;
}): Promise<void> {
  const overall = Number(
    (
      (params.qualityRating +
        params.communicationRating +
        params.deliveryRating +
        params.professionalismRating) /
      4
    ).toFixed(2)
  );
  const reviewId = params.project.id;
  try {
    await setDoc(doc(db, 'reviews', reviewId), {
      id: reviewId,
      projectId: params.project.id,
      providerId: params.project.providerId,
      serviceId: params.project.serviceId || '',
      customerUid: params.customerUid,
      customerName: params.customerName,
      overallRating: overall,
      qualityRating: params.qualityRating,
      communicationRating: params.communicationRating,
      deliveryRating: params.deliveryRating,
      professionalismRating: params.professionalismRating,
      comment: params.comment.trim(),
      moderationStatus: 'published',
      createdAt: serverTimestamp(),
    });
    await createNotification({
      recipientUid: params.project.providerUid,
      title: 'New Verified Project Review',
      body: `${params.customerName} rated "${params.project.title}" ${overall}/5.`,
      eventType: 'review_submitted',
      linkTarget: 'reviews',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `reviews/${reviewId}`);
  }
}

export async function requestProviderPayout(params: {
  providerId: string;
  providerUid: string;
  amountNgn: number;
  bankName: string;
  accountName: string;
  accountNumberLast4: string;
}): Promise<string> {
  const id = generateSafeId('payout');
  try {
    await setDoc(doc(db, 'payouts', id), {
      id,
      providerId: params.providerId,
      providerUid: params.providerUid,
      amountNgn: Math.round(params.amountNgn),
      bankName: params.bankName.trim(),
      accountName: params.accountName.trim(),
      accountNumberLast4: params.accountNumberLast4.slice(-4),
      status: 'requested',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `payouts/${id}`);
  }
}

export async function fileDispute(params: {
  project?: ProjectRecord;
  reporterUid: string;
  reason: string;
  details: string;
}): Promise<string> {
  const id = generateSafeId('disp');
  try {
    await setDoc(doc(db, 'disputes', id), {
      id,
      projectId: params.project?.id || '',
      customerUid: params.project?.customerUid || '',
      providerUid: params.project?.providerUid || '',
      reporterUid: params.reporterUid,
      reason: params.reason.trim(),
      details: params.details.trim(),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `disputes/${id}`);
  }
}

// -----------------------------------------------------------------------------
// Administrative Queries & Actions
// -----------------------------------------------------------------------------

export async function writeAuditLog(entry: {
  actorUid: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
}): Promise<void> {
  const id = generateSafeId('audit');
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      id,
      ...entry,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `auditLogs/${id}`);
  }
}

export async function fetchAdminSnapshot(): Promise<{
  users: UserProfile[];
  verifications: ProviderVerification[];
  services: ServiceListing[];
  enquiries: ServiceEnquiry[];
  quotations: ServiceQuotation[];
  projects: ProjectRecord[];
  payments: PaymentRecord[];
  payouts: PayoutRecord[];
  disputes: DisputeRecord[];
  reviews: VerifiedReview[];
  contactMessages: ContactMessage[];
  auditLogs: AuditLogEntry[];
}> {
  try {
    const [
      usersSnap,
      verifsSnap,
      servicesSnap,
      enquiriesSnap,
      quotationsSnap,
      projectsSnap,
      paymentsSnap,
      payoutsSnap,
      disputesSnap,
      reviewsSnap,
      contactsSnap,
      auditSnap,
    ] = await Promise.all([
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'providerVerifications')),
      getDocs(collection(db, 'services')),
      getDocs(collection(db, 'enquiries')),
      getDocs(collection(db, 'quotations')),
      getDocs(collection(db, 'projects')),
      getDocs(collection(db, 'payments')),
      getDocs(collection(db, 'payouts')),
      getDocs(collection(db, 'disputes')),
      getDocs(collection(db, 'reviews')),
      getDocs(collection(db, 'contactMessages')),
      getDocs(collection(db, 'auditLogs')),
    ]);

    return {
      users: usersSnap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id })),
      verifications: verifsSnap.docs.map((d) => ({ ...(d.data() as ProviderVerification), id: d.id })),
      services: servicesSnap.docs.map((d) => ({ ...(d.data() as ServiceListing), id: d.id })),
      enquiries: enquiriesSnap.docs.map((d) => ({ ...(d.data() as ServiceEnquiry), id: d.id })),
      quotations: quotationsSnap.docs.map((d) => ({ ...(d.data() as ServiceQuotation), id: d.id })),
      projects: projectsSnap.docs.map((d) => ({ ...(d.data() as ProjectRecord), id: d.id })),
      payments: paymentsSnap.docs.map((d) => ({ ...(d.data() as PaymentRecord), id: d.id })),
      payouts: payoutsSnap.docs.map((d) => ({ ...(d.data() as PayoutRecord), id: d.id })),
      disputes: disputesSnap.docs.map((d) => ({ ...(d.data() as DisputeRecord), id: d.id })),
      reviews: reviewsSnap.docs.map((d) => ({ ...(d.data() as VerifiedReview), id: d.id })),
      contactMessages: contactsSnap.docs.map((d) => ({ ...(d.data() as ContactMessage), id: d.id })),
      auditLogs: auditSnap.docs.map((d) => ({ ...(d.data() as AuditLogEntry), id: d.id })),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'admin_snapshot');
  }
}
