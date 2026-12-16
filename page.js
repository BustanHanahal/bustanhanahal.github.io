// Inner pages (families, shabbat): the menu, a lightbox over this page's own photos,
// and WhatsApp links in the same tab on phones. The home page uses script.js instead.
document.addEventListener('DOMContentLoaded', () => {
  const touch = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  /* ---------- lightbox over .pg-photo buttons ---------- */
  const openers = [...document.querySelectorAll('.pg-photo .open')];
  const items = openers.map(b => {
    const img = b.querySelector('img');
    const cap = b.closest('figure').querySelector('figcaption');
    return { src: img.dataset.full, md: img.getAttribute('src'), cap: cap ? cap.textContent : img.alt, alt: img.alt };
  });
  const lb = document.getElementById('lightbox');
  if (lb && items.length) {
    const lbImg = lb.querySelector('img'), lbCap = lb.querySelector('.lb-cap'), lbCta = lb.querySelector('.lb-cta');
    const lbCount = lb.querySelector('.lb-count'), lbPrev = lb.querySelector('.lb-prev'), lbNext = lb.querySelector('.lb-next');
    let pos = 0, small = false, lastFocus = null;
    const show = p => {
      pos = (p + items.length) % items.length;
      const it = items[pos];
      lbImg.src = small ? it.md : it.src; lbImg.alt = it.alt;
      lbCap.textContent = it.cap;
      lbCount.textContent = `${pos + 1} מתוך ${items.length}`;
      lbCta.textContent = 'לבדוק זמינות'; lbCta.hidden = false;
    };
    const open = i => {
      lastFocus = document.activeElement;
      small = matchMedia('(max-width: 700px)').matches;
      lbPrev.hidden = lbNext.hidden = items.length < 2;
      show(i);
      lb.hidden = false;
      document.body.style.overflow = 'hidden';
      lb.querySelector('.lb-close').focus();
    };
    const close = () => {
      lb.hidden = true;
      document.body.style.overflow = '';
      lbImg.removeAttribute('src');
      if (lastFocus) lastFocus.focus();
    };
    openers.forEach((b, i) => b.addEventListener('click', () => open(i)));
    lb.querySelector('.lb-close').addEventListener('click', close);
    lbNext.addEventListener('click', () => show(pos + 1));
    lbPrev.addEventListener('click', () => show(pos - 1));
    lbCta.addEventListener('click', close);
    lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-figure')) close(); });
    document.addEventListener('keydown', e => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(pos + 1); // RTL: left is "next"
      else if (e.key === 'ArrowRight') show(pos - 1);
    });
    let x0 = 0;
    lb.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', e => {
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) show(pos + (dx < 0 ? 1 : -1));
    });
  }

  /* ---------- phone and tablet menu (same behaviour as the home page) ---------- */
  const menuBtn = document.querySelector('.menu-btn');
  const topbar = document.querySelector('.topbar');
  if (menuBtn && topbar) {
    const setMenu = open => { topbar.classList.toggle('menu-open', open); menuBtn.setAttribute('aria-expanded', String(open)); };
    menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
    topbar.querySelectorAll('.nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && topbar.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); } });
    document.addEventListener('click', e => { if (topbar.classList.contains('menu-open') && !topbar.contains(e.target)) setMenu(false); });
  }

  /* ---------- WhatsApp: same tab on phones (in-app browsers block new windows) ---------- */
  if (touch) document.querySelectorAll('a.wa-direct[target]').forEach(a => a.removeAttribute('target'));
});
