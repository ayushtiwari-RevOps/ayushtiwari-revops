/* Live engine: a simulated real-time feed on top of the demo data.
   Every few seconds something happens (a payment lands, an intern dials, an
   interview is logged, a deal moves stage). Pages subscribe and re-render.
   Also: the live bar, number tweening, row flashes and the animated title visuals. */
(function () {
  const D = window.Demo;
  if (!D) return;
  const R = D.revenue, T = D.talent, X = D.delivery, B = D.brain;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const subs = [];
  let paused = false, timer = null, areas = null, updates = 0;
  const recent = [];

  const weighted = (arr, w) => { const tot = arr.reduce((s, x) => s + w(x), 0); let r = D.rng() * tot; for (const x of arr) { r -= w(x); if (r <= 0) return x; } return arr[arr.length - 1]; };
  const campShort = id => (X.campaigns.find(c => c.id === id) || { name: '' }).name.split(' ').slice(0, 2).join(' ');
  const short = c => c.replace(' Pvt Ltd', '');

  const gens = {
    payment: { area: 'revenue', w: 3, run() {
      const r = weighted(R.salesReps, x => x.skill);
      const incl = D.pick([11799, 17699, 29499, 47199, 70799]), ex = D.exGST(incl);
      const p = { id: 'L' + Date.now(), rep: r.name, team: r.team, cycle: R.currentCycle.id, date: '20 Nov', day: 20, client: D.company(), incl, ex, source: 'CRM sync', _new: true };
      R.payments.push(p); r.byCycle[p.cycle] += ex;
      return { text: `${r.name} closed ${D.inr(ex)} with ${short(p.client)}`, who: r.name };
    } },
    am: { area: 'revenue', w: 1, run() {
      const r = D.pick(R.amReps), ex = D.exGST(D.pick([23599, 47199, 70799, 118000]));
      r.rev += ex;
      return { text: `${r.name} collected ${D.inr(ex)} on a renewal`, who: r.name };
    } },
    recruit: { area: 'talent', w: 3, run() {
      const r = D.pick(T.recruiters), x = D.rng();
      if (x < 0.5) { r.cvs++; return { text: `${r.name} shared a CV (${r.podName})`, who: r.name }; }
      if (x < 0.75) { r.scheduled++; return { text: `${r.name} scheduled an interview`, who: r.name }; }
      if (x < 0.93) { r.attended++; return { text: `${r.name}'s candidate finished an interview`, who: r.name }; }
      r.offers++; r.joiners++;
      const gp = r.type === 'Perm' ? Math.round(D.rand(55, 110)) * 1000 : Math.round(D.rand(15, 30)) * 1000;
      r.gp += gp;
      return { text: `${r.name} placed a candidate, +${D.inr(gp)} GP`, who: r.name, big: true };
    } },
    intern: { area: 'delivery', w: 2, run() {
      const it = D.pick(X.interns);
      it.dials += D.randInt(1, 3); it.connected++;
      if (D.rng() < 0.4) { it.regs++; const c = X.campaigns.find(c => c.id === it.campaign); if (c) c.regs++; return { text: `${it.name} drove a registration for ${campShort(it.campaign)}`, who: it.name }; }
      return { text: `${it.name} connected with a placement officer`, who: it.name };
    } },
    deal: { area: 'brain', w: 2, run() {
      const open = B.deals.filter(d => d.stage !== 'Won' && d.stage !== 'Lost');
      const d = D.pick(open); if (!d) return null;
      const i = B.STAGES.indexOf(d.stage), roll = D.rng();
      if (d.stage === 'Negotiation' && roll < 0.55) {
        d.stage = 'Won'; const a = B.aes.find(x => x.name === d.owner); a.achieved += d.value;
        return { text: `${d.owner} won ${d.account}, ${D.lakh(d.value)}`, who: d.owner, id: d.id, big: true };
      }
      if (roll < 0.06) { d.stage = 'Lost'; return { text: `${d.account} was marked lost`, who: d.owner, id: d.id }; }
      if (i < 2) { d.stage = B.STAGES[i + 1]; return { text: `${d.account} moved to ${d.stage}`, who: d.owner, id: d.id }; }
      return null;
    } },
    meeting: { area: 'brain', w: 2, run() {
      if (D.rng() < 0.5) { const a = D.pick(B.aes); a.booked++; a.completed++; return { text: `${a.name} completed a client meeting`, who: a.name }; }
      const r = D.pick(B.recReps); r.booked++; r.done++;
      return { text: `${r.name} held a recruitment-sales meeting`, who: r.name };
    } },
  };
  // background activity that keeps counters moving without cluttering the feed
  const quiet = {
    revenue() { for (let k = 0; k < 3; k++) { const r = D.pick([...R.salesReps, ...R.amReps]); r.dials += D.randInt(1, 4); if (D.rng() < 0.3) { r.connected++; r.talkMin += D.randInt(2, 7); } if (D.rng() < 0.04) r.pipeline++; } },
    delivery() { for (let k = 0; k < 4; k++) { const it = D.pick(X.interns); it.dials += D.randInt(1, 3); if (D.rng() < 0.25) { it.dnp++; it.dnpUniqueTPOs++; if (D.rng() < 0.7) it.followUps++; } } },
    talent() {}, brain() {},
  };

  function tick() {
    if (paused || document.hidden) return;
    const pool = Object.entries(gens).filter(([, g]) => !areas || areas.includes(g.area));
    let ev = null;
    for (let tries = 0; tries < 4 && !ev; tries++) {
      const [kind, g] = weighted(pool, ([, x]) => x.w);
      const out = g.run();
      if (out) ev = { kind, area: g.area, at: new Date(), ...out };
    }
    Object.keys(quiet).forEach(a => { if (!areas || areas.includes(a)) quiet[a](); });
    updates++;
    if (ev) { recent.unshift(ev); recent.length = Math.min(recent.length, 12); }
    subs.forEach(fn => { try { fn(ev); } catch (e) { console.error(e); } });
    renderBar(ev);
  }

  // ---------- live bar ----------
  let barEl = null;
  const tfmt = d => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', second: '2-digit' });
  function mountBar(el) {
    barEl = el;
    el.className = 'livebar';
    el.innerHTML = `<span class="lb-dot" aria-hidden="true"></span><b class="lb-state">Live</b>
      <span class="lb-time">Updated <span id="lb-t">${tfmt(new Date())}</span></span>
      <span class="lb-feed" aria-live="polite"><span id="lb-last">Watching for new activity…</span></span>
      <button type="button" class="lb-btn" id="lb-toggle" aria-pressed="false">Pause</button>`;
    el.querySelector('#lb-toggle').onclick = () => {
      paused = !paused;
      el.classList.toggle('paused', paused);
      el.querySelector('.lb-state').textContent = paused ? 'Paused' : 'Live';
      el.querySelector('#lb-toggle').textContent = paused ? 'Resume' : 'Pause';
      el.querySelector('#lb-toggle').setAttribute('aria-pressed', paused);
    };
  }
  function renderBar(ev) {
    if (!barEl) return;
    barEl.querySelector('#lb-t').textContent = tfmt(new Date());
    if (ev && ev.text) {
      const s = barEl.querySelector('#lb-last');
      s.textContent = ev.text; s.classList.remove('in'); void s.offsetWidth; s.classList.add('in');
    }
  }

  // ---------- number tweening on re-rendered stats ----------
  const prev = new Map();
  const NUM = /^(.*?)([\d,]+(?:\.\d+)?)(.*)$/;
  function tweenStats(root, sel = '.stat .v') {
    (root || document).querySelectorAll(sel).forEach((el, i) => {
      const key = (el.closest('[data-key]') || el.parentElement).querySelector('.k')?.textContent || sel + i;
      const now = el.textContent.trim(), was = prev.get(key);
      prev.set(key, now);
      if (!was || was === now || reduce) return;
      const a = was.match(NUM), b = now.match(NUM);
      if (!a || !b || a[1] !== b[1] || a[3] !== b[3]) { flash(el); return; }
      const from = parseFloat(a[2].replace(/,/g, '')), to = parseFloat(b[2].replace(/,/g, ''));
      const dec = (b[2].split('.')[1] || '').length, comma = b[2].includes(',') || to >= 1000;
      const t0 = performance.now();
      const step = t => {
        const p = Math.min(1, (t - t0) / 700), v = from + (to - from) * (1 - Math.pow(1 - p, 3));
        const txt = comma ? v.toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec);
        el.textContent = b[1] + txt + b[3];
        if (p < 1) requestAnimationFrame(step); else el.textContent = now;
      };
      requestAnimationFrame(step);
      flash(el);
    });
  }
  function flash(el) { if (!el) return; el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
  function flashWho(root, name) {
    if (!name) return;
    (root || document).querySelectorAll('[data-who]').forEach(n => { if (n.dataset.who === name) flash(n); });
  }

  // ---------- generative canvas visuals ----------
  const C = { acc: '#2B3FF5', acc2: '#8C98FF', ink: '#14213D', mute: '#C9CEDB', faint: '#E6E9F1', red: '#D63A3A' };
  const arts = []; let raf = null;
  function canvasFor(el) {
    const c = document.createElement('canvas');
    // size the canvas inline so it can never spill outside its box, even with a stale stylesheet
    c.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;display:block';
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.style.overflow = 'hidden';
    el.appendChild(c);
    const ctx = c.getContext('2d'); const st = { el, c, ctx, w: 0, h: 0, visible: true, dark: el.dataset.dark === '1' };
    const size = () => { const r = el.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1); st.w = r.width; st.h = r.height; c.width = Math.max(1, Math.round(r.width * dpr)); c.height = Math.max(1, Math.round(r.height * dpr)); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); st.resized = true; };
    size();
    if (window.ResizeObserver) new ResizeObserver(size).observe(el);
    if (window.IntersectionObserver) new IntersectionObserver(es => { st.visible = es[0].isIntersecting; }).observe(el);
    return st;
  }
  function frame(t) {
    arts.forEach(a => { if (a.st.visible && !document.hidden && a.st.w > 0) { a.step(t); a.st.ctx.clearRect(0, 0, a.st.w, a.st.h); a.draw(a.st.ctx, a.st.w, a.st.h, t); } });
    raf = requestAnimationFrame(frame);
  }
  function addArt(st, impl) {
    const a = Object.assign({ st, pulse() {} }, impl); arts.push(a);
    for (let i = 0; i < 360; i++) a.step(i * 16); // pre-warm so it never starts empty
    if (reduce) { setTimeout(() => { if (st.w > 0) a.draw(st.ctx, st.w, st.h, 0); }, 60); }
    else if (!raf) raf = requestAnimationFrame(frame);
    return a;
  }
  const lineCol = st => st.dark ? 'rgba(255,255,255,.22)' : C.mute;
  const accCol = st => st.dark ? C.acc2 : C.acc;
  const textCol = st => st.dark ? 'rgba(255,255,255,.6)' : C.ink;
  const font = (ctx, px, w = 400) => { ctx.font = `${w} ${px}px "IBM Plex Sans", system-ui, sans-serif`; };
  const bez = (p0, p1, p2, p3, t) => { const u = 1 - t; return [u*u*u*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t*t*t*p3[0], u*u*u*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t*t*t*p3[1]]; };

  const ART = {
    // racing revenue lines: each rep is a trail, the leader is drawn in the accent
    race(el) {
      const st = canvasFor(el), N = 90, n = 6;
      const L = Array.from({ length: n }, (_, i) => ({ v: Array.from({ length: N }, (_, k) => k * (0.6 + i * 0.05)), drift: D.rand(0.5, 1.3) }));
      let f = 0;
      return addArt(st, {
        step() { if (++f % 4) return; L.forEach(l => { const last = l.v[l.v.length - 1]; l.v.push(last + Math.max(0, l.drift + D.rand(-0.9, 1.1))); l.v.shift(); }); },
        pulse() { const l = D.pick(L); for (let k = 1; k <= 6; k++) l.v[N - k] += 4 * (7 - k) / 6; },
        draw(ctx, w, h) {
          const pad = 14; let lo = Infinity, hi = -Infinity;
          L.forEach(l => l.v.forEach(x => { lo = Math.min(lo, x); hi = Math.max(hi, x); }));
          const X = k => pad + k / (N - 1) * (w - pad * 2 - 10), Y = v => h - pad - (v - lo) / (hi - lo || 1) * (h - pad * 2);
          ctx.setLineDash([3, 4]); ctx.strokeStyle = lineCol(st); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(pad, h - pad); ctx.lineTo(w - pad - 10, pad + 8); ctx.stroke(); ctx.setLineDash([]);
          const lead = L.reduce((b, l, i) => l.v[N - 1] > L[b].v[N - 1] ? i : b, 0);
          L.forEach((l, i) => {
            ctx.beginPath(); l.v.forEach((v, k) => k ? ctx.lineTo(X(k), Y(v)) : ctx.moveTo(X(k), Y(v)));
            ctx.strokeStyle = i === lead ? accCol(st) : lineCol(st); ctx.lineWidth = i === lead ? 2 : 1.2; ctx.stroke();
            ctx.beginPath(); ctx.arc(X(N - 1), Y(l.v[N - 1]), i === lead ? 3.5 : 2.2, 0, 7); ctx.fillStyle = i === lead ? accCol(st) : C.ink; ctx.fill();
          });
        },
      });
    },
    // polar radar: each pod is a ring, its arc is progress to target; a sweep finds candidates
    radar(el) {
      const st = canvasFor(el); let ang = -Math.PI / 2; const blips = []; let prog = [0.4, 0.6, 0.8], f = 0;
      const readProg = () => { try { prog = T.pods.map(p => { const t = T.podTotals(p); return p.type === 'Perm' ? t.gp / p.target : (t.joiners + t.bulkCounted) / p.targetJoiners; }); } catch (e) {} };
      readProg();
      return addArt(st, {
        step() { ang += 0.018; if (++f % 90 === 0) readProg(); if (D.rng() < 0.03) blips.push({ a: D.rand(0, 6.28), r: D.rand(0.15, 1), life: 1, big: false }); blips.forEach(b => b.life -= 0.006); while (blips.length && blips[0].life <= 0) blips.shift(); },
        pulse() { blips.push({ a: ang, r: D.rand(0.3, 0.95), life: 1, big: true }); },
        draw(ctx, w, h) {
          const cx = h * 0.55 + 6, cy = h / 2, R = h * 0.44;
          [1, 0.72, 0.44].forEach((k, i) => {
            ctx.beginPath(); ctx.arc(cx, cy, R * k, 0, 7); ctx.strokeStyle = C.faint; ctx.lineWidth = 6; ctx.stroke();
            ctx.beginPath(); ctx.arc(cx, cy, R * k, -Math.PI / 2, -Math.PI / 2 + Math.min(1, prog[i] || 0) * Math.PI * 2); ctx.strokeStyle = i === 0 ? accCol(st) : i === 1 ? C.acc2 : C.ink; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineCap = 'butt';
          });
          for (let k = 0; k < 24; k++) { const a = ang - k * 0.035; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R * 1.08, cy + Math.sin(a) * R * 1.08); ctx.strokeStyle = `rgba(43,63,245,${0.28 * (1 - k / 24)})`; ctx.lineWidth = 1; ctx.stroke(); }
          blips.forEach(b => { ctx.beginPath(); ctx.arc(cx + Math.cos(b.a) * R * b.r, cy + Math.sin(b.a) * R * b.r, b.big ? 4 : 2, 0, 7); ctx.fillStyle = b.big ? `rgba(214,58,58,${b.life})` : `rgba(20,33,61,${b.life * 0.7})`; ctx.fill(); });
          font(ctx, 10.5); ctx.fillStyle = C.ink; ctx.globalAlpha = 0.7;
          T.pods.forEach((p, i) => { ctx.fillText(`${p.name}  ${Math.round((prog[i] || 0) * 100)}%`, cx + R + 28, cy - 18 + i * 18); });
          ctx.globalAlpha = 1;
          T.pods.forEach((p, i) => { ctx.beginPath(); ctx.arc(cx + R + 18, cy - 22 + i * 18, 3, 0, 7); ctx.fillStyle = i === 0 ? C.acc : i === 1 ? C.acc2 : C.ink; ctx.fill(); });
        },
      });
    },
    // call waveform over a row of intern bars rising toward the daily target
    wave(el) {
      const st = canvasFor(el); let amp = 6, ph = 0; const cur = X.interns.map(() => 0);
      return addArt(st, {
        step() { ph += 0.09; amp = Math.max(5, amp * 0.985); X.interns.forEach((it, i) => { const tgt = Math.min(1.15, it.dials / X.DIAL_TARGET); cur[i] += (tgt - cur[i]) * 0.04; }); },
        pulse() { amp = 26; },
        draw(ctx, w, h) {
          const n = X.interns.length, base = h - 10, top = h * 0.42, bw = (w - 20) / n;
          const yT = base - (base - top) / 1.15;
          ctx.setLineDash([3, 4]); ctx.strokeStyle = lineCol(st); ctx.beginPath(); ctx.moveTo(8, yT); ctx.lineTo(w - 8, yT); ctx.stroke(); ctx.setLineDash([]);
          cur.forEach((v, i) => { const x = 10 + i * bw + bw * 0.28, bh = (base - top) * v / 1.15; ctx.fillStyle = v >= 1 ? accCol(st) : 'rgba(20,33,61,.18)'; ctx.fillRect(x, base - bh, bw * 0.44, bh); });
          const mid = h * 0.22; ctx.beginPath();
          for (let x = 0; x <= w; x += 2) { const y = mid + Math.sin(x * 0.045 + ph) * amp * 0.6 + Math.sin(x * 0.11 - ph * 1.7) * amp * 0.4 * Math.sin(x / w * Math.PI); x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
          ctx.strokeStyle = accCol(st); ctx.lineWidth = 1.5; ctx.stroke();
          font(ctx, 10); ctx.fillStyle = C.ink; ctx.globalAlpha = .55; ctx.fillText('daily dial target', w - 92, yT - 4); ctx.globalAlpha = 1;
        },
      });
    },
    // pipeline stream: deals drift through stages; lost ones fall away, won ones stack up
    stream(el) {
      const st = canvasFor(el), stages = ['Discovery', 'Proposal', 'Negotiation', 'Won']; const ps = []; let won = 10, f = 0;
      const spawn = big => ps.push({ x: 0, y: D.rand(0.25, 0.9), sp: D.rand(0.0018, 0.0034), seed: D.rand(0, 9), lose: D.rng() < 0.3, fall: 0, big });
      return addArt(st, {
        step() { if (++f % 26 === 0) spawn(false); ps.forEach(p => { p.x += p.sp; if (p.lose && p.x > 0.52) p.fall += 0.012; }); for (let i = ps.length - 1; i >= 0; i--) { const p = ps[i]; if (p.fall > 1) ps.splice(i, 1); else if (p.x >= 0.75 && !p.lose) { ps.splice(i, 1); won = (won + 1) % 40; } } },
        pulse() { spawn(true); },
        draw(ctx, w, h) {
          const colW = w / 4; font(ctx, 10);
          stages.forEach((s, i) => { ctx.fillStyle = C.ink; ctx.globalAlpha = .55; ctx.fillText(s, i * colW + 6, 12); ctx.globalAlpha = 1; if (i) { ctx.setLineDash([2, 4]); ctx.strokeStyle = lineCol(st); ctx.beginPath(); ctx.moveTo(i * colW, 18); ctx.lineTo(i * colW, h - 4); ctx.stroke(); ctx.setLineDash([]); } });
          ps.forEach(p => { const x = p.x * w, y = 18 + (p.y + Math.sin(p.x * 14 + p.seed) * 0.05) * (h - 30) + p.fall * 40; ctx.beginPath(); ctx.arc(x, y, p.big ? 4 : 2.6, 0, 7); ctx.fillStyle = p.lose && p.fall > 0 ? `rgba(214,58,58,${1 - p.fall})` : p.big ? accCol(st) : C.ink; ctx.fill(); });
          const cols = 8, s = Math.min(8, (colW - 16) / cols);
          for (let k = 0; k < won; k++) { const cx = 3 * colW + 8 + (k % cols) * s, cy = h - 8 - Math.floor(k / cols) * s; ctx.fillStyle = accCol(st); ctx.fillRect(cx, cy - s + 2, s - 2, s - 2); }
        },
      });
    },
    // orbit: four dashboards around the business head; activity travels inward
    orbit(el) {
      const st = canvasFor(el), names = ['Revenue Arena', 'Sales Brain', 'Talent Radar', 'Delivery Desk'], areaIx = { revenue: 0, brain: 1, talent: 2, delivery: 3 };
      const ps = []; let rot = 0, f = 0;
      const send = (i, big) => ps.push({ i, t: 0, big, sp: D.rand(0.008, 0.014) });
      return addArt(st, {
        step() { rot += 0.0016; if (++f % 40 === 0) send(D.randInt(0, 3), false); ps.forEach(p => p.t += p.sp); while (ps.length && ps[0].t >= 1) ps.shift(); },
        pulse(area) { const i = areaIx[area]; if (i !== undefined) for (let k = 0; k < 3; k++) setTimeout(() => send(i, true), k * 120); },
        draw(ctx, w, h) {
          const cx = w / 2, cy = h / 2, rx = w * 0.34, ry = h * 0.3;
          ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.strokeStyle = lineCol(st); ctx.setLineDash([2, 5]); ctx.stroke(); ctx.setLineDash([]);
          const pos = i => { const a = rot + i * Math.PI / 2 - Math.PI / 4; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; };
          names.forEach((n, i) => { const [x, y] = pos(i); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(cx, cy); ctx.strokeStyle = st.dark ? 'rgba(255,255,255,.08)' : C.faint; ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fillStyle = accCol(st); ctx.fill(); font(ctx, w < 320 ? 9.5 : 10.5); ctx.fillStyle = textCol(st); const tw = ctx.measureText(n).width; const lx = Math.max(2, Math.min(w - tw - 2, x - tw / 2)); ctx.fillText(n, lx, y < cy ? y - 9 : y + 16); });
          ps.forEach(p => { const [x0, y0] = pos(p.i), e = p.t * p.t; ctx.beginPath(); ctx.arc(x0 + (cx - x0) * e, y0 + (cy - y0) * e, p.big ? 3 : 1.8, 0, 7); ctx.fillStyle = p.big ? '#FFFFFF' : accCol(st); ctx.fill(); });
          ctx.beginPath(); ctx.arc(cx, cy, 9, 0, 7); ctx.fillStyle = st.dark ? '#FFFFFF' : C.ink; ctx.fill();
          ctx.beginPath(); ctx.arc(cx, cy, 15 + Math.sin(rot * 60) * 2, 0, 7); ctx.strokeStyle = accCol(st); ctx.lineWidth = 1; ctx.stroke();
        },
      });
    },
    // landing hero: hand-updated sheet cells stream into four dashboards, which feed the Command Deck
    flow(el) {
      const st = canvasFor(el), names = ['Revenue Arena', 'Sales Brain', 'Talent Radar', 'Delivery Desk'], areaIx = { revenue: 0, brain: 1, talent: 2, delivery: 3 };
      const COLS = 7, ROWS = 9, cells = Array.from({ length: COLS * ROWS }, () => 0), ps = [], glow = [0, 0, 0, 0, 0]; let f = 0;
      const emit = (i, big) => ps.push({ i, t: 0, stage: 0, sp: D.rand(0.006, 0.01) * (big ? 1.4 : 1), big, row: D.randInt(0, ROWS - 1) });
      return addArt(st, {
        step() {
          if (++f % 14 === 0) { cells[D.randInt(0, cells.length - 1)] = 1; emit(D.randInt(0, 3), false); }
          for (let k = 0; k < cells.length; k++) cells[k] = Math.max(0, cells[k] - 0.012);
          for (let k = 0; k < 5; k++) glow[k] = Math.max(0, glow[k] - 0.02);
          for (let i = ps.length - 1; i >= 0; i--) { const p = ps[i]; p.t += p.sp; if (p.t >= 1) { if (p.stage === 0) { glow[p.i] = 1; p.stage = 1; p.t = 0; p.sp *= 1.2; } else { glow[4] = 1; ps.splice(i, 1); } } }
        },
        pulse(area) { const i = areaIx[area]; if (i === undefined) return; for (let k = 0; k < 4; k++) setTimeout(() => emit(i, true), k * 90); for (let k = 0; k < 3; k++) cells[D.randInt(0, cells.length - 1)] = 1; },
        draw(ctx, w, h) {
          const gx = 1, gw = Math.min(150, w * 0.2), cw = gw / COLS, gh = h * 0.7, ch = gh / ROWS, gy = (h - gh) / 2;
          // sheet
          for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
            const v = cells[r * COLS + c]; ctx.strokeStyle = C.faint; ctx.strokeRect(gx + c * cw + .5, gy + r * ch + .5, cw, ch);
            if (v > 0) { ctx.fillStyle = `rgba(43,63,245,${v * 0.5})`; ctx.fillRect(gx + c * cw + 1.5, gy + r * ch + 1.5, cw - 2, ch - 2); }
          }
          font(ctx, 11); ctx.fillStyle = C.ink; ctx.globalAlpha = .55; ctx.fillText('Sheets, updated by hand', gx, gy + gh + 18); ctx.globalAlpha = 1;
          const nx = w < 520 ? w * 0.46 : w * 0.56, dx = w - 22, dy = h / 2;
          const node = i => [nx, h * (0.17 + i * 0.22)];
          const src = row => [gx + gw, gy + (row + 0.5) * ch];
          // channels
          names.forEach((n, i) => {
            const [x, y] = node(i);
            ctx.beginPath(); ctx.moveTo(gx + gw, gy + gh / 2); ctx.bezierCurveTo(gx + gw + (x - gx - gw) * 0.5, gy + gh / 2, x - (x - gx - gw) * 0.5, y, x, y); ctx.strokeStyle = C.faint; ctx.lineWidth = 1; ctx.stroke();
            ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + (dx - x) * 0.5, y, dx - (dx - x) * 0.5, dy, dx, dy); ctx.stroke();
          });
          // particles
          ps.forEach(p => {
            const [x, y] = node(p.i); let pt;
            if (p.stage === 0) { const s0 = [gx + gw, gy + gh / 2]; pt = bez(s0, [s0[0] + (x - s0[0]) * 0.5, s0[1]], [x - (x - s0[0]) * 0.5, y], [x, y], p.t); }
            else pt = bez([x, y], [x + (dx - x) * 0.5, y], [dx - (dx - x) * 0.5, dy], [dx, dy], p.t);
            if (p.big) { ctx.beginPath(); ctx.arc(pt[0], pt[1], 7, 0, 7); ctx.fillStyle = 'rgba(43,63,245,.14)'; ctx.fill(); } ctx.beginPath(); ctx.arc(pt[0], pt[1], p.big ? 3.2 : 2, 0, 7); ctx.fillStyle = C.acc; ctx.fill();
          });
          // dashboard nodes
          names.forEach((n, i) => {
            const [x, y] = node(i), g = glow[i];
            if (g > 0) { ctx.beginPath(); ctx.arc(x, y, 6 + g * 10, 0, 7); ctx.fillStyle = `rgba(43,63,245,${g * 0.18})`; ctx.fill(); }
            ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = C.acc; ctx.lineWidth = 1.5; ctx.stroke();
            font(ctx, w < 520 ? 10.5 : 12, 500); ctx.fillStyle = C.ink; ctx.fillText(n, x + 10, y + 4);
          });
          // command deck
          const g = glow[4];
          ctx.beginPath(); ctx.arc(dx, dy, 14 + g * 6, 0, 7); ctx.fillStyle = `rgba(43,63,245,${0.1 + g * 0.2})`; ctx.fill();
          ctx.beginPath(); ctx.arc(dx, dy, 8, 0, 7); ctx.fillStyle = C.acc; ctx.fill();
          font(ctx, w < 520 ? 10.5 : 12, 500); ctx.fillStyle = C.ink; const lbl = 'Command Deck', lw = ctx.measureText(lbl).width; ctx.fillText(lbl, Math.min(dx - lw / 2, w - lw - 2), dy - 24);
        },
      });
    },
  };
  const live = [];
  function hero(el, type) { if (el && ART[type] && !el.dataset.mounted) { el.dataset.mounted = '1'; live.push(ART[type](el)); } }
  function mountHeroes(root) { (root || document).querySelectorAll('[data-hero]').forEach(el => hero(el, el.dataset.hero)); }
  subs.push(ev => { if (ev) live.forEach(a => a.pulse(ev.area)); });

  window.Live = {
    start(opts = {}) {
      areas = opts.areas || null;
      if (opts.bar) mountBar(opts.bar);
      if (timer) clearInterval(timer);
      timer = setInterval(tick, opts.every || 2200);
      setTimeout(tick, 900);
    },
    on(fn) { subs.push(fn); },
    get recent() { return recent; },
    tweenStats, flash, flashWho, hero, mountHeroes,
    isPaused: () => paused,
  };
  document.addEventListener('DOMContentLoaded', () => mountHeroes());
  if (document.readyState !== 'loading') mountHeroes();
})();
