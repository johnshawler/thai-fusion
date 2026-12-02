/**
 * Build-time rendering: turns the data files into HTML that ships inside index.html,
 * so the page is complete and indexable before any JavaScript runs.
 */
import { addressLine, site } from './data/site.ts';
import { eventEnd, events, eventSortKey, type ChurchEvent } from './data/events.ts';
import { people } from './data/people.ts';
import { badgeDate, clockRange, day, describeWhen, month, shortDate } from './lib/time.ts';
import { fbm } from './scene/noise.ts';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const icon = (name: string, cls = 'icon') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

const isLive = (e: ChurchEvent, now: Date) => new Date(eventEnd(e)).getTime() > now.getTime();

export function liveEvents(now: Date): ChurchEvent[] {
  return events.filter((e) => isLive(e, now)).sort((a, b) => eventSortKey(a).localeCompare(eventSortKey(b)));
}

export function renderEvents(now: Date): string {
  return liveEvents(now)
    .map((e) => {
      const badge = badgeDate(e, now);
      const action = e.action
        ? `<a class="btn btn-small btn-dark" href="${esc(e.action.href)}" target="_blank" rel="noopener">${esc(e.action.label)}${icon('arrow-up-right')}</a>`
        : '';
      const ics = e.dates
        ? `<button class="btn btn-small btn-quiet" type="button" data-ics="${e.id}">${icon('calendar')}Add to calendar</button>`
        : '';
      return `
        <li class="event" id="event-${e.id}" data-event="${e.id}" data-ends="${eventEnd(e)}" data-tags="${e.tags.join(' ')}">
          <div class="event-date" aria-hidden="true">
            <span class="event-date-label" data-badge-label>${esc(badge.label)}</span>
            <span class="event-date-day" data-badge-day>${day(badge.iso)}</span>
            <span class="event-date-month" data-badge-month>${month(badge.iso)}</span>
          </div>
          <div class="event-body">
            <p class="event-kicker">${esc(e.kicker)}</p>
            <h3 class="event-title">${esc(e.title)}</h3>
            <p class="event-when" data-when>${icon('clock')}<span>${esc(describeWhen(e, now))}</span></p>
            ${e.where ? `<p class="event-where">${icon('pin')}<span>${esc(e.where)}</span></p>` : ''}
            <p class="event-summary">${esc(e.summary)}</p>
            ${action || ics ? `<div class="event-actions">${action}${ics}</div>` : ''}
          </div>
        </li>`;
    })
    .join('');
}

/** The announcement in the hero: the first featured event that has not happened yet. */
export function renderAnnouncement(now: Date): string {
  const e = liveEvents(now).find((x) => x.featured);
  if (!e || !e.dates) return '';
  const d = e.dates[0];
  return `
    <a class="announce glass" href="#event-${e.id}" data-ends="${eventEnd(e)}">
      <span class="announce-kicker"><span class="announce-dot" aria-hidden="true"></span>${esc(e.kicker)}</span>
      <span class="announce-title">${esc(e.title)}</span>
      <span class="announce-when">${shortDate(d.start)} · ${clockRange(d)}</span>
      ${icon('arrow', 'icon announce-arrow')}
    </a>`;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2);

export function renderPeople(group: 'elder' | 'staff'): string {
  return people
    .filter((p) => p.group === group)
    .map(
      (p) => `
        <li class="person">
          <span class="person-mark" aria-hidden="true">${esc(initials(p.name))}</span>
          <div>
            <p class="person-name">${esc(p.name)}</p>
            <p class="person-role">${esc(p.role)}</p>
            <a class="person-mail" href="mailto:${esc(p.email)}">${icon('mail')}<span>Email ${esc(p.name.split(' ')[0])}</span></a>
          </div>
        </li>`,
    )
    .join('');
}

export function renderMinistries(): string {
  return site.ministries
    .map(
      (m) => `
        <li>
          <a class="ministry" href="${esc(m.href)}" target="_blank" rel="noopener">
            <span class="ministry-kind">${esc(m.kind)}</span>
            <span class="ministry-name">${esc(m.name)}</span>
            <span class="ministry-url">${esc(new URL(m.href).hostname.replace(/^www\./, ''))}${icon('arrow-up-right')}</span>
          </a>
        </li>`,
    )
    .join('');
}

