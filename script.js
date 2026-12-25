// Header shadow on scroll
const header = document.querySelector('.site-header');
const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

// Mobile menu
const menuBtn = document.querySelector('.menu-btn');
const links = document.querySelector('.nav-links');
// Opening the menu locks the page behind it so only the menu scrolls
const setMenu = (open) => {
  links.classList.toggle('open', open);
  document.documentElement.classList.toggle('menu-open', open);
  if (menuBtn) menuBtn.setAttribute('aria-expanded', open);
  if (open) links.scrollTop = 0;
};
if (menuBtn) {
  menuBtn.addEventListener('click', () => setMenu(!links.classList.contains('open')));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && links.classList.contains('open') && !links.querySelector('.nav-item.open')) { setMenu(false); menuBtn.focus(); }
  });
}

// Dropdown menus: hover or click on desktop, tap to expand on mobile
(() => {
  const items = [...document.querySelectorAll('.nav-item')];
  if (!items.length) return;
  const desktop = matchMedia('(min-width:901px)');
  const btn = (it) => it.querySelector('.nav-top');
  const set = (it, open) => {
    clearTimeout(it._t);
    it.classList.toggle('open', open);
    btn(it).setAttribute('aria-expanded', open);
    if (!open) it._hover = false;
  };
  const closeAll = (except) => items.forEach((it) => { if (it !== except) set(it, false); });
  items.forEach((it) => {
    btn(it).addEventListener('click', () => {
      // A click right after hover opened the menu keeps it open
      if (it._hover) { it._hover = false; return; }
      const open = !it.classList.contains('open');
      closeAll(it);
      set(it, open);
      if (open && !desktop.matches) it.scrollIntoView({ block: 'nearest' });
      if (open && !desktop.matches && it.getBoundingClientRect().top < 76) it.scrollIntoView({ block: 'start' });
    });
    it.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || !desktop.matches) return;
      clearTimeout(it._t);
      if (it.classList.contains('open')) return;
      // When another menu is open, wait briefly so passing over a label doesn't swap menus
      const busy = items.some((i) => i.classList.contains('open'));
      it._t = setTimeout(() => { closeAll(it); set(it, true); it._hover = true; }, busy ? 160 : 0);
    });
    it.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse' || !desktop.matches) return;
      clearTimeout(it._t);
      it._t = setTimeout(() => set(it, false), 220);
    });
    it.addEventListener('focusout', (e) => {
      if (desktop.matches && e.relatedTarget && !it.contains(e.relatedTarget)) set(it, false);
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const it = items.find((i) => i.classList.contains('open'));
    if (!it) return;
    const inside = it.contains(document.activeElement);
    set(it, false);
    if (inside) btn(it).focus();
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.nav-item')) closeAll(); });
  // Close everything after choosing a link, including links to the same page
  links.addEventListener('click', (e) => {
    if (!e.target.closest('a')) return;
    closeAll();
    setMenu(false);
  });
  desktop.addEventListener('change', () => { closeAll(); setMenu(false); });
})();

// Company switcher (home page)
const tabs = document.querySelectorAll('.tab');
const panels = document.querySelectorAll('.panel');
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => select(i));
  tab.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); select((i + 1) % tabs.length, true); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); select((i - 1 + tabs.length) % tabs.length, true); }
  });
});
function select(index, focus) {
  tabs.forEach((t, i) => {
    t.setAttribute('aria-selected', i === index);
    t.tabIndex = i === index ? 0 : -1;
  });
  panels.forEach((p, i) => { p.hidden = i !== index; });
  if (focus) tabs[index].focus();
}
if (tabs.length) select(0);


