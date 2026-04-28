/* ============================================
   ARCHIVES MADE PUBLIC — SITE JS v2
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {

  // ---------------------------------------------
  // MOBILE NAV TOGGLE
  // ---------------------------------------------
  const nav = document.querySelector('.nav');
  const toggle = document.querySelector('.nav__toggle');
  if (toggle && nav) {
    toggle.addEventListener('click', () => nav.classList.toggle('nav--open'));
    document.querySelectorAll('.nav__links a').forEach(link => {
      link.addEventListener('click', () => nav.classList.remove('nav--open'));
    });
  }

  // ---------------------------------------------
  // ACTIVE PAGE HIGHLIGHTING
  // ---------------------------------------------
  const path = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav__links a').forEach(link => {
    const href = link.getAttribute('href');
    if (href === path || (path === '' && href === 'index.html')) {
      link.classList.add('active');
    }
    if (href === 'work.html' && (path.startsWith('photos') || path.startsWith('videos') || path === 'work.html')) {
      link.classList.add('active');
    }
  });

  // ---------------------------------------------
  // NAV: scrolled state (solid bg after some scroll)
  // ---------------------------------------------
  if (nav) {
    nav.classList.add('nav--top');
    const updateNav = () => {
      const scrolled = window.scrollY > 60;
      nav.classList.toggle('nav--scrolled', scrolled);
      nav.classList.toggle('nav--top', !scrolled);
    };
    updateNav();
    window.addEventListener('scroll', updateNav, { passive: true });
  }

  // ---------------------------------------------
  // SCROLL-TRIGGERED FADE-INS
  // ---------------------------------------------
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

  document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));

  // ---------------------------------------------
  // LIVE LOCAL TIME (LA) IN FOOTER
  // ---------------------------------------------
  const timeEl = document.querySelector('[data-live-time]');
  if (timeEl) {
    const updateTime = () => {
      const laTime = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Los_Angeles',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(new Date());
      timeEl.textContent = laTime + ' LA';
    };
    updateTime();
    setInterval(updateTime, 30000);
  }

  // ---------------------------------------------
  // HERO: split title into letters & physics
  // ---------------------------------------------
  initHeroPhysics();

  // ---------------------------------------------
  // HERO: scroll parallax / fade
  // ---------------------------------------------
  const heroWrap = document.querySelector('.hero__title-wrap');
  const hero = document.querySelector('.hero');
  if (heroWrap && hero) {
    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          const y = window.scrollY;
          const heroH = hero.offsetHeight;
          const progress = Math.max(0, Math.min(1, y / heroH));

          // Move title up faster than scroll → "zoom past" feeling
          const translateY = -y * 0.55;
          // Fade out as we scroll
          const opacity = Math.max(0, 1 - progress * 1.2);

          heroWrap.style.setProperty('--scroll-y', translateY + 'px');
          heroWrap.style.setProperty('--scroll-opacity', opacity);

          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
  }

});


// ============================================
// HERO — 3D EXTRUDED TYPE with cursor-driven tilt + per-letter rotation
// ============================================
function initHeroPhysics() {
  const title = document.querySelector('.hero__title');
  const titleWrap = document.querySelector('.hero__title-wrap');
  if (!title || !titleWrap) return;

  const isTouch = window.matchMedia('(hover: none)').matches;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Split each line's text into individual letter spans
  const lines = title.querySelectorAll('.hero__line-inner');
  const letters = [];
  lines.forEach(line => {
    const text = line.textContent;
    line.textContent = '';
    [...text].forEach(char => {
      const span = document.createElement('span');
      span.className = 'hero__letter';
      span.textContent = char === ' ' ? '\u00A0' : char;
      line.appendChild(span);
      letters.push(span);
    });
  });

  if (letters.length === 0 || reduceMotion) return;
  if (isTouch) return;  // No 3D rotation on touch — no cursor to follow

  // Per-letter physics state (Z-depth + rotation)
  const state = letters.map(el => ({
    el,
    rx: 0, ry: 0, lz: 0,           // current rotation (deg) and Z offset (px)
    vrx: 0, vry: 0, vlz: 0,         // velocities
  }));

  // Track cursor (normalized -0.5..0.5 across the title's bounding box)
  let normX = 0, normY = 0;
  let cursorX = -9999, cursorY = -9999;

  function updateCursor(e) {
    cursorX = e.clientX;
    cursorY = e.clientY;
    const r = title.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    normX = Math.max(-0.5, Math.min(0.5, px - 0.5));
    normY = Math.max(-0.5, Math.min(0.5, py - 0.5));
  }
  function resetCursor() {
    normX = 0; normY = 0; cursorX = -9999; cursorY = -9999;
  }
  window.addEventListener('pointermove', updateCursor);
  window.addEventListener('pointerleave', resetCursor);

  // Click on a letter pushes it back in Z-space, then it springs forward
  title.addEventListener('pointerdown', (e) => {
    if (e.target.classList.contains('hero__letter')) {
      const idx = letters.indexOf(e.target);
      if (idx >= 0) {
        const s = state[idx];
        s.vlz -= 60;                          // pop back into the screen
        s.vrx += (Math.random() - 0.5) * 30;
        s.vry += (Math.random() - 0.5) * 30;
      }
    }
  });

  // Pause when hero offscreen
  let heroVisible = true;
  const heroEl = document.querySelector('.hero');
  if (heroEl) {
    const io = new IntersectionObserver((entries) => {
      heroVisible = entries[0].isIntersecting;
    }, { threshold: 0 });
    io.observe(heroEl);
  }

  // Tuning
  const SPRING = 0.08;       // spring back to neutral
  const DAMPING = 0.82;      // higher = bouncier, lower = more dampened
  const PROXIMITY_RADIUS = 240;   // px — letters within this distance of cursor rotate to face it
  const PROXIMITY_FORCE = 20;     // strength of "face the cursor" rotation
  const TITLE_TILT_MAX = 12;      // max degrees the whole title tilts based on cursor

  function tick() {
    if (heroVisible) {
      // Whole title tilts toward cursor — like the title is on a slab being tilted
      const targetTiltY = normX * TITLE_TILT_MAX;          // cursor right → tilt right
      const targetTiltX = -normY * TITLE_TILT_MAX;         // cursor down → tilt forward
      title.style.setProperty('--tilt-y', targetTiltY.toFixed(2) + 'deg');
      title.style.setProperty('--tilt-x', targetTiltX.toFixed(2) + 'deg');

      for (const s of state) {
        // Each letter rotates to "face" the cursor when cursor is nearby
        let targetRx = 0, targetRy = 0;
        if (cursorX > -9000) {
          const r = s.el.getBoundingClientRect();
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          const dx = cursorX - cx;
          const dy = cursorY - cy;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < PROXIMITY_RADIUS) {
            const falloff = 1 - dist / PROXIMITY_RADIUS;
            // Letter rotates toward the cursor — cursor right of letter → letter rotateY positive
            targetRy =  (dx / PROXIMITY_RADIUS) * PROXIMITY_FORCE * falloff;
            targetRx = -(dy / PROXIMITY_RADIUS) * PROXIMITY_FORCE * falloff;
          }
        }

        // Spring toward target
        s.vrx += (targetRx - s.rx) * SPRING;
        s.vry += (targetRy - s.ry) * SPRING;
        s.vlz += (0 - s.lz) * SPRING;

        s.vrx *= DAMPING;
        s.vry *= DAMPING;
        s.vlz *= DAMPING;

        s.rx += s.vrx;
        s.ry += s.vry;
        s.lz += s.vlz;

        // Skip DOM writes when essentially at rest (perf optimization)
        if (Math.abs(s.rx) + Math.abs(s.ry) + Math.abs(s.lz) +
            Math.abs(s.vrx) + Math.abs(s.vry) + Math.abs(s.vlz) > 0.05) {
          s.el.style.setProperty('--lrx', s.rx.toFixed(2) + 'deg');
          s.el.style.setProperty('--lry', s.ry.toFixed(2) + 'deg');
          s.el.style.setProperty('--lz',  s.lz.toFixed(2) + 'px');
        }
      }
    }
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}
