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

/* Rede neural — estilo Hyperblur / 8bit: nós, sinapses e pacotes de luz */
(function iniciarRedeNeural() {
  if (!canvas || reduzirMovimento) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  let w = 0;
  let h = 0;
  let dpr = 1;
  let nos = [];
  let ligacoes = [];
  let sinais = [];
  let estrelas = [];
  let proximoDisparo = 0;
  let proximaEstrela = 0;
  let proximoPass = 0;

  const VERDE = '34, 197, 94';
  const MINT = '134, 239, 172';
  const ALCANCE = 150;

  function corBase() {
    return temaAtual() === 'escuro' ? '148, 163, 184' : '15, 42, 67';
  }

  function criarNo(camada, i, totalCamada) {
    const colunas = 5;
    const cx = ((camada + 0.5) / colunas) * w + (Math.random() - 0.5) * (w * 0.08);
    const cy = ((i + 0.5) / totalCamada) * h * 0.82 + h * 0.09 + (Math.random() - 0.5) * 40;
    return {
      x: cx,
      y: cy,
      ox: cx,
      oy: cy,
      vx: (Math.random() - 0.5) * 0.18,
      vy: (Math.random() - 0.5) * 0.18,
      r: 1.2 + Math.random() * 2.2 + (camada === 2 ? 0.8 : 0),
      a: 0.22 + Math.random() * 0.35,
      fase: Math.random() * Math.PI * 2,
      pulso: Math.random() * Math.PI * 2,
      camada,
      verde: Math.random() > 0.62,
      energia: 0,
    };
  }

  function reconstruirLigacoes() {
    ligacoes = [];
    for (let i = 0; i < nos.length; i += 1) {
      const p = nos[i];
      const candidatos = [];
      for (let j = 0; j < nos.length; j += 1) {
        if (i === j) continue;
        const q = nos[j];
        const dx = p.x - q.x;
        const dy = p.y - q.y;
        const d = Math.hypot(dx, dy);
        const bonusCamada = Math.abs(p.camada - q.camada) === 1 ? 28 : 0;
        if (d < ALCANCE + bonusCamada) candidatos.push({ j, d });
      }
      candidatos.sort((a, b) => a.d - b.d);
      const maxViz = 2 + (p.camada === 2 ? 1 : 0);
      for (let k = 0; k < Math.min(maxViz, candidatos.length); k += 1) {
        const j = candidatos[k].j;
        if (i < j) ligacoes.push({ a: i, b: j, peso: 1 - candidatos[k].d / (ALCANCE + 40) });
      }
    }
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

    const dens = Math.min(1.15, Math.max(0.55, (w * h) / 1_100_000));
    const camadas = [
      Math.floor(5 * dens),
      Math.floor(8 * dens),
      Math.floor(11 * dens),
      Math.floor(8 * dens),
      Math.floor(5 * dens),
    ];
    nos = [];
    camadas.forEach((qtd, camada) => {
      for (let i = 0; i < qtd; i += 1) nos.push(criarNo(camada, i, qtd));
    });
    /* Nós soltos (campo 8bit) — preenchem o espaço entre camadas */
    const extras = Math.floor(18 * dens);
    for (let i = 0; i < extras; i += 1) {
      nos.push({
        x: Math.random() * w,
        y: Math.random() * h,
        ox: 0,
        oy: 0,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: 0.6 + Math.random() * 1.2,
        a: 0.12 + Math.random() * 0.2,
        fase: Math.random() * Math.PI * 2,
        pulso: Math.random() * Math.PI * 2,
        camada: -1,
        verde: Math.random() > 0.75,
        energia: 0,
        livre: true,
      });
    }
    reconstruirLigacoes();
    sinais = [];
    estrelas = [];
  }

  function dispararSinal(a, b, forte) {
    sinais.push({
      a,
      b,
      t: 0,
      vel: 0.008 + Math.random() * 0.014 + (forte ? 0.01 : 0),
      rastro: [],
      cor: forte || Math.random() > 0.45 ? VERDE : MINT,
      brilho: forte ? 1 : 0.7 + Math.random() * 0.3,
    });
  }

  function forwardPass() {
    /* Pacotes da esquerda → direita (camadas), como Hyperblur */
    const porCamada = [[], [], [], [], []];
    nos.forEach((n, i) => {
      if (n.camada >= 0) porCamada[n.camada].push(i);
    });
    const origem = porCamada[0];
    if (!origem.length) return;
    origem.forEach((idx, k) => {
      setTimeout(() => {
        const n = nos[idx];
        if (!n) return;
        n.energia = 1;
        ligacoes.forEach((L) => {
          if (L.a === idx || L.b === idx) {
            const outro = L.a === idx ? L.b : L.a;
            if (nos[outro].camada >= n.camada) dispararSinal(idx, outro, true);
          }
        });
      }, k * 70);
    });
  }

  function lançarEstrela() {
    const esq = Math.random() > 0.5;
    estrelas.push({
      x: esq ? -20 : w + 20,
      y: Math.random() * h * 0.7,
      vx: (esq ? 1 : -1) * (4.5 + Math.random() * 5),
      vy: 1.8 + Math.random() * 3.2,
      vida: 1,
      len: 28 + Math.random() * 48,
      cor: Math.random() > 0.4 ? VERDE : corBase(),
    });
  }

  function passo(t) {
    const agora = t || 0;
    const tempo = agora * 0.001;
    ctx.clearRect(0, 0, w, h);

    const escuro = temaAtual() === 'escuro';
    const base = corBase();
    const dir = scrollDir;
    const fluxoY = dir * (0.12 + scrollNorm * 0.22);
    const fluxoX = Math.sin(faseContinua * 0.7) * 0.1 * dir;

    /* Atualiza nós */
    for (let i = 0; i < nos.length; i += 1) {
      const p = nos[i];
      const resp = p.livre ? 0 : 0.012;
      if (!p.livre) {
        p.vx += (p.ox - p.x) * resp;
        p.vy += (p.oy - p.y) * resp;
        p.vx *= 0.96;
        p.vy *= 0.96;
      }
      p.x += p.vx + fluxoX + Math.sin(tempo * 0.55 + p.fase) * 0.08;
      p.y += p.vy + fluxoY + Math.cos(tempo * 0.42 + p.fase) * 0.07;
      if (p.livre) {
        if (p.x < -40) p.x = w + 40;
        if (p.x > w + 40) p.x = -40;
        if (p.y < -40) p.y = h + 40;
        if (p.y > h + 40) p.y = -40;
      }
      p.energia *= 0.965;
    }

    if (agora > 0 && Math.floor(agora / 2500) !== Math.floor((agora - 16) / 2500)) {
      reconstruirLigacoes();
    }

    /* Sinapses */
    for (let i = 0; i < ligacoes.length; i += 1) {
      const L = ligacoes[i];
      const p = nos[L.a];
      const q = nos[L.b];
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      const mx = (p.x + q.x) / 2 + (-dy / d) * 12 * Math.sin(tempo + L.a);
      const my = (p.y + q.y) / 2 + (dx / d) * 12 * Math.sin(tempo + L.a);
      const boost = Math.max(p.energia, q.energia);
      const alpha = (escuro ? 0.1 : 0.08) * L.peso + boost * 0.35;
      const cor = p.verde || q.verde || boost > 0.15 ? VERDE : base;

      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.quadraticCurveTo(mx, my, q.x, q.y);
      ctx.strokeStyle = `rgba(${cor}, ${Math.min(0.55, alpha)})`;
      ctx.lineWidth = 1 + boost * 1.4;
      ctx.stroke();
    }

    /* Pacotes de luz nas sinapses */
    for (let i = sinais.length - 1; i >= 0; i -= 1) {
      const s = sinais[i];
      s.t += s.vel;
      const p = nos[s.a];
      const q = nos[s.b];
      if (!p || !q || s.t > 1) {
        if (q) q.energia = Math.max(q.energia, 0.85 * s.brilho);
        sinais.splice(i, 1);
        continue;
      }
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      const mx = (p.x + q.x) / 2 + (-dy / d) * 12 * Math.sin(tempo + s.a);
      const my = (p.y + q.y) / 2 + (dx / d) * 12 * Math.sin(tempo + s.a);
      const u = s.t;
      const omu = 1 - u;
      const x = omu * omu * p.x + 2 * omu * u * mx + u * u * q.x;
      const y = omu * omu * p.y + 2 * omu * u * my + u * u * q.y;
      s.rastro.push({ x, y });
      if (s.rastro.length > 10) s.rastro.shift();

      for (let r = 0; r < s.rastro.length; r += 1) {
        const pt = s.rastro[r];
        const fa = (r / s.rastro.length) * 0.45 * s.brilho;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 1.2 + r * 0.15, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${s.cor}, ${fa})`;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(x, y, 2.4 + s.brilho, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${s.cor}, ${0.85 * s.brilho})`;
      ctx.shadowColor = `rgba(${s.cor}, 0.8)`;
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    /* Estrelas cadentes (energia 8bit) */
    for (let i = estrelas.length - 1; i >= 0; i -= 1) {
      const e = estrelas[i];
      e.x += e.vx;
      e.y += e.vy;
      e.vida -= 0.012;
      if (e.vida <= 0 || e.x < -80 || e.x > w + 80 || e.y > h + 80) {
        estrelas.splice(i, 1);
        continue;
      }
      const ang = Math.atan2(e.vy, e.vx);
      const tx = Math.cos(ang) * e.len;
      const ty = Math.sin(ang) * e.len;
      const grad = ctx.createLinearGradient(e.x - tx, e.y - ty, e.x, e.y);
      grad.addColorStop(0, `rgba(${e.cor}, 0)`);
      grad.addColorStop(1, `rgba(${e.cor}, ${0.55 * e.vida})`);
      ctx.beginPath();
      ctx.moveTo(e.x - tx, e.y - ty);
      ctx.lineTo(e.x, e.y);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(e.x, e.y, 2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${e.cor}, ${0.7 * e.vida})`;
      ctx.fill();
    }

    /* Nós */
    for (let i = 0; i < nos.length; i += 1) {
      const p = nos[i];
      const pulso = 0.7 + 0.3 * Math.sin(tempo * 1.4 + p.pulso);
      const cor = p.verde || p.energia > 0.2 ? VERDE : base;
      const alpha = (escuro ? p.a * 1.05 : p.a) * pulso + p.energia * 0.5;
      const raio = p.r * (1 + p.energia * 0.8);

      if (p.energia > 0.05 || p.r > 2) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, raio * 3.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${cor}, ${0.08 + p.energia * 0.18})`;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, raio, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${cor}, ${Math.min(0.95, alpha)})`;
      ctx.fill();
    }

    /* Agenda: sinapses soltas, forward pass, estrelas */
    if (agora >= proximoDisparo && ligacoes.length) {
      const L = ligacoes[Math.floor(Math.random() * ligacoes.length)];
      dispararSinal(L.a, L.b, false);
      if (Math.random() > 0.55) {
        const L2 = ligacoes[Math.floor(Math.random() * ligacoes.length)];
        dispararSinal(L2.a, L2.b, false);
      }
      proximoDisparo = agora + 280 + Math.random() * 520;
    }
    if (agora >= proximoPass) {
      forwardPass();
      proximoPass = agora + 4200 + Math.random() * 3800;
    }
    if (agora >= proximaEstrela) {
      lançarEstrela();
      if (Math.random() > 0.7) lançarEstrela();
      proximaEstrela = agora + 1600 + Math.random() * 3200;
    }

    requestAnimationFrame(passo);
  }

  redimensionar();
  window.addEventListener('resize', () => {
    clearTimeout(redimensionar._t);
    redimensionar._t = setTimeout(redimensionar, 120);
  }, { passive: true });
  proximoDisparo = 400;
  proximoPass = 1200;
  proximaEstrela = 900;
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
