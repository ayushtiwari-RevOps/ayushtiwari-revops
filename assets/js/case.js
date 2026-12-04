/* Renders the case-study band at the top of a demo from window.CASES.
   Usage: <div id="case-root" data-case="revenue-arena"></div> + this script. */
(function () {
  const root = document.getElementById('case-root');
  if (!root || !window.CASES) return;
  const c = window.CASES.find(x => x.id === root.dataset.case);
  if (!c) return;
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const list = arr => '<ul>' + arr.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>';

  root.innerHTML = `
  <section class="case" id="case" aria-label="Case study">
    <ol class="psr">
      <li><h2>The problem</h2><p>${esc(c.problemShort)}</p></li>
      <li><h2>What I built</h2><p>${esc(c.solutionShort)}</p></li>
      <li><h2>The result</h2><p>${esc(c.outcomeShort)}</p></li>
    </ol>
    <details class="full" id="case-full">
      <summary>Read the full case study</summary>
      <div class="full-body">
        <div class="fb-main">
          <h3>Context</h3><p>${esc(c.context)}</p>
          <h3>What was going wrong</h3>${list(c.problem)}
          <h3>What I built</h3>${list(c.solution)}
          <h3>Rules agreed with the team before building</h3>${list(c.rules)}
          <h3>Result</h3>${list(c.outcome)}
        </div>
        <aside class="fb-side">
          <h3>Who uses it</h3>
          <dl>${c.users.map(([r, n]) => `<dt>${esc(r)}</dt><dd>${esc(n)}</dd>`).join('')}</dl>
          <h3>How data flows</h3>
          <ol class="flow">${c.pipeline.map(p => `<li>${esc(p)}</li>`).join('')}</ol>
          <h3>What's next</h3>${list(c.next)}
          <h3>Built with</h3><p class="stackline">${c.stack.map(esc).join(', ')}</p>
        </aside>
      </div>
    </details>
    <div class="tour">
      <span class="tour-k">Try it:</span>
      ${c.tour.map(([label], i) => `<button type="button" class="chip-t" data-i="${i}">${esc(label)}</button>`).join('')}
      <p class="tour-hint" id="tour-hint" aria-live="polite">Pick one to see what this dashboard does, or explore the tabs below.</p>
    </div>
  </section>`;

  root.querySelectorAll('.chip-t').forEach(b => b.addEventListener('click', () => {
    const [label, view, hint] = c.tour[+b.dataset.i];
    root.querySelectorAll('.chip-t').forEach(x => x.setAttribute('aria-pressed', x === b));
    document.getElementById('tour-hint').textContent = hint;
    if (view === 'flip') {
      const card = document.querySelector('.card');
      if (card) { card.setAttribute('aria-pressed', 'true'); card.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      return;
    }
    if (view) {
      const tab = document.querySelector(`.tabs [data-view="${view}"]`);
      if (tab) { tab.click(); root.querySelector('.tour').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    }
  }));

  if (location.hash === '#case') {
    document.getElementById('case-full').open = true;
  }
})();
