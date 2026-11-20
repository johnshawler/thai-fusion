/**
 * Build-time HTML rendering. vite.config.ts calls these and injects the result into
 * index.html, so the menu, hours and structured data ship as real markup: readable
 * by search engines and usable before (or without) JavaScript.
 */
import { menu, menuNotes, taste, type Category, type Item, type Tag } from './data/menu.ts';
import { addressLine, directionsUrl, formatTime, hours, mapEmbedUrl, site } from './data/site.ts';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const icon = (id: string, cls = '') => `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;

const TAG_LABEL: Record<Tag, string> = { spicy: 'Spicy', raw: 'Contains raw fish' };
const tagHtml = (tags: Tag[] = []) =>
  tags
    .map((t) => `<span class="tag tag-${t}" title="${TAG_LABEL[t]}">${icon(t === 'spicy' ? 'chili' : 'fish')}<span class="sr">${TAG_LABEL[t]}</span></span>`)
    .join('');

function itemHtml(it: Item): string {
  const search = esc(`${it.name} ${it.desc ?? ''}`.toLowerCase());
  const thumb = it.img
    ? `<button class="item-thumb" type="button" data-img="${it.img}" aria-label="View photo: ${esc(it.name)}"><img src="images/${it.img}-sm.webp" width="320" height="320" loading="lazy" decoding="async" alt=""></button>`
    : `<span class="item-thumb item-thumb-empty" aria-hidden="true"></span>`;
  return `<li class="item" data-search="${search}"${it.desc ? ` data-desc="${esc(it.desc)}"` : ''}>
  ${thumb}
  <div class="item-body">
    <div class="item-head">
      <h4 class="item-name">${esc(it.name)}${tagHtml(it.tags)}</h4>
      <span class="item-dots" aria-hidden="true"></span>
      ${it.price ? `<span class="item-price">${esc(it.price)}</span>` : ''}
    </div>
    ${it.season ? `<span class="item-season">${esc(it.season)} seasonal</span>` : ''}
    ${it.desc ? `<p class="item-desc">${esc(it.desc)}</p>` : ''}
  </div>
</li>`;
}

function categoryHtml(c: Category): string {
  let body = '';
  if (c.items) {
    const plain = c.items.every((i) => !i.img && !i.desc);
    body += `<ul class="items${plain ? ' items-plain' : ''}">${c.items.map(itemHtml).join('\n')}</ul>`;
  }
  if (c.table) {
    body += `<table class="price-table">
  <thead><tr><th scope="col"><span class="sr">Fish</span></th><th scope="col">${c.table.cols[0]}</th><th scope="col">${c.table.cols[1]}</th></tr></thead>
  <tbody>${c.table.rows
    .map(([n, a, b]) => `<tr class="item" data-search="${esc(n.toLowerCase())}"><th scope="row">${esc(n)}</th><td>${a}</td><td>${b}</td></tr>`)
    .join('')}</tbody>
</table>`;
  }
  if (c.sets) {
    body += `<ul class="sets">${c.sets
      .map((s) => {
        const lists = (s.lists ?? [])
          .map(
            (l) => `<div class="set-list">${l.title ? `<h5>${esc(l.title)}</h5>` : ''}<ul>${l.items
              .map((i) => `<li>${esc(i.name)}${tagHtml(i.tags)}</li>`)
              .join('')}</ul></div>`,
          )
          .join('');
        const search = esc(`${s.name} ${s.desc ?? ''} ${(s.lists ?? []).flatMap((l) => l.items.map((i) => i.name)).join(' ')}`.toLowerCase());
        return `<li class="set item" data-search="${search}">
  <div class="item-head"><h4 class="item-name">${esc(s.name)}</h4><span class="item-dots" aria-hidden="true"></span><span class="item-price">${esc(s.price)}</span></div>
  ${s.desc ? `<p class="item-desc">${esc(s.desc)}</p>` : ''}
  ${lists ? `<div class="set-lists">${lists}</div>` : ''}
</li>`;
      })
      .join('\n')}</ul>`;
  }
  if (c.photos) {
    body += `<div class="cat-photos">${c.photos
      .map((p) => `<img src="images/${p.img}.webp" width="960" height="722" loading="lazy" decoding="async" alt="${esc(p.alt)}">`)
      .join('')}</div>`;
  }
  return `<section class="cat" id="${c.id}" aria-labelledby="${c.id}-h">
  <header class="cat-head">
    <h3 id="${c.id}-h">${esc(c.title)}</h3>
    ${c.note ? `<p class="cat-note">${esc(c.note)}</p>` : ''}
  </header>
  ${body}
