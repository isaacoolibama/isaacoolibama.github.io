document.getElementById('year').textContent = new Date().getFullYear();

const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const temHoverFino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const nav = document.getElementById('nav');
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
const progresso = document.getElementById('progressoLeitura');
const hero = document.querySelector('.hero');
const canvas = document.getElementById('campoParticulas');
const varredor = document.getElementById('varredor');
const btnTema = document.getElementById('btnTema');
const metaTema = document.querySelector('meta[name="theme-color"]');
const raiz = document.documentElement;

function temaAtual() {
  return raiz.getAttribute('data-tema') === 'escuro' ? 'escuro' : 'claro';
}

function aplicarLogos(tema) {
  document.querySelectorAll('.logo-marca[data-logo-claro]').forEach((img) => {
    const src = tema === 'escuro'
      ? img.getAttribute('data-logo-escuro')
      : img.getAttribute('data-logo-claro');
    if (src) img.setAttribute('src', src);
  });
}

function aplicarTema(tema) {
  const t = tema === 'escuro' ? 'escuro' : 'claro';
  raiz.setAttribute('data-tema', t);
  try { localStorage.setItem('nsnk-tema-site', t); } catch (_) {}
  if (metaTema) metaTema.setAttribute('content', t === 'escuro' ? '#081A2C' : '#FFFFFF');
  if (btnTema) {
    const paraEscuro = t === 'claro';
    btnTema.setAttribute('aria-label', paraEscuro ? 'Usar tema escuro' : 'Usar tema claro');
    btnTema.setAttribute('title', paraEscuro ? 'Tema escuro' : 'Tema claro');
  }
  aplicarLogos(t);
}

aplicarTema(temaAtual());
btnTema?.addEventListener('click', () => {
  aplicarTema(temaAtual() === 'claro' ? 'escuro' : 'claro');
});

navToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
navLinks.querySelectorAll('a').forEach((a) =>
  a.addEventListener('click', () => navLinks.classList.remove('open')),
);

const sections = document.querySelectorAll('section[id], header[id]');
const linkMap = new Map(
  [...navLinks.querySelectorAll('a')].map((a) => [a.getAttribute('href').slice(1), a]),
);

/* Navegação + ênfase da seção em foco (sobe e desce) */
const focoObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    const id = entry.target.id;
    const link = linkMap.get(id);
    if (entry.isIntersecting) {
      entry.target.classList.add('em-foco');
      if (link) {
        linkMap.forEach((l) => l.classList.remove('active'));
        link.classList.add('active');
      }
    } else {
      entry.target.classList.remove('em-foco');
    }
  });
}, { rootMargin: '-42% 0px -48% 0px', threshold: 0 });
sections.forEach((s) => focoObserver.observe(s));

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in');
    } else if (!reduzirMovimento) {
      /* Continuidade: ao sair da tela, volta a preparar o reveal */
      entry.target.classList.remove('in');
    }
  });
}, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });
document.querySelectorAll('.reveal').forEach((el, i) => {
  el.style.transitionDelay = `${Math.min(i % 6, 5) * 45}ms`;
  revealObserver.observe(el);
});

document.querySelector('.scroll-cue')?.addEventListener('click', () => {
  document.getElementById('sobre')?.scrollIntoView({ behavior: reduzirMovimento ? 'auto' : 'smooth' });
});

let mx = 0.5;
let my = 0.35;
let scrollYAnterior = window.scrollY;
let scrollDir = 1;
let faseContinua = 0;
let scrollNorm = 0;

function lerScroll() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const y = window.scrollY;
  const delta = y - scrollYAnterior;
  if (Math.abs(delta) > 0.5) {
    scrollDir = delta > 0 ? 1 : -1;
    faseContinua += delta * 0.0018;
  }
  scrollYAnterior = y;
  scrollNorm = max > 0 ? y / max : 0;
  return { y, max, delta };
}

function atualizarProgresso() {
  const { y, max } = lerScroll();
  const p = max > 0 ? (y / max) * 100 : 0;
  if (progresso) progresso.style.width = `${p}%`;
  nav.classList.toggle('scrolled', y > 10);

  raiz.style.setProperty('--scroll', String(scrollNorm.toFixed(4)));
  raiz.style.setProperty('--scroll-dir', String(scrollDir));
  raiz.style.setProperty('--fase', String(faseContinua.toFixed(4)));
  raiz.dataset.dir = scrollDir > 0 ? 'baixo' : 'cima';

  if (varredor && !reduzirMovimento) {
    /* Varredura sobe e desce com a direção — não só com a posição absoluta */
    const ciclo = ((faseContinua % 1) + 1) % 1;
    const pos = scrollDir > 0 ? ciclo : 1 - ciclo;
    varredor.style.setProperty('--varre', `${(pos * 100).toFixed(2)}%`);
  }
}

function atualizarParallax() {
  if (reduzirMovimento || !hero) return;
  const rect = hero.getBoundingClientRect();
  const visivel = rect.bottom > 0 && rect.top < window.innerHeight;
  if (!visivel) return;
  const offset = Math.min(Math.max(-rect.top * 0.12, -40), 80);
  hero.querySelectorAll('[data-depth]').forEach((el) => {
    const depth = Number(el.dataset.depth || 0.2);
    const dx = (mx - 0.5) * depth * 28;
    const dy = (my - 0.5) * depth * 20 + offset * depth;
    el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
  });
}

