// Every open page asks which AI engine is running. After an engine change the page refreshes
// itself, unless something was typed or the page holds a person's work: then it only says so.
(function () {
  var startId = window.ENGINE_ID, typed = false, shownFor = '';
  var REFRESHING = ['/', '/workflow', '/architecture', '/engine', '/studio', '/diagnostic'];
  var inStudio = /^\/(studio|diagnostic)/.test(location.pathname);

  document.addEventListener('input', function (e) {
    if (!(inStudio && e.target.tagName === 'SELECT') && e.target.type !== 'range') typed = true;
  }, true);
  document.addEventListener('drop', function () { typed = true; }, true);

  function notice(text, withButton) {
    var old = document.getElementById('engine-notice');
    if (old) old.remove();
    var box = document.createElement('div');
    box.id = 'engine-notice';
    box.setAttribute('role', 'status');
    box.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9000;display:flex;align-items:center;gap:14px;max-width:min(560px,92vw);' +
      'padding:12px 18px;border-radius:14px;border:1px solid rgba(0,240,255,.45);background:#0b1020;color:#fff;font:500 13px/1.5 Inter,system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.6)';
    var span = document.createElement('span');
    span.textContent = text;
    box.appendChild(span);
    var button = document.createElement('button');
    button.textContent = withButton ? 'Refresh' : 'OK';
    button.style.cssText = 'flex:none;padding:6px 14px;border-radius:999px;background:rgba(0,240,255,.18);color:#a5f3fc;font-weight:600;cursor:pointer';
    button.onclick = function () { if (withButton) location.reload(); else box.remove(); };
    box.appendChild(button);
    document.body.appendChild(box);
    if (!withButton) setTimeout(function () { box.remove(); }, 9000);
  }

  function describe(s) {
    return s.state === 'problem' ? 'The new engine files have a problem, so the built-in engine is running. See the AI Engine page.'
      : 'The AI engine changed. Now running: ' + s.name + '.';
  }

  function check() {
    if (document.visibilityState !== 'visible') return;
    fetch('/api/engine').then(function (r) { return r.ok ? r.json() : null; }).then(function (s) {
      if (!s) return;
      window.dispatchEvent(new CustomEvent('engine-status', { detail: s }));
      if (!startId) startId = s.id;
      if (s.state === 'checking') return; // wait until it is clear which engine will run
      if (s.id === startId) {
        if (shownFor) { shownFor = ''; var n = document.getElementById('engine-notice'); if (n) n.remove(); }
        return;
      }
      if (REFRESHING.indexOf(location.pathname) >= 0 && !typed) {
        sessionStorage.setItem('engine-changed', describe(s));
        location.reload();
      } else if (shownFor !== s.id) {
        shownFor = s.id;
        notice(describe(s) + ' New analyses use it; saved reports keep their results.', REFRESHING.indexOf(location.pathname) >= 0);
      }
    }).catch(function () {});
  }

  document.addEventListener('DOMContentLoaded', function () {
    var message = sessionStorage.getItem('engine-changed');
    if (message) { sessionStorage.removeItem('engine-changed'); notice(message, false); }
    check();
  });
  setInterval(check, 3000);
  document.addEventListener('visibilitychange', check);
})();
