(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
// projects.js and content.js hold everything the editor can change. A picture is a path inside this folder, or the id of one in the Framer library.
const pic = (v, w) => v.includes('/') ? v : `https://framerusercontent.com/images/${v}?scale-down-to=${w}`;
const P = window.PROJECTS.map(p => ({ ...p, coverUrl: w => pic(p.cover, w), galleryUrls: (p.gallery || []).map(g => pic(g, 1024)) })), N = P.length;
const SITE = window.CONTENT || {}, INFO = SITE.contact || {}, EMAIL = INFO.email || 'mon775339@gmail.com';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = k => k * k * (3 - 2 * k);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

/* ---------- language ---------- */
const AR = {
  skip: 'انتقل إلى الأعمال', navWork: 'الأعمال', navAbout: 'عن علي', navContact: 'تواصل',
  h1: 'موشن يحرّك العلامات التجارية', play: 'شغّل', reel: 'الشوريل',
  about: 'أنا علي، فنان الموشن وراء ماسكي موشن. منذ 2019 صنعت أكثر من 300 فيديو لأكثر من 50 علامة تجارية.',
  about2: 'أجمع بين الموشن والمونتاج والثري دي وCGI والمؤثرات والذكاء الاصطناعي لأصنع مشاهد يتذكرها الناس.',
  workH: 'أعمال مختارة', workP: 'انزل لتطير بين المشاريع، واضغط على أي كارت لتشاهد الفيلم.', open: 'شاهد الفيلم',
  tog: 'تعمل معي مباشرة، من أول استوري بورد حتى آخر رندر.', tog2: 'نبدأ من البريف. أرسم الاستوري بورد وأعرضه عليك، ثم نضيف ونحذف المشاهد معًا حتى يكتمل الفيلم.',
  servH: 'ماذا أصنع', s1: 'موشن جرافيك', s2: 'مونتاج', s3: 'ثري دي', s4: 'CGI', s5: 'مؤثرات بصرية', s6: 'ذكاء اصطناعي',
  conH: 'لنصنع شيئًا يتحرك', conP: 'احكِ لي ماذا تبني، ولمن، وماذا تريد أن يشعر الناس عندما يرونه.', copy: 'انسخ البريد', wa: 'واتساب', logosH: 'براندات اشتغلت معاها', quotesH: 'العملاء بيقولوا إيه', place: 'مدينة السادات، المنوفية، مصر',
  close: 'إغلاق', prev: 'السابق', next: 'الفيلم التالي', copied: 'تم نسخ البريد', client: 'العميل', year: 'السنة', time: 'المدة'
};
const EN = { h1: 'Motion that moves brands', copied: 'Email address copied', client: 'Client', year: 'Year', time: 'Timeline' };
$$('[data-i]').forEach(e => EN[e.dataset.i] = e.textContent);
for (const [to, from] of [[AR, SITE.ar], [EN, SITE.en]]) for (const k in from || {}) if (from[k]) to[k] = from[k];
window.SITE_TEXT = { en: EN, ar: AR };
$('.mail').textContent = EMAIL; $('.mail').href = 'mailto:' + EMAIL + '?subject=New%20motion%20project';
if (INFO.phone) { $('.phone').textContent = INFO.phone; $('.phone').href = 'tel:' + INFO.phone.replace(/[^+\d]/g, ''); $('.wa').href = 'https://wa.me/' + INFO.phone.replace(/\D/g, ''); }
for (const k of ['instagram', 'tiktok']) if (INFO[k]) $(k === 'tiktok' ? '.tiktok' : '.insta').href = INFO[k];
if (SITE.sketch) $('.make img').src = SITE.sketch;
document.documentElement.style.setProperty('--films', N);
let lang = 'en'; try { lang = localStorage.getItem('lang') || 'en'; } catch {}
const t = k => (lang === 'ar' ? AR : EN)[k];

/* ---------- world ---------- */
let live = false;
try { live = window.World.init($('#world'), P, lang, calm); } catch (e) { console.error(e); }
if (!live) document.documentElement.classList.add('plain');
const want = window.World.want, hero = $('.hero'), intro = $('.intro'), vortex = $('.vortex'), pin = $('.pin', vortex), contact = $('.contact'), now = $('.now'), index = $('.index'), play = $('.play'), inner = $('.inner');
const rows = P.map((p, i) => { const li = el('li'), b = el('button'); b.type = 'button'; b.onclick = () => openCase(p.id); b.onfocus = () => { if (b.matches(':focus-visible')) go(i); }; li.append(b); index.append(li); return b; });
const span = () => Math.max(1, vortex.offsetHeight - innerHeight);
// the first 90% of the vortex visits the projects, the rest flies on into the light (it was 80%: a long unlabeled tail)
const VISIT = .9, OUT = .92;
const go = i => live && scrollTo({ top: vortex.getBoundingClientRect().top + scrollY + span() * VISIT * i / Math.max(1, N - 1) + 1, behavior: calm ? 'auto' : 'smooth' });
let front = -1;
function scene() {
  const H = innerHeight, small = innerWidth < 820, side = lang === 'ar' ? -1 : 1, d = want.dragon;
  const top = e => e.getBoundingClientRect().top;
  const h = clamp(-top(hero) / (hero.offsetHeight - H), 0, 1), v = top(vortex), q = clamp(-v / span(), 0, 1), came = clamp(1 - v / H, 0, 1), left = clamp((span() + v) / H + 1, 0, 1);
  want.side = side;
  want.fly = clamp((h - .06) / .9, 0, 1); want.lamp = 1 - ease(clamp((h - .55) / .4, 0, 1)); want.rise = h * 1.5; want.land = 1 - ease(clamp((h - .6) / .4, 0, 1));
  $('.hero .pin').style.opacity = 1 - clamp(h * 5, 0, 1); play.style.visibility = h > .2 ? 'hidden' : ''; play.style.top = $('#world').clientHeight * (small ? .47 : .54) + 'px';

  const f = clamp(q / VISIT, 0, 1) * (N - 1), k = Math.floor(f), r = f - k, held = k + r * r * r * (r * (r * 6 - 15) + 10);       // each film rests at the front
  want.spin = held - (1 - came) * 6 + clamp((q - OUT) / (1 - OUT), 0, 1) * 9 + (1 - left) * 5;
  want.tunnel = ease(clamp((came - .35) / .5, 0, 1)) * ease(clamp((left - .25) / .6, 0, 1));
  const ui = came > .98 && q < OUT ? 1 : 0; for (const e of [now, index]) { e.style.opacity = ui; e.style.visibility = ui ? '' : 'hidden'; }
  const n = clamp(Math.round(held), 0, N - 1); if (n !== front) { front = n; paintNow(); }

  // where the dragon is: behind the logo, beside the first statement, around the light, beside the email
  const it = intro.getBoundingClientRect(), ct = contact.getBoundingClientRect();
  if (want.tunnel > .02 && ct.top > H) Object.assign(d, { helix: 1, a: ease(clamp((left - .3) / .5, 0, 1)), flip: side, turn: 0 });
  else if (ct.top < H * 1.1) { const g = clamp((H - ct.top) / ct.height, 0, 1); Object.assign(d, { helix: 0, flip: side, x: (small ? .16 : .355) * side, y: -1 + g * .945, s: small ? .9 : .98, turn: .06, a: small ? .32 : 1 }); }
  else if (h < 1 && it.top > H * .98) Object.assign(d, { helix: 0, flip: 1, x: small ? .02 : .015, y: (small ? -.035 : -.19) + h * .5, s: (small ? 1.08 : 1.42) + h * .5, turn: 0, a: 1 - ease(clamp((h - .45) / .4, 0, 1)) });
  else if (it.bottom > -H * .2) { const g = clamp((H - it.top) / (it.height + H), 0, 1); Object.assign(d, { helix: 0, flip: side, x: (small ? .2 : .345) * side, y: -1.05 + g * 2.1, s: small ? 1.5 : 1.36, turn: 0, a: small ? .3 : 1 }); }      // dimmer on phones: the statement is written over it
  else d.a = 0;

  for (const e of says) { const b = e.getBoundingClientRect(), g = calm ? 1 : clamp((H * .88 - b.top) / (b.height + H * .34), 0, 1) * e.children.length; [...e.children].forEach((w, i) => { w.style.opacity = i < g ? 1 : .16; }); }
}
function paintNow() { const p = P[Math.max(front, 0)]; $('strong', now).textContent = p[lang].title; $('.now-type').textContent = p[lang].type; rows.forEach((b, i) => b.setAttribute('aria-current', i === front)); }
now.onclick = () => openCase(P[front].id);
play.onclick = () => openCase((P.find(p => p.id === 'showreel') || P[0]).id);
// hovering the logo lights it up and runs the films through the opening; the button leans toward the pointer
play.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') want.hover = 1; });
play.addEventListener('pointerleave', () => { want.hover = 0; inner.style.transform = ''; });
play.addEventListener('focus', () => { if (play.matches(':focus-visible')) want.hover = 1; }); play.addEventListener('blur', () => { want.hover = 0; });
play.addEventListener('pointermove', e => { if (calm || e.pointerType !== 'mouse') return; const r = play.getBoundingClientRect(); inner.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .14}px,${(e.clientY - r.top - r.height / 2) * .07}px)`; });
pin.addEventListener('click', e => { if (e.target !== pin || !live) return; const c = window.World.pick(e.clientX, e.clientY); if (c) openCase(c.p.id, c.j); });
pin.addEventListener('pointermove', e => { if (live) pin.classList.toggle('hot', e.target === pin && !!window.World.pick(e.clientX, e.clientY)); });

/* ---------- case ---------- */
const dlg = $('.case'), screen = $('.screen'); let current = null, pushed = false, waiting = 0;
function fillCase() {
  const p = P.find(x => x.id === current); if (!p) return;
  $('#case-title').textContent = p[lang].title; $('.case-type').textContent = p[lang].type; $('.case-text').textContent = p[lang].text;
  $('.case-facts').replaceChildren(...[['client', p.client], ['year', p.year], ['time', p.time && p.time[lang]]].filter(r => r[1]).map(r => { const d = el('div'); d.append(el('dt', '', t(r[0])), el('dd', '', r[1])); return d; }));
}
function film(p) {
  const f = el('iframe'); f.title = p[lang].title; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.referrerPolicy = 'strict-origin-when-cross-origin'; f.src = `https://www.youtube-nocookie.com/embed/${p.yt}?autoplay=1&rel=0&playsinline=1`;
  screen.replaceChildren(f); setTimeout(() => { if (current === p.id) window.World.cover(true); }, 700);
}
function showCase(id, card) {
  const p = P.find(x => x.id === id); if (!p) return;
  current = id; fillCase(); screen.replaceChildren();
  $('.gallery').replaceChildren(...p.galleryUrls.map(u => { const i = el('img'); i.loading = 'lazy'; i.src = u; i.alt = ''; return i; }));
  document.body.classList.add('watching'); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; document.documentElement.style.overflow = 'hidden';
  if (!live) return film(p);
  window.World.open(card ?? P.indexOf(p), () => screen.getBoundingClientRect());
  const me = ++waiting, tick = () => { if (me !== waiting || !dlg.open) return; window.World.settled() ? film(p) : setTimeout(tick, 60); }; setTimeout(tick, 60);      // the film starts once the card has landed
}
const openCase = (id, card) => { if (dlg.open) history.replaceState(null, '', '#work/' + id); else { history.pushState(null, '', '#work/' + id); pushed = true; } showCase(id, card); };
const route = () => { const m = location.hash.match(/^#work\/(.+)/); if (m) showCase(m[1]); else if (dlg.open) dlg.close(); };
dlg.addEventListener('close', () => {
  waiting++; document.body.classList.remove('watching'); screen.replaceChildren(); document.documentElement.style.overflow = ''; current = null; if (live) window.World.close();
  if (location.hash.startsWith('#work/')) { if (pushed) history.back(); else history.replaceState(null, '', location.pathname); }
  pushed = false;
});
$('.close').onclick = () => dlg.close();
const step = n => openCase(P[(P.findIndex(x => x.id === current) + n + N) % N].id);
$('.next').onclick = () => step(1); $('.prev').onclick = () => step(-1);
addEventListener('popstate', route);

$('.copy').onclick = async e => {
  const b = e.currentTarget; try { await navigator.clipboard.writeText(EMAIL); b.textContent = t('copied'); } catch { b.textContent = EMAIL; }
  setTimeout(() => { b.textContent = t('copy'); }, 2200);
};

/* ---------- clients ---------- */
const CL = window.CLIENTS || { logos: [], quotes: [] };
if (!CL.logos.length && !CL.quotes.length) $('.voices').hidden = true;
function voices() {
  // a belt: two identical halves slide by half their width, so the loop never shows a seam.
  // Each half repeats the set until it is wider than any screen; only the first set is read out.
  const reps = Math.max(1, Math.ceil(2600 / Math.max(1, CL.logos.length * 150)));
  const logo = (l, copy) => { const li = el('li'), i = el('img'); i.src = l.src; i.alt = copy ? '' : (l[lang] || l.en); i.width = i.height = 256; i.decoding = 'async'; i.draggable = false; if (copy) li.setAttribute('aria-hidden', 'true'); li.append(i); return li; };
  $('.logos').replaceChildren(...Array.from({ length: reps * 2 }, (_, r) => CL.logos.map(l => logo(l, r > 0))).flat());
  $('.logos').style.setProperty('--belt', reps * CL.logos.length);
  $('.quotes').replaceChildren(...CL.quotes.map(q => {
    const li = el('li'), b = el('blockquote'), p = el('p', '', q.text), who = el('footer'), name = el('strong', '', q.name), role = el('span', '', (q.role || {})[lang] || '');
    b.lang = 'ar'; b.dir = 'rtl';                                   // the client's own words, as they wrote them: the whole card reads right to left
    const face = q.logo ? Object.assign(el('img'), { src: q.logo, alt: '', width: 48, height: 48, loading: 'lazy' }) : el('i', '', [...q.name.trim()][0]);
    face.className = 'face'; face.setAttribute('aria-hidden', 'true');
    const id = el('span', 'who'); id.append(name, role); who.append(face, id); b.append(p, who); li.append(b); return li;
  }));
}

/* ---------- apply language ---------- */
const says = $$('.say');
function speak() {
  const h = document.documentElement; h.lang = lang; h.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $$('[data-i]').forEach(e => { e.textContent = t(e.dataset.i); });
  const words = s => s.split(' ').flatMap((w, i) => i ? [' ', el('span', '', w)] : [el('span', '', w)]);
  $('h1').replaceChildren(...words(t('h1'))); says.forEach(e => e.replaceChildren(...words(t(e.dataset.i))));
  rows.forEach((b, i) => { b.textContent = P[i][lang].title; });
  const b = $('.lang'); b.textContent = lang === 'ar' ? 'English' : 'عربي'; b.lang = lang === 'ar' ? 'en' : 'ar';
  if (live) window.World.speak(lang); paintNow(); fillCase(); voices();
}
$('.lang').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; try { localStorage.setItem('lang', lang); } catch {} speak(); };

speak(); if (live) scene(); route();
if (live) (function loop(ms) { scene(); window.World.frame(ms || performance.now()); requestAnimationFrame(loop); })(0);
})();
