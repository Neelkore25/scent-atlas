// ---------- nav toggle (mobile) ----------
document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (toggle && links){
    toggle.addEventListener('click', () => {
      toggle.classList.toggle('open');
      links.classList.toggle('open');
    });
    links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      toggle.classList.remove('open');
      links.classList.remove('open');
    }));
  }

  // ---------- reveal: fires immediately for on-screen content, then
  // observes the rest on scroll. Avoids the async-observer race that
  // left content invisible in fast/automated screenshots. ----------
  const revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length){
    requestAnimationFrame(() => {
      revealEls.forEach(el => el.classList.add('in'));
    });
  }

  initLibrary();
  initCompose();
  initFamilies();
});

// ---------- atlas page: fragrance family reference list ----------
function initFamilies(){
  const root = document.querySelector('[data-families]');
  if (!root || typeof FAMILIES === 'undefined') return;
  root.innerHTML = FAMILIES.map(f => `
    <div class="family-row reveal in">
      <div>
        <h3>${f.name}</h3>
        <div class="fam-meta">${f.performance}</div>
      </div>
      <div class="fam-body">
        <p>${f.desc}</p>
        <p><b>Characteristics:</b> ${f.characteristics}</p>
        <p><b>Common ingredients:</b> ${f.ingredients}</p>
        <p><b>Best seasons:</b> ${f.seasons} &nbsp;·&nbsp; <b>Best occasions:</b> ${f.occasions}</p>
        <p><b>Examples:</b> ${f.examples}</p>
      </div>
    </div>
  `).join('');
}

// ---------- library page: filter + search ----------
function initLibrary(){
  const grid = document.querySelector('[data-library-grid]');
  if (!grid || typeof INGREDIENTS === 'undefined') return;

  const filterbar = document.querySelector('[data-filterbar]');
  const layerbar = document.querySelector('[data-layerbar]');
  const searchInput = document.querySelector('[data-search]');
  const countEl = document.querySelector('[data-result-count]');
  let activeFamily = 'all';
  let activeLayer = 'all';

  function render(){
    const q = (searchInput?.value || '').trim().toLowerCase();
    const items = INGREDIENTS.filter(n => {
      const famOk = activeFamily === 'all' || n.family === activeFamily;
      const layerOk = activeLayer === 'all' || n.layer === activeLayer;
      const qOk = !q || n.name.toLowerCase().includes(q) || n.aroma.toLowerCase().includes(q) || n.family.toLowerCase().includes(q);
      return famOk && layerOk && qOk;
    }).sort((a,b) => a.name.localeCompare(b.name));

    if (countEl) countEl.textContent = `${items.length} ingredient${items.length === 1 ? '' : 's'}`;

    grid.innerHTML = items.map(n => `
      <div class="card reveal in">
        <div class="coords">${n.layer}${n.layer !== 'attar' ? ' note' : ''} · ${n.type}</div>
        <h3><span class="fam-dot" style="background:${FAMILY_COLOR[n.family] || '#B37A45'}"></span>${n.name}</h3>
        ${n.botanical ? `<div class="botanical">${n.botanical}</div>` : ''}
        <p>${n.aroma}</p>
        <div class="meta">
          <span><b>Origin:</b> ${n.origin}</span>
          <span><b>Longevity:</b> ${n.longevity} &nbsp;·&nbsp; <b>Projection:</b> ${n.projection}</span>
          <span><b>Pairs with:</b> ${n.pairings}</span>
        </div>
        <div class="tags"><span class="tag">${n.family}</span></div>
      </div>
    `).join('') || `<div class="card"><p>No ingredients match that search. Try another term or clear the filters.</p></div>`;
  }

  if (filterbar){
    filterbar.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      filterbar.querySelectorAll('button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFamily = btn.dataset.family;
      render();
    });
  }
  if (layerbar){
    layerbar.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      layerbar.querySelectorAll('button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeLayer = btn.dataset.layer;
      render();
    });
  }
  searchInput?.addEventListener('input', render);
  render();
}

// ---------- compose page: pyramid builder ----------
function initCompose(){
  const root = document.querySelector('[data-compose]');
  if (!root || typeof INGREDIENTS === 'undefined') return;

  const layers = ['top','heart','base'];
  const selected = { top:null, heart:null, base:null };

  layers.forEach(layer => {
    const row = root.querySelector(`[data-chip-row="${layer}"]`);
    const options = INGREDIENTS.filter(n => n.layer === layer).sort((a,b) => a.name.localeCompare(b.name)).slice(0, 18);
    row.innerHTML = options.map(n => `<button type="button" class="chip" data-name="${n.name}">${n.name}</button>`).join('');
    row.addEventListener('click', e => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      row.querySelectorAll('.chip').forEach(c => c.classList.remove('selected'));
      chip.classList.add('selected');
      selected[layer] = chip.dataset.name;
      renderResult();
    });
  });

  const resultName = root.querySelector('[data-result-name]');
  const resultDesc = root.querySelector('[data-result-desc]');
  const longevityFill = root.querySelector('[data-meter-longevity]');
  const sillageFill = root.querySelector('[data-meter-sillage]');
  const stack = root.querySelector('[data-stack]');

  function findNote(name){ return INGREDIENTS.find(n => n.name === name); }
  const scoreMap = { Low:1, Medium:2, High:3, Light:1, Moderate:2, Strong:3 };

  function renderResult(){
    const chosen = layers.map(l => selected[l]).filter(Boolean);
    stack.innerHTML = layers.map(l => {
      const name = selected[l];
      return `<div class="stratum">
        <span class="label">${l}</span>
        <div class="content"><h3>${name || '— choose a note —'}</h3></div>
      </div>`;
    }).join('');

    if (chosen.length === 0){
      resultName.textContent = 'Your accord';
      resultDesc.textContent = 'Choose one ingredient per layer to draft a custom accord and see its estimated character.';
      longevityFill.style.width = '0%';
      sillageFill.style.width = '0%';
      return;
    }

    resultName.textContent = chosen.join(' · ');
    resultDesc.textContent = layers.map(l => selected[l] && findNote(selected[l])?.aroma).filter(Boolean).join(' ');

    const notes = layers.map(l => selected[l] && findNote(selected[l])).filter(Boolean);
    const longevity = Math.min(95, notes.reduce((s,n) => s + (scoreMap[n.longevity]||1)*15, 15));
    const sillage = Math.min(95, notes.reduce((s,n) => s + (scoreMap[n.projection]||1)*14, 12));
    longevityFill.style.width = longevity + '%';
    sillageFill.style.width = sillage + '%';
  }

  renderResult();
}
