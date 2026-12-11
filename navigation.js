const assetRoot = new URL('.', document.currentScript.src);
const mobileMenu = window.matchMedia('(max-width: 64rem)');

function createProfiles() {
  const profiles = document.createElement('nav');
  profiles.className = 'profile-links';
  profiles.setAttribute('aria-label', 'Practice profiles');
  const profilesByPlatform = [
    ['Instagram', 'instagram', 'https://www.instagram.com/theburlingtonctdentist/'],
    ['Facebook', 'facebook-f', 'https://www.facebook.com/DrBBrenner/'],
    ['YouTube', 'youtube', 'https://www.youtube.com/@BethaneyBrennerDMD'],
    ['Google Maps', 'google', 'https://www.google.com/maps/place/?q=place_id:ChIJOT3dvJKk54kRzEq1qJ1ZjSE'],
    ['Yelp', 'yelp', 'https://www.yelp.com/biz/bethaney-b-brenner-dmd-burlington']
  ];
  for (const [name, file, url] of profilesByPlatform) {
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('aria-label', name);
    link.title = name;
    link.dataset.mobileHeader = String(['Instagram', 'Facebook', 'YouTube'].includes(name));
    const icon = document.createElement('span');
    icon.style.maskImage = `url("${new URL('assets/social-' + file + '.svg', assetRoot)}")`;
    link.append(icon);
    profiles.append(link);
  }
  return profiles;
}

function initializeHeader(header) {
  const toggle = header.querySelector('.nav-toggle');
  const menu = header.querySelector('.primary-nav');
  const brand = header.querySelector('.brand');
  brand.setAttribute('aria-label', brand.textContent.trim().replace('Dentist', 'Dentist '));
  const profiles = createProfiles();
  header.insertBefore(profiles, header.querySelector('.phone'));

  const dialog = document.createElement('dialog');
  // Row-top coordinates in CSS pixels, measured from the visible viewport.
  const rowPositions = [[667, 60], [750, 99], [812, 140], [844, 163], [932, 230]];
  function alignFirstMenuRow() {
    if (!dialog.open) return;
    const area = dialog.querySelector('.menu-scroll');
    const height = dialog.getBoundingClientRect().height;
    let top = rowPositions[0][1];
    for (let i = 1; i < rowPositions.length; i++) {
      const [low, start] = rowPositions[i - 1];
      const [high, end] = rowPositions[i];
      const fraction = Math.max(0, Math.min(1, (height - low) / (high - low)));
      top += fraction * (end - start);
    }
    const space = Math.max(0, top - area.getBoundingClientRect().top);
    area.style.setProperty('--menu-leading-space', space + 'px');
  }
  const rowObserver = new ResizeObserver(alignFirstMenuRow);
  rowObserver.observe(dialog);
  dialog.id = 'mobile-navigation';
  dialog.className = 'navigation-dialog';
  dialog.setAttribute('aria-label', 'Site navigation');
  toggle.setAttribute('aria-controls', dialog.id);
  dialog.innerHTML = `<div class="menu-heading">
    <button type="button" class="menu-close" aria-label="Close navigation" autofocus></button>
  </div><div class="menu-scroll"><div class="menu-content"></div></div>`;
  document.body.append(dialog);
  const heading = dialog.querySelector('.menu-heading');
  const close = heading.querySelector('.menu-close');
  const logo = brand.cloneNode(true);
  heading.prepend(logo);
  const content = dialog.querySelector('.menu-content');
  const staff = document.createElement('a');
  staff.href = new URL('admin/', assetRoot).href;
  staff.textContent = 'Staff login';
  staff.className = 'staff-login';
  menu.append(staff);
  content.append(profiles.cloneNode(true));
  dialog.insertAdjacentHTML('beforeend', '<p class="menu-credit"><span>POWERED BY</span> <a href="https://reimagebs.com" target="_blank" rel="noopener noreferrer">REIMAGE</a></p>');
  header.classList.add('has-menu');

  function alignControls() {
    const rect = toggle.getBoundingClientRect();
    close.style.left = (rect.left + rect.width / 2) + 'px';
    close.style.top = (rect.top + rect.height / 2) + 'px';
    const height = header.getBoundingClientRect().height;
    document.documentElement.style.setProperty('--mobile-header-height', height + 'px');
  }
  const observer = new ResizeObserver(() => {
    if (mobileMenu.matches) alignControls();
  });
  observer.observe(header);

  let scrollX, scrollY;
  function dismiss() {
    if (!dialog.open) return;
    dialog.close();
    toggle.after(menu);
    toggle.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('navigation-locked');
    if (mobileMenu.matches) toggle.focus({preventScroll: true});
    window.scrollTo({left: scrollX, top: scrollY, behavior: 'instant'});
  }

  toggle.addEventListener('click', () => {
    scrollX = window.scrollX;
    scrollY = window.scrollY;
    alignControls();
    content.prepend(menu);
    toggle.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('navigation-locked');
    dialog.showModal();
    alignFirstMenuRow();
    rowObserver.observe(dialog.querySelector('.menu-scroll'), {box: 'border-box'});
    dialog.querySelector('.menu-scroll').scrollTop = 0;
    close.focus({preventScroll: true});
  });
  close.addEventListener('click', dismiss);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    dismiss();
  });
  dialog.addEventListener('click', event => {
    if (event.target.closest('a') && !event.target.closest('.menu-credit')) dismiss();
  });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const controls = dialog.querySelectorAll('a[href], button');
    const current = Array.from(controls).indexOf(document.activeElement);
    const next = (current + (event.shiftKey ? -1 : 1) + controls.length) % controls.length;
    event.preventDefault();
    controls[next].focus();
  });
  mobileMenu.addEventListener('change', () => {
    if (!mobileMenu.matches) dismiss();
  });
}

