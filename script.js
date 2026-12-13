window.bhReady = true; // the inline guard in <head> keeps .reveal content visible if this file never arrives

document.addEventListener('DOMContentLoaded', () => {
  const PHONE = '972505555925';
  const PHONE_SHOWN = '050-555-5925';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // phones and tablets: open WhatsApp in the same tab (in-app browsers such as Instagram's block popups)
  const touch = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const CABIN = { tut: 'תות', gefen: 'גפן', tamar: 'תמר', zayit: 'זית', etrog: 'אתרוג' };

  /* ---------- gallery data (fixed order, from the static markup) ---------- */
  const items = [...document.querySelectorAll('#galleryGrid .g-item')].map(fig => {
    const img = fig.querySelector('img');
    const src = img.dataset.full;
    return { src, md: src.replace('assets/gallery/', 'assets/gallery/md/'), cap: fig.querySelector('figcaption').textContent, alt: img.alt, set: fig.dataset.set || null };
  });

  /* ---------- lightbox ---------- */
  const lb = document.getElementById('lightbox');
  const lbImg = lb.querySelector('img');
  const lbCap = lb.querySelector('.lb-cap');
  const lbCta = lb.querySelector('.lb-cta');
  const lbCount = lb.querySelector('.lb-count');
  const lbPrev = lb.querySelector('.lb-prev'), lbNext = lb.querySelector('.lb-next');
  // list = the photo indexes being browsed (all of them, or one cabin's), pos = place in that list
  let list = items.map((_, n) => n), pos = 0, set = null, small = false, lastFocus = null;
  const unitOf = s => document.querySelector(`#cabin-${s} .cabin-cta`)?.dataset.unit;
  const file = it => (small ? it.md : it.src);

  function show(p) {
    pos = (p + list.length) % list.length;
    const it = items[list[pos]];
    lbImg.src = file(it); lbImg.alt = it.alt;
    lbCap.textContent = it.cap;
    lbCount.textContent = set ? `${CABIN[set]} · ${pos + 1} מתוך ${list.length}` : `${pos + 1} מתוך ${list.length}`;
    // a cabin photo gets a small "check this cabin" link
    // any other photo (the spa, the pool, the animals...) gets a plain "check availability"
    const s = it.set && unitOf(it.set) ? it.set : null;
    lbCta.textContent = s ? `לבדוק זמינות ב${CABIN[s]}` : 'לבדוק זמינות';
    lbCta.dataset.set = s || '';
    lbCta.hidden = false;
    // preload the neighbours, at the size this screen uses
    if (list.length > 1) [pos + 1, pos - 1].forEach(n => { const im = new Image(); im.src = file(items[list[(n + list.length) % list.length]]); });
  }
  // from a cabin card (setName given): browse only that cabin's photos; anywhere else: all of them
  function open(i, setName) {
    if (!items[i]) return;
    lastFocus = document.activeElement;
    set = setName && items[i].set === setName ? setName : null;
    list = set ? items.map((it, n) => (it.set === set ? n : -1)).filter(n => n >= 0) : items.map((_, n) => n);
    // small screens, or a screen where the 640 px file is already sharp: md/ instead of the full photo
    small = matchMedia('(max-width: 700px)').matches || innerWidth * 0.92 * devicePixelRatio <= 700;
    lbPrev.hidden = lbNext.hidden = list.length < 2;
    show(list.indexOf(i));
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    lb.querySelector('.lb-close').focus();
  }
  function close(restoreFocus = true) {
    lb.hidden = true;
    document.body.style.overflow = '';
    lbImg.removeAttribute('src');
    if (restoreFocus && lastFocus) lastFocus.focus();
  }
  // anything with data-photo="N" (1-based) opens photo N; a cabin card's photo opens that cabin's set
  function bindOpeners(root) {
    root.querySelectorAll('[data-photo]').forEach(el => {
      const i = parseInt(el.dataset.photo, 10) - 1;
      const card = el.closest('.cabin-tag');
      const go = () => open(i, card ? items[i]?.set : null);
      el.addEventListener('click', go);
      if (!/^(BUTTON|A)$/.test(el.tagName)) {
        el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      }
    });
  }
  bindOpeners(document);

  lb.querySelector('.lb-close').addEventListener('click', () => close());
  lbNext.addEventListener('click', () => show(pos + 1));
  lbPrev.addEventListener('click', () => show(pos - 1));
  lbCta.addEventListener('click', e => {
    e.preventDefault();
    const unit = lbCta.dataset.set && unitOf(lbCta.dataset.set);
    close(false);
    if (unit) { pickCabin(unit, true); return; } // a jump, not a glide: a smooth scroll can't start in the frame the page was locked
    document.getElementById('booking').scrollIntoView({ behavior: 'instant', block: 'start' });
    document.querySelector('#bookForm input[type=checkbox]')?.focus({ preventScroll: true }); // not a text or date field: no keyboard pops up
  });
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-figure')) close(); });
  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    // RTL: left arrow = next, right arrow = previous
    if (e.key === 'ArrowLeft') show(pos + 1);
    if (e.key === 'ArrowRight') show(pos - 1);
    if (e.key === 'Tab') { // keep focus inside the dialog
      const f = [...lb.querySelectorAll('button, a[href]')].filter(el => !el.hidden && el.getClientRects().length);
      const first = f[0], last = f[f.length - 1];
      if (!lb.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  // swipe (RTL: swipe right = next)
  let x0 = null, y0 = null;
  lb.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  lb.addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(dx > 0 ? pos + 1 : pos - 1);
    x0 = null;
  });

  /* ---------- logo: back to the top (its #top is the sticky bar itself, so the plain link never moved) ---------- */
  document.querySelector('.brand')?.addEventListener('click', e => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  });

  /* ---------- reveal on scroll ---------- */
  const revs = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) revs.forEach(r => r.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
    revs.forEach(r => io.observe(r));
  }

  /* ---------- map ---------- */
  const sc = document.querySelector('.map-scroller');
  const mapSvg = document.querySelector('.tmap');
  const pans = () => !!sc && sc.scrollWidth > sc.clientWidth + 1;
  // bring a map element into view inside the horizontal scroller (RTL-safe)
  function revealInMap(el, instant = false) {
    if (!pans()) return;
    const r = el.getBoundingClientRect(), s = sc.getBoundingClientRect();
    sc.scrollBy({ left: (r.left + r.width / 2) - (s.left + s.width / 2), behavior: instant || reduce ? 'auto' : 'smooth' });
  }
  // where the map pans (phones, tablets): it opens over the cabin cluster (Tamar, Zayit, Gefen and Tut, with the stream
  // and the big pool between them) rather than its middle; x is in map units (the sheet runs 0-1200)
  if (pans() && mapSvg) {
    const px = new DOMPoint(370, 400).matrixTransform(mapSvg.getScreenCTM()).x, s = sc.getBoundingClientRect();
    sc.scrollLeft += px - (s.left + s.width / 2);
  }
  // .pans on the section: the jump chips show, the glass's "drag me" tag goes (the slip above the map covers it)
  const mapSec = document.getElementById('map');
  const jumpBox = document.querySelector('.map-jump');
  const syncPans = () => { const on = pans(); mapSec?.classList.toggle('pans', on); if (jumpBox) jumpBox.hidden = !on; };
  syncPans();
  addEventListener('resize', syncPans);
  // a short glow on what a chip or the key pointed at (a filter only: no transform on the map's groups)
  const ping = el => {
    el.classList.remove('ping'); void el.getBoundingClientRect(); el.classList.add('ping');
    clearTimeout(el.pingT); el.pingT = setTimeout(() => el.classList.remove('ping'), 2200);
  };

  // "illustration only" note on the map opens a small popup with the full text
  const discBtn = document.querySelector('.tmap .disc-btn');
  const disc = document.getElementById('mapDisc');
  if (discBtn && disc) {
    const setDisc = open => {
      disc.hidden = !open; discBtn.setAttribute('aria-expanded', String(open));
      disc.style.right = '';
      if (!open || !pans()) return;
      // the map pans: keep the note inside the part of the map on screen
      const s = sc.getBoundingClientRect(), r = disc.getBoundingClientRect();
      const lo = Math.max(s.left, 0) + 8, hi = Math.min(s.right, innerWidth) - 8;
      const shift = r.left < lo ? lo - r.left : r.right > hi ? hi - r.right : 0;
      if (shift) disc.style.right = (parseFloat(getComputedStyle(disc).right) - shift) + 'px';
    };
    discBtn.addEventListener('click', e => { e.stopPropagation(); setDisc(disc.hidden); });
    discBtn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setDisc(disc.hidden); } });
    disc.querySelector('.map-disc-x').addEventListener('click', () => { setDisc(false); discBtn.focus(); });
    document.addEventListener('click', e => { if (!disc.hidden && !disc.contains(e.target)) setDisc(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !disc.hidden) { setDisc(false); discBtn.focus(); } });
  }

  // the free strip of the window: under the sticky top bar, above the phone's sticky contact bar
  const freeView = () => {
    const bar = document.querySelector('.topbar');
    const sb = document.querySelector('.sticky-bar');
    const sbOn = sb && getComputedStyle(sb).position === 'fixed' && !sb.classList.contains('sb-off');
    return { top: (bar ? bar.getBoundingClientRect().bottom : 0) + 12, bottom: innerHeight - (sbOn ? sb.offsetHeight : 0) - 12 };
  };
  // scroll the page so el is in the free strip, a little above its middle (nothing happens if it is already there)
  const bringIntoView = (el, at = 0.35) => {
    const r = el.getBoundingClientRect(), v = freeView();
    if (r.top >= v.top && r.bottom <= v.bottom) return;
    const want = v.top + Math.max(0, (v.bottom - v.top) * at - r.height / 2);
    window.scrollBy({ top: r.top - want, behavior: reduce ? 'auto' : 'smooth' });
  };

  // a cabin on the map opens a small paper tag: its name and size, "check availability" and "to the cabin's card"
  const showCard = cabin => {
    const card = document.getElementById('cabin-' + cabin);
    if (!card) return;
    card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
    card.querySelector('.cabin-cta')?.focus({ preventScroll: true }); // keyboard users land in the card they were sent to
  };
  const ctag = document.getElementById('mapCtag');
  const frame = document.querySelector('.map-frame');
  let ctagFor = null; // the map cabin whose tag is open
  let ctagFrom = null; // what opened it, when it was not the cabin itself (a cabin in the key)
  const closeTag = (refocus = false) => {
    if (!ctag || ctag.hidden) return;
    ctag.hidden = true;
    const el = ctagFor, from = ctagFrom; ctagFor = ctagFrom = null;
    el.setAttribute('aria-expanded', 'false');
    // back to the cabin on the map, or to the key button that opened it (scrolling back down to it)
    if (refocus) from ? from.focus() : el.focus({ preventScroll: true });
  };
  const openTag = (el, from = null) => {
    const cabin = el.dataset.cabin;
    const card = document.getElementById('cabin-' + cabin);
    if (!ctag || !card) return showCard(cabin);
    if (ctagFor && ctagFor !== el) closeTag();
    ctagFor = el; ctagFrom = from;
    // the words come from the cabin's card, so the two never disagree
    ctag.querySelector('.map-ctag-name').textContent = (el.getAttribute('aria-label') || '').split(' – ')[0] || card.querySelector('h3').textContent;
    ctag.querySelector('.map-ctag-cap').textContent = [...card.querySelectorAll('.ct-kind, .ct-cap')].map(p => p.textContent.trim()).join(' · ');
    const book = ctag.querySelector('.map-ctag-book');
    book.dataset.unit = card.querySelector('.cabin-cta')?.dataset.unit || '';
    ctag.querySelector('.map-ctag-card').href = '#cabin-' + cabin;
    ctag.hidden = false;
    el.setAttribute('aria-expanded', 'true');
    // place it over the cabin (or under it when there is no room above), inside the part of the map on screen
    const f = frame.getBoundingClientRect(), r = el.getBoundingClientRect();
    const s = sc ? sc.getBoundingClientRect() : f;
    const w = ctag.offsetWidth, h = ctag.offsetHeight;
    const minL = Math.max(s.left, f.left) - f.left + 8, maxL = Math.min(s.right, f.right) - f.left - w - 8;
    const cx = r.left + r.width / 2 - f.left;
    const left = Math.max(minL, Math.min(maxL, cx - w / 2));
    const above = r.top - h - 14 >= f.top + 4; // above whenever the sheet has room; bringIntoView() then scrolls the page to it
    const top = above ? r.top - f.top - h - 14 : Math.min(r.bottom - f.top + 14, f.height - h - 4);
    ctag.style.left = left + 'px';
    ctag.style.top = top + 'px';
    ctag.style.setProperty('--tip', Math.max(18, Math.min(w - 18, cx - left)) + 'px');
    ctag.classList.toggle('below', !above);
    book.focus({ preventScroll: true });
    bringIntoView(ctag, 0.4);
  };
  document.querySelectorAll('.tmap [data-cabin]').forEach(el => {
    el.setAttribute('aria-haspopup', 'dialog');
    el.setAttribute('aria-expanded', 'false');
    el.setAttribute('aria-controls', 'mapCtag');
    const go = () => (ctagFor === el ? closeTag(true) : openTag(el));
    el.addEventListener('click', go);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
  if (ctag) {
    ctag.querySelector('.map-ctag-x').addEventListener('click', () => closeTag(true));
    ctag.querySelector('.map-ctag-book').addEventListener('click', e => {
      e.preventDefault();
      const unit = e.currentTarget.dataset.unit;
      closeTag();
      if (unit) pickCabin(unit); else document.getElementById('booking').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
    ctag.querySelector('.map-ctag-card').addEventListener('click', e => {
      e.preventDefault();
      const cabin = ctagFor && ctagFor.dataset.cabin;
      closeTag();
      if (cabin) showCard(cabin);
    });
    // a tap anywhere else closes it (capture: the animals stop their own clicks)
    document.addEventListener('click', e => {
      if (ctag.hidden || ctag.contains(e.target) || (ctagFor && ctagFor.contains(e.target))) return;
      closeTag();
    }, true);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !ctag.hidden) closeTag(true); });
    // keyboard: the tag sits right after its cabin in the tab order
    ctag.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;
      const f = [...ctag.querySelectorAll('button, a[href]')];
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); closeTag(true); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) closeTag(true); // the Tab itself then moves on from the cabin
    });
    // a phone's address bar showing or hiding is a resize too: close only when the width changes
    let tagW = innerWidth;
    addEventListener('resize', () => { if (innerWidth !== tagW) { tagW = innerWidth; closeTag(); } });
  }

  // the key: a cabin slides the map to it and opens its tag; the places open their photo (bindOpeners, above)
  document.querySelectorAll('[data-key-cabin]').forEach(b => b.addEventListener('click', () => {
    const el = document.querySelector(`.tmap [data-cabin="${b.dataset.keyCabin}"]`);
    if (!el) return;
    revealInMap(el, true); // at once: the tag is placed inside the part of the map on screen
    openTag(el, b);
    ping(el);
  }));
  // jump chips (where the map pans): slide the map to a cabin or an area, and make sure the map is on screen
  document.querySelectorAll('[data-jump]').forEach(b => b.addEventListener('click', () => {
    const el = document.querySelector('.tmap ' + b.dataset.jump);
    if (!el) return;
    revealInMap(el);
    bringIntoView(el, 0.45);
    ping(el);
  }));

  // a tap (or the animal's button below the map) makes it play: the peacock fans, the duck flaps, the rabbits hop...
  const poke = el => {
    el.classList.remove('poke'); void el.getBoundingClientRect(); el.classList.add('poke');
    clearTimeout(el.pokeT); el.pokeT = setTimeout(() => el.classList.remove('poke'), +el.dataset.pokeMs || 1800);
  };
  // Animals without a trick of their own get a little reaction of their kind (see .react in the CSS).
  // Their drawing goes into one plain <g> so the reaction never touches their own position transforms.
  document.querySelectorAll('.tmap [data-find]:not([data-poke])').forEach(el => {
    const w = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    w.setAttribute('class', 'react');
    [...el.childNodes].filter(n => n.nodeName !== 'title').forEach(n => w.appendChild(n));
    el.appendChild(w);
  });

  // "who is hiding in the map?" game
  const findLive = document.getElementById('findLive');
  let foundT = null;
  document.querySelectorAll('[data-find-btn]').forEach(btn => btn.addEventListener('click', () => {
    const targets = [...document.querySelectorAll(`.tmap [data-find="${btn.dataset.findBtn}"]`)];
    if (!targets.length) return;
    document.querySelectorAll('.find-list button.on').forEach(b => b.classList.remove('on'));
    document.querySelectorAll('.tmap .found').forEach(t => t.classList.remove('found')); // one animal at a time
    btn.classList.add('on');
    revealInMap(targets[0]); // sideways, inside the map's own scroller (phones)
    bringIntoView(targets[0]); // up or down, so the animal itself is on screen, clear of the top bar
    targets.forEach(t => { t.classList.remove('found'); void t.getBoundingClientRect(); t.classList.add('found'); });
    targets.forEach(poke);
    clearTimeout(foundT); foundT = setTimeout(() => targets.forEach(t => t.classList.remove('found')), 4000);
    const name = btn.textContent.trim();
    if (findLive) findLive.textContent = targets.length > 1 ? `מצאנו: ${name}, ב־${targets.length} מקומות במפה` : `מצאנו: ${name}`;
  }));

  // a tap on an animal (or the trampoline, the sign, the kitchen) always plays its trick.
  // Rico included: his tail wags on its own, and a tap makes him wag fast and jump (his photo is in the gallery).
  // An animal inside a photo spot plays instead of opening the photo; the pen, pond or lake around it still opens it.
  // Each animal has a big invisible hit area (added below), and in a crowded pen those overlap the neighbours' drawings.
  // So a click is first matched to the animal actually drawn under the finger; only on bare ground does the nearest hit area win.
  const art = document.getElementById('sheetArt');
  const animalAt = e => {
    const stack = document.elementsFromPoint(e.clientX, e.clientY).filter(n => art.contains(n));
    for (const n of stack) {
      if (n.classList.contains('hit')) continue;
      const a = n.closest('[data-find], [data-poke]');
      if (a) return a;
    }
    let best = null, bestD = Infinity;
    stack.filter(n => n.classList.contains('hit')).forEach(h => {
      const r = h.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY);
      if (d < bestD) { bestD = d; best = h.parentNode; }
    });
    return best;
  };
  art?.addEventListener('click', e => {
    const a = animalAt(e);
    if (!a) return; // not an animal: the place under it (pen, pond, cabin...) answers as usual
    e.stopPropagation(); // the pen around it does not open its photo
    poke(a);
  }, true);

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
  // every animal gets a generous invisible hit area (at least ~26 CSS px on a phone, where the map is drawn at ~0.72),
  // as its group's first child so it never changes the drawing; it stays outside the .react wrapper so it never moves
  if (sheet) {
    const MIN = 36;
    // a box around shape b, in el's own units (a child's transform attribute is applied; CSS animation is not)
    const boxOf = n => {
      const b = n.getBBox(), t = n.transform && n.transform.baseVal.consolidate();
      if (!t) return b;
      const m = t.matrix, xs = [], ys = [];
      [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].forEach(([x, y]) => { xs.push(m.a * x + m.c * y + m.e); ys.push(m.b * x + m.d * y + m.f); });
      return { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
    };
    sheet.querySelectorAll('[data-find], [data-poke]').forEach(el => {
      // data-hit="each": a small hit area per animal (the ducks spread over their lake, whose photo must stay reachable)
      const each = el.dataset.hit === 'each';
      const parts = each ? [...(el.querySelector('.react') || el).children].filter(n => n.nodeName !== 'title') : [el];
      parts.forEach(part => {
      const b = part === el ? el.getBBox() : boxOf(part), min = each ? 20 : MIN;
      if (!b.width && !b.height) return;
      const w = Math.max(b.width + (each ? 4 : 8), min), h = Math.max(b.height + (each ? 4 : 8), min);
      const hit = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      hit.setAttribute('class', 'hit');
      hit.setAttribute('x', (b.x + b.width / 2 - w / 2).toFixed(1));
      hit.setAttribute('y', (b.y + b.height / 2 - h / 2).toFixed(1));
      hit.setAttribute('width', w.toFixed(1));
      hit.setAttribute('height', h.toFixed(1));
      hit.setAttribute('rx', '8');
      hit.setAttribute('fill', 'none');
      hit.setAttribute('pointer-events', 'all');
      const first = [...el.children].find(n => n.nodeName !== 'title');
      el.insertBefore(hit, first || null);
      });
    });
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
    // Phones (and any map that pans sideways): the glass starts on the sheet's bottom edge, at the left of the part on screen,
    // with its handle along the edge. Swipes start mid-map, so it rarely sits under a finger that means to pan.
    if (!fine || (sc && sc.scrollWidth > sc.clientWidth)) {
      const s = sc.getBoundingClientRect();
      const a = toMap({ clientX: Math.max(s.left, 0), clientY: s.top }), b = toMap({ clientX: Math.min(s.right, innerWidth), clientY: s.top });
      moveTo(Math.min(a.x, b.x) + 80, 676);
      lens.closest('svg').querySelector('.lens-hint')?.setAttribute('transform', `translate(${x + 228} ${y + 50}) rotate(-7)`);
    }
    tmap.classList.add('lens-live');

    // press on the glass and drag it (finger, pen or mouse); it keeps the spot where it was grabbed,
    // so a finger on the handle leaves the glass in sight. Dragging anywhere else still scrolls the map.
    let drag = null, skipClick = false, liftT = null;
    // A finger on the handle or the brass rim drags the glass at once. A finger on the glass itself drags it only after
    // resting a moment (the glass lifts to show it); a quick swipe there, sideways or up and down, pans the map or the page.
    // (The glass has touch-action:auto in CSS so this choice can be made after the touch starts.)
    const LIFT = 280;
    lens.addEventListener('touchmove', e => {
      if (!drag || drag.touch === false) return;
      if (drag.mode === 'drag') { if (e.cancelable) e.preventDefault(); return; }
      if (drag.mode === 'scroll') return;
      const t = e.touches[0], dx = Math.abs(t.clientX - drag.cx), dy = Math.abs(t.clientY - drag.cy);
      if (dx + dy < 4) return;
      if (drag.grip || performance.now() - drag.t0 > LIFT) { drag.mode = 'drag'; if (e.cancelable) e.preventDefault(); }
      else { drag.mode = 'scroll'; clearTimeout(liftT); lens.classList.remove('held'); tmap.classList.remove('lens-drag'); }
    }, { passive: false });
    lens.addEventListener('pointerdown', e => {
      skipClick = false;
      if (held || e.button > 0) return; // a glass that follows the mouse is put down by the click
      e.preventDefault();
      const p = toMap(e);
      const isTouch = e.pointerType === 'touch';
      const grip = Math.hypot(p.x - x, p.y - y) > 50; // the rim (r 57-66) or the handle, not the glass
      drag = { id: e.pointerId, dx: x - p.x, dy: y - p.y, cx: e.clientX, cy: e.clientY, moved: false, touch: isTouch, grip, mode: isTouch ? null : 'drag', t0: performance.now() };
      clearTimeout(liftT);
      const lift = () => { lens.classList.add('held'); tmap.classList.add('lens-used', 'lens-drag'); };
      if (!isTouch || grip) lift();
      else liftT = setTimeout(() => { if (drag && drag.mode === null) lift(); }, LIFT);
      try { lens.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
    });
    lens.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.mode !== 'drag') return; // a touch that has not become a drag yet (see touchmove)
      if (Math.abs(e.clientX - drag.cx) + Math.abs(e.clientY - drag.cy) > 4) drag.moved = true;
      const p = toMap(e);
      moveTo(p.x + drag.dx, p.y + drag.dy);
    });
    const drop = e => {
      if (!drag || e.pointerId !== drag.id) return;
      skipClick = drag.moved; // a drag is not a click: it does not pick the glass up
      drag = null;
      clearTimeout(liftT);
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
      lens.setAttribute('aria-label', 'זכוכית מגדלת: Enter מרים אותה ומניח אותה, ובחצים מזיזים אותה על המפה');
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
    } else lens.setAttribute('aria-hidden', 'true'); // on touch it is a toy for the eyes only: nothing for a screen reader to do with it
  }

  // skip link: past the map's places, animals and key, straight to "בודקים זמינות"
  document.querySelector('.map-skip')?.addEventListener('click', e => {
    const cta = document.querySelector('#mapCta .btn');
    if (!cta) return;
    e.preventDefault();
    cta.focus({ preventScroll: true });
    bringIntoView(cta, 0.5);
  });

  // the map's ~50 looping animations pause while the map is off screen (CSS: .tmap.anim-off)
  if (tmap && 'IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => tmap.classList.toggle('anim-off', !en.isIntersecting), { rootMargin: '150px 0px' }).observe(tmap);
  }

  /* ---------- hero map teaser ---------- */
  const teaser = document.querySelector('.map-teaser');
  if (teaser) {
    const mini = teaser.querySelector('.mt-map');
    // every few seconds the folded map peeks open, then folds back; only while the hero is on screen
    let peekT = null;
    const peek = on => {
      if (on && !peekT && !reduce) peekT = setInterval(() => { mini.classList.add('peek'); setTimeout(() => mini.classList.remove('peek'), 1300); }, 5200);
      if (!on && peekT) { clearInterval(peekT); peekT = null; }
    };
    const hero = document.querySelector('.hero');
    if (hero && 'IntersectionObserver' in window) {
      new IntersectionObserver(([en]) => { peek(en.isIntersecting); hero.classList.toggle('anim-off', !en.isIntersecting); }).observe(hero);
    } else peek(true);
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
  const ok = document.getElementById('formOk');
  const F = form.elements;
  const from = F.from;
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = v => { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d); };
  const dmy = d => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
  const later = new Date(); later.setFullYear(later.getFullYear() + 2);
  from.min = iso(new Date());
  from.max = iso(later);

  /* cabins: several can be ticked; "תמליצו לנו" and "כל המתחם" each stand alone */
  const units = [...form.querySelectorAll('input[name="unit"]')];
  const REC = units[0]; // "עוד לא החלטנו, אשמח להמלצה" (first in the markup)
  const WHOLE = units.find(b => b.value === 'כל המתחם');
  function syncUnits(changed) {
    if (changed && changed.checked) {
      if (changed === REC || changed === WHOLE) units.forEach(b => { if (b !== changed) b.checked = false; });
      else { REC.checked = false; if (WHOLE) WHOLE.checked = false; }
    }
    if (!units.some(b => b.checked)) REC.checked = true; // nothing ticked = "recommend"
  }
  units.forEach(b => b.addEventListener('change', () => syncUnits(b)));

  // "לבדוק זמינות ב..." (cabin cards and the lightbox): tick that cabin and go to the form
  let pickedT = null;
  function pickCabin(unit, jump = false) {
    const box = units.find(b => b.value === unit);
    if (!box) return;
    box.checked = true;
    syncUnits(box);
    const pill = box.closest('.pill');
    document.querySelectorAll('.pill.just-picked').forEach(p => p.classList.remove('just-picked'));
    pill.classList.add('just-picked'); // stage 3: a short highlight on the pill that was ticked
    clearTimeout(pickedT); pickedT = setTimeout(() => pill.classList.remove('just-picked'), 2400);
    document.getElementById('booking').scrollIntoView({ behavior: jump ? 'instant' : reduce ? 'auto' : 'smooth', block: 'start' });
    box.focus({ preventScroll: true });
  }
  document.querySelectorAll('.cabin-cta[data-unit]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    pickCabin(a.dataset.unit);
  }));

  /* numbers: whole, within range; an empty field stays empty (the message then leaves it out) */
  const LIMITS = { adults: [1, 40], kids: [0, 40] };
  const count = name => {
    const el = F[name], [lo, hi] = LIMITS[name];
    if (el.value.trim() === '') return null;
    const v = Math.min(hi, Math.max(lo, Math.round(Number(el.value))));
    if (!Number.isFinite(v)) { el.value = ''; return null; }
    el.value = v;
    return v;
  };
  Object.keys(LIMITS).forEach(name => F[name].addEventListener('change', () => count(name)));

  /* the arrival date: required, not in the past, not years ahead (a typo) */
  function setErr(msg) {
    err.textContent = msg || '';
    err.hidden = !msg;
    if (msg) { from.setAttribute('aria-invalid', 'true'); from.setAttribute('aria-describedby', 'formErr'); }
    else { from.removeAttribute('aria-invalid'); from.removeAttribute('aria-describedby'); }
  }
  function dateProblem() {
    const v = from.value;
    if (!v) return 'נא לבחור תאריך הגעה.';
    if (v < iso(new Date())) return 'התאריך הזה כבר עבר. נא לבחור תאריך הגעה מהיום והלאה.';
    if (v > iso(later)) return 'נא לבדוק את השנה בתאריך ההגעה.';
    return '';
  }
  from.addEventListener('change', () => { if (!err.hidden) setErr(dateProblem()); });

  // a discount code from the printed voucher's QR (?coupon=BUSTAN5) rides along in the WhatsApp message
  const coupon = (new URLSearchParams(location.search).get('coupon') || '').toUpperCase();
  const couponOk = /^[A-Z0-9]{3,12}$/.test(coupon);
  const terms = document.getElementById('coupon-terms');
  if (couponOk) {
    if (terms) terms.hidden = false; // the voucher terms show only to voucher holders
    const note = document.createElement('p');
    note.className = 'coupon-note';
    note.textContent = `קוד ההנחה מהשובר, ${coupon}, יצורף להודעה. `;
    const link = document.createElement('a');
    link.href = '#coupon-terms'; link.textContent = 'בכפוף לתקנון';
    link.addEventListener('click', () => { if (terms) terms.open = true; });
    note.append(link);
    form.querySelector('button[type="submit"]').before(note);
  }

  /* the message */
  const DAY = ['יום ראשון', 'יום שני', 'יום שלישי', 'יום רביעי', 'יום חמישי', 'יום שישי', 'שבת'];
  const nightsText = n => (n === 1 ? 'לילה אחד' : `${n} לילות`);
  const people = (n, one, many) => (n === 1 ? one : `${n} ${many}`);
  // "א, ב וג" (the Hebrew "and" sticks to the last item, with a maqaf before a digit)
  const and = arr => (arr.length < 2 ? arr.join('') : `${arr.slice(0, -1).join(', ')} ${/^\d/.test(arr[arr.length - 1]) ? 'ו־' : 'ו'}${arr[arr.length - 1]}`);

  function buildMessage() {
    const arrive = parse(from.value);
    const openEnd = F.nights.value === '7+';
    const nights = openEnd ? 7 : parseInt(F.nights.value, 10);
    const lines = ['שלום, הגעתי מהאתר של בוסתן הנחל 🌿', 'אשמח לבדוק זמינות:'];
    lines.push(`הגעה: ${DAY[arrive.getDay()]}, ${dmy(arrive)}`);
    if (openEnd) lines.push('משך השהייה: 7 לילות ומעלה');
    else {
      const leave = new Date(arrive); leave.setDate(leave.getDate() + nights);
      lines.push(`יציאה: ${leave.getDay() === 6 ? 'מוצאי שבת' : DAY[leave.getDay()]}, ${dmy(leave)} (${nightsText(nights)})`);
    }
    // a Friday night inside the stay
    let shabbat = false;
    for (let k = 0; k < nights; k++) { const d = new Date(arrive); d.setDate(d.getDate() + k); if (d.getDay() === 5) shabbat = true; }
    if (shabbat) lines.push('השהייה כוללת שבת.');
    const adults = count('adults'), kids = count('kids');
    const who = [];
    if (adults !== null) who.push(people(adults, 'מבוגר אחד', 'מבוגרים'));
    if (kids) who.push(people(kids, 'ילד אחד', 'ילדים'));
    if (who.length) lines.push(`אורחים: ${and(who)}.`);
    const picked = units.filter(b => b.checked).map(b => b.value);
    lines.push(`מחפשים: ${and(picked.length ? picked : [REC.value])}.`);
    const extras = [...form.querySelectorAll('input[name="extra"]:checked')].map(c => c.value);
    if (extras.length) lines.push(`תוספות שמעניינות אותנו: ${and(extras)}.`);
    const notes = F.notes.value.trim(), name = F.name.value.trim();
    if (notes) lines.push(`הערות: ${notes}`);
    if (couponOk) lines.push(`קוד הנחה מהשובר: ${coupon}`);
    if (name) lines.push(`תודה, ${name}`);
    return lines.join('\n');
  }

  // the line under the button: what happens now, and a way out if WhatsApp did not open
  function showSent(url, blocked) {
    const wa = document.createElement('a');
    wa.href = url;
    if (!touch) { wa.target = '_blank'; wa.rel = 'noopener'; }
    const tel = document.createElement('a');
    tel.href = 'tel:+' + PHONE; tel.textContent = PHONE_SHOWN; tel.dir = 'ltr';
    if (blocked) {
      wa.textContent = 'לחצו כאן לפתיחת ההודעה בווטסאפ';
      ok.replaceChildren('הדפדפן לא פתח את וטסאפ. ', wa, ', או התקשרו: ', tel);
    } else {
      wa.textContent = 'לפתוח שוב';
      ok.replaceChildren('ההודעה מחכה לכם בווטסאפ, רק ללחוץ על שליחה. לא נפתח? ', wa, ' או להתקשר: ', tel);
    }
    ok.classList.toggle('is-blocked', !!blocked);
  }
  // test hook: window.__bhGo can replace the same-tab navigation (nothing else uses it)
  const go = url => (window.__bhGo || (u => location.assign(u)))(url);

  form.addEventListener('submit', e => {
    e.preventDefault();
    const problem = dateProblem();
    setErr(problem);
    if (problem) { from.focus(); return; }
    const url = `https://wa.me/${PHONE}?text=${encodeURIComponent(buildMessage())}`;
    if (touch) { showSent(url, false); go(url); return; }
    const w = window.open(url, '_blank');
    if (w) { try { w.opener = null; } catch (er) { /* cross-origin already */ } }
    showSent(url, !w);
  });

  /* sticky bar (phones and tablets): out of the way while the booking form is on screen,
     and on phones also while the hero's own WhatsApp button is on screen (two identical buttons) */
  const bar = document.querySelector('.sticky-bar');
  if (bar && 'IntersectionObserver' in window) {
    let inBooking = false, heroBtn = false;
    const sync = () => bar.classList.toggle('sb-off', inBooking || heroBtn);
    new IntersectionObserver(([en]) => { inBooking = en.isIntersecting; sync(); }, { rootMargin: '-70px 0px -20% 0px' }) // 70px: under the sticky top bar
      .observe(document.getElementById('booking'));
    const heroWa = document.querySelector('.hero-wa');
    // display:none (wider screens) never intersects, so the bar is not held back there
    if (heroWa) new IntersectionObserver(([en]) => { heroBtn = en.isIntersecting; sync(); }).observe(heroWa);
  }
  /* phone and tablet menu: the button opens the nav under the top bar; a link, Escape or a tap outside closes it */
  const menuBtn = document.querySelector('.menu-btn');
  const topbar = document.querySelector('.topbar');
  if (menuBtn && topbar) {
    const setMenu = open => {
      topbar.classList.toggle('menu-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
    };
    menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
    topbar.querySelectorAll('.nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && topbar.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); }
    });
    document.addEventListener('click', e => { if (topbar.classList.contains('menu-open') && !topbar.contains(e.target)) setMenu(false); });
  }
  // direct WhatsApp links: same tab on phones (in-app browsers block new windows)
  if (touch) document.querySelectorAll('a.wa-direct[target]').forEach(a => a.removeAttribute('target'));
});