</section>`;
}

export function renderMenu(): string {
  const tabs = menu
    .map(
      (k, i) =>
        `<button class="tab" role="tab" type="button" id="tab-${k.id}" aria-controls="panel-${k.id}" aria-selected="${i === 0}" data-kitchen="${k.id}">${esc(k.label)}</button>`,
    )
    .join('');
  const chips = menu
    .map(
      (k, i) =>
        `<nav class="chips" data-kitchen="${k.id}" aria-label="${esc(k.label)} sections"${i ? ' hidden' : ''}>${k.categories
          .map((c) => `<a class="chip" href="#${c.id}">${esc(c.title)}</a>`)
          .join('')}</nav>`,
    )
    .join('');
  const panels = menu
    .map(
      (k) => `<div class="panel" role="tabpanel" id="panel-${k.id}" aria-labelledby="tab-${k.id}" data-kitchen="${k.id}">
  <p class="panel-blurb"><span class="panel-label">${esc(k.label)}</span>${esc(k.blurb)}</p>
  ${k.categories.map(categoryHtml).join('\n')}
</div>`,
    )
    .join('\n');
  return `<div class="menu-bar">
  <div class="menu-bar-row">
    <div class="tabs" role="tablist" aria-label="Menus">${tabs}</div>
    <label class="search">${icon('search')}<span class="sr">Search the menu</span><input type="search" id="menu-search" placeholder="Search dishes" autocomplete="off" enterkeyhint="search"></label>
  </div>
  ${chips}
</div>
<p class="menu-empty" id="menu-empty" hidden>No dishes match that search. <button type="button" class="link" id="menu-clear">Clear search</button></p>
<div class="panels">${panels}</div>
<ul class="menu-notes">
  <li>${icon('chili')}<span>Spicy. ${esc(menuNotes[0])}</span></li>
  <li>${icon('fish')}<span>Contains raw fish. ${esc(menuNotes[2])}</span></li>
  <li>${icon('info')}<span>${esc(menuNotes[1])}</span></li>
</ul>`;
}

export function renderTaste(): string {
  return taste
    .map(
      (t) => `<li><a class="taste-card" href="#${t.target}"><img src="images/${t.img}.webp" width="960" height="960" loading="lazy" decoding="async" alt=""><span>${esc(t.name)}</span></a></li>`,
    )
    .join('\n');
}

export function renderHours(): string {
  // Display Monday-first, like the original site.
  const order = [1, 2, 3, 4, 5, 6, 0];
  return order
    .map((d) => {
      const h = hours[d];
      const spans = h.spans.length
        ? h.spans.map(([a, b]) => `<span>${formatTime(a)} – ${formatTime(b)}</span>`).join('')
        : `<span class="closed">Closed</span>`;
      return `<tr data-day="${d}"><th scope="row">${h.day}</th><td>${spans}</td></tr>`;
    })
    .join('\n');
}

export function renderJsonLd(): string {
  const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: site.name,
    description: site.description,
    url: site.url,
    telephone: '+1-304-948-6923',
    email: site.email,
    servesCuisine: ['Thai', 'Japanese', 'Sushi'],
    acceptsReservations: true,
    image: `${site.url}/images/sushi-front.webp`,
    hasMenu: `${site.url}/#menu`,
    sameAs: [site.facebook],
    address: {
      '@type': 'PostalAddress',
      streetAddress: site.address.street,
      addressLocality: site.address.city,
      addressRegion: site.address.region,
      postalCode: site.address.zip,
      addressCountry: 'US',
    },
    openingHoursSpecification: hours.flatMap((h) =>
      h.spans.map(([a, b]) => ({
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: `https://schema.org/${h.day}`,
        opens: hhmm(a),
        closes: hhmm(b),
      })),
    ),
  };
  return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
}

export const tokens: Record<string, string> = {
  phone: site.phone,
  phoneHref: site.phoneHref,
  email: site.email,
  address: addressLine,
  street: site.address.street,
  cityLine: `${site.address.city}, ${site.address.region} ${site.address.zip}`,
  directionsUrl: esc(directionsUrl),
  mapEmbedUrl: esc(mapEmbedUrl),
  facebook: site.facebook,
  description: esc(site.description),
  url: site.url,
};
