const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => el.querySelectorAll(s);

// ---------- Splash de bienvenida ----------
let startHero = () => {};
const splash = $('#splash');
let seen = false;
try { seen = sessionStorage.getItem('novaterra-splash') === '1'; } catch (e) {}
if (splash && !seen) {
  document.body.classList.add('splash-open');
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    try { sessionStorage.setItem('novaterra-splash', '1'); } catch (e) {}
    splash.classList.add('out');
    document.body.classList.remove('splash-open');
    startHero();
    setTimeout(() => splash.classList.add('gone'), reduce ? 0 : 1100);
  };
  $('#splash-go').addEventListener('click', close);
  $('#splash-skip').addEventListener('click', close);
  addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'Enter') close(); });
  setTimeout(close, reduce ? 4000 : 6800);
  $('#splash-go').focus({ preventScroll: true });
} else if (splash) {
  splash.classList.add('gone');
}

// ---------- Scroll: progreso, nav que se oculta y parallax ----------
const nav = $('#nav'), progress = $('#progress'), glow = $('#glow');
let lastY = scrollY, ticking = false;
function onScroll() {
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
  if (progress) progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  nav.classList.toggle('scrolled', y > 40);
  if (Math.abs(y - lastY) > 6) {
    nav.classList.toggle('hide', y > lastY && y > 500 && !nav.matches(':focus-within'));
    lastY = y;
  }
  if (glow && !reduce && y < innerHeight * 1.2) glow.style.translate = `0 ${y * 0.3}px`;
  ticking = false;
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();

// ---------- Entradas al aparecer en pantalla (una sola vez) ----------
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target;
    el.classList.add('in');
    io.unobserve(el);
    // Al terminar se quita "reveal" para que el hover use sus propias transiciones
    const i = parseFloat(getComputedStyle(el).getPropertyValue('--i')) || 0;
    setTimeout(() => el.classList.remove('reveal'), 900 + i * 80);
  });
}, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
$$('.reveal').forEach(el => io.observe(el));

// ---------- Contador del precio ----------
const num = $('.price .num');
function runCounter() {
  if (!num || reduce) return;
  const to = +num.dataset.to, fmt = n => '$' + n.toLocaleString('es-CO');
  const dur = 1600, start = performance.now() + 600;
  const tick = t => {
    const p = Math.min(Math.max((t - start) / dur, 0), 1);
    const eased = 1 - Math.pow(1 - p, 4);
    num.textContent = fmt(Math.round(to * eased / 1000) * 1000);
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
if (num && !reduce) {
  num.style.minWidth = num.offsetWidth + 'px';
  num.textContent = '$0';
}
if (document.body.classList.contains('splash-open')) startHero = runCounter;
else runCounter();

// ---------- Efectos que dependen del mouse ----------
if (fine && !reduce) {
  // Tarjeta de precio: inclinación 3D + brillo
  const card = $('.price-card');
  if (card) {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.classList.add('tilting');
      card.style.transform = `rotateX(${(0.5 - y) * 8}deg) rotateY(${(x - 0.5) * 10}deg)`;
      card.style.setProperty('--gx', x * 100 + '%');
      card.style.setProperty('--gy', y * 100 + '%');
    });
    card.addEventListener('pointerleave', () => { card.classList.remove('tilting'); card.style.transform = ''; });
  }

  // Luz que sigue al cursor (hero y splash)
  $$('[data-cursor-glow]').forEach(area => {
    const cg = $('.cursor-glow', area);
    if (!cg) return;
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    const loop = () => {
      cx += (tx - cx) * 0.12; cy += (ty - cy) * 0.12;
      cg.style.transform = `translate3d(${cx}px,${cy}px,0)`;
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.5 ? requestAnimationFrame(loop) : 0;
    };
    const setTarget = e => { const r = area.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top; };
    area.addEventListener('pointerenter', e => { setTarget(e); cx = tx; cy = ty; });
    area.addEventListener('pointermove', e => { setTarget(e); if (!raf) raf = requestAnimationFrame(loop); });
  });

  // Foco de luz dentro de las tarjetas
  $$('.card, .benefit, .why-item').forEach(el => el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', e.clientX - r.left + 'px');
    el.style.setProperty('--my', e.clientY - r.top + 'px');
  }));

  // Botones magnéticos
  $$('.btn').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.2}px ${(e.clientY - r.top - r.height / 2) * 0.3}px`;
    });
    b.addEventListener('pointerleave', () => { b.style.translate = ''; });
  });
}
