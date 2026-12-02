/**
 * Upcoming events. Each one disappears from the page by itself once its last date has
 * passed, so the list never goes stale. Times are local to Teays Valley (America/New_York);
 * write them as ISO strings with the offset (-05:00 in winter, -04:00 in summer).
 *
 * An event either happens on one or more `dates`, or runs over a `window` (a campaign or
 * a sign-up period). `featured` events also appear as the announcement in the hero.
 */
export interface EventDate {
  start: string;
  end?: string;
}

export interface ChurchEvent {
  id: string;
  title: string;
  kicker: string;
  summary: string;
  where?: string;
  dates?: EventDate[];
  window?: EventDate;
  action?: { label: string; href: string };
  tags: ('christmas' | 'family' | 'community' | 'formation' | 'outreach')[];
  featured?: boolean;
}

export const events: ChurchEvent[] = [
  {
    id: 'ruth',
    title: 'Ruth: The Unexpected Road to Bethlehem',
    kicker: 'Advent series',
    summary:
      'Four Sundays in the book of Ruth this Advent, following an unexpected road that leads to Bethlehem.',
    dates: [
      { start: '2026-11-29T10:30:00-05:00', end: '2026-11-29T11:45:00-05:00' },
      { start: '2026-12-06T10:30:00-05:00', end: '2026-12-06T11:45:00-05:00' },
      { start: '2026-12-13T10:30:00-05:00', end: '2026-12-13T11:45:00-05:00' },
      { start: '2026-12-20T10:30:00-05:00', end: '2026-12-20T11:45:00-05:00' },
    ],
    tags: ['christmas', 'formation'],
  },
  {
    id: 'ballet',
    title: 'The Nativity Ballet',
    kicker: 'Presented by Macholah Ballet',
    summary: 'The Christmas story, danced. Free to attend: admission is one canned good.',
    dates: [{ start: '2026-12-04T19:00:00-05:00' }, { start: '2026-12-05T14:00:00-05:00' }],
    tags: ['christmas', 'family'],
  },
  {
    id: 'welcome-table',
    title: 'The Welcome Table',
    kicker: 'New here?',
    summary:
      'Coffee, donuts and conversation before the gathering. Meet our elders and staff, ask anything, and bring the kids.',
    where: 'The Coffee Shop at Bridge Church',
    dates: [{ start: '2026-12-06T09:00:00-05:00', end: '2026-12-06T10:00:00-05:00' }],
    action: { label: 'RSVP', href: 'https://bridgechurchwv.ccbchurch.com/goto/forms/161/responses/new' },
    tags: ['community'],
  },
  {
    id: 'angel-tree',
    title: 'Angel Tree Christmas Outreach',
    kicker: 'Outreach',
    summary: 'Help us give Christmas gifts to 40 local kids. Pick up an Angel Tree tag at church on Sunday.',
    window: { start: '2026-11-15T10:30:00-05:00', end: '2026-12-14T12:00:00-05:00' },
    tags: ['christmas', 'outreach'],
  },
  {
    id: 'break-the-soil',
    title: 'Break the Soil Christmas Offering',
    kicker: 'Christmas offering',
    summary:
      'Our Christmas giving campaign for the ongoing ministry of Bridge, inspired by Hosea 10:12: “Break up your fallow ground.”',
    window: { start: '2026-11-15T11:00:00-05:00', end: '2027-01-10T12:00:00-05:00' },
    action: { label: 'Give now', href: 'https://pushpay.com/g/bridgechurchwv' },
    tags: ['christmas'],
  },
  {
    id: 'kids-choir',
    title: 'Kids Christmas Choir',
    kicker: 'Bridge Kids',
    summary: 'Bridge Kids sing for us at the Sunday gathering.',
    dates: [{ start: '2026-12-20T10:30:00-05:00', end: '2026-12-20T11:30:00-05:00' }],
    tags: ['christmas', 'family'],
  },
  {
    id: 'movie-night',
    title: 'Family Christmas Movie Night',
    kicker: 'The Grinch',
    summary: 'A Christmas movie night for the whole family.',
    dates: [{ start: '2026-12-20T17:00:00-05:00', end: '2026-12-20T19:00:00-05:00' }],
    tags: ['christmas', 'family'],
  },
  {
    id: 'christmas-eve',
    title: 'Christmas Eve at Bridge Church',
    kicker: 'Family candlelight service',
    summary: 'Light a candle with us and celebrate that God is with us. A Christmas Eve service for the whole family.',
    dates: [{ start: '2026-12-24T17:00:00-05:00', end: '2026-12-24T18:00:00-05:00' }],
    tags: ['christmas', 'family'],
    featured: true,
  },
  {
    id: 'retreat',
    title: 'A Guided Reflection Retreat: Unveiled',
    kicker: 'Retreat',
    summary: 'An evening and a morning to slow down, reflect and pray. Free, with lunch on Saturday and childcare provided.',
    dates: [
      { start: '2027-01-08T18:30:00-05:00', end: '2027-01-08T20:30:00-05:00' },
      { start: '2027-01-09T09:00:00-05:00', end: '2027-01-09T14:00:00-05:00' },
    ],
    action: { label: 'Register', href: 'https://bridgechurchwv.ccbchurch.com/goto/forms/182/responses/new' },
    tags: ['formation'],
  },
  {
    id: 'communities',
    title: 'Bridge Church Communities launch',
    kicker: 'January 2027',
    summary:
      'Weekly, intergenerational gatherings in homes: a shared meal, Scripture, prayer, and learning to love our neighbors together.',
    window: { start: '2026-11-17T11:00:00-05:00', end: '2027-01-24T12:00:00-05:00' },
    action: { label: 'Sign up', href: 'https://bridgechurchwv.ccbchurch.com/goto/forms/183/responses/new' },
    tags: ['community'],
  },
];

/** The moment an event stops being relevant: its last date's end (or start), or its window's end. */
export function eventEnd(e: ChurchEvent): string {
  if (e.window) return e.window.end ?? e.window.start;
  const last = e.dates![e.dates!.length - 1];
  return last.end ?? last.start;
}

/** The date an event sorts by: its first date, or the end of its window ("by Dec 14"). */
export function eventSortKey(e: ChurchEvent): string {
  return e.dates ? e.dates[0].start : eventEnd(e);
}
