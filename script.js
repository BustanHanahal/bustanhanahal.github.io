document.addEventListener('DOMContentLoaded', () => {
  const PHONE = '972505555925';

  /* ---------- gallery data (fixed order, from the static markup) ---------- */
  const items = [...document.querySelectorAll('#galleryGrid .g-item')].map(fig => {
    const img = fig.querySelector('img');
    return { src: img.dataset.full, cap: fig.querySelector('figcaption').textContent, alt: img.alt };
  });

  /* ---------- lightbox ---------- */
  const lb = document.getElementById('lightbox');
  const lbImg = lb.querySelector('img');
  const lbCap = lb.querySelector('figcaption');
  const lbCount = lb.querySelector('.lb-count');
  let idx = 0, lastFocus = null;

  function show(i) {
    idx = (i + items.length) % items.length;
    const it = items[idx];
    lbImg.src = it.src; lbImg.alt = it.alt;
    lbCap.textContent = it.cap;
    lbCount.textContent = `${idx + 1} מתוך ${items.length}`;
    // preload neighbours
    [idx + 1, idx - 1].forEach(n => { const p = new Image(); p.src = items[(n + items.length) % items.length].src; });
  }
  function open(i) {
    lastFocus = document.activeElement;
    show(i);
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    lb.querySelector('.lb-close').focus();
  }
  function close() {
    lb.hidden = true;
    document.body.style.overflow = '';
    lbImg.removeAttribute('src');
    if (lastFocus) lastFocus.focus();
  }
  // anything with data-photo="N" (1-based) opens photo N
  function bindOpeners(root) {
    root.querySelectorAll('[data-photo]').forEach(el => {
      const go = () => open(parseInt(el.dataset.photo, 10) - 1);
      el.addEventListener('click', go);
      if (!/^(BUTTON|A)$/.test(el.tagName)) {
        el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      }
    });
  }
  bindOpeners(document);

  lb.querySelector('.lb-close').addEventListener('click', close);
  lb.querySelector('.lb-next').addEventListener('click', () => show(idx + 1));
  lb.querySelector('.lb-prev').addEventListener('click', () => show(idx - 1));
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-figure')) close(); });
  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    // RTL: left arrow = next, right arrow = previous
    if (e.key === 'ArrowLeft') show(idx + 1);
    if (e.key === 'ArrowRight') show(idx - 1);
    if (e.key === 'Tab') { // keep focus inside the dialog
      const f = [...lb.querySelectorAll('button')];
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  // swipe (RTL: swipe right = next)
  let x0 = null, y0 = null;
  lb.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  lb.addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(dx > 0 ? idx + 1 : idx - 1);
    x0 = null;
  });

  /* ---------- reveal on scroll ---------- */
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- logo: back to the top (its #top is the sticky bar itself, so the plain link never moved) ---------- */
  document.querySelector('.brand')?.addEventListener('click', e => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  });

  const revs = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) revs.forEach(r => r.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
    revs.forEach(r => io.observe(r));
  }

  /* ---------- map ---------- */
  const sc = document.querySelector('.map-scroller');
  if (sc && sc.scrollWidth > sc.clientWidth) {
    // centre the map so the stream and cabins are visible first
    sc.scrollLeft = -(sc.scrollWidth - sc.clientWidth) / 2;
  }
  // bring a map element into view inside the horizontal scroller (RTL-safe)
  function revealInMap(el) {
    if (!sc || sc.scrollWidth <= sc.clientWidth) return;
    const r = el.getBoundingClientRect(), s = sc.getBoundingClientRect();
    sc.scrollBy({ left: (r.left + r.width / 2) - (s.left + s.width / 2), behavior: reduce ? 'auto' : 'smooth' });
  }

  // "illustration only" note on the map opens a small popup with the full text
  const discBtn = document.querySelector('.tmap .disc-btn');
  const disc = document.getElementById('mapDisc');
  if (discBtn && disc) {
    const setDisc = open => { disc.hidden = !open; discBtn.setAttribute('aria-expanded', String(open)); };
    discBtn.addEventListener('click', e => { e.stopPropagation(); setDisc(disc.hidden); });
    discBtn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setDisc(disc.hidden); } });
    disc.querySelector('.map-disc-x').addEventListener('click', () => { setDisc(false); discBtn.focus(); });
    document.addEventListener('click', e => { if (!disc.hidden && !disc.contains(e.target)) setDisc(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !disc.hidden) { setDisc(false); discBtn.focus(); } });
  }

  // cabins on the map jump to their card
  document.querySelectorAll('.tmap [data-cabin]').forEach(el => {
    const go = () => {
      const card = document.getElementById('cabin-' + el.dataset.cabin);
      if (!card) return;
      card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
    };
    el.addEventListener('click', go);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });

  // "who is hiding in the map?" game
  document.querySelectorAll('[data-find-btn]').forEach(btn => btn.addEventListener('click', () => {
    const targets = [...document.querySelectorAll(`.tmap [data-find="${btn.dataset.findBtn}"]`)];
    if (!targets.length) return;
    document.querySelectorAll('.find-list button.on').forEach(b => b.classList.remove('on'));
    btn.classList.add('on');
    revealInMap(targets[0]);
    document.getElementById('map').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
    targets.forEach(t => { t.classList.remove('found'); void t.getBoundingClientRect(); t.classList.add('found'); });
    setTimeout(() => targets.forEach(t => t.classList.remove('found')), 3000);
  }));

  // little surprises: tap the trampoline, the parrots, the dog, the kitchen, the peacock, the duck, the rabbits or the sign
  document.querySelectorAll('.tmap [data-poke]').forEach(el => el.addEventListener('click', e => {
    e.stopPropagation(); // an animal inside a photo spot plays instead of opening the photo
    el.classList.remove('poke'); void el.getBoundingClientRect(); el.classList.add('poke');
    clearTimeout(el.pokeT); el.pokeT = setTimeout(() => el.classList.remove('poke'), +el.dataset.pokeMs || 1800);
  }));

  /* ---------- magnifying glass: pick it up and look closer (mouse and keyboard), or drag it with a finger ---------- */
  const tmap = document.querySelector('.tmap');
  const lens = tmap && tmap.querySelector('.lens');
  // The glass shows a real copy of the sheet: a <use> copy loses the page's CSS (wrong font, black signs).
  // The copy is silent: no ids, no links, no focus, no data hooks, no tooltips.
  const sheet = tmap && tmap.querySelector('#sheetArt');
  if (lens && sheet) {
    const copy = sheet.cloneNode(true);
    copy.removeAttribute('id');
    copy.querySelectorAll('title').forEach(t => t.remove());
    copy.querySelectorAll('*').forEach(el => {
      ['id', 'tabindex', 'role', 'aria-label', 'aria-haspopup', 'aria-controls', 'href', 'data-find', 'data-photo', 'data-cabin', 'data-poke']
        .forEach(a => { if (el.tagName !== 'use' || a !== 'href') el.removeAttribute(a); });
    });
    lens.querySelector('.lens-view').replaceChildren(copy);
  }
  if (lens) {
    const view = lens.querySelector('.lens-view');
    const K = 1.7;
    let x = 466, y = 662, held = false;
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const place = () => {
      lens.setAttribute('transform', `translate(${x} ${y})`);
      view.setAttribute('transform', `scale(${K}) translate(${-x} ${-y})`);
    };
    const toMap = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(tmap.getScreenCTM().inverse());
    const moveTo = (px, py) => { x = clamp(px, 0, 1200); y = clamp(py, 0, 720); place(); };
    const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
    tmap.classList.add('lens-live');

    // press on the glass and drag it (finger, pen or mouse); it keeps the spot where it was grabbed,
    // so a finger on the handle leaves the glass in sight. Dragging anywhere else still scrolls the map.
    let drag = null, skipClick = false;
    lens.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); // no page scroll from the glass (iOS)
    lens.addEventListener('pointerdown', e => {
      skipClick = false;
      if (held || e.button > 0) return; // a glass that follows the mouse is put down by the click
      e.preventDefault();
      const p = toMap(e);
      drag = { id: e.pointerId, dx: x - p.x, dy: y - p.y, cx: e.clientX, cy: e.clientY, moved: false };
      lens.classList.add('held');
      tmap.classList.add('lens-used', 'lens-drag');
      try { lens.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
    });
    lens.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (Math.abs(e.clientX - drag.cx) + Math.abs(e.clientY - drag.cy) > 4) drag.moved = true;
      const p = toMap(e);
      moveTo(p.x + drag.dx, p.y + drag.dy);
    });
    const drop = e => {
      if (!drag || e.pointerId !== drag.id) return;
      skipClick = drag.moved; // a drag is not a click: it does not pick the glass up
      drag = null;
      lens.classList.remove('held');
      tmap.classList.remove('lens-drag');
    };
    lens.addEventListener('pointerup', drop);
    lens.addEventListener('pointercancel', drop);

    // mouse also: a plain click picks it up, it follows the pointer, a click puts it down
    if (fine) {
      const follow = e => { const p = toMap(e); moveTo(p.x, p.y); };
      const setHeld = on => {
        held = on;
        lens.classList.toggle('held', on);
        tmap.classList.toggle('lens-held', on);
        tmap.classList.add('lens-used');
        lens.setAttribute('aria-pressed', String(on));
      };
      lens.setAttribute('tabindex', '0');
      lens.setAttribute('role', 'button');
      lens.setAttribute('aria-pressed', 'false');
      lens.addEventListener('click', e => {
        e.stopPropagation();
        if (skipClick) { skipClick = false; return; }
        setHeld(!held); if (held) follow(e);
      });
      tmap.addEventListener('pointermove', e => { if (held && e.pointerType === 'mouse') follow(e); });
      lens.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setHeld(!held); return; }
        const d = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
        if (d && held) { e.preventDefault(); moveTo(x + d[0], y + d[1]); }
      });
      document.addEventListener('keydown', e => { if (held && e.key === 'Escape') setHeld(false); });
    }
  }

  /* ---------- hero map teaser ---------- */
  const teaser = document.querySelector('.map-teaser');
  if (teaser) {
    const mini = teaser.querySelector('.mt-map');
    // every few seconds the folded map peeks open, then folds back
    if (!reduce) setInterval(() => { mini.classList.add('peek'); setTimeout(() => mini.classList.remove('peek'), 1300); }, 5200);
    teaser.addEventListener('click', e => {
      e.preventDefault();
      document.getElementById('map').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      if (reduce) return;
      const frame = document.querySelector('.map-frame');
      let done = false;
      const open = () => { if (done) return; done = true; frame.classList.remove('unfold'); void frame.offsetWidth; frame.classList.add('unfold'); };
      if ('onscrollend' in window) window.addEventListener('scrollend', open, { once: true });
      setTimeout(open, 1100);
    });
  }

  /* ---------- gallery: show the first rows, the rest on request ---------- */
  const grid = document.getElementById('galleryGrid');
  const more = document.getElementById('galleryMore');
  if (grid && more) {
    const setOpen = open => {
      grid.classList.toggle('collapsed', !open);
      more.setAttribute('aria-expanded', String(open));
      more.textContent = open ? 'פחות תמונות' : `לכל ${items.length} התמונות`;
    };
    setOpen(false);
    more.hidden = false;
    more.addEventListener('click', () => {
      const open = grid.classList.contains('collapsed');
      setOpen(open);
      if (!open) document.getElementById('gallery').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
    // keyboard users tabbing into a hidden photo open the whole gallery
    grid.addEventListener('focusin', e => {
      if (!grid.classList.contains('collapsed')) return;
      if (e.target.getBoundingClientRect().bottom > grid.getBoundingClientRect().bottom - 40) setOpen(true);
    });
  }

  /* ---------- booking form → WhatsApp ---------- */
  const form = document.getElementById('bookForm');
  const err = document.getElementById('formErr');
  const today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  form.from.min = today.toISOString().slice(0, 10);

  document.querySelectorAll('[data-extra="spa"]').forEach(a => a.addEventListener('click', () => {
    const cb = form.querySelector('input[name="extra"][value="בריכת הספא המחוממת"]');
    if (cb) cb.checked = true;
  }));

  // a discount code from the printed voucher's QR (?coupon=BUSTAN5) rides along in the WhatsApp message
  const coupon = (new URLSearchParams(location.search).get('coupon') || '').toUpperCase();
  const couponOk = /^[A-Z0-9]{3,12}$/.test(coupon);
  if (couponOk) {
    const note = document.createElement('p');
    note.className = 'coupon-note';
    note.textContent = `קוד ההנחה מהשובר, ${coupon}, יצורף להודעה. `;
    const terms = document.createElement('a');
    terms.href = '#coupon-terms'; terms.textContent = 'בכפוף לתקנון';
    terms.addEventListener('click', () => { document.getElementById('coupon-terms').open = true; });
    note.append(terms);
    form.querySelector('button[type="submit"]').before(note);
  }

  const fmt = d => { const [y, m, day] = d.split('-'); return `${day}.${m}.${y}`; };
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!form.from.value) { err.hidden = false; form.from.focus(); return; }
    err.hidden = true;
    const extras = [...form.querySelectorAll('input[name="extra"]:checked')].map(c => c.value);
    const lines = [
      'שלום, הגעתי מהאתר של בוסתן הנחל 🌿',
      `אשמח לבדוק זמינות מ־${fmt(form.from.value)}, ${form.nights.value} לילות.`,
      `מבוגרים: ${form.adults.value || 2}, ילדים: ${form.kids.value || 0}.`,
      `מחפשים: ${form.unit.value}.`
    ];
    if (extras.length) lines.push(`מתעניינים גם ב: ${extras.join(', ')}.`);
    if (form.notes.value.trim()) lines.push(`הערות: ${form.notes.value.trim()}`);
    if (couponOk) lines.push(`קוד הנחה מהשובר: ${coupon}`);
    if (form.name.value.trim()) lines.push(`תודה, ${form.name.value.trim()}`);
    window.open(`https://wa.me/${PHONE}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
  });
});
