/* AME2047 – upvote + Google login (vanilla JS) */
(function () {
  if (window.__p2047) return;
  window.__p2047 = true;

  var path = location.pathname.replace(/index\.html$/, '') || '/';
  var state = { user: null, count: 0, voted: false, clientId: null };
  // Pages like /my-activity set <meta name="p2047" content="account"> to show only the sign-in avatar.
  var accountPage = !!document.querySelector('meta[name="p2047"][content="account"]');
  var VIEW_GAP_MS = 30 * 60 * 1000;

  // Tell the page (e.g. a quiz) when someone signs in or out.
  function announce() {
    try { window.dispatchEvent(new CustomEvent('p2047:user', { detail: state.user })); } catch (e) {}
  }
  window.p2047 = {
    user: function () { return state.user; },
    ready: false,
    login: function (after) { openLogin(after || null); },
  };
  var btn, countEl, labelEl, box, avatarWrap, signinBtn, acct, actLink, headerEl;

  function api(url, opts) {
    opts = opts || {};
    opts.headers = Object.assign({ 'content-type': 'application/json' }, opts.headers || {});
    return fetch(url, opts).then(function (r) {
      return r.json().then(function (d) { return { status: r.status, data: d }; });
    });
  }

  function css() {
    var s = document.createElement('style');
    s.textContent =
      '#p2047-box{display:inline-flex;align-items:center;gap:10px;margin-left:12px;font-family:inherit}' +
      '#p2047-box.p2047-float{margin-left:0}' +
      // Account corner: My activity + Sign in / avatar, pinned to the top right on every page.
      '#p2047-acct{position:fixed;top:10px;right:12px;z-index:100001;display:flex;align-items:center;gap:8px;padding:4px;' +
      'border-radius:999px;background:rgba(9,24,38,.82);border:1px solid rgba(255,255,255,.12);box-shadow:0 4px 14px rgba(0,0,0,.25);' +
      '-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);font-family:inherit}' +
      '#p2047-act{display:inline-flex;align-items:center;padding:6px 12px;border-radius:999px;color:#e8f1f5;font-size:14px;text-decoration:none;' +
      'border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);white-space:nowrap}' +
      '#p2047-act:hover{background:rgba(255,255,255,.14)}' +
      // Pages that flip light designs to dark with an html filter: keep our own UI in its real colours.
      'html.fl-dark #p2047-acct,html.fl-dark #p2047-nudge,html.fl-dark #p2047-modal{filter:invert(1) hue-rotate(180deg)}' +
      'html.fl-dark #p2047-acct img{filter:none}' +
      '#p2047-ov.p2047-must{background:rgba(4,12,20,.78);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}' +
      '#p2047-modal h3{margin:0 0 8px;font-size:19px}' +
      '@media (max-width:520px){#p2047-btn span:first-of-type{display:none}#p2047-acct{top:8px;right:8px;gap:6px}#p2047-act,#p2047-in{padding:5px 10px;font-size:13px}#p2047-acct #p2047-btn{padding:5px 10px;font-size:13px}}' +
      '#p2047-btn{display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;' +
      'border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:#e8f1f5;font-size:14px;cursor:pointer}' +
      '#p2047-btn:hover{background:rgba(255,255,255,.14)}' +
      '#p2047-btn.voted{background:#17493a;border-color:#2f9e6f;color:#d7ffe9}' +
      '#p2047-av{width:28px;height:28px;border-radius:50%;cursor:pointer;border:1px solid rgba(255,255,255,.3);object-fit:cover}' +
      '#p2047-menu{position:absolute;right:0;top:34px;background:#0d2236;color:#e8f1f5;border:1px solid rgba(255,255,255,.2);' +
      'border-radius:8px;padding:8px 12px;font-size:13px;white-space:nowrap;display:none;z-index:99999}' +
      '#p2047-menu button,#p2047-menu a{background:none;border:0;color:#7fd0ff;cursor:pointer;font-size:13px;padding:0;text-decoration:none;display:block;margin-top:6px}' +
      '#p2047-ov{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100002;display:flex;align-items:center;justify-content:center}' +
      '#p2047-modal{background:#0d2236;color:#e8f1f5;padding:24px;border-radius:14px;max-width:340px;width:90%;text-align:center;' +
      'border:1px solid rgba(255,255,255,.2);font-family:inherit}' +
      '#p2047-modal p{margin:0 0 16px;font-size:15px;line-height:1.4}' +
      '#p2047-gbtn{display:flex;justify-content:center;min-height:44px}' +
      '#p2047-close{margin-top:14px;background:none;border:0;color:#9db4c4;cursor:pointer;font-size:13px}' +
      '#p2047-in{display:none;padding:6px 14px;border-radius:999px;border:1px solid #2f8fd0;background:#1a73c9;color:#fff;font-size:14px;cursor:pointer}' +
      '#p2047-in:hover{background:#1f82e0}' +
      '#p2047-in.p2047-pulse{animation:p2047pulse 1.6s ease-out 3}' +
      '@keyframes p2047pulse{0%{box-shadow:0 0 0 0 rgba(47,143,208,.75)}70%{box-shadow:0 0 0 12px rgba(47,143,208,0)}100%{box-shadow:0 0 0 0 rgba(47,143,208,0)}}' +
      '#p2047-nudge{position:fixed;right:16px;bottom:16px;z-index:99997;max-width:320px;display:flex;align-items:center;gap:10px;' +
      'background:#0d2236;color:#e8f1f5;border:1px solid rgba(127,208,255,.35);border-left:3px solid #2f8fd0;border-radius:12px;' +
      'padding:10px 10px 10px 14px;font-size:14px;line-height:1.35;font-family:inherit;box-shadow:0 8px 24px rgba(0,0,0,.35);' +
      'opacity:0;transform:translateY(12px);transition:opacity .35s ease,transform .35s ease}' +
      '#p2047-nudge.p2047-show{opacity:1;transform:none}' +
      '#p2047-nudge .p2047-go{flex:none;padding:6px 12px;border-radius:999px;border:0;background:#1a73c9;color:#fff;font-size:13px;cursor:pointer}' +
      '#p2047-nudge .p2047-x{flex:none;background:none;border:0;color:#9db4c4;font-size:18px;line-height:1;cursor:pointer;padding:2px 4px}' +
      '@media (max-width:520px){#p2047-nudge{left:12px;right:12px;bottom:12px;max-width:none}}' +
      '@media (prefers-reduced-motion:reduce){#p2047-in.p2047-pulse{animation:none;box-shadow:0 0 0 3px rgba(47,143,208,.6)}#p2047-nudge{transition:none}}';
    document.head.appendChild(s);
  }

  function build() {
    css();
    box = document.createElement('div');
    box.id = 'p2047-box';
    btn = document.createElement('button');
    btn.id = 'p2047-btn';
    btn.type = 'button';
    labelEl = document.createElement('span');
    countEl = document.createElement('span');
    btn.appendChild(document.createTextNode('\uD83D\uDC4D '));
    btn.appendChild(labelEl);
    btn.appendChild(countEl);
    btn.addEventListener('click', onVoteClick);
    if (accountPage) btn.style.display = 'none';
    box.appendChild(btn);

    acct = document.createElement('div');
    acct.id = 'p2047-acct';
    actLink = document.createElement('a');
    actLink.id = 'p2047-act';
    actLink.href = '/my-activity';
    actLink.textContent = 'My activity';
    acct.appendChild(actLink);

    signinBtn = document.createElement('button');
    signinBtn.id = 'p2047-in';
    signinBtn.type = 'button';
    signinBtn.textContent = 'Sign in';
    signinBtn.addEventListener('click', function () { hideNudge(); openLogin(null); });
    acct.appendChild(signinBtn);

    avatarWrap = document.createElement('div');
    avatarWrap.style.position = 'relative';
    avatarWrap.style.display = 'none';
    acct.appendChild(avatarWrap);
    document.body.appendChild(acct);

    // Upvote sits in the page header; pages without one get it inside the top-right corner.
    headerEl = document.querySelector('header, .site-header, #header');
    if (headerEl) headerEl.appendChild(box);
    else { box.classList.add('p2047-float'); acct.insertBefore(box, acct.firstChild); }
    window.addEventListener('resize', reserveHeaderRoom);
    render();
  }

  function render() {
    labelEl.textContent = (state.voted ? 'Upvoted' : 'Upvote') + ' ';
    countEl.textContent = String(state.count);
    btn.classList.toggle('voted', state.voted);

    avatarWrap.innerHTML = '';
    if (state.user) {
      avatarWrap.style.display = 'block';
      var img = document.createElement('img');
      img.id = 'p2047-av';
      img.alt = state.user.name;
      img.referrerPolicy = 'no-referrer';
      if (state.user.picture) img.src = state.user.picture;
      var menu = document.createElement('div');
      menu.id = 'p2047-menu';
      var who = document.createElement('div');
      who.textContent = state.user.name;
      who.style.marginBottom = '6px';
      var out = document.createElement('button');
      out.type = 'button';
      out.textContent = 'Sign out';
      out.addEventListener('click', signOut);
      menu.appendChild(who);
      menu.appendChild(out);
      img.addEventListener('click', function () {
        menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
      });
      avatarWrap.appendChild(img);
      avatarWrap.appendChild(menu);
    } else {
      avatarWrap.style.display = 'none';
    }
    // The Sign in button appears only once we know the visitor is signed out and login works.
    signinBtn.style.display = (!state.user && state.clientId && window.p2047.ready) ? 'inline-flex' : 'none';
    if (state.user) { stopNudges(); stopGate(); }
    reserveHeaderRoom();
    if (csec) renderCForm();
  }

  // Keep the header's own content clear of the pinned top-right corner.
  function reserveHeaderRoom() {
    if (!headerEl || !acct) return;
    var top = headerEl.getBoundingClientRect().top + window.scrollY;
    if (top > 60) return; // header is not at the top of the page
    headerEl.style.paddingRight = (acct.offsetWidth + 20) + 'px';
  }

  function loadCountsBase() {
    return api('/api/upvote?path=' + encodeURIComponent(path)).then(function (r) {
      if (r.status === 200) { state.count = r.data.count; state.voted = r.data.voted; render(); }
    });
  }

  function loadCounts() {
    return loadCountsBase().then(function () { loadComments(); });
  }

  function loadGsi() {
    return new Promise(function (resolve, reject) {
      if (window.google && google.accounts && google.accounts.id) return resolve();
      var s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  /* ---------- Gentle sign-in nudge for signed-out visitors ---------- */
  // A small toast slides in now and then and the header Sign in button pulses.
  // Never blocks the page, never shows to signed-in users, and backs off when dismissed.
  var NUDGE_FIRST_MS = 25 * 1000;      // first nudge after 25 s on a page
  var NUDGE_EVERY_MS = 4 * 60 * 1000;  // then every 4 minutes while the page is open
  var NUDGE_SHOW_MS = 10 * 1000;       // each nudge stays 10 s
  var NUDGE_SITE_GAP_MS = 3 * 60 * 1000;   // at most one nudge every 3 min across pages
  var NUDGE_SNOOZE_MS = 30 * 60 * 1000;    // closing it with x snoozes for 30 min
  var nudgeTimer = null, nudgeHideTimer = null, nudgeEl = null;

  function lsGet(k) { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } }
  function lsSet(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }

  function canNudge() {
    if (state.user || !state.clientId || accountPage) return false;
    if (document.getElementById('p2047-ov')) return false; // login dialog already open
    if (document.visibilityState === 'hidden') return false;
    var now = Date.now();
    if (now < lsGet('p2047nudgeSnooze')) return false;
    if (now - lsGet('p2047nudgeLast') < NUDGE_SITE_GAP_MS) return false;
    return true;
  }

  function hideNudge() {
    clearTimeout(nudgeHideTimer);
    if (!nudgeEl) return;
    var el = nudgeEl;
    nudgeEl = null;
    el.classList.remove('p2047-show');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 400);
  }

  function pulseSignin() {
    if (!signinBtn) return;
    signinBtn.classList.remove('p2047-pulse');
    void signinBtn.offsetWidth; // restart the animation
    signinBtn.classList.add('p2047-pulse');
    setTimeout(function () { signinBtn.classList.remove('p2047-pulse'); }, 5000);
  }

  function showNudge() {
    if (!canNudge() || nudgeEl) return;
    lsSet('p2047nudgeLast', Date.now());
    nudgeEl = document.createElement('div');
    nudgeEl.id = 'p2047-nudge';
    nudgeEl.setAttribute('role', 'status');
    var msg = document.createElement('span');
    msg.textContent = 'Sign in to save your progress, upvote and comment.';
    var go = document.createElement('button');
    go.type = 'button';
    go.className = 'p2047-go';
    go.textContent = 'Sign in';
    go.addEventListener('click', function () { hideNudge(); openLogin(null); });
    var x = document.createElement('button');
    x.type = 'button';
    x.className = 'p2047-x';
    x.setAttribute('aria-label', 'Dismiss');
    x.textContent = '\u00D7';
    x.addEventListener('click', function () { lsSet('p2047nudgeSnooze', Date.now() + NUDGE_SNOOZE_MS); hideNudge(); });
    nudgeEl.appendChild(msg);
    nudgeEl.appendChild(go);
    nudgeEl.appendChild(x);
    document.body.appendChild(nudgeEl);
    var el = nudgeEl;
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('p2047-show'); }); });
    pulseSignin();
    nudgeHideTimer = setTimeout(hideNudge, NUDGE_SHOW_MS);
  }

  function startNudges() {
    if (nudgeTimer || state.user || !state.clientId || accountPage) return;
    nudgeTimer = setTimeout(function tick() {
      showNudge();
      nudgeTimer = setTimeout(tick, NUDGE_EVERY_MS);
    }, NUDGE_FIRST_MS);
  }

  function stopNudges() {
    clearTimeout(nudgeTimer);
    nudgeTimer = null;
    hideNudge();
  }

  /* ---------- Mandatory sign-in after a few minutes ---------- */
  // Signed-out visitors can browse freely for GATE_AFTER_MS of active time (counted across
  // pages while a tab is visible). After that every page asks them to sign in with Google
  // before they can carry on. Search engine and ad crawlers are never gated.
  var GATE_AFTER_MS = 3 * 60 * 1000;
  var GATE_TICK_MS = 10 * 1000;
  var isBot = /bot|crawl|spider|slurp|mediapartners|adsbot|google-|lighthouse|facebookexternalhit|preview/i.test(navigator.userAgent || '');
  var gateTimer = null;

  function gateDue() { return lsGet('p2047active') >= GATE_AFTER_MS; }

  function startGate() {
    if (gateTimer || isBot || state.user || !state.clientId) return;
    if (gateDue()) return openLogin(null, true);
    gateTimer = setInterval(function () {
      if (state.user) return stopGate();
      if (document.visibilityState === 'hidden') return;
      lsSet('p2047active', lsGet('p2047active') + GATE_TICK_MS);
      if (gateDue()) { stopGate(); openLogin(null, true); }
    }, GATE_TICK_MS);
  }

  function stopGate() { clearInterval(gateTimer); gateTimer = null; }

  function openLogin(afterLogin, mandatory) {
    if (!state.clientId) return;
    hideNudge();
    var old = document.getElementById('p2047-ov');
    if (old) { if (!mandatory || old.classList.contains('p2047-must')) return; old.parentNode.removeChild(old); }
    var ov = document.createElement('div');
    ov.id = 'p2047-ov';
    var prevOverflow = document.documentElement.style.overflow;
    if (mandatory) {
      stopNudges();
      ov.className = 'p2047-must';
      ov.innerHTML =
        '<div id="p2047-modal" role="dialog" aria-modal="true"><h3>Sign in to keep learning</h3>' +
        '<p>Please sign in with Google to continue using AME2047. It is free, takes a few seconds, ' +
        'and saves your progress, upvotes and comments.</p><div id="p2047-gbtn"></div></div>';
      document.documentElement.style.overflow = 'hidden';
    } else {
      ov.innerHTML =
        '<div id="p2047-modal"><p>Sign in with Google to upvote, comment and keep a record of your progress on AME2047.</p>' +
        '<div id="p2047-gbtn"></div><button id="p2047-close" type="button">Not now</button></div>';
    }
    document.body.appendChild(ov);
    function close() {
      if (ov.parentNode) ov.parentNode.removeChild(ov);
      if (mandatory) document.documentElement.style.overflow = prevOverflow;
    }
    if (!mandatory) {
      ov.querySelector('#p2047-close').addEventListener('click', close);
      ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    }

    loadGsi().then(function () {
      google.accounts.id.initialize({
        client_id: state.clientId,
        callback: function (resp) {
          api('/api/login', { method: 'POST', body: JSON.stringify({ credential: resp.credential }) })
            .then(function (r) {
              if (r.status === 200) {
                state.user = r.data.user;
                close();
                recordView();
                announce();
                return loadCounts().then(function () { render(); if (afterLogin) afterLogin(); });
              }
              alert('Sign-in failed. Please try again.');
            });
        },
      });
      google.accounts.id.renderButton(ov.querySelector('#p2047-gbtn'), {
        theme: 'filled_blue', size: 'large', shape: 'pill', text: 'signin_with',
      });
    }).catch(function () { close(); });
  }

  function doVote() {
    api('/api/upvote', { method: 'POST', body: JSON.stringify({ path: path }) }).then(function (r) {
      if (r.status === 200) { state.count = r.data.count; state.voted = true; render(); }
      else if (r.status === 401) { state.user = null; render(); openLogin(doVote); }
    });
  }

  function onVoteClick() {
    if (state.voted) return;
    if (!state.user) return openLogin(doVote);
    // optimistic
    state.voted = true; state.count += 1; render();
    api('/api/upvote', { method: 'POST', body: JSON.stringify({ path: path }) }).then(function (r) {
      if (r.status === 200) { state.count = r.data.count; render(); }
      else { state.voted = false; state.count -= 1; render(); if (r.status === 401) { state.user = null; render(); openLogin(doVote); } }
    });
  }

  function signOut() {
    api('/api/logout', { method: 'POST', body: '{}' }).then(function () {
      state.user = null; state.voted = false; render(); announce(); loadCounts(); startNudges(); startGate();
    });
  }


  /* ---------- Comments ---------- */
  var csec = null, clist, cform, ctitle, cvisible = false, cdraft = '', cItems = [], cUserKey = null;

  function cstyle() {
    var s = document.createElement('style');
    s.textContent =
      '#p2047-comments{max-width:760px;margin:32px auto 90px;padding:0 16px;color:#e8f1f5;font-family:inherit}' +
      '#p2047-comments h3{font-size:20px;margin:0 0 14px;font-weight:600}' +
      '.p2047-ta{width:100%;box-sizing:border-box;min-height:84px;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.06);' +
      'border:1px solid rgba(255,255,255,.22);color:#e8f1f5;font:inherit;font-size:15px;resize:vertical}' +
      '.p2047-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0 18px;font-size:13px;color:#9db4c4}' +
      '.p2047-post{padding:8px 18px;border-radius:999px;border:0;background:#2f9e6f;color:#fff;font-size:14px;cursor:pointer}' +
      '.p2047-post:disabled{opacity:.5;cursor:default}' +
      '.p2047-signin{padding:9px 18px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.06);color:#e8f1f5;font-size:14px;cursor:pointer;margin-bottom:18px}' +
      '.p2047-c{display:flex;gap:10px;padding:12px 0;border-top:1px solid rgba(255,255,255,.1)}' +
      '.p2047-c img,.p2047-c .p2047-ph{width:34px;height:34px;border-radius:50%;flex:none;background:#25405a;object-fit:cover}' +
      '.p2047-cb{flex:1;min-width:0}' +
      '.p2047-cn{font-size:13px;color:#9db4c4}.p2047-cn b{color:#e8f1f5;margin-right:8px}' +
      '.p2047-ct{margin:4px 0 0;font-size:15px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}' +
      '.p2047-del{background:none;border:0;color:#ff8f8f;font-size:12px;cursor:pointer;margin-left:10px;padding:0}' +
      '.p2047-none{color:#9db4c4;font-size:14px;padding:8px 0}' +
      '.p2047-err{color:#ff9b9b}';
    document.head.appendChild(s);
  }

  function buildComments() {
    cstyle();
    csec = document.createElement('section');
    csec.id = 'p2047-comments';
    ctitle = document.createElement('h3');
    cform = document.createElement('div');
    clist = document.createElement('div');
    csec.appendChild(ctitle);
    csec.appendChild(cform);
    csec.appendChild(clist);
    var main = document.querySelector('main');
    var footer = document.querySelector('footer');
    if (main && main.parentNode) main.parentNode.insertBefore(csec, main.nextSibling);
    else if (footer && footer.parentNode) footer.parentNode.insertBefore(csec, footer);
    else document.body.appendChild(csec);
    updateTitle();
    renderCForm();
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { cvisible = true; io.disconnect(); loadComments(); }
      }, { rootMargin: '300px' });
      io.observe(csec);
    } else { cvisible = true; loadComments(); }
  }

  function updateTitle() { ctitle.textContent = 'Comments' + (cvisible ? ' (' + cItems.length + ')' : ''); }

  function loadComments() {
    if (!csec || !cvisible) return;
    api('/api/comments?path=' + encodeURIComponent(path)).then(function (r) {
      if (r.status === 200) { cItems = r.data.comments || []; renderCList(); }
    }).catch(function () {});
  }

  function fmtDate(ts) {
    try { return new Date(ts * 1000).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); }
    catch (e) { return ''; }
  }

  function renderCList() {
    updateTitle();
    clist.innerHTML = '';
    if (!cItems.length) {
      var n = document.createElement('div');
      n.className = 'p2047-none';
      n.textContent = 'No comments yet. Be the first to share your thoughts.';
      clist.appendChild(n);
      return;
    }
    cItems.forEach(function (c) {
      var row = document.createElement('div');
      row.className = 'p2047-c';
      var av;
      if (c.picture) { av = document.createElement('img'); av.src = c.picture; av.alt = ''; av.referrerPolicy = 'no-referrer'; }
      else { av = document.createElement('div'); av.className = 'p2047-ph'; }
      var bodyWrap = document.createElement('div');
      bodyWrap.className = 'p2047-cb';
      var meta = document.createElement('div');
      meta.className = 'p2047-cn';
      var nm = document.createElement('b');
      nm.textContent = c.name;
      meta.appendChild(nm);
      meta.appendChild(document.createTextNode(fmtDate(c.created_at)));
      if (c.canDelete) {
        var d = document.createElement('button');
        d.type = 'button';
        d.className = 'p2047-del';
        d.textContent = 'Delete';
        d.addEventListener('click', function () { delComment(c.id); });
        meta.appendChild(d);
      }
      var t = document.createElement('p');
      t.className = 'p2047-ct';
      t.textContent = c.body;
      bodyWrap.appendChild(meta);
      bodyWrap.appendChild(t);
      row.appendChild(av);
      row.appendChild(bodyWrap);
      clist.appendChild(row);
    });
  }

  function renderCForm() {
    var key = state.user ? 'in' : 'out';
    if (key === cUserKey) return;
    cUserKey = key;
    cform.innerHTML = '';
    if (!state.user) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'p2047-signin';
      b.textContent = 'Sign in with Google to comment';
      b.addEventListener('click', function () { openLogin(null); });
      cform.appendChild(b);
      return;
    }
    var ta = document.createElement('textarea');
    ta.className = 'p2047-ta';
    ta.maxLength = 1000;
    ta.placeholder = 'Share your thoughts...';
    ta.value = cdraft;
    var row = document.createElement('div');
    row.className = 'p2047-row';
    var info = document.createElement('span');
    info.textContent = ta.value.length + ' / 1000';
    var post = document.createElement('button');
    post.type = 'button';
    post.className = 'p2047-post';
    post.textContent = 'Post comment';
    ta.addEventListener('input', function () { cdraft = ta.value; info.textContent = ta.value.length + ' / 1000'; info.className = ''; });
    post.addEventListener('click', function () {
      var text = ta.value.trim();
      if (!text) return;
      post.disabled = true;
      api('/api/comments', { method: 'POST', body: JSON.stringify({ path: path, body: text }) }).then(function (r) {
        post.disabled = false;
        if (r.status === 200) {
          cItems.unshift(r.data.comment);
          cdraft = ''; ta.value = ''; info.textContent = '0 / 1000';
          renderCList();
        } else if (r.status === 401) {
          state.user = null; cUserKey = null; render(); openLogin(null);
        } else {
          var msgs = { 429: 'You are posting too fast. Please wait a few minutes.', 409: 'You already posted this comment.', 400: 'Comment not accepted (empty, too long, or too many links).' };
          info.textContent = msgs[r.status] || 'Could not post. Please try again.';
          info.className = 'p2047-err';
        }
      }).catch(function () { post.disabled = false; info.textContent = 'Could not post. Please try again.'; info.className = 'p2047-err'; });
    });
    row.appendChild(info);
    row.appendChild(post);
    cform.appendChild(ta);
    cform.appendChild(row);
  }

  function delComment(id) {
    if (!confirm('Delete this comment?')) return;
    api('/api/comments', { method: 'DELETE', body: JSON.stringify({ id: id }) }).then(function (r) {
      if (r.status === 200) {
        cItems = cItems.filter(function (c) { return c.id !== id; });
        renderCList();
      }
    }).catch(function () {});
  }

  // Ask to record this visit only if this tab has not recorded it in the last 30 minutes
  // (the server checks the same rule, so this just saves requests).
  function wantView() {
    try {
      var k = 'p2047v:' + path, last = +sessionStorage.getItem(k) || 0;
      if (Date.now() - last < VIEW_GAP_MS) return false;
      sessionStorage.setItem(k, String(Date.now()));
    } catch (e) {}
    return true;
  }

  // Record this page visit now (used right after signing in, when the first request ran signed out).
  function recordView() {
    if (accountPage) return;
    try { sessionStorage.setItem('p2047v:' + path, String(Date.now())); } catch (e) {}
    api('/api/me?path=' + encodeURIComponent(path) + '&view=1&t=' + encodeURIComponent((document.title || '').slice(0, 150))).catch(function () {});
  }

  function init() {
    build();
    if (!accountPage) buildComments();
    // One request gives the signed-in user, the Google client id and this page's upvotes,
    // and records the visit for signed-in users.
    var q = '/api/me?path=' + encodeURIComponent(path);
    if (!accountPage && wantView()) q += '&view=1&t=' + encodeURIComponent((document.title || '').slice(0, 150));
    api(q).then(function (r) {
      var d = r.data || {};
      state.user = d.user || null;
      // Signed out: nothing was recorded, so do not block recording this page once they sign in.
      if (!state.user) { try { sessionStorage.removeItem('p2047v:' + path); } catch (e) {} }
      state.clientId = d.clientId || null;
      state.count = d.count || 0;
      state.voted = !!d.voted;
      window.p2047.ready = true;
      render();
      announce();
      loadComments();
      startNudges();
      startGate();
    }).catch(function () {});
  }

  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  } catch (e) { /* fail silently */ }
})();
