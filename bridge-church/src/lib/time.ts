/**
 * Date helpers that always speak Teays Valley time (America/New_York), whatever the
 * visitor's own time zone. Used at build time and in the browser.
 */
import type { ChurchEvent, EventDate } from '../data/events';

const TZ = 'America/New_York';

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone: TZ, ...opts });
const fWeekday = fmt({ weekday: 'short' });
const fWeekdayLong = fmt({ weekday: 'long' });
const fMonth = fmt({ month: 'short' });
const fDay = fmt({ day: 'numeric' });
const fTime = fmt({ hour: 'numeric', minute: '2-digit', hour12: true });
const fParts = fmt({ year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' });

/** "10:30am", "5pm". */
export function clock(iso: string | Date): string {
  return fTime
    .format(new Date(iso))
    .replace(':00', '')
    .replace(/\s?(AM|PM)/, (_, m: string) => m.toLowerCase());
}

/** "5–6pm", "10:30–11:45am", "9am–2pm", or just "7pm" without an end. */
export function clockRange(d: EventDate): string {
  const a = clock(d.start);
  if (!d.end) return a;
  const b = clock(d.end);
  const sameHalf = a.slice(-2) === b.slice(-2);
  return `${sameHalf ? a.slice(0, -2) : a}–${b}`;
}

export const weekday = (iso: string) => fWeekday.format(new Date(iso));
export const weekdayLong = (iso: string | Date) => fWeekdayLong.format(new Date(iso));
export const month = (iso: string) => fMonth.format(new Date(iso));
export const day = (iso: string) => fDay.format(new Date(iso));

/** "Thu, Dec 24". */
export const shortDate = (iso: string) => `${weekday(iso)}, ${month(iso)} ${day(iso)}`;

/** The wall-clock parts of a moment in Teays Valley. */
export function localParts(d: Date): { y: number; mo: number; d: number; h: number; mi: number; wd: number } {
  const p = Object.fromEntries(fParts.formatToParts(d).map((x) => [x.type, x.value]));
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute, wd };
}

/** The event's dates that have not finished yet. */
export function upcomingDates(e: ChurchEvent, now: Date): EventDate[] {
  return (e.dates ?? []).filter((d) => new Date(d.end ?? d.start).getTime() > now.getTime());
}

/** One line saying when an event happens, e.g. "Sundays, Nov 29 – Dec 20 · 10:30–11:45am". */
export function describeWhen(e: ChurchEvent, now: Date): string {
  if (e.window) {
    const started = new Date(e.window.start).getTime() <= now.getTime();
    const end = e.window.end ?? e.window.start;
    return started ? `Now through ${shortDate(end)}` : `${shortDate(e.window.start)} – ${shortDate(end)}`;
  }
  const dates = upcomingDates(e, now);
  const list = dates.length ? dates : e.dates!;
  if (list.length === 1) return `${shortDate(list[0].start)} · ${clockRange(list[0])}`;
  const sameWeekday = list.every((d) => weekday(d.start) === weekday(list[0].start));
  const sameTime = list.every((d) => clockRange(d) === clockRange(list[0]));
  if (sameWeekday && sameTime) {
    const first = list[0].start;
    const lastD = list[list.length - 1].start;
    return `${weekdayLong(first)}s, ${month(first)} ${day(first)} – ${month(lastD)} ${day(lastD)} · ${clockRange(list[0])}`;
  }
  return list.map((d) => `${shortDate(d.start)} · ${clockRange(d)}`).join('  &  ');
}

/** The date shown on an event's calendar tile: its next date, or its window's last day. */
export function badgeDate(e: ChurchEvent, now: Date): { label: string; iso: string } {
  if (e.window) {
    const started = new Date(e.window.start).getTime() <= now.getTime();
    return started ? { label: 'Until', iso: e.window.end ?? e.window.start } : { label: 'From', iso: e.window.start };
  }
  const next = upcomingDates(e, now)[0] ?? e.dates![0];
  return { label: weekday(next.start), iso: next.start };
}
