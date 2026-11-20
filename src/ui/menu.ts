/** Menu tabs, search, section chips and the dish photo dialog. Markup is prerendered at build time. */
export function initMenu(): void {
  const root = document.querySelector<HTMLElement>('#menu');
  if (!root) return;

  const tabs = [...root.querySelectorAll<HTMLButtonElement>('.tab')];
  const panels = [...root.querySelectorAll<HTMLElement>('.panel')];
  const chipNavs = [...root.querySelectorAll<HTMLElement>('.chips')];
  const search = root.querySelector<HTMLInputElement>('#menu-search')!;
  const empty = root.querySelector<HTMLElement>('#menu-empty')!;
  const bar = root.querySelector<HTMLElement>('.menu-bar')!;
  let active = tabs[0].dataset.kitchen!;

  const paint = () => {
    const q = search.value.trim().toLowerCase();
    const searching = q.length > 0;
    root.classList.toggle('searching', searching);
    let total = 0;
    for (const panel of panels) {
      let panelHits = 0;
      for (const cat of panel.querySelectorAll<HTMLElement>('.cat')) {
        let hits = 0;
        for (const item of cat.querySelectorAll<HTMLElement>('.item')) {
          const match = !searching || item.dataset.search!.includes(q);
          item.hidden = !match;
          if (match) hits++;
        }
        cat.hidden = hits === 0;
        panelHits += hits;
      }
      // While searching, every kitchen with a match is shown.
      panel.hidden = searching ? panelHits === 0 : panel.dataset.kitchen !== active;
      total += panelHits;
    }
    empty.hidden = total > 0;
    for (const tab of tabs) {
      const on = !searching && tab.dataset.kitchen === active;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on || (searching && tab === tabs[0]) ? 0 : -1;
    }
    for (const nav of chipNavs) nav.hidden = searching || nav.dataset.kitchen !== active;
  };

  const transition = (fn: () => void) => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce && 'startViewTransition' in document) document.startViewTransition(fn);
    else fn();
  };

  const select = (kitchen: string, scrollTo?: string) => {
    const changed = kitchen !== active || search.value !== '';
    active = kitchen;
    search.value = '';
    const after = () => {
      const target = scrollTo ? document.getElementById(scrollTo) : null;
      if (target) target.scrollIntoView({ block: 'start' });
      else if (bar.getBoundingClientRect().top <= headerH() + 1) root.querySelector('.panels')!.scrollIntoView({ block: 'start' });
    };
    if (changed && !scrollTo) transition(() => { paint(); after(); });
    else { paint(); after(); }
  };
  const headerH = () => document.querySelector<HTMLElement>('.site-header')!.offsetHeight;

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab.dataset.kitchen!));
    tab.addEventListener('keydown', (e) => {
      const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      const next = tabs[(i + dir + tabs.length) % tabs.length];
      next.focus();
      select(next.dataset.kitchen!);
    });
  });

  search.addEventListener('input', paint);
  root.querySelector('#menu-clear')!.addEventListener('click', () => { search.value = ''; paint(); search.focus(); });

  // Any in-page link to a menu category (chips, the photo strip, a shared URL) opens the right kitchen first.
  const openHash = (hash: string): boolean => {
    const cat = hash ? root.querySelector<HTMLElement>(`.cat[id="${CSS.escape(hash)}"]`) : null;
    if (!cat) return false;
    select(cat.closest<HTMLElement>('.panel')!.dataset.kitchen!, hash);
    return true;
  };
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (a && openHash(a.hash.slice(1))) {
      e.preventDefault();
      history.replaceState(null, '', a.hash);
    }
  });

  // Scroll spy for the chips.
  const chipFor = new Map<string, HTMLAnchorElement>();
  root.querySelectorAll<HTMLAnchorElement>('.chip').forEach((c) => chipFor.set(c.hash.slice(1), c));
  const spy = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        chipFor.forEach((c) => c.removeAttribute('aria-current'));
        const chip = chipFor.get(e.target.id);
        if (!chip) continue;
        chip.setAttribute('aria-current', 'true');
        const nav = chip.parentElement!;
        nav.scrollTo({ left: chip.offsetLeft - nav.clientWidth / 2 + chip.clientWidth / 2, behavior: 'smooth' });
      }
    },
    { rootMargin: '-30% 0px -65% 0px' },
  );
  root.querySelectorAll('.cat').forEach((c) => spy.observe(c));

  // Dish photo dialog.
  const dialog = document.querySelector<HTMLDialogElement>('#dish')!;
  const dImg = dialog.querySelector<HTMLImageElement>('#dish-img')!;
  root.addEventListener('click', (e) => {
    const btn = (e.target as Element).closest<HTMLButtonElement>('button.item-thumb');
    if (!btn) return;
    const item = btn.closest<HTMLElement>('.item')!;
    const name = item.querySelector('.item-name')!;
    dImg.src = btn.querySelector('img')!.src; // instant low-res, then swap
    const full = new Image();
    full.src = `images/${btn.dataset.img}.webp`;
    full.decode().then(() => { if (dialog.open) dImg.src = full.src; }).catch(() => {});
    dImg.alt = name.firstChild?.textContent ?? '';
    dialog.querySelector('#dish-name')!.innerHTML = name.innerHTML;
    dialog.querySelector('#dish-price')!.textContent = item.querySelector('.item-price')?.textContent ?? '';
    dialog.querySelector('#dish-desc')!.textContent = item.dataset.desc ?? '';
    dialog.showModal();
  });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  paint();
  if (location.hash) openHash(location.hash.slice(1));
}
