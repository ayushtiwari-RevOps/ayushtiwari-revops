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

  // ---------- animated title visuals ----------
  const heroTimers = [];
  function every(ms, fn) { if (reduce) return; const id = setInterval(() => { if (!document.hidden) fn(); }, ms); heroTimers.push(id); }
  const H = {
    arena(el) {
      const n = 5, w = Array.from({ length: n }, (_, i) => 85 - i * 14);
      el.innerHTML = `<div class="hv-arena">${w.map((x, i) => `<div class="ln"><span class="rk">${i + 1}</span><div class="tr"><b style="width:${x}%"></b><i></i></div></div>`).join('')}</div>`;
      const bars = [...el.querySelectorAll('b')];
      every(1300, () => {
        const k = D.randInt(0, n - 1);
        w[k] = Math.min(98, w[k] + D.rand(4, 12));
        if (w[k] > 96) w.forEach((_, j) => w[j] = Math.max(12, w[j] - 22));
        bars.forEach((b, j) => { b.style.width = w[j] + '%'; b.className = w[j] < 30 ? 'lo' : w[j] < 48 ? 'mid' : ''; });
      });
    },
    radar(el) {
      el.innerHTML = `<svg class="hv-radar" viewBox="0 0 200 120" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <g transform="translate(100 60)">${[52, 36, 20].map(r => `<circle r="${r}" fill="none" stroke="#2E4650"/>`).join('')}
        <line x1="-56" y1="0" x2="56" y2="0" stroke="#2E4650"/><line x1="0" y1="-56" x2="0" y2="56" stroke="#2E4650"/>
        <g class="sweep"><path d="M0 0 L52 0 A52 52 0 0 0 36.8 -36.8 Z" fill="url(#sw)"/><line x1="0" y1="0" x2="52" y2="0" stroke="#5FC2B8" stroke-width="1.5"/></g>
        <g class="blips"></g></g>
        <defs><linearGradient id="sw" x1="1" y1="0" x2="0.4" y2="-0.6"><stop offset="0" stop-color="#5FC2B8" stop-opacity=".55"/><stop offset="1" stop-color="#5FC2B8" stop-opacity="0"/></linearGradient></defs></svg>`;
      const g = el.querySelector('.blips');
      every(700, () => {
        const a = D.rand(0, Math.PI * 2), r = D.rand(10, 50), big = D.rng() < 0.2;
        const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        c.setAttribute('cx', (r * Math.cos(a)).toFixed(1)); c.setAttribute('cy', (r * Math.sin(a)).toFixed(1));
        c.setAttribute('r', big ? 4 : 2.5); c.setAttribute('fill', big ? '#F2B53A' : '#9FE0D8'); c.setAttribute('class', 'blip');
        g.appendChild(c); setTimeout(() => c.remove(), 2600);
      });
    },
    desk(el) {
      const N = 12, v = Array.from({ length: N }, () => D.rand(20, 80));
      el.innerHTML = `<div class="hv-desk">${v.map(x => `<span><i style="width:${x}%"></i></span>`).join('')}</div>`;
      const tiles = [...el.querySelectorAll('span')];
      every(600, () => {
        const k = D.randInt(0, N - 1);
        v[k] = v[k] > 95 ? D.rand(5, 20) : v[k] + D.rand(5, 14);
        const t = tiles[k]; t.querySelector('i').style.width = Math.min(100, v[k]) + '%';
        t.querySelector('i').className = v[k] >= 95 ? 'hit' : '';
        t.classList.remove('ring'); void t.offsetWidth; t.classList.add('ring');
      });
    },
    deck(el) {
      const vals = [['₹48L', 'Revenue'], ['62%', 'Hiring'], ['3.1K', 'Dials'], ['₹1.2Cr', 'Pipeline']];
      el.innerHTML = `<div class="hv-deck">${vals.map(([a, b], i) => `<div class="cd" style="animation-delay:${i * 1.1}s"><div class="f"><b>${a}</b><small>${b}</small></div><div class="bk"><small>${b}</small><i></i><i></i><i></i></div></div>`).join('')}</div>`;
    },
    brain(el) {
      const st = ['Discovery', 'Proposal', 'Negotiation', 'Won'];
      el.innerHTML = `<div class="hv-brain">${st.map(s => `<div class="col"><span>${s}</span></div>`).join('')}<div class="lane"></div><b class="won">0</b></div>`;
      const lane = el.querySelector('.lane'), won = el.querySelector('.won'); let wins = 0;
      every(900, () => {
        const d = document.createElement('i'); d.className = 'deal';
        d.style.top = D.rand(30, 82) + '%';
        const dur = D.rand(3.2, 5);
        d.style.animationDuration = dur + 's';
        const dies = D.rng() < 0.35;
        if (dies) d.classList.add('drop');
        lane.appendChild(d);
        setTimeout(() => { d.remove(); if (!dies) { wins++; won.textContent = wins; won.classList.remove('pop'); void won.offsetWidth; won.classList.add('pop'); } }, dur * 1000);
      });
    },
  };
  function hero(el, type) { if (el && H[type] && !el.dataset.mounted) { el.dataset.mounted = '1'; H[type](el); } }
  function mountHeroes(root) { (root || document).querySelectorAll('[data-hero]').forEach(el => hero(el, el.dataset.hero)); }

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