let scrollTick = false;
window.addEventListener('scroll', () => {
  if (scrollTick) return;
  scrollTick = true;
  requestAnimationFrame(() => {
    atualizarProgresso();
    atualizarParallax();
    scrollTick = false;
  });
}, { passive: true });
atualizarProgresso();

if (temHoverFino && !reduzirMovimento) {
  window.addEventListener('pointermove', (e) => {
    mx = e.clientX / window.innerWidth;
    my = e.clientY / window.innerHeight;
    atualizarParallax();
  }, { passive: true });
}

/* Floaties magnéticos leves — só no hero, sem afetar texto */
if (temHoverFino && !reduzirMovimento) {
  const floaties = [...document.querySelectorAll('.floaty')];
  window.addEventListener('pointermove', (e) => {
    floaties.forEach((el) => {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < 140 && dist > 0.001) {
        const forca = (1 - dist / 140) * 10;
        el.style.translate = `calc(-50% + ${(dx / dist) * forca}px) calc(-50% + ${(dy / dist) * forca}px)`;
      } else {
        el.style.translate = '-50% -50%';
      }
    });
  }, { passive: true });
}

/* Cards: ênfase no hover sem tilt agressivo que atrapalha leitura */
if (temHoverFino && !reduzirMovimento) {
  document.querySelectorAll('.project-card').forEach((card) => {
    card.addEventListener('pointerenter', () => card.classList.add('card-ativo'));
    card.addEventListener('pointerleave', () => card.classList.remove('card-ativo'));
  });
}

/* Rede tech — fluxo muda com direção do scroll (continuidade nos dois sentidos) */
(function iniciarRedeTech() {
  if (!canvas || reduzirMovimento) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  let w = 0;
  let h = 0;
  let dpr = 1;
  let nos = [];
  const VERDE = '34, 197, 94';
  const LIMITE_LIGACAO = 118;

  function corBase() {
    return temaAtual() === 'escuro' ? '148, 163, 184' : '15, 42, 67';
  }

  function redimensionar() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const qtd = Math.min(72, Math.floor((w * h) / 18000));
    nos = Array.from({ length: qtd }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28,
      r: Math.random() * 1.5 + 0.5,
      a: Math.random() * 0.3 + 0.14,
      fase: Math.random() * Math.PI * 2,
      verde: Math.random() > 0.78,
      pulso: Math.random() * Math.PI * 2,
    }));
  }

  function passo(t) {
    ctx.clearRect(0, 0, w, h);
    const tempo = (t || 0) * 0.001;
    const dir = scrollDir;
    const prog = scrollNorm;
    /* Velocidade do fluxo: desce → para baixo; sobe → inverte e muda o padrão */
    const fluxoY = dir * (0.18 + prog * 0.35);
    const fluxoX = Math.sin(faseContinua * 0.7) * 0.12 * dir;
    const base = corBase();
    const escuro = temaAtual() === 'escuro';

    for (let i = 0; i < nos.length; i += 1) {
      const p = nos[i];
      p.x += p.vx + fluxoX + Math.sin(tempo * 0.4 + p.fase) * 0.06;
      p.y += p.vy + fluxoY + Math.cos(tempo * 0.33 + p.fase + faseContinua) * 0.05;

      if (p.x < -30) p.x = w + 30;
      if (p.x > w + 30) p.x = -30;
      if (p.y < -30) p.y = h + 30;
      if (p.y > h + 30) p.y = -30;

      const pulso = 0.65 + 0.35 * Math.sin(tempo * 1.2 + p.pulso + faseContinua * 2);
      const cor = p.verde ? VERDE : base;
      const alpha = (escuro ? p.a * 0.9 : p.a) * pulso;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${cor}, ${alpha})`;
      ctx.fill();

      /* Ligação só com vizinhos próximos — rede, sem perseguir o mouse */
      for (let j = i + 1; j < nos.length; j += 1) {
        const q = nos[j];
        const dx = p.x - q.x;
        const dy = p.y - q.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > LIMITE_LIGACAO * LIMITE_LIGACAO) continue;
        const d = Math.sqrt(d2);
        const força = (1 - d / LIMITE_LIGACAO) * (escuro ? 0.16 : 0.12);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(q.x, q.y);
        ctx.strokeStyle = `rgba(${p.verde || q.verde ? VERDE : base}, ${força})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    requestAnimationFrame(passo);
  }

  redimensionar();
  window.addEventListener('resize', redimensionar, { passive: true });
  requestAnimationFrame(passo);
}());

/* Konami */
const konami = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let progress = 0;
const toast = document.getElementById('eggToast');
let toastTimer;
window.addEventListener('keydown', (e) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  progress = key === konami[progress] ? progress + 1 : (key === konami[0] ? 1 : 0);
  if (progress === konami.length) {
    progress = 0;
    toast?.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast?.classList.remove('show'), 3200);
  }
});
