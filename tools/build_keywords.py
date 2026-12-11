#!/usr/bin/env python3
"""Build a DGCA "Question Keywords" page for one module.

The questions are read from the module's existing topic pages (their
`const DATA = [...]` block), sorted into keyword groups from
tools/keyword_groups_m<N>.py, and written as a static HTML page where every
question is one line with its answer in bold.

    python3 tools/build_keywords.py 14          # writes aircraft-dgca-m14-keywords.html
    python3 tools/build_keywords.py 14 --check  # only prints the groups
"""
import html
import importlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))

# Answers that only make sense next to the options ("All", "Both a and b" ...).
VAGUE = re.compile(
    r"^(all|both|none|neither|a and b|a or b|a,? b|1, 2|it includes all|as in|all of the above|all above|all the above)\b",
    re.I,
)


def load_questions(sources):
    out = []
    for name in sources:
        text = (ROOT / name).read_text(encoding="utf-8")
        start = text.index("const DATA = ") + len("const DATA = ")
        data, _ = json.JSONDecoder().raw_decode(text[start:])
        for topic in data:
            for q in topic["qs"]:
                out.append({**q, "topic": topic["name"], "page": name})
    return out


def override_for(q, overrides):
    text = q["q"].strip().lower()
    for key, gid in overrides.items():
        # Short keys must match the whole question; long ones may match a part.
        if text == key or (len(key) >= 25 and key in text):
            return gid
    return None


def classify(questions, groups, overrides):
    # A group may have a 4th item "qa": its regex is then tested on
    # "question => answer" from the first pass (for keywords like time limits).
    groups = [(g[0], g[1], g[2], g[3] if len(g) > 3 else "") for g in groups]
    buckets = {gid: [] for gid, _, _, _ in groups}
    for q in questions:
        gid = override_for(q, overrides)
        if not gid:
            answer = q["o"][q["a"]]
            tries = [
                q["q"],
                q["q"] + " " + answer,
                q["q"] + " " + " ".join(q["o"]) + " " + q.get("e", ""),
            ]
            qa = q["q"] + " => " + answer
            for n, text in enumerate(tries):
                gid = next(
                    (g for g, _, rx, scope in groups[:-1]
                     if re.search(rx, qa if (scope == "qa" and n == 0) else text, re.I)),
                    None,
                )
                if gid:
                    break
            gid = gid or groups[-1][0]
        buckets[gid].append(q)
    return buckets


def tidy_question(text):
    text = text.strip()
    text = re.sub(r"\s*_{2,}\s*", " ____ ", text)
    return text


def render_item(q):
    e = html.escape
    answer = q["o"][q["a"]]
    vague = bool(VAGUE.match(answer.strip()))
    parts = [
        '<li class="kw-item">',
        f'<p class="kw-line"><span class="kw-q">{e(tidy_question(q["q"]))}</span>'
        f' <span class="kw-arrow" aria-hidden="true">→</span> <b class="kw-a">{e(answer)}</b></p>',
    ]
    if vague:
        letters = "abcdefgh"
        opts = []
        for i, o in enumerate(q["o"]):
            cls = ' class="right"' if i == q["a"] else ""
            opts.append(f"<li{cls}><span>{letters[i]})</span> {e(o)}</li>")
        parts.append(f'<ul class="kw-opts">{"".join(opts)}</ul>')
    if q.get("e"):
        cls = "kw-why" + (" always" if vague else "")
        parts.append(f'<p class="{cls}">{e(q["e"])}</p>')
    parts.append("</li>")
    return "".join(parts)