/** Structured data, so search engines can show service times and events. */
export function renderJsonLd(now: Date): string {
  const place = {
    '@type': 'Place',
    name: site.name,
    address: {
      '@type': 'PostalAddress',
      streetAddress: site.address.street,
      addressLocality: site.address.city,
      addressRegion: site.address.region,
      postalCode: site.address.zip,
      addressCountry: 'US',
    },
  };
  const church = {
    '@context': 'https://schema.org',
    '@type': 'Church',
    name: site.name,
    url: site.url,
    description: site.description,
    telephone: '+1-304-757-9166',
    email: site.email,
    address: place.address,
    sameAs: [site.links.watch, site.links.facebook, site.links.instagram],
    event: liveEvents(now)
      .filter((e) => e.dates)
      .flatMap((e) =>
        e.dates!.map((d) => ({
          '@type': 'Event',
          name: e.title,
          description: e.summary,
          startDate: d.start,
          ...(d.end ? { endDate: d.end } : {}),
          eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
          eventStatus: 'https://schema.org/EventScheduled',
          location: place,
          organizer: { '@type': 'Organization', name: site.name, url: site.url },
        })),
      ),
  };
  return `<script type="application/ld+json">${JSON.stringify(church).replace(/</g, '\\u003c')}</script>`;
}

/**
 * The picture shown before the 3D valley is ready (or if it cannot run): ridges in
 * receding layers and the bridge, as an SVG.
 */
export function renderPoster(): string {
  const W = 1600;
  const H = 900;
  const layers = [
    { y: 470, amp: 50, f: 0.004, fill: '#c98f8f', s: 1 },
    { y: 520, amp: 60, f: 0.005, fill: '#9c6c86', s: 2 },
    { y: 575, amp: 70, f: 0.006, fill: '#6b4c74', s: 3 },
    { y: 630, amp: 80, f: 0.007, fill: '#41315a', s: 4 },
  ];
  const ridge = (l: (typeof layers)[number]) => {
    let d = `M0 ${H}`;
    for (let x = 0; x <= W; x += 20) {
      const dip = 55 * Math.exp(-(((x - W / 2) / 260) ** 2));
      d += ` L${x} ${(l.y + l.amp * fbm(x * l.f + l.s * 9, l.s, 4) + dip).toFixed(1)}`;
    }
    return `<path d="${d} L${W} ${H}Z" fill="${l.fill}"/>`;
  };
  // Gorge walls and the bridge.
  const wall = (side: 1 | -1) => {
    const x0 = W / 2 + side * 120;
    const x1 = W / 2 + side * 520;
    return `<path d="M${x0} ${H} C${x0 + side * 60} 640 ${x1 - side * 120} 420 ${x1} 410 L${side > 0 ? W : 0} 400 L${side > 0 ? W : 0} ${H}Z" fill="#231c35"/>`;
  };
  const deckY = 405;
  const archL = W / 2 - 390;
  const archR = W / 2 + 390;
  const springY = 640;
  const crownY = deckY + 36;
  const arch = `M${archL} ${springY} Q${W / 2} ${2 * crownY - springY} ${archR} ${springY}`;
  let posts = '';
  for (let i = 1; i < 12; i++) {
    const x = archL + ((archR - archL) * i) / 12;
    const t = (x - W / 2) / ((archR - archL) / 2);
    const y = springY + (crownY - springY) * (1 - t * t);
    posts += `M${x.toFixed(0)} ${deckY + 18} V${y.toFixed(0)} `;
  }
  return `
    <svg class="poster" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="poster-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#1d2459"/><stop offset="0.42" stop-color="#9a5c86"/><stop offset="0.6" stop-color="#ffb47e"/>
        </linearGradient>
        <radialGradient id="poster-sun" cx="0.5" cy="0.56" r="0.35">
          <stop offset="0" stop-color="#ffe6c2" stop-opacity="0.95"/><stop offset="1" stop-color="#ffb47e" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#poster-sky)"/>
      <rect width="${W}" height="${H}" fill="url(#poster-sun)"/>
      ${layers.map(ridge).join('')}
      ${wall(-1)}${wall(1)}
      <g fill="none" stroke="#3a2230" stroke-linecap="round">
        <path d="${arch}" stroke-width="14"/>
        <path d="${posts}" stroke-width="5"/>
        <path d="M0 ${deckY} H${W}" stroke-width="12"/>
        <path d="M0 ${deckY + 22} H${W}" stroke-width="5"/>
      </g>
    </svg>`;
}

/** Simple {{token}} values used in index.html. */
export const tokens: Record<string, string> = {
  url: site.url,
  description: esc(site.description),
  phone: site.phone,
  phoneHref: site.phoneHref,
  email: site.email,
  address: esc(addressLine),
  street: esc(site.address.street),
  cityLine: esc(`${site.address.city}, ${site.address.region} ${site.address.zip}`),
  officeHours: esc(site.officeHours),
  year: String(new Date().getFullYear()),
  ...Object.fromEntries(Object.entries(site.links).map(([k, v]) => [k, esc(v)])),
};
