// Class notes: renders the library (notes/index.html, notes/#<id> opens a book) from notes/courses.json. notes/course.html?c=<id> redirects to the book.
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
const fmtDate = d => { const t = new Date(d + 'T12:00:00'); return isNaN(t) ? esc(d) : t.toLocaleDateString('en-CA', {month:'short', day:'numeric', year:'numeric'}); };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const ext = d => { const m = (d.file || d.url || '').split(/[?#]/)[0].match(/\.([a-z0-9]{1,5})$/i); return d.type || (m ? m[1] : (d.url ? 'link' : 'file')); };

function load(){
  return fetch('courses.json', {cache:'no-cache'}).then(r => { if (!r.ok) throw r.status; return r.json(); }).then(j => { const cs = j.courses || []; cs.upcoming = j.upcoming || []; return cs; });
}

// Groups courses by academic year and term ("Year 1 - Fall", "Year 1 - Winter", "Year 1 - Summer", ...), oldest first.
const SEASON = {fall:0, winter:1, summer:2};
const parseTerm = t => { const m = String(t||'').match(/year\s*(\d+)\s*[-–·,]?\s*(fall|winter|summer)/i); return m ? {y:+m[1], s:m[2][0].toUpperCase() + m[2].slice(1).toLowerCase()} : null; };
const termLabel = t => { const p = parseTerm(t); return p ? `Year ${p.y} · ${p.s}` : String(t||''); };
// Library: each term is a shelf, each course a book with its code on the spine. Opening a book shows my commentary.
// Shades of the site's night sky, from deep dusk to haze blue.
const TONE = {MAT:'#1e4266', ITI:'#2b5d8c', CSI:'#173554', ENG:'#4f84b8', ESP:'#3a6c9b', PSY:'#5f8fbf'};
const hash = s => [...String(s)].reduce((h, c) => (h*31 + c.charCodeAt(0)) >>> 0, 7);
const latest = c => (c.comments || []).slice().sort((a, b) => String(b.date||'').localeCompare(String(a.date||'')))[0];
const book = c => { const h = hash(c.id), e = latest(c), len = (c.comments||[]).reduce((n, x) => n + String(x.text||'').length, 0);
  const tone = TONE[String(c.code||'').split(/\s/)[0].toUpperCase()] || '#2b5d8c';
  return `<li class="slot"><button class="book" type="button" aria-expanded="false" aria-controls="open-${esc(c.id)}" data-id="${esc(c.id)}"
    data-css="--tone:${tone};--h:${86 + h % 15}%;--w:${Math.round(58 + Math.min(30, len/22))}px;--tilt:${h % 9 === 0 ? -4 : 0}deg">
    <span class="band"></span><span class="spine">${esc(c.code)}</span><span class="band b2"></span><span class="mk">✦</span>
    <span class="sr">${esc(c.name)}${e ? ', open for my commentary' : ''}</span></button></li>`; };
const docs = c => { const ds = c.documents || [];
  if (!ds.length) return `<p class="empty">${c.docsNote ? inline(c.docsNote) : 'No notes to share for this one yet.'}</p>`;
  const link = d => esc(safeUrl(d.file || d.url || '#'));
  // Single pages ("Page 3") become small numbered tabs under the full set, so a long scan doesn't take over the page.
  const pages = ds.filter(d => /^page\s*\d+$/i.test(d.title || '')), rest = ds.filter(d => !pages.includes(d));
  return `<ul class="docs">${rest.map(d => `<li><a href="${link(d)}" target="_blank" rel="noopener"><span class="ty">${esc(ext(d))}</span><span class="t">${esc(d.title || d.file || d.url)}${d.note ? `<small>${inline(d.note)}</small>` : ''}</span><span class="ar">↗</span></a></li>`).join('')}</ul>`
    + (pages.length ? `<p class="pages"><span>pages</span>${pages.map(d => `<a href="${link(d)}" target="_blank" rel="noopener" aria-label="${esc(d.title)}">${esc(d.title.replace(/\D+/g, ''))}</a>`).join('')}</p>` : ''); };
const opened = c => { const cm = (c.comments || []).slice().sort((a, b) => String(b.date||'').localeCompare(String(a.date||'')));
  return `<div class="open" id="open-${esc(c.id)}" role="region" aria-label="${esc(c.code)}" hidden data-css="--tone:${(TONE[String(c.code||'').split(/\s/)[0].toUpperCase()] || '#2b5d8c')}">
    <div class="pg l"><span class="code">${esc(c.code)}</span><h3>${esc(c.name)}</h3><span class="term">${esc(termLabel(c.term))}</span>
      <p class="bl">${inline(c.blurb)}</p>
      <span class="lab">my notes</span>${docs(c)}</div>
    <div class="pg r"><span class="lab">my commentary</span>${cm.length ? cm.map(e => `<article class="entry">${e.title ? `<h4>${esc(e.title)}</h4>` : ''}${paras(e.text)}${e.date ? `<span class="when">${fmtDate(e.date)}</span>` : ''}</article>`).join('') : '<p class="empty">My commentary on this one is coming soon.</p>'}</div>
    <button class="shut" type="button" aria-label="Close book">×</button></div>`; };
const shelf = (cs, plate) => `<div class="case"><ol class="books">${cs.map(book).join('')}<li class="end" aria-hidden="true"></li></ol>
  <span class="plate">${plate}</span></div>${cs.map(opened).join('')}`;
function list(courses){
  const el = $('courses');
  if (!courses.length){ el.innerHTML = '<p class="empty">No courses yet.</p>'; return; }
  const groups = new Map();
  for (const c of courses){ const p = parseTerm(c.term), k = p ? `${p.y}|${p.s}` : ''; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(c); }
  // Books on each shelf go in alphabetical order by course code.
  const abc = (a, b) => String(a.code||a.name||'').localeCompare(String(b.code||b.name||''), 'en', {numeric:true});
  for (const cs of groups.values()) cs.sort(abc);
  const soon = new Map();
  for (const u of courses.upcoming || []){ const p = parseTerm(u.term); if (p){ const k = `${p.y}|${p.s}`; soon.set(k, u.note); if (!groups.has(k)) groups.set(k, []); } }
  if (groups.size === 1 && groups.has('')){ el.classList.add('library'); el.innerHTML = `<section class="term-group">${shelf(courses.slice().sort(abc), 'Courses')}</section>`; wire(el); return; }
  const order = k => { if (!k) return Infinity; const [y, t] = k.split('|'); return +y*3 + SEASON[t.toLowerCase()]; };
  const keys = [...groups.keys()].sort((a, b) => order(a) - order(b));
  el.classList.add('timeline', 'library');
  el.innerHTML = keys.map(k => { const [y, s] = k.split('|'), cs = groups.get(k);
    const next = !cs.length;
    return `<section class="term-group${next ? ' next' : ''}">
    <h2 class="term-h">${k ? `<span class="yr">Year ${esc(y)}</span><span class="sn">${esc(s)}</span>` : '<span class="sn">More courses</span>'}${next ? '' : `<span class="ct">${plural(cs.length, 'book')}</span>`}</h2>
    ${next ? `<div class="case empty-case"><ol class="books"><li class="ghost"></li><li class="ghost"></li><li class="ghost"></li></ol><p class="tbc">${inline(soon.get(k) || 'To be continued…')}</p></div>`
      : shelf(cs, k ? `Year ${esc(y)} · ${esc(s)}` : 'More courses')}</section>`; }).join('');
  wire(el);
}
// One book open at a time: it slides off the shelf and its pages unfold under that shelf.
function wire(el){
  // CSP blocks inline style attributes, so the per-book colour and size go in through the CSSOM.
  el.querySelectorAll('[data-css]').forEach(n => n.dataset.css.split(';').forEach(d => { const i = d.indexOf(':'); n.style.setProperty(d.slice(0, i), d.slice(i + 1)); }));
  const close = () => { el.querySelectorAll('.book[aria-expanded="true"]').forEach(b => { b.setAttribute('aria-expanded', 'false'); $('open-' + b.dataset.id).hidden = true; b.closest('.term-group').classList.remove('reading'); history.replaceState(null, '', location.pathname); }); };
  const show = (b, scroll) => { b.setAttribute('aria-expanded', 'true'); b.closest('.term-group').classList.add('reading');
    const o = $('open-' + b.dataset.id); o.hidden = false; history.replaceState(null, '', '#' + b.dataset.id);
    if (scroll === 'top') o.closest('.term-group').scrollIntoView({block: 'start'});
    else { const r = o.getBoundingClientRect(); if (r.bottom > innerHeight) scrollBy({top: Math.min(r.bottom - innerHeight + 24, r.top - 90), behavior: reduce ? 'auto' : 'smooth'}); } };
  const first = decodeURIComponent(location.hash.slice(1)), fb = first && el.querySelector(`.book[data-id="${CSS.escape(first)}"]`);
  if (fb) show(fb, 'top');
  el.addEventListener('click', ev => {
    const b = ev.target.closest('.book');
    if (b){ const was = b.getAttribute('aria-expanded') === 'true'; close(); if (was) return;
      show(b); return; }
    if (ev.target.closest('.shut')){ const id = ev.target.closest('.open').id.slice(5); close(); el.querySelector(`.book[data-id="${CSS.escape(id)}"]`).focus(); }
  });
  addEventListener('keydown', ev => { if (ev.key === 'Escape') close(); });
}

function course(courses){
  const id = new URLSearchParams(location.search).get('c'), c = courses.find(x => x.id === id);
  if (c){ location.replace('./#' + encodeURIComponent(c.id)); return; }
  if (!c){
    $('cName').textContent = 'Course not found';
    $('cBlurb').innerHTML = 'That course isn\'t in my notes (yet). <a href="./">See all courses</a>.';
    document.querySelector('.cols').hidden = true; return;
  }
  document.title = `${c.code ? c.code + ' · ' : ''}${c.name} · Elvya Ané`;
  $('cCode').textContent = [c.code, c.term].filter(Boolean).join(' · ');
  $('cName').textContent = c.name;
  $('cBlurb').innerHTML = inline(c.blurb);
  const cm = (c.comments || []).slice().sort((a, b) => String(b.date||'').localeCompare(String(a.date||'')));
  $('cComments').innerHTML = cm.length ? cm.map(e => `<article class="entry">
    ${e.date ? `<span class="when">${fmtDate(e.date)}</span>` : ''}${e.title ? `<h3>${esc(e.title)}</h3>` : ''}${paras(e.text)}</article>`).join('')
    : '<p class="empty">No comments yet.</p>';
  const ds = c.documents || [];
  $('cDocs').innerHTML = ds.length ? `<ul class="docs">${ds.map(d => { const u = d.file || d.url || '#';
    return `<li><a href="${esc(safeUrl(u))}" target="_blank" rel="noopener"><span class="ty">${esc(ext(d))}</span><span class="t">${esc(d.title || u)}${d.note ? `<small>${inline(d.note)}</small>` : ''}</span><span class="ar">↗</span></a></li>`; }).join('')}</ul>`
    : `<p class="empty">${c.docsNote ? inline(c.docsNote) : 'No documents for this one.'}</p>`;
}

load().then(cs => ($('courses') ? list : course)(cs)).catch(() => {
  const t = $('courses') || $('cComments');
  if (t) t.innerHTML = '<p class="empty">Couldn\'t load the notes. Try refreshing.</p>';
  if ($('cName')) $('cName').textContent = 'Class notes';
});
})();
