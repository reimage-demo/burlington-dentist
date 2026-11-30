const header = document.querySelector('.site-header');
const toggle = header.querySelector('.nav-toggle');
const menu = document.getElementById('main-navigation');

function setOpen(open) {
  header.classList.toggle('nav-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
}

header.classList.add('has-menu');
toggle.addEventListener('click', () => setOpen(!header.classList.contains('nav-open')));
menu.addEventListener('click', event => {
  if (event.target.closest('a')) setOpen(false);
});
document.addEventListener('click', event => {
  if (!header.contains(event.target)) setOpen(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('nav-open')) {
    setOpen(false);
    toggle.focus();
  }
});
header.addEventListener('focusout', event => {
  if (!header.contains(event.relatedTarget)) setOpen(false);
});
window.matchMedia('(max-width: 840px)').addEventListener('change', () => setOpen(false));

function enableScrollReveal() {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches || !window.IntersectionObserver) return;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-revealed');
      observer.unobserve(entry.target);
    }
  }, {rootMargin: '0px 0px -3% 0px'});
  const targets = document.querySelectorAll('.home-visit > div, #services > h2, .cards article, .coverage > div, .doctor > *, .resources > div, .affiliations, .reading > :is(p,h2,h3,figure,img), .archive-grid article');
  for (const target of targets) {
    if (target.getBoundingClientRect().top <= window.innerHeight) continue;
    target.classList.add('scroll-reveal');
    observer.observe(target);
  }
  motion.addEventListener('change', () => {
    if (!motion.matches) return;
    observer.disconnect();
    targets.forEach(target => target.classList.remove('scroll-reveal'));
  });
}
enableScrollReveal();
