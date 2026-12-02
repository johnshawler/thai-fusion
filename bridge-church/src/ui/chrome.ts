/** Header: solid once the page scrolls, highlights the current section, closes the mobile menu on navigation. */
export function initChrome(): void {
  const header = document.querySelector<HTMLElement>('.site-header')!;
  const nav = document.querySelector<HTMLElement>('#site-nav')!;

  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Close the full-screen menu after choosing a link.
  nav.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a') && nav.matches(':popover-open')) nav.hidePopover();
  });

  // Mark the nav link for the section in view.
  const links = new Map<string, HTMLAnchorElement>();
  nav.querySelectorAll<HTMLAnchorElement>(':scope > a[href^="#"]').forEach((a) => links.set(a.hash.slice(1), a));
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        links.forEach((a) => a.removeAttribute('aria-current'));
        links.get(e.target.id)?.setAttribute('aria-current', 'true');
      }
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  // Watch every section, so the highlight clears over sections without a nav link.
  document.querySelectorAll('main > section[id]').forEach((el) => io.observe(el));
}
