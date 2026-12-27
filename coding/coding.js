// Coding notes: renders coding/index.html as a code editor (topics = files, opened by #<id>) from coding/topics.json.
// coding/topic.html?t=<id> just forwards to coding/#<id>.
(() => {
const $ = id => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Twinkling night sky behind the page.
const nc = $('night'), nx = nc.getContext('2d');
let W, H, stars = [];
function size(){
  const dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
  nc.width = W*dpr; nc.height = H*dpr; nx.setTransform(dpr,0,0,dpr,0,0);
  stars = Array.from({length: Math.round(W*H/2600)}, () => ({x:Math.random()*W, y:Math.random()*H, r:Math.random()<.92 ? Math.random()+.3 : Math.random()*1.4+1, p:Math.random()*6.28, s:.4+Math.random()*1.4, z:Math.random()}));
}
function draw(t){
  nx.clearRect(0,0,W,H);
  for (const s of stars){
    const tw = reduce ? .8 : .55 + .45*Math.sin(t/1000*s.s + s.p);
    const y = ((s.y - scrollY*s.z*.08) % H + H) % H;
    nx.fillStyle = `rgba(234,244,255,${(.3+s.z*.7)*tw})`;
    nx.beginPath(); nx.arc(s.x, y, s.r, 0, 6.29); nx.fill();
  }
  if (!reduce) requestAnimationFrame(draw);
}
size(); addEventListener('resize', () => { size(); if (reduce) draw(0); }); requestAnimationFrame(draw);
if (reduce) addEventListener('scroll', () => draw(0), {passive:true});

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl = u => /^(https?:|mailto:|\.{0,2}\/|files\/|#)/i.test(u) ? u : '#';
// Tiny formatter: blank line = new paragraph, **bold**, *italic*, `code`, [text](url).
const inline = s => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
  .replace(/\*([^*]+)\*/g, '<em>$1</em>')
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${safeUrl(u)}"${/^https?:/i.test(u) ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`);
const paras = s => String(s ?? '').split(/\n\s*\n/).map(p => `<p>${inline(p.trim()).replace(/\n/g, '<br>')}</p>`).join('');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const ext = d => { const m = (d.file || d.url || '').split(/[?#]/)[0].match(/\.([a-z0-9]{1,5})$/i); return d.type || (m ? m[1] : (d.url ? 'link' : 'file')); };
const pages = t => (t.pages || []).map(p => typeof p === 'string' ? {file:p} : p).filter(p => p.file);

// The page is a code editor window: folders are tags, each topic is a .md file, and opening one shows everything in it.
const fname = t => t.file || `${t.id}.md`;
const folder = t => String(t.tag || 'misc').toLowerCase().replace(/\s+/g, '-');
const has = t => pages(t).length || (t.documents || []).length || t.thoughts || t.list;
let TOPICS = [], tabs = [], cur = null;

// An empty file: what shows until a topic's pages are scanned.
const EMPTY = `<div class="ln cm">// still in the notebook</div>
  <p class="th">I filled these pages by hand. They'll show up here once I've had the time to scan them.</p>
  <div class="ln"></div>
  <div class="ln"><code class="wait">while (!scanned) { notes.wait(); }</code></div>`;

function shell(){
  $('ide').innerHTML = `<div class="win">
    <div class="bar"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="ttl" id="ttl">~/notes</span><span class="moon" aria-hidden="true">☾</span></div>
    <div class="body">
      <nav class="side" id="side" aria-label="Coding notes files"></nav>
      <section class="ed" aria-live="polite">
        <div class="tabs" id="tabs" role="tablist" aria-label="Open files"></div>
        <div class="crumb" id="crumb"></div>
        <div class="code"><div class="gut" id="gut" aria-hidden="true"></div><div class="src" id="src" tabindex="-1"></div></div>
        <div class="status"><span>✦ main</span><span id="count"></span><span class="sm">Markdown · UTF-8</span><span id="lnc">Ln 1, Col 1</span></div>
      </section>
    </div>
  </div>`;
  const groups = [];
  TOPICS.forEach(t => { let g = groups.find(x => x.n === folder(t)); if (!g) groups.push(g = {n: folder(t), ts: []}); g.ts.push(t); });
  $('side').innerHTML = '<div class="tree"><div class="lab">Explorer · ~/notes</div>' + groups.map(g => `<div class="dir">${esc(g.n)}/</div>`
    + g.ts.map(t => { const n = pages(t).length;
      return `<button type="button" class="f${has(t) ? '' : ' e'}" data-id="${esc(t.id)}"><span class="fn">${esc(fname(t))}</span><span class="n">${n ? n + 'p' : has(t) ? '' : 'empty'}</span></button>`; }).join('')).join('') + '</div>';
  $('count').textContent = `${TOPICS.filter(has).length} of ${plural(TOPICS.length, 'file')} written`;
  $('side').addEventListener('click', e => { const b = e.target.closest('.f'); if (!b) return; open(b.dataset.id, true);
    if (matchMedia('(max-width:820px)').matches) $('tabs').scrollIntoView({behavior: reduce ? 'auto' : 'smooth', block: 'start'}); });
  $('tabs').addEventListener('click', e => {
    const x = e.target.closest('.tx'), b = e.target.closest('.tab'); if (!b) return;
    if (x){ e.stopPropagation(); const i = tabs.indexOf(b.dataset.id); tabs.splice(i, 1);
      if (b.dataset.id === cur) open(tabs[Math.max(0, i - 1)] || (TOPICS.find(has) || TOPICS[0]).id); else drawTabs(); return; }
    open(b.dataset.id);
  });
  new ResizeObserver(gutter).observe($('src'));
  addEventListener('hashchange', () => { const id = decodeURIComponent(location.hash.slice(1)); if (id && id !== cur && TOPICS.some(t => t.id === id)) open(id); });
}

function drawTabs(){
  $('tabs').innerHTML = tabs.map(id => { const t = TOPICS.find(x => x.id === id);
    return `<span class="tab${id === cur ? ' on' : ''}" data-id="${esc(id)}" role="tab" tabindex="0" aria-selected="${id === cur}">${esc(fname(t))}<button type="button" class="tx" aria-label="Close ${esc(fname(t))}">×</button></span>`; }).join('');
  $('tabs').querySelectorAll('.tab').forEach(el => el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); open(el.dataset.id); } }));
}

function gutter(){
  const n = Math.max(1, Math.round($('src').offsetHeight / 28));
  if ($('gut').dataset.n == n) return;
  $('gut').dataset.n = n; $('gut').textContent = Array.from({length: n}, (_, i) => i + 1).join('\n');
  $('lnc').textContent = `${n} lines`;
}

function open(id, focus){
  const t = TOPICS.find(x => x.id === id) || TOPICS.find(has) || TOPICS[0]; if (!t) return;
  cur = t.id;
  if (!tabs.includes(t.id)) { tabs.push(t.id); if (tabs.length > 4) tabs.shift(); }
  drawTabs();
  document.querySelectorAll('.side .f').forEach(b => { const on = b.dataset.id === t.id; b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  $('ttl').textContent = `~/notes · ${fname(t)}`;
  $('crumb').textContent = `notes › ${folder(t)} › ${fname(t)}`;
  document.title = `${t.title} · Coding notes · Elvya Ané`;
  if (location.hash.slice(1) !== t.id) history.replaceState(null, '', '#' + encodeURIComponent(t.id));
  const ps = pages(t), ds = t.documents || [];
  const meta = [t.when && ['written', t.when], ps.length && ['pages', ps.length], t.extra && ['covers', t.extra]].filter(Boolean);
  $('src').innerHTML = `<h2><span class="m" aria-hidden="true">#</span>${esc(t.title)}</h2>`
    + (meta.length ? `<div class="ln meta">${meta.map(([k, v]) => `<b>${esc(k)}:</b> ${esc(v)}`).join(' · ')}</div>` : '')
    + (t.blurb ? `<div class="ln bl">${inline(t.blurb)}</div>` : '')
    + '<div class="ln"></div>'
    + (has(t) ? '' : EMPTY)
    + (t.thoughts ? `<div class="ln cm">// what I thought of it</div><div class="th">${paras(t.thoughts)}</div><div class="ln"></div>` : '')
    + (ps.length ? `<div class="ln cm">// the pages · click one to flip through</div>
        <ol class="pages">${ps.map((p, i) => `<li><a href="${esc(safeUrl(p.file))}" target="_blank" rel="noopener">
          <img src="${esc(safeUrl(p.file))}" alt="${esc(p.alt || `${t.title}, page ${i + 1}`)}" loading="lazy"><span class="pn">${esc(p.caption || `page ${i + 1}`)}</span></a></li>`).join('')}</ol><div class="ln"></div>` : '')
    + (ds.length ? ds.map(d => { const u = d.file || d.url || '#';
        return `<div class="imp"><span class="key">import</span> <a class="doc" href="${esc(safeUrl(u))}" target="_blank" rel="noopener">${esc(d.title || u)} <small>.${esc(ext(d))}</small> ↗</a>${d.note ? ` <span class="cm">// ${inline(d.note)}</span>` : ''}</div>`; }).join('') + '<div class="ln"></div>' : '')
    + (t.list ? '<div class="ln cm">// the list</div><div id="pList"><p class="empty">Loading the list…</p></div>' : '');
  $('src').scrollTop = 0; gutter(); bindPages();
  if (focus) $('src').focus({preventScroll: true});
  if (t.list) fetch(t.list, {cache:'no-cache'}).then(r => { if (!r.ok) throw r.status; return r.json(); })
    .then(j => { if (cur === t.id) { problemSet(j); gutter(); } }).catch(() => { if ($('pList')) $('pList').innerHTML = '<p class="empty">Couldn\'t load the list. Try refreshing.</p>'; });
}

// A problem set (like the NeetCode 150): my typed-up pattern notes by day, then every problem grouped by category.
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const LV = {easy:'E', medium:'M', hard:'H'};
function problemSet(j){
  const cats = j.categories || [], noted = {};
  (j.notes || []).forEach(d => (d.topics || []).forEach(s => { noted[s.category] = {day: d.day, id: 'n-' + slug(s.category)}; }));
  const total = cats.reduce((n, c) => n + c.problems.length, 0);
  const count = lv => cats.reduce((n, c) => n + c.problems.filter(p => p.level === lv).length, 0);
  const notes = (j.notes || []).length ? `<section class="ps-notes"><span class="lab">my notes, typed up</span>${j.notes.map(d => `
    <div class="ps-day"><h2 class="ps-date">${esc(d.day)}</h2>${(d.topics || []).map(s => `
      <article class="panel ps-topic" id="n-${slug(s.category)}"><h3>${esc(s.title)}</h3>${s.sub ? `<p class="ps-sub">${inline(s.sub)}</p>` : ''}
        <ul class="ps-pats">${(s.patterns || []).map(p => `<li${p.text ? '' : ' class="bare"'}><mark>${inline(p.name)}</mark>${p.text ? paras(p.text) : ''}</li>`).join('')}</ul>
      </article>`).join('')}</div>`).join('')}</section>` : '';
  const list = `<section class="ps-list"><span class="lab">the list</span>
    <h2 class="ps-h">All ${total} problems</h2>
    <p class="ps-split"><span class="lv easy">${count('easy')} easy</span><span class="lv medium">${count('medium')} medium</span><span class="lv hard">${count('hard')} hard</span></p>
    <div class="ps-filter" role="group" aria-label="Show problems">${['all','easy','medium','hard'].map(f => `<button type="button" data-f="${f}"${f === 'all' ? ' aria-pressed="true"' : ' aria-pressed="false"'}>${f}</button>`).join('')}</div>
    ${cats.map((c, i) => { const n = noted[c.name];
      return `<details class="ps-cat"${i === 0 ? ' open' : ''}><summary><span class="ci">${String(i + 1).padStart(2, '0')}</span><span class="cn">${esc(c.name)}</span>
        ${n ? `<a class="cnote" href="#${n.id}">✦ in my notes</a>` : ''}<span class="cc">${c.problems.length}</span></summary>
        <ol class="ps-probs">${c.problems.map(p => `<li data-l="${esc(p.level)}"><a href="https://leetcode.com/problems/${encodeURIComponent(p.slug)}/" target="_blank" rel="noopener">
          <span class="pt">${esc(p.title)}</span><span class="lv ${esc(p.level)}" title="${esc(p.level)}">${esc(p.level)}</span><span class="ar">↗</span></a></li>`).join('')}</ol></details>`; }).join('')}
  </section>`;
  $('pList').innerHTML = notes + list;
  document.querySelectorAll('.cnote').forEach(a => a.addEventListener('click', e => { e.preventDefault(); document.querySelector(a.getAttribute('href'))?.scrollIntoView({behavior: reduce ? 'auto' : 'smooth', block: 'start'}); }));
  const btns = [...document.querySelectorAll('.ps-filter button')];
  btns.forEach(b => b.addEventListener('click', () => {
    const f = b.dataset.f; btns.forEach(x => x.setAttribute('aria-pressed', x === b));
    document.querySelectorAll('.ps-probs li').forEach(li => { li.hidden = f !== 'all' && li.dataset.l !== f; });
    document.querySelectorAll('.ps-cat').forEach(d => { const any = d.querySelector('.ps-probs li:not([hidden])'); d.hidden = !any; if (f !== 'all') d.open = true; });
  }));
}

// Full-size view for a note page: tap a page to open it, then ✕, Esc, or tapping outside closes it.
let links = [], bindPages = () => {};
function lightbox(){
  const box = document.createElement('div');
  box.className = 'lb'; box.hidden = true;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Note page');
  box.innerHTML = `<div class="lb-bar"><span class="lb-cap"></span><a class="lb-raw" target="_blank" rel="noopener">open original ↗</a><button type="button" class="lb-x" aria-label="Close">✕</button></div>
    <div class="lb-scroll"><img class="lb-img" alt=""></div>
    <button type="button" class="lb-nav lb-prev" aria-label="Previous page">‹</button><button type="button" class="lb-nav lb-next" aria-label="Next page">›</button>`;
  document.body.appendChild(box);
  const img = box.querySelector('.lb-img'), cap = box.querySelector('.lb-cap'), raw = box.querySelector('.lb-raw'), x = box.querySelector('.lb-x'), sc = box.querySelector('.lb-scroll');
  let at = 0, back = null;
  const show = i => {
    at = (i + links.length) % links.length; const a = links[at], im = a.querySelector('img');
    img.src = a.getAttribute('href'); img.alt = im ? im.alt : '';
    cap.textContent = `${a.querySelector('.pn')?.textContent || ''}${links.length > 1 ? `  ·  ${at + 1} / ${links.length}` : ''}`;
    raw.href = a.getAttribute('href'); sc.scrollTop = 0;
  };
  const openAt = i => { back = document.activeElement; show(i); box.hidden = false; document.documentElement.classList.add('lb-on'); x.focus(); };
  const close = () => { box.hidden = true; document.documentElement.classList.remove('lb-on'); if (back) back.focus(); };
  bindPages = () => {
    links = [...document.querySelectorAll('.pages a')];
    box.classList.toggle('single', links.length < 2);
    links.forEach((a, i) => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); openAt(i); }));
  };
  x.addEventListener('click', close);
  box.querySelector('.lb-prev').addEventListener('click', () => show(at - 1));
  box.querySelector('.lb-next').addEventListener('click', () => show(at + 1));
  sc.addEventListener('click', e => { if (e.target === sc) close(); });
  addEventListener('keydown', e => {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft' && links.length > 1) show(at - 1);
    else if (e.key === 'ArrowRight' && links.length > 1) show(at + 1);
    else if (e.key === 'Tab'){ const f = [...box.querySelectorAll('a,button')].filter(el => el.offsetParent); const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0){ e.preventDefault(); f[f.length-1].focus(); } else if (!e.shiftKey && i === f.length-1){ e.preventDefault(); f[0].focus(); } }
  });
}

// Old topic links (topic.html?t=<id>) open that file in the editor.
if (!$('ide')) { const id = new URLSearchParams(location.search).get('t'); location.replace('./' + (id ? '#' + encodeURIComponent(id) : '')); return; }

lightbox();
fetch('topics.json', {cache:'no-cache'}).then(r => { if (!r.ok) throw r.status; return r.json(); })
  .then(j => {
    TOPICS = j.topics || [];
    if (!TOPICS.length) { $('ide').innerHTML = '<p class="empty">No coding notes yet.</p>'; return; }
    shell();
    const want = decodeURIComponent(location.hash.slice(1)), withPages = TOPICS.filter(t => pages(t).length);
    open(TOPICS.some(t => t.id === want) ? want : (withPages[withPages.length - 1] || TOPICS[0]).id);
  })
  .catch(() => { $('ide').innerHTML = '<p class="empty">Couldn\'t load the notes. Try refreshing.</p>'; });
})();