initializeHeader(document.querySelector('.site-header'));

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

function initializeFooter() {
  const mobile = matchMedia('(max-width: 640px)');
  const sections = document.querySelectorAll('.footer-grid section');
  function adaptGroups() {
    sections.forEach((section, index) => {
      const heading = section.querySelector('h2');
      const list = section.querySelector('ul');
      const label = heading.textContent;
      if (!mobile.matches) {
        heading.textContent = label;
        list.hidden = false;
        return;
      }
      const button = document.createElement('button');
      list.id = 'footer-group-' + index;
      list.hidden = true;
      button.type = 'button';
      button.textContent = label;
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-controls', list.id);
      button.addEventListener('click', () => {
        list.hidden = !list.hidden;
        button.setAttribute('aria-expanded', String(!list.hidden));
      });
      heading.replaceChildren(button);
    });
  }
  adaptGroups();
  mobile.addEventListener('change', adaptGroups);
}

function initializeReviewPreferences() {
  const key = 'brenner-allow-review-images';
  const form = document.getElementById('review-preferences');
  const images = document.querySelectorAll('[data-review-image]');
  if (!form && !images.length) return;

  function apply() {
    let allowed = false;
    try { allowed = localStorage.getItem(key) === 'yes'; } catch { /* Storage is optional. */ }
    if (form) form.elements.reviewImages.checked = allowed;
    for (const image of images) {
      image.hidden = !allowed;
      if (allowed) image.src = image.dataset.reviewImage;
      else image.removeAttribute('src');
    }
  }
  apply();
  window.addEventListener('pageshow', apply);
  window.addEventListener('storage', event => {
    if (!event.key || event.key === key) apply();
  });
  if (form) {
    form.hidden = false;
    form.addEventListener('submit', event => {
      event.preventDefault();
      const status = form.querySelector('output');
      try {
        localStorage.setItem(key, form.elements.reviewImages.checked ? 'yes' : 'no');
        status.textContent = 'Preference saved on this browser.';
      } catch {
        apply();
        status.textContent = 'Your browser could not save this preference.';
      }
    });
  }
}

initializeFooter();
initializeReviewPreferences();

const treatmentDirectory = document.querySelector('.treatment-groups');
if (treatmentDirectory) {
  const wide = matchMedia('(min-width:56rem)');
  const arrange = () => {
    for (const group of treatmentDirectory.querySelectorAll('details')) group.open = wide.matches;
  };
  arrange();
  wide.addEventListener('change', arrange);
}


// Keep the original anchor list available to readers without JavaScript.
const contents = document.querySelector('.treatment-body > .contents');
if (contents) {
  const picker = document.createElement('form');
  picker.className = 'section-picker';
  const label = document.createElement('label');
  label.htmlFor = 'treatment-section';
  label.textContent = 'Jump to section';
  const select = document.createElement('select');
  select.id = label.htmlFor;
  for (const link of contents.querySelectorAll('a[href^="#"]')) {
    const target = document.getElementById(link.hash.slice(1));
    if (target) select.add(new Option(link.textContent.trim(), link.hash));
  }
  const go = document.createElement('button');
  go.type = 'submit';
  go.textContent = 'Go';
  picker.addEventListener('submit', event => {
    event.preventDefault();
    const heading = document.getElementById(select.value.slice(1));
    if (!heading) return;
    location.hash = select.value;
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
    heading.scrollIntoView({block:'start'});
  });
  if (select.length) {
    picker.append(label, select, go);
    contents.replaceWith(picker);
  }
}
