// Regenerates README.md from assets/js/cases.js so the case studies live in one place.
// Run: node tools/build-readme.js
const fs = require('fs'), path = require('path');
global.window = {};
require(path.join(__dirname, '..', 'assets', 'js', 'cases.js'));
const C = window.CASES;
const li = a => a.map(x => `- ${x}`).join('\n');
const WORDS = ['zero','one','two','three','four','five','six','seven','eight'];
const SITE = process.env.SITE_URL || 'https://ayushtiwari-revops.github.io/ayushtiwari-revops/';
const out = `# Hi, I'm Ayush

I work on MIS and automation for sales and hiring teams. I take Google Sheets that people update by hand and turn them into dashboards that update themselves and send their own reports. Below are ${WORDS[C.length]} case studies, each with a demo you can click through.

## Operations dashboards: ${WORDS[C.length]} case studies

These are interactive recreations of the MIS dashboards and automations I built for sales, recruitment and campus-delivery teams. Each one started as a team updating Google Sheets by hand and ended as a live view that also sends its own reports.

**Live demos:** ${SITE}

> All people, companies, clients, targets, rates and amounts are fictional, generated from a fixed seed in \`assets/js/data.js\`. No employer data, code or branding is included. The business rules are real in shape, but every threshold and figure has been changed.

| | The problem | What I built | The result |
|---|---|---|---|
${C.map(c => `| **[${c.name}](${c.path})** | ${c.problemShort} | ${c.solutionShort} | ${c.outcomeShort} |`).join('\n')}

---

${C.map(c => `## ${c.name}

*${c.tagline}* · [Live demo](${c.path}) · [Case study in the demo](${c.path}#case)

**Context.** ${c.context}

**What was going wrong**
${li(c.problem)}

**Who uses it**
${c.users.map(([r, n]) => `- **${r}:** ${n}`).join('\n')}

**What I built**
${li(c.solution)}

**Rules agreed with the team before building**
${li(c.rules)}

**How data flows:** ${c.pipeline.join(' → ')}

**Result**
${li(c.outcome)}

**What's next:** ${c.next.join('; ')}.

**Built with:** ${c.stack.join(', ')}
`).join('\n---\n\n')}
---

## Run it locally

These are static files with no build step:

\`\`\`bash
python3 -m http.server 8000   # then open http://localhost:8000
node tools/build-readme.js    # regenerate this README after editing assets/js/cases.js
\`\`\`

Built with HTML, CSS and plain JavaScript, with no frameworks. The demos run a simulated live feed (\`assets/js/live.js\`), so payments, dials, interviews and deals keep arriving while you watch.

---

Built by **Ayush Tiwari**. [LinkedIn](https://www.linkedin.com/in/ayushtiwari-revops/)
`;
fs.writeFileSync(path.join(__dirname, '..', 'README.md'), out);
console.log('README.md written,', out.length, 'chars');
