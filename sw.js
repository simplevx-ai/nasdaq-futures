// 앱 화면 파일을 폰에 저장해 인터넷 없이도 열리게 한다(시세는 항상 새로 받음).
const CACHE = 'nqfut-v1.11.7';
const FILES = ['./', 'gate.js', 'index.html', 'updater.js', 'style.css', 'net.js', 'scan.js', 'levels.js', 'nq.js', 'nqui.js', 'macro.js', 'extras.js', 'sim.js', 'bnq.js', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];

// 화면·js·css 를 하나라도 못 받으면 설치를 멈춘다 → 옛 판을 그대로 쓰고, 다음에 열 때 다시 받는다. 아이콘·자료(json)는 못 받으면 옛 저장본을 옮겨 쓴다.
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FILES.map((f) => c.add(new Request(f, { cache: 'no-cache' })).catch(async (x) => { if (!/^(icons|manifest|http)|\.json$/.test(f)) throw x; await caches.match(f).then((r) => r && c.put(f, r)).catch(() => {}); })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('nqfut-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// 파일 주고받기 — 모든 앱 공통(고칠 때는 집 PC '클로드\도구\웹앱비밀번호\sw.src.js' 를 바꿔 한꺼번에 넣는다)
// 인터넷이 되면 새 파일, 늦거나(화면 3초·나머지 10초, 저장본으로 연 화면은 모두 3초) 끊기거나 오류 답이 오면 저장해 둔 파일을 준다.
// 새 판을 받다 끊겨도 옛 판과 섞지 않는다: 앱 파일(FILES, json 빼고)의 저장본은 설치할 때 받은 한 벌만 쓰고(shell),
// js·css 를 못 받거나 10초를 넘기면 서버의 판을 물어본다(sameRel). 같은 판이면 저장본을 주고, 새 판이거나 모르면 옛 파일을 끼워 넣지 않고
// 오류를 줘서(hurt) 화면이 스스로 다시 열릴 때 한 번 저장본으로 통째로 연다.
const fromSaved = new Set(), shell = new Set(FILES.filter((f) => !/\.json$/.test(f)).map((f) => new URL(f, self.registration.scope).href)); let hurt = 0, asked = 0, asking = null; // fromSaved: 저장본으로 연 화면 — 나머지 파일도 저장본으로 준다
self.addEventListener('fetch', (e) => {
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const sameRel = () => { if (!asking || Date.now() - asked > 15000) { asked = Date.now(); asking = fetch('sw.js?upd=' + asked, { cache: 'no-store' }).then((r) => r.ok ? r.text() : '').then((t) => t.includes("'" + CACHE + "'"), () => false); } return asking; };
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET') return;
  if (typeof LIB === 'string' && q.url === LIB) { e.respondWith(caches.match(LIB).then((r) => r || fetch(q))); return; }
  if (u.origin !== location.origin || u.searchParams.has('upd')) return; // 새 버전 확인은 늘 서버에서
  const page = q.mode === 'navigate', part = q.destination === 'script' || q.destination === 'style', at = u.origin + u.pathname, id = at.endsWith('/') && !shell.has(at) && shell.has(at + 'index.html') ? at + 'index.html' : at; // ?t= ?v= 가 달라도, age/ 와 age/index.html 도 한 벌만 저장
  if (page) asking = null; // 화면을 새로 열면 판을 다시 물어본다
  let keep = Promise.resolve();
  const net = fetch(q, { cache: 'no-cache' }).then((r) => {
    if (r.status === 200 && r.type === 'basic' && !shell.has(id)) { const copy = r.clone(); keep = caches.open(CACHE).then((c) => c.put(id, copy)).catch(() => {}); }
    return r;
  });
  e.waitUntil(net.then(() => keep, () => {}));
  e.respondWith((async () => {
    const old = await caches.open(CACHE).then((c) => c.match(id, { ignoreSearch: true, ignoreVary: true })).catch(() => null);
    if (page && old && Date.now() - hurt < 60000) { hurt = 0; if (e.resultingClientId) fromSaved.add(e.resultingClientId); return old; }
    if (!old) {
      try { const r = await net; if (part && !r.ok) hurt = Date.now(); return r; } catch (x) { if (part) hurt = Date.now(); return page && id !== self.registration.scope && await caches.match(self.registration.scope) ? Response.redirect(self.registration.scope) : Response.error(); }
    }
    if (!page && q.destination && fromSaved.has(e.clientId)) return old;
    const early = part && setTimeout(sameRel, 5000);
    const r = await Promise.race([net.catch(() => null), sleep(page || fromSaved.has(e.clientId) ? 3000 : 10000)]);
    clearTimeout(early);
    if (r && (r.ok || r.type === 'opaqueredirect')) return r;
    if (part && await Promise.race([sameRel(), sleep(3000)]) !== true) { hurt = Date.now(); return Response.error(); }
    if (page && e.resultingClientId) fromSaved.add(e.resultingClientId);
    return old;
  })());
});
