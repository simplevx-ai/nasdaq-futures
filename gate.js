/* 들어가기 전 비밀번호 화면 + 느린 인터넷 도우미 (모든 웹앱 공통)
 * - 번호 자체는 여기 적지 않고 계산값만 둔다. 맞으면 이 기기에 기억해 다시 묻지 않는다.
 * - 같은 주소(simplevx-ai.github.io)의 앱은 한 번 열면 모두 열린다.
 * - 연 뒤에는 화면 파일을 못 받았을 때 스스로 다시 불러오고, 답이 안 오는 요청을 끊어 준다(아래 helper).
 * - 고칠 때는 이 파일이 아니라 집 PC '클로드\도구\웹앱비밀번호'의 도구로 모든 앱을 한꺼번에 바꾼다. */
(function () {
  'use strict';
  var KEY = 'dandi-gate', WAIT = 'dandi-gate-wait';
  var SALT = 'c618a3fb74ada22f393d4cb43847e9be', HASH = 'f297e07c68551e90be128e3fa6d0d7e4e5aef446b5c82c5809c3fc3e4a9aa143', ROUNDS = 200000, LEN = 6;
  var me = document.currentScript;
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var set = function (k, v) { try { localStorage.setItem(k, v); return localStorage.getItem(k) === v; } catch (e) { return false; } };
  // 기억하기: 저장 공간이 꽉 차 있으면 쿠키에라도 남긴다
  var opened = function () { return get(KEY) === HASH || document.cookie.indexOf(KEY + '=' + HASH) >= 0; };
  var remember = function () { if (set(KEY, HASH)) return true; document.cookie = KEY + '=' + HASH + ';path=/;max-age=31536000;SameSite=Lax' + (location.protocol === 'https:' ? ';Secure' : ''); return opened(); };
  var tryN = function (v) { try { if (v == null) return +sessionStorage.getItem('dandi-try') || 0; v ? sessionStorage.setItem('dandi-try', v) : sessionStorage.removeItem('dandi-try'); return v; } catch (e) { return 9; } };

  // 집 PC에서 시험할 때(localhost)는 묻지 않는다
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || opened()) { window.DANDI_GATE = 1; helper(); return; }
  tryN(0);

  // 뒤에 오는 앱 화면과 코드를 글자로만 읽히게 해서 실행되지 않게 막는다
  document.write('<plaintext hidden>');

  // 카카오톡 안에서 열면 바깥 브라우저로 보내던 앱은 번호를 묻기 전에 먼저 보낸다
  if (me && me.hasAttribute('data-kakao') && /KAKAOTALK/i.test(navigator.userAgent)) {
    location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href);
  }

  if (!document.querySelector('meta[name=viewport]')) {
    var m = document.createElement('meta'); m.name = 'viewport'; m.content = 'width=device-width, initial-scale=1, viewport-fit=cover'; document.head.appendChild(m);
  }
  var css = document.createElement('style');
  css.textContent =
    'html,body{margin:0;height:100%;background:#0b1f4b}' +
    '#dg{box-sizing:border-box;min-height:100%;display:flex;align-items:center;justify-content:center;padding:24px 16px;font:16px/1.6 "Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif;color:#14213d}' +
    '#dg *{box-sizing:border-box}' +
    '#dg form{width:100%;max-width:340px;background:#fff;border-radius:16px;padding:28px 22px 22px}' +
    '#dg h1{margin:0 0 4px;font-size:21px;line-height:1.4;word-break:keep-all;overflow-wrap:anywhere}' +
    '#dg label{display:block;margin:0 0 18px;color:#4a5568;word-break:keep-all}' +
    '#dg input{display:block;width:100%;height:60px;padding:0 0 0 .4em;border:2px solid #b8c2d6;border-radius:12px;background:#fff;color:#14213d;font:700 28px/1 system-ui,sans-serif;letter-spacing:.4em;text-align:center}' +
    '#dg input:focus{outline:3px solid #2dd4bf;outline-offset:2px;border-color:#0b1f4b}' +
    '#dg button{display:block;width:100%;min-height:54px;margin-top:12px;border:0;border-radius:12px;background:#0b1f4b;color:#fff;font-family:inherit;font-size:18px;font-weight:700;line-height:1.2;cursor:pointer}' +
    '#dg button:focus-visible{outline:3px solid #2dd4bf;outline-offset:2px}' +
    '#dg button:disabled,#dg input:disabled{opacity:.55;cursor:default}' +
    '#dg .m{min-height:26px;margin:10px 0 0;color:#b3261e;font-weight:700;font-size:15px;word-break:keep-all}' +
    '#dg .n{margin:6px 0 0;color:#5b6675;font-size:14px;word-break:keep-all}';
  document.head.appendChild(css);

  var name = (document.title || '').split(/\s*[(|:]|\s+[-–—]\s+/)[0].trim() || '웹앱';
  var box = document.createElement('div'); box.id = 'dg';
  box.innerHTML = '<form novalidate><h1></h1><label for="dgp">비밀번호 ' + LEN + '자리를 넣어 주세요.</label>' +
    '<input id="dgp" type="password" inputmode="numeric" autocomplete="off" aria-describedby="dgm">' +
    '<button type="submit">열기</button><p class="m" id="dgm" role="alert"></p>' +
    '<p class="n">한 번 열면 이 기기에서는 다시 묻지 않습니다.</p></form>';
  box.querySelector('h1').textContent = name;
  document.body.appendChild(box);
  var form = box.querySelector('form'), inp = box.querySelector('input'), btn = box.querySelector('button'), msg = box.querySelector('.m');
  var bad = 0, busy = false;

  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function calc(pin) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits'])
      .then(function (k) { return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(SALT), iterations: ROUNDS }, k, 256); }).then(hex);
  }
  function lock(on) { busy = on; btn.disabled = on; inp.disabled = on; }
  // 5번 틀리면 30초 쉬기
  function rest() {
    var left = Math.ceil((Number(get(WAIT) || 0) - Date.now()) / 1000);
    if (left > 31) { set(WAIT, '0'); left = 0; }   // 폰 시계가 바뀌어도 계속 잠겨 있지 않게
    if (left > 0) { lock(true); msg.textContent = '여러 번 틀렸어요. ' + left + '초 뒤에 다시 넣어 주세요.'; setTimeout(rest, 1000); return true; }
    if (busy) { lock(false); msg.textContent = ''; bad = 0; inp.focus(); }
    return false;
  }
  function go() {
    if (busy) return;
    var pin = inp.value.replace(/\D/g, '');
    if (pin.length !== LEN) { msg.textContent = '숫자 ' + LEN + '자리를 모두 넣어 주세요.'; inp.focus(); return; }
    if (!window.crypto || !crypto.subtle) { msg.textContent = '주소가 https로 시작하는지 확인해 주세요.'; return; }
    lock(true); msg.textContent = '';
    calc(pin).then(function (h) {
      if (h === HASH) {
        if (remember()) { location.reload(); return; }
        lock(false); msg.textContent = '이 브라우저는 저장이 막혀 있어요. 비공개 창이 아닌 창에서 열어 주세요.'; return;
      }
      lock(false); inp.value = ''; bad++;
      if (bad >= 5) { set(WAIT, String(Date.now() + 30000)); if (rest()) return; }
      msg.textContent = '번호가 달라요. 다시 넣어 주세요.'; inp.focus();
    }).catch(function () { lock(false); msg.textContent = '확인하지 못했어요. 다시 눌러 주세요.'; });
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); go(); });
  inp.addEventListener('input', function () {
    var v = inp.value.replace(/\D/g, '').slice(0, LEN); if (v !== inp.value) inp.value = v;   // 띄어쓰기가 섞인 번호를 붙여넣어도 숫자만 남긴다
    if (v) msg.textContent = '';
    if (v.length === LEN) go();
  });
  // 다른 창에서 먼저 열었으면 이 창도 같이 연다
  window.addEventListener('storage', function (e) { if (e.key === KEY && e.newValue === HASH) location.reload(); });
  if (!rest()) inp.focus();

  // ── 느린 인터넷 도우미 ──
  function helper() {
    var tip = null, hurt = false, touched = false, ready = false;
    function note(text, button) {
      if (!tip) {
        tip = document.createElement('div'); tip.id = 'dandi-net'; tip.setAttribute('role', 'status');
        tip.style.cssText = 'position:fixed;left:12px;right:12px;top:calc(12px + env(safe-area-inset-top));margin:0 auto;max-width:420px;box-sizing:border-box;z-index:2147483647;padding:12px 14px;border-radius:12px;background:#0b1f4b;color:#fff;font:16px/1.5 "Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif;text-align:center;word-break:keep-all;box-shadow:0 4px 16px rgba(0,0,0,.35)';
        (document.body || document.documentElement).appendChild(tip);
      }
      tip.textContent = text;
      if (button) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = '다시 불러오기'; b.onclick = function () { location.reload(); };
        b.style.cssText = 'display:block;width:100%;min-height:48px;margin-top:10px;border:0;border-radius:10px;background:#2dd4bf;color:#0b1f4b;font:inherit;font-weight:700;cursor:pointer'; tip.appendChild(b);
      }
    }
    function clear() { if (tip && !hurt) { tip.remove(); tip = null; } }
    // 화면 파일을 못 받음: 아직 만지기 전이면 두 번까지 스스로 다시 불러오고, 그래도 안 되면 단추를 보여 준다
    function broken() {
      if (hurt) return; hurt = true;
      var n = tryN(), again = n < 2 && !touched && navigator.onLine !== false;
      if (again && tryN(n + 1) < 9) { note('인터넷이 약해서 다시 불러오고 있어요…'); setTimeout(function () { location.reload(); }, 1200 * (n + 1)); return; }
      tryN(0); note('인터넷이 약해서 화면 일부를 받지 못했어요.', true);
      window.addEventListener('online', function () { if (!touched) location.reload(); });
    }
    window.addEventListener('pointerdown', function () { touched = true; }, true);
    window.addEventListener('keydown', function () { touched = true; }, true);
    window.addEventListener('error', function (e) {
      var t = e.target, u = '';
      if (t && t.tagName === 'SCRIPT') u = t.src; else if (t && t.tagName === 'LINK' && /stylesheet/i.test(t.rel)) u = t.href;
      else if (!ready && e.message && /SyntaxError|Unexpected (token|end)/.test(e.message)) u = e.filename || '';   // 스크립트 대신 엉뚱한 글이 온 경우
      if (u && u.indexOf(location.origin + '/') === 0) broken();
    }, true);
    var slow = setTimeout(function () { if (!hurt) note('인터넷이 느려요. 불러오는 중이에요…'); }, 5000);
    document.addEventListener('DOMContentLoaded', function () { ready = true; clearTimeout(slow); clear(); });
    window.addEventListener('load', function () { setTimeout(function () { if (!hurt) tryN(0); }, 1500); });

    // 답이 영영 안 오는 요청은 20초에 끊고, 영어 오류 글은 우리말로 바꾼다(앱이 스스로 시간을 정한 요청과 보내기는 그대로 둔다)
    if (!window.fetch || !window.AbortController) return;
    var raw = window.fetch;
    window.fetch = function (input, init) {
      var o = init || {};
      if (o.signal || typeof input === 'object' && !(input instanceof URL) || String(o.method || 'GET').toUpperCase() !== 'GET') return raw.apply(window, arguments);
      var ac = new AbortController(), late = false, t = setTimeout(function () { late = true; ac.abort(); }, 20000);
      return raw.call(window, input, Object.assign({}, o, { signal: ac.signal })).then(function (r) {
        clearTimeout(t); t = setTimeout(function () { ac.abort(); }, 90000);   // 내려받다가 멈춘 것도 끊는다
        return r;
      }, function (e) { clearTimeout(t); throw late ? new TypeError('인터넷이 느려서 답을 받지 못했어요') : e && e.name === 'TypeError' ? new TypeError('인터넷 연결을 확인해 주세요') : e; });
    };
  }
})();