def build(module_no, check=False):
    cfg = importlib.import_module(f"keyword_groups_m{module_no}")
    mod = cfg.MODULE
    groups = cfg.GROUPS
    overrides = getattr(cfg, "OVERRIDES", {})
    questions = load_questions(mod["sources"])
    buckets = classify(questions, groups, overrides)
    titles = {g[0]: g[1] for g in groups}
    order = list(getattr(cfg, "DISPLAY_ORDER", [g[0] for g in groups]))
    order += [gid for gid in titles if gid not in order]
    live = [(gid, titles[gid]) for gid in order if buckets[gid]]

    if check:
        for gid, title in live:
            print(f"\n## {title} ({len(buckets[gid])})")
            for q in buckets[gid]:
                print("   ", q["q"][:80], "=>", q["o"][q["a"]][:40])
        print(f"\n{len(questions)} questions, {len(live)} keywords")
        return

    e = html.escape
    total = len(questions)
    chips = "\n".join(
        f'      <a class="chip" href="#kw-{gid}">{e(title)} <small>{len(buckets[gid])}</small></a>'
        for gid, title in live
    )
    sections = []
    for n, (gid, title) in enumerate(live, 1):
        items = "\n".join(render_item(q) for q in buckets[gid])
        sections.append(
            f'  <article class="card kw-group" id="kw-{gid}">\n'
            f'    <div class="card-head"><h2><span class="kw-no">{n:02d}</span> {e(title)}</h2>'
            f'<span class="count">{len(buckets[gid])} questions · <a class="kw-top" href="#kw-tools">keywords ↑</a></span></div>\n'
            f'    <ol class="kw-list">\n{items}\n    </ol>\n  </article>'
        )

    page = TEMPLATE
    for key, value in {
        "{{NO}}": mod["no"],
        "{{NAME}}": e(mod["name"]),
        "{{TOTAL}}": str(total),
        "{{KW}}": str(len(live)),
        "{{CHIPS}}": chips,
        "{{SECTIONS}}": "\n".join(sections),
        "{{QPAGE}}": mod["questions_page"],
        "{{HINT}}": e(mod.get("search_hint", "")),
    }.items():
        page = page.replace(key, value)
    (ROOT / mod["out"]).write_text(page, encoding="utf-8")
    print(f"wrote {mod['out']}: {total} questions in {len(live)} keywords")


TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>DGCA Question Keywords: Module {{NO}} {{NAME}} | AME2047</title>
<meta name="description" content="All {{TOTAL}} old DGCA AME Module {{NO}} questions grouped by keyword, one line each with the answer in bold, for quick revision.">
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700;900&family=Rajdhani:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  :root {
    color-scheme:dark;
    --navy:#071b29; --navy-light:#102f52;
    --accent:#4da6ff; --accent-gold:#f0b429; --accent-saffron:#ff9933; --accent-green:#138808;
    --white:#ffffff; --text:#e8eef5; --text-muted:#8ba8c4; --panel:rgba(255,255,255,.035);
  }
  *, *::before, *::after { box-sizing:border-box; margin:0; padding:0; }
  html { scroll-behavior:smooth; scroll-padding-top:120px; }
  body { font-family:'Rajdhani',Arial,sans-serif; background:var(--navy); color:var(--text); overflow-x:hidden; padding-top:46px; padding-bottom:54px; }
  :focus-visible { outline:2px solid var(--accent-gold); outline-offset:3px; border-radius:4px; }

  .topbar { position:fixed; top:0; left:0; right:0; z-index:9999; background:linear-gradient(90deg,#0c2f45,#071428); border-bottom:1px solid #1c3d5a; padding:12px 24px; display:flex; align-items:center; justify-content:space-between; }
  .logo { font-family:'Cinzel',serif; font-weight:900; font-size:19px; letter-spacing:2px; background:linear-gradient(90deg,var(--accent-saffron),var(--white),var(--accent-green)); -webkit-background-clip:text; background-clip:text; color:transparent; text-decoration:none; }
  .topbar-icons { display:flex; align-items:center; gap:14px; color:#1c3d5a; }

  .crumbs { max-width:980px; margin:0 auto; padding:22px 24px 0; font-size:13px; letter-spacing:.5px; color:var(--text-muted); }
  .crumbs a { color:var(--text-muted); text-decoration:none; }
  .crumbs a:hover { color:var(--accent); }
  .crumbs .sep { margin:0 8px; opacity:.5; }
  .crumbs .here { color:var(--accent-gold); font-weight:600; }

  .hero { max-width:980px; margin:0 auto; padding:30px 24px 0; text-align:center; }
  .num { font-family:'Cinzel',serif; font-size:13px; letter-spacing:3px; color:var(--accent); margin-bottom:8px; }
  .hero h1 { font-family:'Cinzel',serif; font-weight:900; color:var(--white); font-size:clamp(26px,4.6vw,40px); line-height:1.15; letter-spacing:1px; text-wrap:balance; }
  .hero .lede { margin:14px auto 0; max-width:680px; font-size:16.5px; color:var(--text-muted); }
  .tricolour { width:120px; height:3px; margin:20px auto 0; border-radius:2px; background:linear-gradient(90deg,var(--accent-saffron) 33%,var(--white) 33% 66%,var(--accent-green) 66%); }

  .wrap { max-width:980px; margin:30px auto 0; padding:0 24px; display:flex; flex-direction:column; gap:20px; }
  .card { background:var(--panel); border:1px solid rgba(77,166,255,.18); border-radius:18px; padding:24px 26px 22px; position:relative; overflow:hidden; }
  .card::before { content:""; position:absolute; left:0; top:0; bottom:0; width:4px; background:linear-gradient(180deg,var(--accent-saffron),var(--white),var(--accent-green)); }
  .card-head { margin-bottom:14px; display:flex; align-items:baseline; justify-content:space-between; gap:12px; flex-wrap:wrap; }
  .card-head h2 { font-family:'Cinzel',serif; font-size:18px; letter-spacing:.5px; color:var(--white); font-weight:700; }
  .kw-no { color:var(--accent); font-size:14px; margin-right:6px; }
  .kw-top { color:var(--accent); text-decoration:none; font-weight:600; margin-left:4px; }
  .kw-top:hover { text-decoration:underline; }
  .count { font-size:13.5px; color:var(--accent-gold); font-weight:600; letter-spacing:.5px; }

  .tools { background:#0a2233; border-color:rgba(77,166,255,.3); padding:16px 20px; }
  .tools::before { display:none; }
  .tool-row { display:flex; gap:10px; flex-wrap:wrap; align-items:center; }
  .search { flex:1; min-width:200px; padding:11px 14px; border-radius:12px; border:1px solid rgba(77,166,255,.3); background:rgba(0,0,0,.25); color:var(--text); font:inherit; font-size:16px; }
  .toggle { display:inline-flex; align-items:center; gap:8px; font-size:15px; color:var(--text-muted); cursor:pointer; user-select:none; }
  .toggle input { accent-color:var(--accent-gold); width:18px; height:18px; }
  .chips-wrap { margin-top:12px; }
  .chips-wrap summary { cursor:pointer; color:var(--accent); font-weight:600; font-size:15px; }
  .chips { display:flex; flex-wrap:wrap; gap:8px; margin-top:10px; max-height:38vh; overflow:auto; }
  .chip { font-size:14px; font-weight:600; padding:5px 11px; border-radius:999px; border:1px solid rgba(77,166,255,.3); background:rgba(77,166,255,.08); color:var(--text); text-decoration:none; }
  .chip:hover { border-color:var(--accent-gold); }
  .chip small { color:var(--accent-gold); margin-left:3px; }
  .chip[hidden] { display:none; }
  .status { margin-top:8px; font-size:14px; color:var(--text-muted); min-height:1em; }

  .kw-list { list-style:none; counter-reset:kw; display:flex; flex-direction:column; }
  .kw-item { counter-increment:kw; position:relative; padding:9px 0 9px 38px; border-top:1px solid rgba(255,255,255,.06); }
  .kw-item:first-child { border-top:none; }
  .kw-item::before { content:counter(kw); position:absolute; left:0; top:10px; width:28px; text-align:right; color:var(--text-muted); font-size:14px; font-weight:600; }
  .kw-item[hidden], .kw-group[hidden] { display:none; }
  .kw-line { font-size:17.5px; line-height:1.45; color:var(--text); }
  .kw-arrow { color:var(--accent); margin:0 2px; }
  .kw-a { color:var(--accent-gold); font-weight:700; }
  .kw-opts { list-style:none; margin:4px 0 0; display:flex; flex-wrap:wrap; gap:2px 18px; font-size:15px; color:var(--text-muted); }
  .kw-opts span { color:var(--accent); font-weight:700; }
  .kw-opts .right { color:var(--accent-gold); font-weight:700; }
  .kw-why { display:none; margin-top:3px; font-size:15px; color:#a9c1d8; line-height:1.45; }
  .kw-why.always, body.why .kw-why { display:block; }
  mark { background:rgba(240,180,41,.35); color:inherit; border-radius:3px; }

  .note { font-size:15px; color:var(--text-muted); line-height:1.5; }
  .note a { color:var(--accent); }

  .passion-footer { position:fixed; bottom:0; left:0; right:0; background:var(--navy-light); padding:12px 16px; text-align:center; font-size:12.5px; color:#d3deea; border-top:1px solid rgba(255,255,255,.08); z-index:9998; }
  .passion-footer a { color:#6dc5ff; text-decoration:none; }
  .passion-footer .sep { color:rgba(255,255,255,.25); }

  @media (prefers-reduced-motion:reduce) { html { scroll-behavior:auto; } }
  @media (max-width:600px) {
    .topbar { padding:10px 14px; }
    .wrap { padding:0 12px; }
    .card { padding:18px 16px; }
    .kw-line { font-size:16.5px; }
    .kw-item { padding-left:32px; }
  }
  @media print {
    .topbar, .passion-footer, .tools, .crumbs { display:none !important; }
    body { background:#fff; color:#000; padding:0; }
    .card { border:1px solid #ccc; break-inside:auto; }
    .card-head h2, .kw-line { color:#000; }
    .kw-a { color:#000; }
  }
</style>
</head>
<body>

<script src="shared-header.js" data-variant="minimal"></script>
<nav class="crumbs" aria-label="Breadcrumb">
  <a href="index.html">Home</a><span class="sep">›</span>
  <a href="dgca-keywords.html">DGCA Question Keywords</a><span class="sep">›</span>
  <span class="here">Module {{NO}}</span>
</nav>
<section class="hero">
  <div class="num">Module {{NO}} · {{NAME}}</div>
  <h1>DGCA Question Keywords</h1>
  <p class="lede">All {{TOTAL}} old DGCA Module {{NO}} questions, grouped into {{KW}} keywords. Each line is the question with its answer in bold, so you can revise a whole keyword in one go.</p>
  <div class="tricolour"></div>
</section>
<main class="wrap">
  <div class="card tools" id="kw-tools">
    <div class="tool-row">
      <input class="search" id="kw-search" type="search" placeholder="Search a word, e.g. {{HINT}}" aria-label="Search questions and answers">
      <label class="toggle"><input type="checkbox" id="kw-why"> Show explanations</label>
    </div>
    <details class="chips-wrap" open>
      <summary>Jump to a keyword ({{KW}})</summary>
      <nav class="chips" aria-label="Keywords">
{{CHIPS}}
      </nav>
    </details>
    <p class="status" id="kw-status" role="status"></p>
  </div>
{{SECTIONS}}
  <article class="card">
    <p class="note">These are the same questions as the <a href="{{QPAGE}}">Module {{NO}} practice quizzes</a>, sorted by keyword. Where the answer is "All" or "Both", the options are shown under the question with the correct one highlighted.</p>
  </article>
</main>

<footer class="passion-footer">
  <span>© 2026 <a href="index.html">AME2047</a></span>
  <span class="sep">|</span>
  <a href="dgca-keywords.html">Question Keywords</a>
  <span class="sep">|</span>
  <a href="index.html">Home</a>
</footer>

<script>
(function () {
  var input = document.getElementById('kw-search');
  var status = document.getElementById('kw-status');
  var why = document.getElementById('kw-why');
  var groups = Array.prototype.slice.call(document.querySelectorAll('.kw-group'));
  var items = Array.prototype.slice.call(document.querySelectorAll('.kw-item'));
  items.forEach(function (li) { li.dataset.text = li.textContent.toLowerCase(); });
  var lines = items.map(function (li) { return li.querySelector('.kw-line'); });
  var originals = lines.map(function (p) { return p.innerHTML; });

  try { if (localStorage.getItem('kwWhy') === '1') { why.checked = true; document.body.classList.add('why'); } } catch (e) {}
  why.addEventListener('change', function () {
    document.body.classList.toggle('why', why.checked);
    try { localStorage.setItem('kwWhy', why.checked ? '1' : '0'); } catch (e) {}
  });

  function esc(s) { return s.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&'); }
  function highlight(p, i, re) {
    p.innerHTML = originals[i];
    if (!re) return;
    var walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (n) {
      if (!re.test(n.nodeValue)) return;
      var span = document.createElement('span');
      span.innerHTML = n.nodeValue.replace(/[&<>]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c]; })
        .replace(re, '<mark>$&</mark>');
      n.parentNode.replaceChild(span, n);
    });
  }

  var timer;
  input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(run, 120); });
  function run() {
    var q = input.value.trim().toLowerCase();
    var re = q ? new RegExp(esc(q), 'gi') : null;
    var shown = 0;
    items.forEach(function (li, i) {
      var hit = !q || li.dataset.text.indexOf(q) !== -1;
      li.hidden = !hit;
      if (hit) shown++;
      highlight(lines[i], i, hit ? re : null);
    });
    groups.forEach(function (g) {
      var any = g.querySelector('.kw-item:not([hidden])');
      g.hidden = !any;
      var chip = document.querySelector('.chip[href="#' + g.id + '"]');
      if (chip) chip.hidden = !any;
    });
    status.textContent = q ? (shown ? shown + ' matching questions' : 'No question matches "' + input.value.trim() + '"') : '';
  }
})();
</script>
<script src="/p2047.js" defer></script>
</body>
</html>
"""

if __name__ == "__main__":
    args = sys.argv[1:]
    if not args:
        sys.exit(__doc__)
    build(args[0], check="--check" in args)
