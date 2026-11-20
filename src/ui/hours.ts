import { formatTime, hours, site } from '../data/site';

/** Current weekday (0 = Sunday) and minutes since midnight in the restaurant's time zone. */
function restaurantNow(): { day: number; mins: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: site.timeZone,
    weekday: 'short',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { day, mins: Number(get('hour')) * 60 + Number(get('minute')) };
}

export function openStatus(day: number, mins: number): { open: boolean; html: string } {
  const today = hours[day].spans;
  const current = today.find(([a, b]) => mins >= a && mins < b);
  if (current) {
    const left = current[1] - mins;
    const soon = left <= 45 ? ` (${left} min)` : '';
    return { open: true, html: `<strong>Open now</strong> · until ${formatTime(current[1])}${soon}` };
  }
  const later = today.find(([a]) => a > mins);
  if (later) return { open: false, html: `<strong>Closed right now</strong> · opens ${formatTime(later[0])} today` };
  for (let i = 1; i <= 7; i++) {
    const d = hours[(day + i) % 7];
    if (d.spans.length) {
      const when = i === 1 ? 'tomorrow' : d.day;
      return { open: false, html: `<strong>Closed right now</strong> · opens ${formatTime(d.spans[0][0])} ${when}` };
    }
  }
  return { open: false, html: '<strong>Closed</strong>' };
}

export function initHours(): void {
  const update = () => {
    const { day, mins } = restaurantNow();
    const status = openStatus(day, mins);
    document.querySelectorAll<HTMLElement>('[data-status]').forEach((el) => {
      el.dataset.open = String(status.open);
      el.hidden = false;
      el.querySelector('[data-status-text]')!.innerHTML = status.html;
    });
    document.querySelectorAll<HTMLElement>('.hours-table tr').forEach((tr) => {
      tr.classList.toggle('today', Number(tr.dataset.day) === day);
    });
  };
  update();
  setInterval(update, 60_000);
}
