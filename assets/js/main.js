document.getElementById('year').textContent = new Date().getFullYear();

const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const nav = document.getElementById('nav');
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
const progresso = document.getElementById('progressoLeitura');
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

/* Entrada no scroll — uma vez; depois o texto fica estável (sem reagir ao mouse) */
if (reduzirMovimento) {
  document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
} else {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.reveal').forEach((el, i) => {
    el.style.transitionDelay = `${Math.min(i % 5, 4) * 40}ms`;
    revealObserver.observe(el);
  });
}

document.querySelector('.scroll-cue')?.addEventListener('click', () => {
  document.getElementById('sobre')?.scrollIntoView({ behavior: reduzirMovimento ? 'auto' : 'smooth' });
});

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
    faseContinua += delta * 0.0024;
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

let scrollTick = false;
window.addEventListener('scroll', () => {
  if (scrollTick) return;
  scrollTick = true;
  requestAnimationFrame(() => {
    atualizarProgresso();
    scrollTick = false;
  });
}, { passive: true });
atualizarProgresso();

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
    const fluxoY = dir * (0.32 + prog * 0.55);
    const fluxoX = Math.sin(faseContinua * 0.85) * 0.2 * dir;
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

/* Linhas leves aleatórias — passam sozinhas no fundo (não só no scroll) */
(function iniciarLinhasPassantes() {
  const camada = document.getElementById('linhasFundo');
  if (!camada || reduzirMovimento) return;

  function caminhoAleatorio() {
    const y1 = 20 + Math.random() * 20;
    const y2 = 10 + Math.random() * 40;
    const y3 = 15 + Math.random() * 30;
    const y4 = 20 + Math.random() * 20;
    return `M0 ${y1.toFixed(1)} C360 ${y2.toFixed(1)} 720 ${y3.toFixed(1)} 1440 ${y4.toFixed(1)}`;
  }

  function lançarLinha() {
    const el = document.createElement('div');
    el.className = `linha-passante${Math.random() > 0.55 ? ' petroleo' : ''}`;
    const top = 8 + Math.random() * 78;
    const dur = 9 + Math.random() * 14;
    const atraso = Math.random() * 0.4;
    const dy = (Math.random() - 0.5) * 40;
    const dir = Math.random() > 0.5 ? 1 : -1;
    el.style.top = `${top}%`;
    el.innerHTML = `<svg viewBox="0 0 1440 48" preserveAspectRatio="none"><path d="${caminhoAleatorio()}"/></svg>`;
    camada.appendChild(el);

    const de = dir > 0 ? '-8%' : '8%';
    const para = dir > 0 ? '8%' : '-8%';
    const anim = el.animate(
      [
        { transform: `translate3d(${de}, 0, 0)`, opacity: 0 },
        { transform: `translate3d(0, ${dy * 0.35}px, 0)`, opacity: 0.55, offset: 0.18 },
        { transform: `translate3d(${para}, ${dy}px, 0)`, opacity: 0 },
      ],
      {
        duration: dur * 1000,
        delay: atraso * 1000,
        easing: 'linear',
        fill: 'forwards',
      },
    );
    anim.onfinish = () => el.remove();
  }

  lançarLinha();
  function agenda() {
    lançarLinha();
    const proximo = 1800 + Math.random() * 3200;
    setTimeout(agenda, proximo);
  }
  setTimeout(agenda, 1200 + Math.random() * 1500);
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
