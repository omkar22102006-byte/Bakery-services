import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  BakeryEntry,
  BakeryProfile,
  DATE_REGEX,
  EntryFormPayload,
  ID_REGEX,
  MAX_AMOUNT,
  MAX_BAKERY_NAME_LENGTH,
  MAX_NOTE_LENGTH,
  MAX_OWNER_ID_LENGTH,
  MAX_TARGET_AMOUNT,
  MAX_TITLE_LENGTH,
} from '../types';
import {
  buildSampleEntries,
  DEFAULT_BAKERY_NAME,
  DEFAULT_EXPENSE_BUDGET,
  DEFAULT_INCOME_TARGET,
} from '../data/sampleEntries';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutAccount() {
  return signOut(auth);
}

function validateOwnerId(uid: string) {
  if (!uid || uid.length > MAX_OWNER_ID_LENGTH || !ID_REGEX.test(uid)) {
    throw new Error('Invalid user identifier.');
  }
}

export function validateEntryPayload(payload: EntryFormPayload): EntryFormPayload {
  const title = payload.title.trim();
  const note = payload.note.trim();
  const amount = Number(payload.amount);

  if (!title || title.length > MAX_TITLE_LENGTH) {
    throw new Error(`Title must be between 1 and ${MAX_TITLE_LENGTH} characters.`);
  }
  if (note.length > MAX_NOTE_LENGTH) {
    throw new Error(`Note cannot exceed ${MAX_NOTE_LENGTH} characters.`);
  }
  if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) {
    throw new Error(`Amount must be between ₹1 and ₹${MAX_AMOUNT.toLocaleString('en-IN')}.`);
  }
  if (!DATE_REGEX.test(payload.date)) {
    throw new Error('Please choose a valid date (YYYY-MM-DD).');
  }

  return {
    type: payload.type,
    category: payload.category,
    title,
    amount: Math.round(amount * 100) / 100,
    paymentMethod: payload.paymentMethod,
    date: payload.date,
    note,
  };
}

export function subscribeEntries(
  userId: string,
  onData: (entries: BakeryEntry[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const path = `users/${userId}/entries`;
  const entriesQuery = query(
    collection(db, 'users', userId, 'entries'),
    orderBy('date', 'desc'),
    limit(100),
  );

  return onSnapshot(
    entriesQuery,
    (snapshot) => {
      const items: BakeryEntry[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(data.ownerId ?? userId),
          type: data.type === 'expense' ? 'expense' : 'income',
          category: data.category,
          title: String(data.title ?? ''),
          amount: Number(data.amount ?? 0),
          paymentMethod: data.paymentMethod ?? 'upi',
          date: String(data.date ?? ''),
          note: String(data.note ?? ''),
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function loadOrCreateBakeryProfile(userId: string): Promise<BakeryProfile> {
  validateOwnerId(userId);
  const path = `users/${userId}`;
  const profileRef = doc(db, 'users', userId);
  try {
    const snap = await getDoc(profileRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        ownerId: String(data.ownerId ?? userId),
        bakeryName: String(data.bakeryName ?? DEFAULT_BAKERY_NAME),
        monthlyIncomeTarget: Number(data.monthlyIncomeTarget ?? DEFAULT_INCOME_TARGET),
        monthlyExpenseBudget: Number(data.monthlyExpenseBudget ?? DEFAULT_EXPENSE_BUDGET),
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    }

    const initialProfile = {
      ownerId: userId,
      bakeryName: DEFAULT_BAKERY_NAME,
      monthlyIncomeTarget: DEFAULT_INCOME_TARGET,
      monthlyExpenseBudget: DEFAULT_EXPENSE_BUDGET,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(profileRef, initialProfile);
    return {
      ownerId: userId,
      bakeryName: DEFAULT_BAKERY_NAME,
      monthlyIncomeTarget: DEFAULT_INCOME_TARGET,
      monthlyExpenseBudget: DEFAULT_EXPENSE_BUDGET,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveBakeryProfile(
  userId: string,
  updates: {
    bakeryName: string;
    monthlyIncomeTarget: number;
    monthlyExpenseBudget: number;
  },
): Promise<void> {
  validateOwnerId(userId);
  const cleanName = updates.bakeryName.trim().slice(0, MAX_BAKERY_NAME_LENGTH);
  if (!cleanName) {
    throw new Error('Bakery name cannot be empty.');
  }
  const incomeTarget = Math.max(0, Math.min(MAX_TARGET_AMOUNT, Number(updates.monthlyIncomeTarget) || 0));
  const expenseBudget = Math.max(0, Math.min(MAX_TARGET_AMOUNT, Number(updates.monthlyExpenseBudget) || 0));

  const path = `users/${userId}`;
  const profileRef = doc(db, 'users', userId);
  try {
    await updateDoc(profileRef, {
      bakeryName: cleanName,
      monthlyIncomeTarget: incomeTarget,
      monthlyExpenseBudget: expenseBudget,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addBakeryEntry(userId: string, payload: EntryFormPayload): Promise<string> {
  validateOwnerId(userId);
  const clean = validateEntryPayload(payload);
  const path = `users/${userId}/entries`;
  try {
    const docRef = await addDoc(collection(db, 'users', userId, 'entries'), {
      ownerId: userId,
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBakeryEntry(
  userId: string,
  entryId: string,
  payload: EntryFormPayload,
): Promise<void> {
  validateOwnerId(userId);
  const clean = validateEntryPayload(payload);
  const path = `users/${userId}/entries/${entryId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'entries', entryId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBakeryEntry(userId: string, entryId: string): Promise<void> {
  validateOwnerId(userId);
  const path = `users/${userId}/entries/${entryId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'entries', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleEntriesBatch(userId: string): Promise<void> {
  validateOwnerId(userId);
  const samples = buildSampleEntries(userId);
  const path = `users/${userId}/entries`;
  try {
    const batch = writeBatch(db);
    samples.forEach((sample) => {
      const ref = doc(collection(db, 'users', userId, 'entries'));
      batch.set(ref, {
        ownerId: userId,
        type: sample.type,
        category: sample.category,
        title: sample.title,
        amount: sample.amount,
        paymentMethod: sample.paymentMethod,
        date: sample.date,
        note: sample.note,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
