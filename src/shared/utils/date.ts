import {
  formatDistance,
  format,
  add,
  startOfDay,
  endOfDay,
  eachDayOfInterval,
  isSameDay,
  isBefore,
} from 'date-fns';
import { Timestamp } from 'firebase/firestore';

export type DateLike = Date | Timestamp | { seconds: number } | string | number | null | undefined;

export const toJsDate = (value: DateLike): Date | null => {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (value instanceof Timestamp) return value.toDate();
  if (typeof value === 'object' && 'seconds' in value) {
    return new Date(value.seconds * 1000);
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const formatRelative = (date: DateLike) => {
  const dateObj = toJsDate(date);
  if (!dateObj) return 'Never';
  return formatDistance(dateObj, new Date(), { addSuffix: true });
};

export const formatDate = (date: DateLike, formatStr = 'MMM d, y') => {
  const dateObj = toJsDate(date);
  if (!dateObj) return '';
  return format(dateObj, formatStr);
};

export const formatDateTime = (date: DateLike) => {
  const dateObj = toJsDate(date);
  if (!dateObj) return '';
  return format(dateObj, 'PPp');
};

export const isOverdue = (date: DateLike) => {
  const dateObj = toJsDate(date);
  if (!dateObj) return false;
  return isBefore(dateObj, new Date());
};

export const startOfDayLocal = (date: DateLike) => {
  const dateObj = toJsDate(date);
  if (!dateObj) return null;
  return startOfDay(dateObj);
};

export const endOfDayLocal = (date: DateLike) => {
  const dateObj = toJsDate(date);
  if (!dateObj) return null;
  return endOfDay(dateObj);
};

export const safeParseDate = (dateStr: string) => {
  const date = new Date(dateStr);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const addDays = (date: DateLike, days: number) => {
  const dateObj = toJsDate(date) ?? new Date();
  return add(dateObj, { days });
};

export const getDaysInInterval = (start: DateLike, end: DateLike) => {
  const startObj = toJsDate(start) ?? new Date();
  const endObj = toJsDate(end) ?? new Date();
  return eachDayOfInterval({ start: startObj, end: endObj });
};

export const isSameDayLocal = (date1: DateLike, date2: DateLike) => {
  const d1 = toJsDate(date1);
  const d2 = toJsDate(date2);
  if (!d1 || !d2) return false;
  return isSameDay(d1, d2);
};
