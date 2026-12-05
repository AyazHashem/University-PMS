import type { DocumentData, FirestoreDataConverter, QueryDocumentSnapshot} from 'firebase/firestore';
import { Timestamp } from 'firebase/firestore';

export function toDate(value: unknown): Date {
  if (!value) return new Date();
  if (value instanceof Date) return value;
  if (value instanceof Timestamp) return value.toDate();
  if (typeof value === 'object' && value !== null && 'seconds' in value) {
    return new Date((value as { seconds: number }).seconds * 1000);
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  }
  return new Date();
}

export const withTimestamps = <T extends Record<string, unknown>>(data: T): T => ({
  ...data,
  createdAt: data.createdAt ? toDate(data.createdAt) : new Date(),
  updatedAt: data.updatedAt ? toDate(data.updatedAt) : new Date(),
});

export const toFirestoreData = <T extends Record<string, unknown>>(data: T): DocumentData => {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined) continue;
    result[key] = value instanceof Date ? Timestamp.fromDate(value) : value;
  }
  return result;
};

export const docConverter = <T extends { id?: string }>(): FirestoreDataConverter<T> => ({
  toFirestore: (model: T) => {
    const rest = { ...(model as Record<string, unknown>) };
    delete rest.id;
    return toFirestoreData(rest);
  },
  fromFirestore: (snapshot: QueryDocumentSnapshot) => {
    const data = snapshot.data();
    return {
      ...withTimestamps(data),
      id: snapshot.id,
    } as unknown as T;
  },
});
