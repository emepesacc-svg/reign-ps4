/* REIGN INFO — richer game information: info card, similar games, studios, tags/filters, compare (up to 4),
   curated lists, glossary, timeline, "where to start". Data lives in reign-info-data.js (hand-entered, unverified). */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const safe = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const D = window.REIGN_INFO_DATA || { rows: '', start: {}, studios: {}, glossary: [], curated: [] };
  const G = () => (typeof games !== 'undefined' && Array.isArray(games)) ? games : [];
  const gid = id => G().find(g => String(g.id) === String(id));
  const openG = id => typeof window.openGame === 'function' && window.openGame(Number(id));
  const go = t => window.REIGN_NAV && window.REIGN_NAV.go(t);

  const PERSP = { F: 'منظور الشخص الأول', T: 'منظور الشخص الثالث', M: 'أول/ثالث بحسب اللعبة', '2': 'جانبي ثنائي الأبعاد', O: 'علوي / متساوي القياس', V: 'من خلف المركبة', X: 'متنوع' };
  const PLAY = { S: 'فردي', SC: 'فردي + تعاوني', SO: 'فردي + أونلاين', O: 'أونلاين بالأساس', M: 'لعب محلي مشترك' };
  const REC = { A: 'استقبال عام ممتاز', G: 'استقبال عام جيد', M: 'استقبال متفاوت' };
  const AUTO = {
    'أكشن': ['T', 'S', 3, 16, ['أكشن']], 'مغامرات': ['T', 'S', 2, 12, ['مغامرات']], 'RPG': ['T', 'S', 3, 16, ['تقمّص أدوار']],
    'عالم مفتوح': ['T', 'S', 3, 18, ['عالم مفتوح']], 'رعب': ['M', 'S', 3, 18, ['رعب']], 'تصويب': ['F', 'SO', 3, 16, ['تصويب']],
    'سباقات': ['V', 'SO', 2, 3, ['سباقات']], 'قتال': ['X', 'SO', 3, 16, ['قتال مباشر']], 'رياضة': ['X', 'SO', 2, 3, ['رياضة']],
    'محاكاة': ['X', 'S', 1, 3, ['محاكاة']], 'متنوع': ['2', 'S', 3, 7, ['مستقلة']]
  };
  const known = {};
  D.rows.split('\n').forEach(l => { const p = l.split('|'); if (p.length >= 7) known[p[0].trim()] = { persp: p[1], players: p[2], diff: Number(p[3]) || 3, age: Number(p[4]) || 16, rec: p[5], tags: p[6].split('،').map(x => x.trim()).filter(Boolean), src: 'known' }; });
  const memo = new Map();
  function info(g) {
    if (memo.has(g.id)) return memo.get(g.id);
    let i = known[g.title];
    if (!i) { const a = AUTO[g.category] || AUTO['متنوع']; i = { persp: a[0], players: a[1], diff: a[2], age: a[3], rec: '', tags: a[4].slice(), src: 'auto' }; }
    i = Object.assign({}, i, { tags: i.tags.slice() });
    i.open = g.category === 'عالم مفتوح' || i.tags.includes('عالم مفتوح');
    i.online = i.players === 'O';
    g.__i = i; memo.set(g.id, i); return i;
  }
  const franchiseOf = g => { const t = g.title.replace(/[’']/g, ''); const w = t.split(/[\s:–-]+/).filter(Boolean); const skip = /^(the|marvels|tom|clancys|lego|ea|sports|super)$/i; const k = w.find(x => x.length >= 4 && !skip.test(x)); return k ? k.toLowerCase() : g.title.toLowerCase(); };

  /* ---- similar games ---- */
  function similar(g, n = 6) {
    const a = info(g), fa = franchiseOf(g);
    return G().filter(x => x.id !== g.id).map(x => {
      const b = info(x); let s = 0;
      a.tags.forEach(t => { if (b.tags.includes(t)) s += 3; });
      if (x.category === g.category) s += 2; if (x.developer && x.developer === g.developer) s += 3;
      if (franchiseOf(x) === fa) s += 4; if (Math.abs(x.year - g.year) <= 3) s += 1;
      if (b.players === a.players) s += 1; if (g.times?.main && x.times?.main && Math.abs(x.times.main - g.times.main) / g.times.main <= 0.3) s += 1;
      return { x, s };
    }).filter(r => r.s >= 5).sort((p, q) => q.s - p.s || q.x.year - p.x.year).slice(0, n).map(r => r.x);
  }
  function startNote(g) {
    const n = s => s.toLowerCase().replace(/[’']/g, '').trim(); const t = n(g.title);
    for (const k of Object.keys(D.start)) if (k.split(' / ').some(p => t.startsWith(n(p)))) return [k, D.start[k]];
    return null;
  }
  const studioBlurb = dev => { const d = (dev || '').toLowerCase(); const k = Object.keys(D.studios).find(x => d.includes(x)); return k ? D.studios[k] : ''; };

  /* ---- modal info card ---- */
  const dots = n => '●'.repeat(n) + '○'.repeat(5 - n);
  function fillModal() {
    const g = G().find(x => x.title === $('#modalTitle')?.textContent); if (!g) return; const i = info(g);
    let box = $('#modalInfo');
    if (!box) { box = document.createElement('div'); box.id = 'modalInfo'; box.className = 'modal-info'; const anchor = $('#modalRating') || $('.modal-tracker') || $('.modal-actions'); if (!anchor) return; anchor.parentNode.insertBefore(box, anchor); }
    const sn = startNote(g), sim = similar(g), bl = studioBlurb(g.developer);
    const chip = (l, v) => `<div class="info-chip"><small>${l}</small><b>${safe(v)}</b></div>`;
    box.innerHTML = `<h3>معلومات اللعبة <em class="info-src ${i.src}">${i.src === 'known' ? 'معلومة عامة' : 'تقدير آلي'}</em></h3><div class="info-grid">${chip('المنظور', PERSP[i.persp] || '—')}${chip('اللاعبون', PLAY[i.players] || '—')}${chip('الصعوبة', dots(i.diff))}${chip('التصنيف العمري', 'PEGI ' + i.age + '+')}${chip('العالم', i.open ? 'مفتوح' : 'غالبًا خطي / مراحل')}${i.online ? chip('الاتصال', 'يتطلب الإنترنت غالبًا') : ''}${i.rec ? chip('الاستقبال العام', REC[i.rec]) : ''}</div>
<div class="info-tags">${i.tags.map(t => `<button type="button" data-tag="${safe(t)}">${safe(t)}</button>`).join('')}</div>
${sn ? `<p class="info-start"><b>من أين أبدأ؟</b> ${safe(sn[1])}</p>` : ''}
${bl ? `<p class="info-studio"><b>${safe(g.developer)}:</b> ${safe(bl)} <button type="button" class="link-btn" data-studio="${safe(g.developer)}">كل ألعابه</button></p>` : (g.developer ? `<p class="info-studio"><button type="button" class="link-btn" data-studio="${safe(g.developer)}">ألعاب ${safe(g.developer)} في المكتبة</button></p>` : '')}
${sim.length ? `<div class="info-sim"><b>إن أعجبتك فجرّب</b><div>${sim.map(x => `<button type="button" data-sim="${safe(x.id)}">${safe(x.title)}</button>`).join('')}</div></div>` : ''}
<p class="micro-note">البيانات من معرفة عامة وليست من مصدر رسمي. اللغة العربية والسعر والتوفر في PS Plus تتغير بين الإصدارات، تحقق منها في <a href="https://store.playstation.com/search/${encodeURIComponent(g.title)}" target="_blank" rel="noopener">متجر PlayStation ↗</a>.</p>`;
  }
  function bindModal() {
    const back = $('#modalBackdrop'); if (!back) return;
    new MutationObserver(() => { if (!back.hidden) setTimeout(fillModal, 30); }).observe(back, { attributes: true, attributeFilter: ['hidden'] });
    back.addEventListener('click', e => {
      const t = e.target.closest('[data-tag]'), s = e.target.closest('[data-sim]'), st = e.target.closest('[data-studio]');
      if (t) { closeModal(); selTags.clear(); selTags.add(t.dataset.tag); syncTagUI(); go('games'); applyTags(); }
      else if (s) { openG(s.dataset.sim); setTimeout(fillModal, 60); }
      else if (st) { closeModal(); go('studios'); showStudio(st.dataset.studio); }
    });
  }
  const closeModal = () => $('#modalClose')?.click();

  /* ---- tag / perspective / players filters in advanced filters ---- */
  const selTags = new Set(); let fPersp = '', fPlay = '', fDiff = '';
  function tagOk(g) {
    const i = info(g);
    if (selTags.size && ![...selTags].every(t => i.tags.includes(t))) return false;
    if (fPersp && i.persp !== fPersp) return false;
    if (fPlay && !(fPlay === 'C' ? /C|M/.test(i.players) : fPlay === 'O' ? /O/.test(i.players) : i.players === fPlay)) return false;
    if (fDiff && i.diff > Number(fDiff)) return false;
    return true;
  }
  function allTags() { const c = {}; G().forEach(g => info(g).tags.forEach(t => c[t] = (c[t] || 0) + 1)); return Object.entries(c).filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]); }
  function syncTagUI() { $$('#infoTagChips button').forEach(b => b.classList.toggle('on', selTags.has(b.dataset.t))); }
  function applyTags() { try { showAll = false; } catch {} typeof renderLibrary === 'function' && renderLibrary(); const n = selTags.size + (fPersp ? 1 : 0) + (fPlay ? 1 : 0) + (fDiff ? 1 : 0); const s = $('#infoFilterCount'); if (s) s.textContent = n ? `(${n} فعّالة)` : ''; }
  function buildTagFilters() {
    const wrap = $('#advFilters .adv-grid'); if (!wrap || $('#infoFilters')) return;
    const d = document.createElement('div'); d.id = 'infoFilters'; d.className = 'info-filters';
    d.innerHTML = `<b>معلومات اللعبة <span id="infoFilterCount"></span></b><div class="adv-grid"><label>المنظور<select id="ifPersp"><option value="">الكل</option>${Object.entries(PERSP).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><label>اللاعبون<select id="ifPlay"><option value="">الكل</option><option value="S">فردي فقط</option><option value="C">تعاوني / محلي</option><option value="O">أونلاين بالأساس</option></select></label><label>الصعوبة (حتى)<select id="ifDiff"><option value="">الكل</option><option value="2">سهلة (1–2)</option><option value="3">متوسطة (حتى 3)</option><option value="4">صعبة (حتى 4)</option></select></label></div><div id="infoTagChips" class="chip-wrap">${allTags().slice(0, 40).map(([t, n]) => `<button type="button" data-t="${safe(t)}">${safe(t)} <small>${n}</small></button>`).join('')}</div>`;
    wrap.parentNode.insertBefore(d, wrap.nextSibling);
    $('#infoTagChips').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; selTags.has(b.dataset.t) ? selTags.delete(b.dataset.t) : selTags.add(b.dataset.t); syncTagUI(); applyTags(); });
    $('#ifPersp').addEventListener('input', e => { fPersp = e.target.value; applyTags(); }); $('#ifPlay').addEventListener('input', e => { fPlay = e.target.value; applyTags(); }); $('#ifDiff').addEventListener('input', e => { fDiff = e.target.value; applyTags(); });
    const reset = $('#fReset'); reset && reset.addEventListener('click', () => { selTags.clear(); fPersp = fPlay = fDiff = ''; $('#ifPersp').value = $('#ifPlay').value = $('#ifDiff').value = ''; syncTagUI(); applyTags(); });
    const base = window.REIGN_FILTER && window.REIGN_FILTER.test; if (base && !window.REIGN_FILTER.__t) { window.REIGN_FILTER.test = g => base(g) && tagOk(g); window.REIGN_FILTER.__t = true; }
  }

  /* ---- studios ---- */
  let curStudio = '';
  function renderStudios() {
    const list = $('#studioList'); if (!list) return; const m = {};
    G().forEach(g => { if (g.developer) (m[g.developer] = m[g.developer] || []).push(g); });
    const q = ($('#studioQ').value || '').trim().toLowerCase();
    const rows = Object.entries(m).filter(([n]) => !q || n.toLowerCase().includes(q)).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
    $('#studioCount').textContent = rows.length.toLocaleString('ar-TN');
    list.innerHTML = rows.slice(0, 120).map(([n, l]) => `<li><button type="button" data-st="${safe(n)}" class="${n === curStudio ? 'on' : ''}"><b>${safe(n)}</b><small>${l.length}</small></button></li>`).join('');
    showStudio(curStudio, true);
  }
  function showStudio(name, quiet) {
    curStudio = name || ''; const box = $('#studioDetail'); if (!box) return;
    $$('#studioList button').forEach(b => b.classList.toggle('on', b.dataset.st === curStudio));
    if (!curStudio) { box.innerHTML = '<p class="empty-note">اختر استوديو من القائمة لعرض ألعابه بترتيب الإصدار.</p>'; return; }
    const l = G().filter(g => g.developer === curStudio).sort((a, b) => a.year - b.year || a.id - b.id); const bl = studioBlurb(curStudio);
    box.innerHTML = `<h3>${safe(curStudio)}</h3>${bl ? `<p>${safe(bl)}</p>` : '<p class="micro-note">لا توجد نبذة مكتوبة لهذا الاستوديو بعد.</p>'}<ol class="timeline-list">${l.map(g => `<li><span>${safe(g.year)}</span><button type="button" data-open="${safe(g.id)}">${safe(g.title)}</button><small>${safe(g.category)}${g.times?.main ? ' · ' + g.times.main + 'س' : ''}</small></li>`).join('')}</ol>`;
    if (!quiet) box.scrollIntoView({ block: 'nearest' });
  }
  function bindStudios() { const l = $('#studioList'); if (!l) return; $('#studioQ').addEventListener('input', renderStudios); l.addEventListener('click', e => { const b = e.target.closest('[data-st]'); if (b) showStudio(b.dataset.st); }); $('#studioDetail').addEventListener('click', e => { const o = e.target.closest('[data-open]'); if (o) openG(o.dataset.open); }); renderStudios(); }

  /* ---- curated lists ---- */
  function renderCurated() {
    const box = $('#curatedBox'); if (!box) return; const byTitle = {}; G().forEach(g => byTitle[g.title.toLowerCase()] = g);
    box.innerHTML = D.curated.map((c, k) => {
      let l = c.t ? c.t.map(t => byTitle[t.toLowerCase()]).filter(Boolean) : G().filter(g => { info(g); try { return c.f(g); } catch { return false; } });
      if (c.sort) l = l.slice().sort(c.sort); if (!c.t && !c.sort) l = l.slice().sort((a, b) => b.year - a.year);
      return `<article class="reign-panel curated"><div class="panel-title-row"><div><span class="kicker">${l.length} ألعاب</span><h3>${safe(c.n)}</h3></div></div><p class="micro-note">${safe(c.d)}</p><ul class="chip-list">${l.slice(0, 24).map(g => `<li><button type="button" data-open="${safe(g.id)}">${safe(g.title)}</button></li>`).join('') || '<li class="empty-note">لا نتائج.</li>'}</ul>${l.length > 24 ? `<small class="micro-note">+${l.length - 24} أخرى — استخدم الفلاتر المتقدمة للمزيد.</small>` : ''}</article>`;
    }).join('');
  }

  /* ---- timeline ---- */
  let tlAsc = true, tlCat = 'الكل';
  function renderTimeline() {
    const box = $('#timelineBox'); if (!box) return; const cats = ['الكل', ...[...new Set(G().map(g => g.category))].sort()];
    $('#tlCats').innerHTML = cats.map(c => `<button type="button" data-c="${safe(c)}" class="${c === tlCat ? 'on' : ''}">${safe(c)}</button>`).join('');
    $('#tlDir').textContent = tlAsc ? 'من الأقدم ↓' : 'من الأحدث ↓';
    const by = {}; G().filter(g => tlCat === 'الكل' || g.category === tlCat).forEach(g => (by[g.year] = by[g.year] || []).push(g));
    const years = Object.keys(by).map(Number).sort((a, b) => tlAsc ? a - b : b - a);
    box.innerHTML = years.map(y => `<details ${years.length <= 6 ? 'open' : ''}><summary><b>${y}</b> <small>${by[y].length} لعبة</small></summary><ul class="chip-list">${by[y].sort((a, b) => a.title.localeCompare(b.title)).map(g => `<li><button type="button" data-open="${safe(g.id)}">${safe(g.title)}</button></li>`).join('')}</ul></details>`).join('') || '<p class="empty-note">لا نتائج.</p>';
  }
  function bindTimeline() { const b = $('#timelineBox'); if (!b) return; $('#tlCats').addEventListener('click', e => { const c = e.target.closest('[data-c]'); if (c) { tlCat = c.dataset.c; renderTimeline(); } }); $('#tlDir').addEventListener('click', () => { tlAsc = !tlAsc; renderTimeline(); }); b.addEventListener('click', e => { const o = e.target.closest('[data-open]'); if (o) openG(o.dataset.open); }); renderTimeline(); }

  /* ---- compare up to 4 ---- */
  function renderCompare() {
    const sels = $$('.cmp-sel'); if (!sels.length) return; const ids = sels.map(s => s.value).filter(Boolean); const out = $('#cmpTable');
    if (ids.length < 2) { out.innerHTML = '<p class="empty-note">اختر لعبتين على الأقل.</p>'; return; }
    const gs = ids.map(gid).filter(Boolean), infos = gs.map(info);
    const hrs = k => gs.map(g => g.times?.[k] || 0), best = (arr, f) => { const v = arr.filter(Boolean); return v.length ? f(...v) : null; };
    const rows = [['السنة', gs.map(g => g.year)], ['النوع', gs.map(g => g.category)], ['المطوّر', gs.map(g => g.developer)], ['الناشر', gs.map(g => g.publisher)], ['القصة (س)', hrs('main'), 'min'], ['مع الإضافات (س)', hrs('extra')], ['100% (س)', hrs('complete')], ['المنظور', infos.map(i => PERSP[i.persp])], ['اللاعبون', infos.map(i => PLAY[i.players])], ['الصعوبة', infos.map(i => dots(i.diff))], ['التصنيف العمري', infos.map(i => 'PEGI ' + i.age + '+')], ['الاستقبال العام', infos.map(i => i.rec ? REC[i.rec] : '—')], ['الوسوم', infos.map(i => i.tags.slice(0, 4).join('، '))], ['مصدر المعلومات', infos.map(i => i.src === 'known' ? 'معلومة عامة' : 'تقدير آلي')]];
    out.innerHTML = `<div class="cmp-wrap"><table class="cmp-table"><thead><tr><th></th>${gs.map(g => `<th><button type="button" data-open="${safe(g.id)}">${safe(g.title)}</button></th>`).join('')}</tr></thead><tbody>${rows.map(([l, vals, m]) => { const b = m === 'min' ? best(vals, Math.min) : null; return `<tr><th>${l}</th>${vals.map(v => `<td class="${b && v === b ? 'best' : ''}">${v === 0 || v == null || v === '' ? '—' : safe(v)}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div>`;
  }
  function bindCompare() { const wrap = $('#cmpSelects'); if (!wrap) return; const opts = '<option value="">— اختر لعبة —</option>' + G().slice().sort((a, b) => a.title.localeCompare(b.title)).map(g => `<option value="${safe(g.id)}">${safe(g.title)}</option>`).join(''); wrap.innerHTML = [0, 1, 2, 3].map(i => `<label>لعبة ${i + 1}<select class="cmp-sel">${opts}</select></label>`).join(''); wrap.addEventListener('input', renderCompare); $('#cmpTable').addEventListener('click', e => { const o = e.target.closest('[data-open]'); if (o) openG(o.dataset.open); }); renderCompare(); }

  /* ---- glossary ---- */
  function renderGlossary() {
    const box = $('#glossaryBox'); if (!box) return; const q = ($('#glossQ').value || '').trim().toLowerCase();
    box.innerHTML = D.glossary.filter(([t, d]) => !q || (t + d).toLowerCase().includes(q)).map(([t, d, re]) => { const ex = re && String(re) !== '/./' ? G().filter(g => re.test(g.title)).slice(0, 5) : []; return `<article class="reign-panel gloss"><h3>${safe(t)}</h3><p>${safe(d)}</p>${ex.length ? `<div class="chip-list">${ex.map(g => `<li><button type="button" data-open="${safe(g.id)}">${safe(g.title)}</button></li>`).join('')}</div>` : ''}</article>`; }).join('') || '<p class="empty-note">لا نتائج.</p>';
  }
  function bindGlossary() { const b = $('#glossaryBox'); if (!b) return; $('#glossQ').addEventListener('input', renderGlossary); b.addEventListener('click', e => { const o = e.target.closest('[data-open]'); if (o) openG(o.dataset.open); }); renderGlossary(); }

  function init() {
    G().forEach(info);
    bindModal(); buildTagFilters(); bindStudios(); bindTimeline(); bindCompare(); bindGlossary(); renderCurated();
    $('#curatedBox')?.addEventListener('click', e => { const o = e.target.closest('[data-open]'); if (o) openG(o.dataset.open); });
    document.addEventListener('reign:tab', e => { const t = e.detail.tab; if (t === 'curated') renderCurated(); else if (t === 'studios') renderStudios(); });
    window.REIGN_INFO = { info, similar, start: D.start, startNote };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
