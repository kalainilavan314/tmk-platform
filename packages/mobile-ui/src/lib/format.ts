// Dates and times in Sri Lankan time (Asia/Colombo), whatever the phone's own
// time zone, so an event shows the same time to everyone (spec §9).
const TIME_ZONE = 'Asia/Colombo';

function locale(language: string): string {
  return language === 'ta' ? 'ta-LK' : 'en-LK';
}

export function formatDate(iso: string, language: string): string {
  return new Date(iso).toLocaleDateString(locale(language), {
    timeZone: TIME_ZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Figma writes the day first ("8 Nov 2026"). Browsers without Sri Lankan locale data fall back to
// the US order ("Nov 8"), so the parts are put in Figma's order explicitly.
function dayFirst(iso: string, language: string, withYear: boolean): string {
  const format = new Intl.DateTimeFormat(locale(language), {
    timeZone: TIME_ZONE,
    day: 'numeric',
    month: 'short',
    ...(withYear ? { year: 'numeric' } : {}),
  });
  if (typeof format.formatToParts !== 'function') return format.format(new Date(iso));
  const parts = format.formatToParts(new Date(iso));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? '';
  return [part('day'), part('month'), withYear ? part('year') : ''].filter(Boolean).join(' ');
}

/** "8 Nov": the day and short month, as Figma's progress steps show them (H06, H09). */
export function formatDayMonth(iso: string, language: string): string {
  return dayFirst(iso, language, false);
}

/** "8 Nov 2026, 9:20 AM": when a report was sent, as Figma's receipt shows it (H09). */
export function formatSentAt(iso: string, language: string): string {
  const time = new Date(iso).toLocaleTimeString(locale(language), { timeZone: TIME_ZONE, hour: 'numeric', minute: '2-digit' });
  return `${dayFirst(iso, language, true)}, ${time}`;
}

/** "Sun 13 Dec": the weekday, day and short month, day first, as Figma's volunteer briefing shows them (H11). */
export function formatWeekdayDayMonth(iso: string, language: string): string {
  const weekday = new Date(iso).toLocaleDateString(locale(language), { timeZone: TIME_ZONE, weekday: 'short' });
  return `${weekday} ${dayFirst(iso, language, false)}`;
}

/** "8 AM", or "8:30 AM" when the time is not on the hour (H11). */
export function formatShortTime(iso: string, language: string): string {
  // Sri Lanka is UTC+5:30 all year (no daylight saving), so its hour starts at :30 UTC.
  const onTheHour = (new Date(iso).getUTCMinutes() + 30) % 60 === 0;
  return new Date(iso).toLocaleTimeString(locale(language), {
    timeZone: TIME_ZONE,
    hour: 'numeric',
    ...(onTheHour ? {} : { minute: '2-digit' }),
  });
}

export function formatTime(iso: string, language: string): string {
  return new Date(iso).toLocaleTimeString(locale(language), { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(iso: string, language: string): string {
  return `${formatDate(iso, language)}, ${formatTime(iso, language)}`;
}

/** "08:00 – 11:00", or with both dates when the event spans days. */
export function formatSpan(startIso: string, endIso: string, language: string): string {
  const sameDay = formatDate(startIso, language) === formatDate(endIso, language);
  return sameDay
    ? `${formatTime(startIso, language)} – ${formatTime(endIso, language)}`
    : `${formatDateTime(startIso, language)} – ${formatDateTime(endIso, language)}`;
}

/** The month (short) and day for a date badge. */
export function dateBadgeParts(iso: string, language: string): { month: string; day: string; full: string } {
  const date = new Date(iso);
  return {
    month: date.toLocaleDateString(locale(language), { timeZone: TIME_ZONE, month: 'short' }),
    day: date.toLocaleDateString(locale(language), { timeZone: TIME_ZONE, day: 'numeric' }),
    full: date.toLocaleDateString(locale(language), {
      timeZone: TIME_ZONE,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
  };
}

/** The hour in Sri Lanka, for the greeting. */
export function localHour(now: Date = new Date()): number {
  return Number(now.toLocaleTimeString('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', hour12: false }).slice(0, 2));
}
