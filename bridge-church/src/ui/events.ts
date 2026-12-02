/**
 * Keeps dated content honest in the browser: anything with `data-ends` disappears once
 * that moment passes (even if the site was built weeks ago), event tiles show their next
 * date, the list can be filtered, and "Add to calendar" downloads an .ics file.
 */
import { addressLine, site } from '../data/site';
import { events, type ChurchEvent, type EventDate } from '../data/events';
import { badgeDate, day, describeWhen, month, upcomingDates } from '../lib/time';

const byId = new Map(events.map((e) => [e.id, e]));

export function initEvents(): void {
  const now = new Date();

  // Retire anything past its date.
  document.querySelectorAll<HTMLElement>('[data-ends]').forEach((el) => {
    if (new Date(el.dataset.ends!).getTime() <= now.getTime()) el.remove();
  });

  // Refresh dates on the cards that are left.
  document.querySelectorAll<HTMLElement>('[data-event]').forEach((el) => {
    const e = byId.get(el.dataset.event!);
    if (!e) return;
    const badge = badgeDate(e, now);
    el.querySelector('[data-badge-label]')!.textContent = badge.label;
    el.querySelector('[data-badge-day]')!.textContent = day(badge.iso);
    el.querySelector('[data-badge-month]')!.textContent = month(badge.iso);
    el.querySelector('[data-when] span')!.textContent = describeWhen(e, now);
  });

  // Filters.
  const list = document.querySelector<HTMLElement>('[data-events]');
  const empty = document.querySelector<HTMLElement>('[data-events-empty]');
  const chips = [...document.querySelectorAll<HTMLButtonElement>('[data-filter]')];
  const apply = (filter: string) => {
    let shown = 0;
    list?.querySelectorAll<HTMLElement>('[data-event]').forEach((el) => {
      const show = filter === 'all' || el.dataset.tags!.split(' ').includes(filter);
      el.hidden = !show;
      if (show) shown++;
    });
    if (empty) empty.hidden = shown > 0;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.filter === filter)));
  };
  chips.forEach((c) => c.addEventListener('click', () => apply(c.dataset.filter!)));
  apply('all');
  // Hide filters that would show nothing.
  chips.forEach((c) => {
    const f = c.dataset.filter!;
    if (f !== 'all' && !list?.querySelector(`[data-tags~="${f}"]`)) c.hidden = true;
  });

  // Add to calendar.
  document.addEventListener('click', (ev) => {
    const btn = (ev.target as HTMLElement).closest<HTMLElement>('[data-ics]');
    if (!btn) return;
    const e = byId.get(btn.dataset.ics!);
    if (e) download(`${e.id}.ics`, ics(e, new Date()));
  });
}

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const escIcs = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');

function vevent(e: ChurchEvent, d: EventDate, i: number): string[] {
  return [
    'BEGIN:VEVENT',
    `UID:${e.id}-${i}@bridgechurch.app`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(d.start)}`,
    ...(d.end ? [`DTEND:${stamp(d.end)}`] : []),
    `SUMMARY:${escIcs(e.title)}`,
    `DESCRIPTION:${escIcs(e.summary)}`,
    `LOCATION:${escIcs(e.where ? `${e.where}, ${addressLine}` : `${site.name}, ${addressLine}`)}`,
    'END:VEVENT',
  ];
}

function ics(e: ChurchEvent, now: Date): string {
  const dates = upcomingDates(e, now);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Bridge Church//Events//EN',
    'CALSCALE:GREGORIAN',
    ...dates.flatMap((d, i) => vevent(e, d, i)),
    'END:VCALENDAR',
  ].join('\r\n');
}

function download(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
