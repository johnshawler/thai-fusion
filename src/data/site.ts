/** Business facts, taken from thaifusionwv.com. Edit here; the page and the SEO data update together. */
export const site = {
  name: 'Thai Fusion',
  tagline: 'Thai & Sushi Bar',
  description:
    'Thai Fusion is a Thai kitchen and sushi bar in Barboursville, WV. Curries, noodles, stir-fry, sushi rolls, sashimi and lunch specials. Call (304) 948-6923 to reserve.',
  url: 'https://www.thaifusionwv.com',
  phone: '(304) 948-6923',
  phoneHref: 'tel:+13049486923',
  email: 'thaifusionwv@gmail.com',
  facebook: 'https://www.facebook.com/thaifusionwv',
  address: {
    street: '940 Lauren Christian Dr',
    city: 'Barboursville',
    region: 'WV',
    zip: '25504',
  },
  /** IANA zone used for the live "open now" status. */
  timeZone: 'America/New_York',
} as const;

export const addressLine = `${site.address.street}, ${site.address.city}, ${site.address.region} ${site.address.zip}`;
export const mapsQuery = encodeURIComponent(`${site.name}, ${addressLine}`);
export const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${mapsQuery}`;
export const mapEmbedUrl = `https://www.google.com/maps?q=${mapsQuery}&output=embed`;

/** Minutes since midnight. Index 0 = Sunday. */
export type Span = [open: number, close: number];
const t = (h: number, m = 0) => h * 60 + m;

export const hours: { day: string; short: string; spans: Span[] }[] = [
  { day: 'Sunday', short: 'Sun', spans: [[t(12), t(20)]] },
  { day: 'Monday', short: 'Mon', spans: [] },
  { day: 'Tuesday', short: 'Tue', spans: [[t(11), t(15)], [t(16, 30), t(21)]] },
  { day: 'Wednesday', short: 'Wed', spans: [[t(11), t(15)], [t(16, 30), t(21)]] },
  { day: 'Thursday', short: 'Thu', spans: [[t(11), t(15)], [t(16, 30), t(21)]] },
  { day: 'Friday', short: 'Fri', spans: [[t(11), t(15)], [t(16, 30), t(21)]] },
  { day: 'Saturday', short: 'Sat', spans: [[t(12), t(21)]] },
];

export function formatTime(mins: number): string {
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const h = ((h24 + 11) % 12) + 1;
  return `${h}${m ? ':' + String(m).padStart(2, '0') : ''} ${h24 < 12 ? 'AM' : 'PM'}`;
}
