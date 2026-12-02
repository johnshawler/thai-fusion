/** The "next gathering" line in the hero, in Teays Valley time whatever the visitor's time zone. */
import { site } from '../data/site';
import { localParts } from '../lib/time';

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export function describeNextGathering(now: Date): { text: string; live: boolean } {
  const p = localParts(now);
  const t = p.h * 60 + p.mi;
  const start = minutes(site.sunday.start);
  const end = minutes(site.sunday.end);
  const time = '10:30am';
  if (p.wd === 0 && t >= start && t < end) return { text: 'Happening now · join us or watch online', live: true };
  if (p.wd === 0 && t < start) return { text: `Today at ${time}`, live: false };
  const days = (7 - p.wd) % 7 || 7;
  if (days === 1) return { text: `Tomorrow at ${time}`, live: false };
  if (days <= 6 && p.wd !== 0) return { text: `This Sunday at ${time} · ${days} days away`, live: false };
  return { text: `Next Sunday at ${time}`, live: false };
}

export function initNextGathering(): void {
  const el = document.querySelector<HTMLElement>('[data-next-gathering]');
  const text = el?.querySelector<HTMLElement>('[data-next-text]');
  if (!el || !text) return;
  const update = () => {
    const { text: t, live } = describeNextGathering(new Date());
    text.textContent = t;
    el.classList.toggle('is-live', live);
  };
  update();
  setInterval(update, 60_000);
}
