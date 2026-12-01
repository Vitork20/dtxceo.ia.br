(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---------- Rede de partículas (fundo) ---------- */
  const cv = document.getElementById('network');
  const ctx = cv.getContext('2d');
  let W, H, pts = [], dpr = Math.min(devicePixelRatio || 1, 2);
  const mouse = { x: -9999, y: -9999 };

  function resize() {
    W = cv.width = innerWidth * dpr;
    H = cv.height = innerHeight * dpr;
    cv.style.width = innerWidth + 'px';
    cv.style.height = innerHeight + 'px';
    const n = Math.min(110, Math.floor((innerWidth * innerHeight) / 14000));
    pts = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - .5) * .35 * dpr, vy: (Math.random() - .5) * .35 * dpr,
      r: (Math.random() * 1.6 + .6) * dpr
    }));
  }
  addEventListener('resize', resize);
  addEventListener('mousemove', e => { mouse.x = e.clientX * dpr; mouse.y = e.clientY * dpr; });
  resize();

  const LINK = 140;
  function frame() {
    ctx.clearRect(0, 0, W, H);
    const link = LINK * dpr;
    for (const p of pts) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
    }
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      for (let j = i + 1; j < pts.length; j++) {
        const b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy);
        if (d < link) {
          ctx.strokeStyle = `rgba(37,227,255,${(1 - d / link) * .35})`;
          ctx.lineWidth = dpr * .8;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      const dm = Math.hypot(a.x - mouse.x, a.y - mouse.y);
      if (dm < link * 1.4) {
        ctx.strokeStyle = `rgba(37,227,255,${(1 - dm / (link * 1.4)) * .6})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
      }
      ctx.fillStyle = '#25e3ff';
      ctx.shadowColor = '#25e3ff'; ctx.shadowBlur = 8 * dpr;
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
    requestAnimationFrame(frame);
  }
  if (!reduce) frame();

  /* ---------- Contadores ---------- */
  const fmt = (v, el) => {
    const dec = +el.dataset.dec || 0;
    let s = v.toFixed(dec);
    if (el.dataset.sep) s = (+s).toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    else s = s.replace('.', ',');
    return (el.dataset.prefix || '') + s + (el.dataset.suffix || '');
  };
  function count(el) {
    if (el.dataset.done) return; el.dataset.done = 1;
    const target = parseFloat(el.dataset.count), dur = 1600, t0 = performance.now();
    const step = t => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(target * e, el);
      if (k < 1) requestAnimationFrame(step);
    };
    reduce ? (el.textContent = fmt(target, el)) : requestAnimationFrame(step);
  }

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver(entries => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      en.target.classList.add('is-in');
      en.target.querySelectorAll('[data-count]').forEach(count);
      if (en.target.matches('[data-count]')) count(en.target);
      io.unobserve(en.target);
    }
  }, { threshold: .18 });
  document.querySelectorAll('.reveal').forEach((el, i) => {
    el.style.transitionDelay = (i % 3) * 90 + 'ms';
    io.observe(el);
  });

  /* ---------- Gráfico ao vivo (MC 12 meses) ---------- */
  const mc = document.getElementById('mcChart');
  const g = mc.getContext('2d');
  const months = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  let data = [14.2, 15.1, 14.8, 16.3, 17.0, 16.6, 18.1, 19.4, 19.0, 20.8, 22.3, 24.8];
  let prog = 0, started = false;

  function drawMC() {
    const r = mc.getBoundingClientRect(), d = dpr;
    mc.width = r.width * d; mc.height = r.height * d;
    const w = mc.width, h = mc.height, pad = { l: 40 * d, r: 16 * d, t: 16 * d, b: 28 * d };
    const cw = w - pad.l - pad.r, ch = h - pad.t - pad.b, min = 10, max = 28;
    g.clearRect(0, 0, w, h);
    g.font = `${11 * d}px JetBrains Mono, monospace`;
    g.fillStyle = '#8ea6c9'; g.strokeStyle = 'rgba(37,227,255,.1)'; g.lineWidth = d;
    for (let v = min; v <= max; v += 6) {
      const y = pad.t + ch - ((v - min) / (max - min)) * ch;
      g.beginPath(); g.moveTo(pad.l, y); g.lineTo(w - pad.r, y); g.stroke();
      g.fillText(v + '%', 4 * d, y + 4 * d);
    }
    const bw = cw / data.length;
    const X = i => pad.l + bw * i + bw / 2;
    const Y = v => pad.t + ch - ((v - min) / (max - min)) * ch * Math.min(1, prog);
    data.forEach((v, i) => {
      const x = pad.l + bw * i + bw * .22, y = Y(v), bh = pad.t + ch - y;
      const gr = g.createLinearGradient(0, y, 0, pad.t + ch);
      gr.addColorStop(0, 'rgba(37,227,255,.85)'); gr.addColorStop(1, 'rgba(31,123,255,.15)');
      g.fillStyle = gr; g.fillRect(x, y, bw * .56, bh);
      g.fillStyle = '#8ea6c9'; g.textAlign = 'center';
      g.fillText(months[i], X(i), h - 8 * d); g.textAlign = 'left';
    });
    g.beginPath();
    data.forEach((v, i) => (i ? g.lineTo(X(i), Y(v) - 10 * d) : g.moveTo(X(i), Y(v) - 10 * d)));
    g.strokeStyle = '#fff'; g.lineWidth = 2 * d; g.shadowColor = '#25e3ff'; g.shadowBlur = 10 * d; g.stroke(); g.shadowBlur = 0;
    const lx = X(data.length - 1), ly = Y(data[data.length - 1]) - 10 * d;
    g.fillStyle = '#2bf59a'; g.beginPath(); g.arc(lx, ly, 4 * d, 0, 7); g.fill();
    g.font = `bold ${12 * d}px JetBrains Mono, monospace`;
    g.textAlign = 'right'; g.fillText(data[data.length - 1].toFixed(1).replace('.', ',') + '%', lx - 8 * d, ly - 8 * d); g.textAlign = 'left';
  }
  function grow() { prog = Math.min(1, prog + .025); drawMC(); if (prog < 1) requestAnimationFrame(grow); }
  new IntersectionObserver(([e], o) => {
    if (e.isIntersecting && !started) { started = true; o.disconnect(); reduce ? (prog = 1, drawMC()) : grow(); }
  }, { threshold: .3 }).observe(mc);
  addEventListener('resize', () => started && drawMC());

  // "tempo real": pequena oscilação no último ponto
  if (!reduce) setInterval(() => {
    if (prog < 1) return;
    const last = data.length - 1;
    data[last] = Math.max(23.5, Math.min(26, data[last] + (Math.random() - .5) * .6));
    drawMC();
  }, 1800);
})();