// ---------- Home page motion ----------
(() => {
  const main = document.querySelector('.home-main');
  if (!main) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // Typed line in the hero
  const typed = document.getElementById('typed');
  if (typed && !reduce) {
    const words = ['custom courses.', 'expert workshops.', 'your own LMS.', 'instructor training.', 'learning that sticks.'];
    let w = 0, c = words[0].length, del = true, first = true;
    (function tick() {
      const word = words[w];
      typed.textContent = word.slice(0, c);
      let d = del ? 38 : 75;
      if (first) { first = false; setTimeout(tick, 2200); return; }
      if (del && c === 0) { del = false; w = (w + 1) % words.length; d = 380; }
      else if (!del && c === words[w].length) { del = true; d = 1700; }
      else c += del ? -1 : 1;
      setTimeout(tick, d);
    })();
  }

  // Scroll progress bar
  const bar = document.createElement('div');
  bar.className = 'progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.prepend(bar);
  const prog = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h) : 0})`;
  };
  prog();
  addEventListener('scroll', prog, { passive: true });

  // LMS loading demo
  const stage = document.querySelector('.lms-stage');
  if (stage) {
    const fill = stage.querySelector('.boot-fill');
    const pct = stage.querySelector('.boot-pct');
    const msg = stage.querySelector('.boot-msg');
    const toast = stage.querySelector('.lms-toast');
    const steps = [[0, 'Connecting to your database…'], [28, 'Loading courses and content…'], [58, 'Syncing learners and progress…'], [86, 'Preparing your portal…'], [100, 'Ready']];
    const counters = stage.querySelectorAll('[data-count]');
    let token = 0;

    const setCounts = (my, animate) => counters.forEach((el) => {
      const to = +el.dataset.count, suf = el.dataset.suf || '';
      const show = (v) => { el.textContent = Math.round(v).toLocaleString('en-CA') + suf; };
      if (!animate) return show(to);
      show(0);
      const t0 = performance.now();
      (function f(now) {
        const t = Math.min(1, (now - t0) / 1400);
        show(to * (1 - Math.pow(1 - t, 3)));
        if (t < 1 && my === token) requestAnimationFrame(f);
      })(t0);
    });

    const finalState = () => {
      stage.classList.add('app', 'loaded');
      fill.style.width = '100%'; pct.textContent = '100%'; msg.textContent = 'Ready';
      setCounts(token, false);
    };

    async function run() {
      const my = ++token;
      stage.classList.remove('app', 'loaded', 'toast-on');
      fill.style.width = '0%'; pct.textContent = '0%'; msg.textContent = steps[0][1];
      setCounts(my, false);
      const dur = 3600, t0 = performance.now();
      await new Promise((res) => {
        (function f(now) {
          if (my !== token) return res();
          const t = Math.min(1, (now - t0) / dur);
          const p = Math.round(100 * (0.5 - 0.5 * Math.cos(Math.PI * t)));
          fill.style.width = p + '%'; pct.textContent = p + '%';
          msg.textContent = [...steps].reverse().find((s) => p >= s[0])[1];
          t < 1 ? requestAnimationFrame(f) : res();
        })(t0);
      });
      if (my !== token) return;
      await wait(450); if (my !== token) return;
      stage.classList.add('app');
      await wait(1300); if (my !== token) return;
      stage.classList.add('loaded');
      setCounts(my, true);
      await wait(1900); if (my !== token) return;
      stage.classList.add('toast-on');
      await wait(4500); if (my !== token) return;
      stage.classList.remove('toast-on');
    }

    const replay = document.getElementById('lms-replay');
    if (reduce) {
      finalState();
    } else {
      if (replay) replay.addEventListener('click', run);
      const io = new IntersectionObserver((es) => {
        if (es[0].isIntersecting) { io.disconnect(); run(); }
      }, { threshold: 0.4 });
      io.observe(stage);
    }
  }

  // Word-by-word headings + scroll reveals
  if (reduce || !('IntersectionObserver' in window)) return;
  try {
    const splitWords = (h) => {
      const text = h.textContent.trim();
      h.setAttribute('aria-label', text);
      h.innerHTML = text.split(/\s+/).map((word, i) =>
        `<span class="w" aria-hidden="true"><span style="--i:${i}">${word}</span></span>`).join(' ');
      h.classList.add('sw');
    };
    const heads = main.querySelectorAll('.home-section > h2, .global-copy h2, .cta h2, .lms-copy h2');
    heads.forEach(splitWords);

    const sel = '.tile, .step, .pills span, .tab, .switch > div:last-child, .global-image, .global-copy > *:not(h2), .cta p, .cta .actions, .home-section > .lede, .home-section > .actions, .lms-copy > *:not(h2), .lms-fig';
    const idx = new Map();
    const items = [...main.querySelectorAll(sel)];
    items.forEach((el) => {
      const key = el.parentElement;
      const n = idx.get(key) || 0;
      idx.set(key, n + 1);
      el.style.setProperty('--d', Math.min(n, 8));
      el.classList.add('rv');
    });

    const io2 = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io2.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    [...heads, ...items].forEach((el) => io2.observe(el));
    document.documentElement.classList.add('js');
  } catch (err) { /* content stays visible if anything fails */ }
})();

// ---------- Services, Process and Verified professionals motion ----------
(() => {
  const main = document.querySelector('.xp-main');
  if (!main) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasIO = 'IntersectionObserver' in window;

  // On-page section nav: highlight the section in view
  const jump = main.querySelector('.xp-jump');
  if (jump) {
    const links = [...jump.querySelectorAll('a')];
    const secs = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    const mark = () => {
      const y = scrollY + 170;
      let cur = null;
      secs.forEach((s) => { if (s.getBoundingClientRect().top + scrollY <= y) cur = s; });
      links.forEach((a) => {
        const on = !!cur && a.getAttribute('href') === '#' + cur.id;
        if (on !== a.classList.contains('on')) {
          a.classList.toggle('on', on);
          if (on) jump.querySelector('.wrap').scrollTo({ left: a.offsetLeft - 16, behavior: reduce ? 'auto' : 'smooth' });
        }
      });
    };
    mark();
    addEventListener('scroll', mark, { passive: true });
  }

  // Process timeline: fill the rail and light up steps as you scroll
  const tl = main.querySelector('.xp-tl');
  if (tl) {
    const rail = tl.querySelector('.xp-rail');
    const steps = [...tl.querySelectorAll('.xp-step')];
    const upd = () => {
      const r = rail.getBoundingClientRect();
      const mid = innerHeight * 0.6;
      const p = Math.max(0, Math.min(1, (mid - r.top) / r.height));
      rail.style.setProperty('--p', p.toFixed(3));
      steps.forEach((s) => s.classList.toggle('on', s.getBoundingClientRect().top < mid));
    };
    upd();
    addEventListener('scroll', upd, { passive: true });
    addEventListener('resize', upd);
  }

  if (reduce || !hasIO) return;
  try {
    const sel = '.xp-proof > div, .xp-head, .xp-aud-card, .xp-svc-intro, .xp-svc-body > *, .xp-flow li, .xp-model, .xp-table-wrap, .xp-pitch-grid > div, .xp-faq-list details, .xp-step, .xp-dur li, .xp-card, .xp-case, .xp-v-list li, .xp-match-card, .xp-area, .xp-can, .xp-read';
    const idx = new Map();
    const items = [...main.querySelectorAll(sel)];
    items.forEach((el) => {
      const key = el.parentElement;
      const n = idx.get(key) || 0;
      idx.set(key, n + 1);
      el.style.setProperty('--d', Math.min(n, 6));
      el.classList.add('rv');
    });
    const extra = [...main.querySelectorAll('.xp-profile')];
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    [...items, ...extra].forEach((el) => io.observe(el));
    document.documentElement.classList.add('js');
  } catch (err) { /* content stays visible if anything fails */ }
})();

// ---------- Contact: show the course an institution chose ----------
(() => {
  const data = document.getElementById('course-names');
  const q = new URLSearchParams(location.search);
  const plan = q.get('plan');
  const id = plan || q.get('course');
  const box = document.querySelector('.ct-book');
  if (!data || !id || !box) return;
  const names = JSON.parse(data.textContent);
  if (!Object.hasOwn(names, id)) return;
  const p = document.createElement('p');
  p.className = 'ct-course';
  p.textContent = (plan ? 'You chose: ' : 'Your course: ') + names[id];
  box.querySelector('h2').before(p);
  const mail = document.querySelector('a.ct-ch[href^="mailto:"]');
  if (mail) mail.href = 'mailto:team@ctlservices.ca?subject=' + encodeURIComponent(plan ? names[id] : 'Buy for our institution: ' + names[id]);
})();
