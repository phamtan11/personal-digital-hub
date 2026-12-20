/** Locale-aware formatting. Pure, so it runs under node --test as well as in the build. */
import type { Locale } from './config.ts';

const intlLocale = { en: 'en-GB', vi: 'vi-VN' } as const satisfies Record<Locale, string>;

/** Dates are shown in Vietnam time, so the same build renders the same date everywhere. */
const timeZone = 'Asia/Ho_Chi_Minh';

/** "20 Dec 2026" / "20 thg 12, 2026". */
export function formatDate(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(intlLocale[locale], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone,
  }).format(date);
}

/** Machine-readable date for <time datetime>, in the same time zone: "2026-12-20". */
export function isoDate(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone,
  }).format(date);
}

/**
 * A month written as YYYY-MM, e.g. a project's start: "Nov 2026" / "thg 11 2026".
 * Formatted in UTC, because a month has no time of day to shift.
 */
export function formatMonth(month: string, locale: Locale): string {
  return new Intl.DateTimeFormat(intlLocale[locale], {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${month}-01T00:00:00Z`));
}
