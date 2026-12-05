import { db } from '../../firebase/config';
import type {
  QueryConstraint,
  DocumentData} from 'firebase/firestore';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  onSnapshot,
  serverTimestamp
} from 'firebase/firestore';

class FirestoreService {
  async getDocument<T = DocumentData>(path: string): Promise<(T & { id: string }) | null> {
    const segments = path.split('/').filter(Boolean);
    const ref = doc(db, segments[0], ...segments.slice(1));
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as T) };
  }

  async getCollection<T = DocumentData>(
    path: string,
    constraints: QueryConstraint[] = []
  ): Promise<Array<T & { id: string }>> {
    const segments = path.split('/').filter(Boolean);
    const col = collection(db, segments[0], ...segments.slice(1));
    const q = constraints.length > 0 ? query(col, ...constraints) : col;
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
  }

  async createDocument<T extends Record<string, unknown>>(path: string, data: T) {
    const segments = path.split('/').filter(Boolean);
    const col = collection(db, segments[0], ...segments.slice(1));
    const cleanData = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
    const docRef = await addDoc(col, {
      ...cleanData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: docRef.id, ...cleanData };
  }

  async setDocument<T extends Record<string, unknown>>(path: string, data: T, merge = true) {
    const segments = path.split('/').filter(Boolean);
    const ref = doc(db, segments[0], ...segments.slice(1));
    const cleanData = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
    await setDoc(
      ref,
      {
        ...cleanData,
        updatedAt: serverTimestamp(),
      },
      { merge }
    );
    return { id: ref.id, ...cleanData };
  }

  async updateDocument<T extends Record<string, unknown>>(path: string, data: T) {
    const segments = path.split('/').filter(Boolean);
    const ref = doc(db, segments[0], ...segments.slice(1));
    const cleanData = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
    return updateDoc(ref, {
      ...cleanData,
      updatedAt: serverTimestamp(),
    });
  }

  async deleteDocument(path: string) {
    const segments = path.split('/').filter(Boolean);
    const ref = doc(db, segments[0], ...segments.slice(1));
    return deleteDoc(ref);
  }

  onCollectionChanged<T = DocumentData>(
    path: string,
    callback: (docs: Array<T & { id: string }>) => void,
    constraints: QueryConstraint[] = [],
    onError?: (error: Error) => void
  ) {
    const segments = path.split('/').filter(Boolean);
    const col = collection(db, segments[0], ...segments.slice(1));
    const q = constraints.length > 0 ? query(col, ...constraints) : col;
    return onSnapshot(
      q,
      (snap) => {
        const docs = snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
        callback(docs);
      },
      (err) => {
        if (onError) onError(err);
      }
    );
  }
}

export const firestore = new FirestoreService();
