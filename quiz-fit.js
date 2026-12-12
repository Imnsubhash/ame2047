// One question per screen for the DGCA topic quiz pages and ModuleMock.html.
// While a quiz is open, the page fills the screen exactly: the question, options,
// answer and explanation shrink to fit, and Previous / Next stay at the bottom,
// so there is never a need to scroll on phone or desktop.
(function () {
  var quiz = document.getElementById('quiz');
  if (!quiz) return;

  var css = [
    'html.qfit,body.qfit{height:100vh;height:100dvh;overflow:hidden}',
    'body.qfit #p2047-comments,body.qfit #p2047-acct{display:none!important}',
    'body.qfit .qcard .opt.qhide{display:none}',
    'body.qfit>header,body.qfit>footer{display:none}',
    'body.qfit main{height:100vh;height:100dvh;max-width:860px;padding:8px 12px;display:flex;flex-direction:column}',
    'body.qfit #quiz{flex:1;min-height:0;display:flex;flex-direction:column}',
    'body.qfit #quiz>.bar{margin-bottom:6px;flex-wrap:nowrap}',
    'body.qfit #quiz>.bar h2{font-size:.95rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    'body.qfit #quiz>.bar .btn{padding:6px 12px}',
    'body.qfit .progress{margin-bottom:6px;flex:none}',
    'body.qfit .jump{padding:6px 8px;margin-bottom:8px;flex:none}',
    'body.qfit .jump .palette{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:thin;padding:2px}',
    'body.qfit .jump .palette button{flex:none}',
    'body.qfit .jump .legend{display:none}',
    'body.qfit .qcard{flex:1;min-height:0;display:flex;flex-direction:column;padding:14px 16px;overflow:hidden;font-size:calc(1rem*var(--qf,1))}',
    'body.qfit .qcard .qhead{flex:none;margin-bottom:6px}',
    'body.qfit .qcard .qtext{font-size:1.08em;margin-bottom:12px}',
    'body.qfit .qcard .opt{padding:calc(12px*var(--qf,1)) 12px;margin-bottom:calc(10px*var(--qf,1));font-size:1em}',
    'body.qfit .qcard .feedback{font-size:.93em}',
    'body.qfit .qcard .feedback .ref{font-size:1em}',
    'body.qfit .qcard .nav{margin-top:auto;padding-top:10px;flex:none}',
    'body.qfit .qcard.qscroll{overflow-y:auto}',
    'body.qfit .qcard.qscroll .nav{position:sticky;bottom:0;background:inherit}',
    '@media(max-width:600px){body.qfit main{padding:6px 8px}body.qfit .qcard{padding:12px}body.qfit #quiz>.bar h2{font-size:.85rem}}'
  ].join('\n');
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var card = quiz.querySelector('.qcard');
  var busy = false;

  function fit() {
    if (!card || busy) return;
    busy = true;
    var f = 1, over = function () { return card.scrollHeight > card.clientHeight + 1; };
    card.classList.remove('qscroll');
    var opts = [].slice.call(card.querySelectorAll('.opt'));
    opts.forEach(function (o) { o.classList.remove('qhide'); });
    card.style.setProperty('--qf', f);
    // Shrink the text step by step until the whole card fits on the screen.
    function shrink(min) {
      while (over() && f > min) { f -= 0.04; card.style.setProperty('--qf', f.toFixed(2)); }
    }
    shrink(0.8);
    // Still too long after answering: hide the options that were neither right nor chosen.
    if (over() && opts.some(function (o) { return o.disabled; })) {
      opts.forEach(function (o) { if (!o.classList.contains('correct') && !o.classList.contains('wrong')) o.classList.add('qhide'); });
    }
    shrink(0.62);
    // A very long explanation on a very small screen: let only the card scroll, Next stays visible.
    if (card.scrollHeight > card.clientHeight + 1) card.classList.add('qscroll');
    card.scrollTop = 0;
    var cur = quiz.querySelector('.palette .cur');
    if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
    busy = false;
  }

  function sync() {
    var on = !quiz.classList.contains('hidden');
    document.body.classList.toggle('qfit', on);
    document.documentElement.classList.toggle('qfit', on);
    if (on) { window.scrollTo(0, 0); requestAnimationFrame(fit); }
  }

  new MutationObserver(sync).observe(quiz, { attributes: true, attributeFilter: ['class'] });
  if (card) new MutationObserver(function () { if (!busy) requestAnimationFrame(fit); })
    .observe(card, { childList: true, subtree: true, characterData: true });
  window.addEventListener('resize', function () { if (document.body.classList.contains('qfit')) fit(); });
  sync();
})();
