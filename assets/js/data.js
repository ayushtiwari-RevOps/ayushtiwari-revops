/* Deterministic demo data shared by every dashboard.
   All people, companies, targets and amounts are fictional. The same seed means
   Command Deck shows exactly the numbers each source dashboard shows. */
(function () {
  const DEMO_DATE = new Date(2026, 10, 20); // 20 Nov 2026
  const MONTH_DAYS = 30, DAY = 20;

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rng = mulberry32(20261120);
  const rand = (a, b) => a + rng() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const pick = arr => arr[Math.floor(rng() * arr.length)];

  // ---------- formatting ----------
  const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
  const lakh = n => {
    if (Math.abs(n) >= 10000000) return '₹' + (n / 10000000).toFixed(2).replace(/\.?0+$/, '') + 'Cr';
    if (Math.abs(n) >= 100000) return '₹' + (n / 100000).toFixed(n >= 1000000 ? 1 : 2).replace(/\.?0+$/, '') + 'L';
    if (Math.abs(n) >= 1000) return '₹' + (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    return '₹' + Math.round(n);
  };
  const pct = n => (n * 100).toFixed(0) + '%';
  const exGST = incl => incl / 1.18;

  // ---------- name pools (fictional) ----------
  const FIRST = ['Aarav','Diya','Kunal','Sana','Vikram','Ananya','Rahul','Pooja','Arjun','Nikita','Harsh','Ritika','Manav','Tara','Siddharth','Aditi','Yash','Kriti','Neel','Zoya','Omkar','Ira','Rehan','Megha','Kabir','Simran','Dhruv','Lavanya','Rohit','Esha','Parth','Naina','Aryan','Shreya','Ishaan','Tanya','Mohit','Riya','Samar','Avni','Gaurav','Jhanvi','Nikhil','Mira','Pranav','Sakshi','Tushar','Anika','Vedant','Bhavna'];
  const LAST = ['Sharma','Verma','Iyer','Khan','Reddy','Das','Mehta','Nair','Gupta','Bose','Kapoor','Joshi','Rao','Malhotra','Chauhan','Pillai','Sethi','Banerjee','Shetty','Saxena','Kulkarni','Ahuja','Menon','Bhatt','Desai'];
  const used = new Set();
  let firstBag = [];
  function person() {
    let n, tries = 0;
    do {
      if (!firstBag.length) firstBag = FIRST.slice().sort(() => rng() - 0.5);
      n = firstBag.pop() + ' ' + pick(LAST);
    } while (used.has(n) && ++tries < 50);
    used.add(n); return n;
  }
  ['Meera Iyer','Kabir Sethi','Rohan Pillai','Ishita Bose','Dev Malhotra','Kavya Nair','Farah Qureshi','Meghna Das','Leena Fernandes','Aditya Rane'].forEach(n => used.add(n));

  const CO_A = ['Blue','Swift','Urban','Lotus','Peak','Kite','Coral','Iron','Silver','Green','Bright','Nova','Cedar','Zen','Saffron','Monsoon','Harbor','Pixel','Quill','Ember'];
  const CO_B = ['Retail','Logistics','Foods','Labs','Studios','Fintech','Motors','Interiors','Analytics','Pharma','Textiles','Media','Clinics','Edtech','Realty','Travels'];
  const company = () => pick(CO_A) + ' ' + pick(CO_B) + ' Pvt Ltd';

  // =========================================================
  // REVENUE ARENA: SMB sales (15-day cycles) + AM (monthly)
  // =========================================================
  const SALES_TARGET = 100000; // per rep per cycle, ex-GST
  const PLANS_INCL = [11799, 17699, 29499, 47199, 70799]; // GST-inclusive plan prices
  const cycles = [
    { id: '2026-11-C2', label: '16–30 Nov', start: 16, days: 15, elapsed: 5, month: 'Nov' },
    { id: '2026-11-C1', label: '1–15 Nov', start: 1, days: 15, elapsed: 15, month: 'Nov' },
    { id: '2026-10-C2', label: '16–31 Oct', start: 16, days: 16, elapsed: 16, month: 'Oct' },
    { id: '2026-10-C1', label: '1–15 Oct', start: 1, days: 15, elapsed: 15, month: 'Oct' },
  ];
  const salesTeams = [
    { tl: 'Meera Iyer', name: 'Team Meera' },
    { tl: 'Kabir Sethi', name: 'Team Kabir' },
    { tl: 'Rohan Pillai', name: 'Team Rohan' },
  ];
  const amTeams = [
    { tl: 'Ishita Bose', name: 'Team Ishita' },
    { tl: 'Dev Malhotra', name: 'Team Dev' },
  ];

  const salesReps = [];
  salesTeams.forEach((t, ti) => {
    for (let i = 0; i < 6; i++) {
      salesReps.push({ name: person(), team: t.name, tl: t.tl, skill: rand(0.35, 1.55), isNew: ti === 2 && i > 3 });
    }
  });
  // a couple of deliberately struggling reps so the PIP rule has something to show
  salesReps[5].skill = 0.42; salesReps[11].skill = 0.5; salesReps[16].skill = 0.55;

  function buildPayments(owner, targetEx, cycle, monthTag, team) {
    const list = []; let sum = 0;
    const goal = targetEx * rand(0.9, 1.05);
    while (true) {
      const room = goal - sum;
      const fits = PLANS_INCL.filter(pl => exGST(pl) <= room + 6000);
      if (!fits.length) break;
      const plan = pick(fits);
      const incl = rng() < 0.2 ? Math.round(plan / 2) : plan; // part payments happen
      const day = cycle.start + randInt(0, Math.max(0, cycle.elapsed - 1));
      const viaTL = rng() < 0.18;
      list.push({
        id: 'P' + Math.floor(rng() * 900000 + 100000),
        rep: owner, team, cycle: cycle.id, month: monthTag,
        date: day + ' ' + cycle.month, day,
        client: company(), incl, ex: exGST(incl),
        source: viaTL ? 'Manual (TL)' : 'CRM sync',
      });
      sum += exGST(incl);
    }
    return list;
  }

  const payments = [];
  salesReps.forEach(r => {
    r.byCycle = {};
    cycles.forEach(c => {
      const noise = rand(0.6, 1.7);
      const goal = SALES_TARGET * r.skill * noise * (c.elapsed / c.days);
      const p = r.isNew && c.id.startsWith('2026-10') ? [] : buildPayments(r.name, goal, c, c.month, r.team);
      payments.push(...p);
      r.byCycle[c.id] = p.reduce((s, x) => s + x.ex, 0);
    });
  });

  // incentive slabs (illustrative), on ex-GST revenue
  function salesIncentive(rev, target) {
    const a = rev / target;
    if (a < 0.6) return 0;
    if (a < 0.8) return rev * 0.03;
    if (a < 1.0) return rev * 0.05;
    if (a < 1.2) return rev * 0.07;
    return rev * 0.08 + 2000;
  }

  const amReps = [];
  amTeams.forEach(t => {
    for (let i = 0; i < 4; i++) {
      const target = Math.round(rand(4.0, 4.8) * 10) / 10 * 100000;
      const pace = rand(0.45, 0.92);
      const rev = target * pace * (DAY / MONTH_DAYS) * rand(1.0, 1.6);
      amReps.push({ name: person(), team: t.name, tl: t.tl, target, rev, octRev: target * rand(0.7, 1.15) });
    }
  });

  // today's floor activity
  [...salesReps, ...amReps].forEach(r => {
    r.dials = randInt(70, 190);
    r.connected = Math.round(r.dials * rand(0.18, 0.34));
    r.talkMin = Math.round(r.connected * rand(3.2, 6.5));
    r.pipeline = randInt(2, 11);
  });

  const revenue = {
    SALES_TARGET, LOW_PERF: 0.65, cycles, salesTeams, amTeams, salesReps, amReps, payments, salesIncentive,
    currentCycle: cycles[0],
    monthSales() { // Nov to date, both cycles
      return salesReps.reduce((s, r) => s + r.byCycle['2026-11-C1'] + r.byCycle['2026-11-C2'], 0);
    },
    monthAM() { return amReps.reduce((s, r) => s + r.rev, 0); },
    monthTargetSales() { return salesReps.length * SALES_TARGET * 2; },
    monthTargetAM() { return amReps.reduce((s, r) => s + r.target, 0); },
  };

  // =========================================================
  // TALENT RADAR: recruitment delivery pods
  // =========================================================
  const pods = [
    { id: 'atlas', name: 'Atlas', type: 'Perm', lead: 'Kavya Nair', target: 1800000, size: 6 },
    { id: 'beacon', name: 'Beacon', type: 'Perm', lead: 'Farah Qureshi', target: 2400000, size: 7 },
    { id: 'crest', name: 'Crest', type: 'Staffing', lead: 'Meghna Das', targetJoiners: 30, size: 10 },
  ];
  const recruiters = [];
  pods.forEach(p => {
    p.weeks = [];
    for (let w = 0; w < 8; w++) {
      p.weeks.push({ cvs: randInt(p.size * 9, p.size * 16), interviews: randInt(p.size * 3, p.size * 7) });
    }
    for (let i = 0; i < p.size; i++) {
      const skill = rand(0.45, 1.45);
      const r = { name: person(), pod: p.id, podName: p.name, type: p.type, skill };
      r.cvs = Math.round(rand(38, 70) * skill);
      r.scheduled = Math.round(r.cvs * rand(0.32, 0.5));
      r.attended = Math.round(r.scheduled * rand(0.6, 0.85));
      r.offers = Math.round(r.attended * rand(0.15, 0.3));
      if (p.type === 'Perm') {
        r.target = Math.round(p.target / p.size / 10000) * 10000;
        r.joiners = Math.max(0, Math.round(r.offers * rand(0.4, 0.8)));
        r.gp = r.joiners * rand(55000, 120000);
        r.octGP = r.target * rand(0.55, 1.25);
      } else {
        r.targetJoiners = 2;
        r.joiners = randInt(0, 4);
        r.gp = r.joiners * rand(14000, 30000);
        r.octGP = rand(30000, 110000);
      }
      recruiters.push(r);
    }
  });
  // bulk account handled by the staffing pod
  const bulk = { account: 'Orbit Semiconductors (bulk)', activeJoiners: 28, flatGP: 2500, perCount: 4, handlers: [] };
  bulk.handlers = recruiters.filter(r => r.pod === 'crest').slice(0, 2).map(r => r.name);

  function podTotals(p) {
    const rs = recruiters.filter(r => r.pod === p.id);
    const sum = k => rs.reduce((s, r) => s + r[k], 0);
    const t = { recruiters: rs, cvs: sum('cvs'), scheduled: sum('scheduled'), attended: sum('attended'), offers: sum('offers'), joiners: sum('joiners'), gp: sum('gp'), octGP: sum('octGP') };
    if (p.id === 'crest') {
      t.bulkCounted = Math.floor(bulk.activeJoiners / bulk.perCount);
      t.gp += bulk.activeJoiners * bulk.flatGP;
    }
    return t;
  }

  function permIncentive(gp, target) {
    const a = gp / target;
    if (a < 0.7) return 0;
    if (a < 1) return gp * 0.04;
    return gp * 0.06 + 5000;
  }
  function staffingQualifies(r) {
    const avg = r.joiners ? r.gp / r.joiners : 0;
    return (r.joiners >= 2 && avg >= 35000) || r.joiners >= 3;
  }
  function staffingIncentive(r) { return staffingQualifies(r) ? r.joiners * 1500 : 0; }

  const talent = { pods, recruiters, bulk, podTotals, permIncentive, staffingIncentive, staffingQualifies, DAY, MONTH_DAYS };

  // =========================================================
  // DELIVERY DESK: intern calling CRM
  // =========================================================
  const campaigns = [
    { id: 'harbor', name: 'Harbor Paints Design Challenge', live: true, regs: randInt(1800, 2600) },
    { id: 'lumen', name: 'Lumen Beauty Campus Ambassador', live: true, regs: randInt(2400, 3400) },
    { id: 'northstar', name: 'Northstar Bank Graduate Drive', live: true, regs: randInt(900, 1500) },
    { id: 'quill', name: 'Quill Analytics Hackathon', live: false, regs: randInt(3000, 4200) },
  ];
  const ROLES = ['Campaign Delivery intern', 'Business Development intern', 'Marketing Operations intern'];
  const associates = ['Leena Fernandes', 'Aditya Rane'];
  const interns = [];
  for (let i = 0; i < 14; i++) {
    const skill = rand(0.55, 1.3);
    const it = { name: person(), role: pick(ROLES), campaign: campaigns[i % 3].id, skill };
    it.dials = Math.min(260, Math.round(rand(120, 220) * skill));
    it.connected = Math.round(it.dials * rand(0.2, 0.32));
    it.dnp = it.dials - it.connected;
    it.dnpUniqueTPOs = Math.round(it.dnp * rand(0.25, 0.4));
    it.followUps = Math.round(it.dnpUniqueTPOs * rand(0.55, 1));
    it.regs = Math.round(it.connected * rand(0.3, 0.9));
    it.leadsLeft = randInt(0, 45);
    it.week = Array.from({ length: 5 }, () => Math.round(rand(130, 230) * skill));
    interns.push(it);
  }
  const spend = { emailsSent: 184000, emailRate: 0.012, waDelivered: 6250, waRate: 0.8 };
  const delivery = { campaigns, interns, associates, spend, DIAL_TARGET: 200, CONNECT_TARGET: 50, LEADS_PER_DAY: 120, LOW_PERF: 0.65 };


  // =========================================================
  // SALES BRAIN: enterprise AEs (commitments) + recruitment sales (meetings)
  // =========================================================
  const STAGES = ['Discovery', 'Proposal', 'Negotiation', 'Won', 'Lost'];
  const aes = [];
  for (let i = 0; i < 9; i++) {
    const skill = rand(0.5, 1.4);
    const a = { name: person(), skill, commit: Math.round(rand(8, 18)) * 100000 };
    a.booked = randInt(18, 34);
    a.completed = Math.round(a.booked * rand(0.6, 0.85));
    a.noShow = randInt(1, 4);
    a.calls = randInt(160, 320); a.emails = randInt(90, 210);
    aes.push(a);
  }
  const ENT_ACCOUNTS = ['Arclight Systems', 'Brightwave Foods', 'Cobalt Logistics', 'Deltaforge Steel', 'Evergreen Pharma', 'Fable Media', 'Granite Infra', 'Helix Biotech', 'Indus Mobility', 'Juniper Retail', 'Kestrel Aero', 'Lumen Energy', 'Meridian Bank', 'Northgate Insurance', 'Orchid Hotels', 'Prism Telecom', 'Quartz Semis', 'Redwood Realty', 'Sable Consulting', 'Tidal Motors', 'Umber Textiles', 'Vantage Health', 'Willow Edtech', 'Zenith Chemicals', 'Aster Labs', 'Beacon Freight', 'Crest Hospitality', 'Dune Solar', 'Ember Fintech', 'Fjord Shipping', 'Grove Agritech', 'Harbor Logistics', 'Ivory Cosmetics', 'Jade Electronics', 'Kite Analytics', 'Lotus Apparel', 'Mosaic Studios', 'Nimbus Cloud', 'Opal Diagnostics', 'Pinnacle Cement', 'Quill Robotics', 'Rune Security'];
  const deals = []; let di = 0;
  const nextAcc = () => ENT_ACCOUNTS[di % ENT_ACCOUNTS.length] + (di >= ENT_ACCOUNTS.length ? ' (unit 2)' : '');
  aes.forEach(a => {
    // won so far this month, split into 1–2 deals
    let wonTarget = a.commit * rand(0.3, 1.05) * a.skill / 1.1;
    const nWon = wonTarget > 900000 ? 2 : 1;
    for (let k = 0; k < nWon; k++) {
      deals.push({ id: 'D' + (100 + di), account: nextAcc(), owner: a.name, stage: 'Won', value: Math.round(wonTarget / nWon / 50000) * 50000, age: randInt(20, 70) }); di++;
    }
    const open = randInt(2, 4);
    for (let k = 0; k < open; k++) {
      const r = rng();
      const stage = r < 0.4 ? 'Discovery' : r < 0.72 ? 'Proposal' : r < 0.92 ? 'Negotiation' : 'Lost';
      deals.push({ id: 'D' + (100 + di), account: nextAcc(), owner: a.name, stage, value: Math.round(rand(3, 22)) * 50000, age: randInt(3, 60) }); di++;
    }
  });
  aes.forEach(a => { a.achieved = deals.filter(d => d.owner === a.name && d.stage === 'Won').reduce((s, d) => s + d.value, 0); });

  // attendee-verified meeting sample (shows the counting rule)
  const ae = n => aes[n].name;
  const meetingSample = [
    { title: 'Arclight Systems: hiring plan review', owner: ae(0), attendees: [ae(0), ae(3)], status: 'Completed', internal: false },
    { title: 'Weekly pipeline review', owner: ae(1), attendees: [ae(1), ae(2), ae(4)], status: 'Completed', internal: true },
    { title: 'Meridian Bank: campus drive pitch', owner: ae(2), attendees: [ae(2)], status: 'No show', internal: false },
    { title: 'Helix Biotech: proposal walkthrough', owner: ae(3), attendees: [ae(3), ae(0), ae(5)], status: 'Completed', internal: false },
    { title: 'Quartz Semis: discovery call', owner: ae(4), attendees: [ae(4)], status: 'Rescheduled', internal: false },
    { title: 'Orchid Hotels: renewal', owner: ae(5), attendees: [ae(5)], status: 'Completed', internal: false },
  ];

  const recReps = [];
  for (let i = 0; i < 5; i++) {
    const isNew = i >= 3;
    const target = isNew ? 12 : 15;
    const r = { name: person(), target, isNew };
    r.done = Math.round(target * rand(0.35, 0.95) * (DAY / MONTH_DAYS) * 1.4);
    r.booked = r.done + randInt(2, 7);
    r.leads = randInt(40, 90);
    recReps.push(r);
  }
  const brain = { aes, deals, STAGES, meetingSample, recReps, REC_TEAM_TARGET: recReps.reduce((s, r) => s + r.target, 0) };

  window.Demo = { DEMO_DATE, DAY, MONTH_DAYS, inr, lakh, pct, exGST, rng, rand, randInt, pick, person, company, revenue, talent, delivery, brain };
})();
