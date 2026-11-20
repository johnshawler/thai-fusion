/** Header state, section highlighting, click-to-load map and small page chrome. */
export function initChrome(): void {
  const header = document.querySelector<HTMLElement>('.site-header')!;
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Highlight the nav link for the section in view.
  const links = [...document.querySelectorAll<HTMLAnchorElement>('.site-nav a')];
  const byId = new Map(links.map((a) => [a.hash.slice(1), a]));
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const link = byId.get(e.target.id);
        if (!link) continue;
        if (e.isIntersecting) {
          links.forEach((a) => a.removeAttribute('aria-current'));
          link.setAttribute('aria-current', 'true');
        } else {
          link.removeAttribute('aria-current');
        }
      }
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  byId.forEach((_, id) => {
    const el = document.getElementById(id);
    if (el) io.observe(el);
  });

  // The map is a third-party embed, so it only loads when asked for.
  const mapBtn = document.querySelector<HTMLButtonElement>('.map-load');
  mapBtn?.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.src = mapBtn.dataset.mapSrc!;
    frame.title = 'Map showing the location of Thai Fusion';
    frame.loading = 'lazy';
    frame.referrerPolicy = 'no-referrer-when-downgrade';
    mapBtn.parentElement!.append(frame);
    mapBtn.remove();
  });

  const year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());
}
