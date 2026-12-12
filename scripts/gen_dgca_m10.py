#!/usr/bin/env python3
"""Build the "DGCA Questions Topic-wise" pages for AME Module 10.

Reads scripts/data/dgca_m10_questions.json (old DGCA Module 10 questions,
already sorted into the 9 Module 10 sub-topics, then by topic, de-duplicated) and
writes one hub page plus one page per sub-module at the site root:

    aircraft-dgca-m10-questions.html
    aircraft-dgca-m10-NN-<title>.html

Run: python3 scripts/gen_dgca_m10.py
"""
import html
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "scripts", "data", "dgca_m10_questions.json")
HUB = "aircraft-dgca-m10-questions.html"
MODULE_URL = "aircraft-maintenance-module.html?m=10"

HEAD = """<!DOCTYPE html>
<html lang="en">
<head>
<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-N3Z5Q6LD"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){{dataLayer.push(arguments);}}
  gtag('js', new Date());
</script>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{title}</title>
<meta name="description" content="{desc}">
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700;900&family=Rajdhani:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  :root {{
    --navy:#071b29; --navy-mid:#0b2a3e; --navy-light:#102f52;
    --accent:#4da6ff; --accent-gold:#f0b429; --accent-saffron:#ff9933; --accent-green:#138808;
    --white:#ffffff; --text:#e8eef5; --text-muted:#8ba8c4; --panel:rgba(255,255,255,.035);
  }}
  *, *::before, *::after {{ box-sizing:border-box; margin:0; padding:0; }}
  body {{ font-family:'Rajdhani',sans-serif; background:var(--navy); color:var(--text); overflow-x:hidden; padding-top:46px; padding-bottom:54px; }}
  a {{ color:inherit; }}
  :focus-visible {{ outline:2px solid var(--accent-gold); outline-offset:3px; border-radius:4px; }}

  .topbar {{ position:fixed; top:0; left:0; right:0; z-index:9999; background:linear-gradient(90deg,#0c2f45,#071428); border-bottom:1px solid #1c3d5a; padding:12px 24px; display:flex; align-items:center; justify-content:space-between; }}
  .logo {{ font-family:'Cinzel',serif; font-weight:900; font-size:19px; letter-spacing:2px; background:linear-gradient(90deg,var(--accent-saffron),var(--white),var(--accent-green)); -webkit-background-clip:text; background-clip:text; color:transparent; text-decoration:none; }}
  .topbar-icons {{ display:flex; align-items:center; gap:14px; color:#1c3d5a; }}

  .crumbs {{ max-width:980px; margin:0 auto; padding:22px 24px 0; font-size:13px; letter-spacing:.5px; color:var(--text-muted); }}
  .crumbs a {{ color:var(--text-muted); text-decoration:none; }}
  .crumbs a:hover {{ color:var(--accent); }}
  .crumbs .sep {{ margin:0 8px; opacity:.5; }}
  .crumbs .here {{ color:var(--accent-gold); font-weight:600; }}

  .hero {{ max-width:980px; margin:0 auto; padding:34px 24px 0; text-align:center; }}
  .num {{ font-family:'Cinzel',serif; font-size:13px; letter-spacing:3px; color:var(--accent); margin-bottom:8px; }}
  .eyebrow {{ font-size:12px; letter-spacing:3px; text-transform:uppercase; color:var(--text-muted); }}
  .hero h1 {{ font-family:'Cinzel',serif; font-weight:900; color:var(--white); font-size:clamp(26px,4.6vw,42px); line-height:1.15; letter-spacing:1px; margin-top:6px; text-wrap:balance; }}
  .hero .lede {{ margin:14px auto 0; max-width:680px; font-size:16px; color:var(--text-muted); }}
  .tricolour {{ width:120px; height:3px; margin:20px auto 0; border-radius:2px; background:linear-gradient(90deg,var(--accent-saffron) 33%,var(--white) 33% 66%,var(--accent-green) 66%); }}

  .wrap {{ max-width:980px; margin:36px auto 0; padding:0 24px; display:flex; flex-direction:column; gap:22px; }}
  .card {{ background:var(--panel); border:1px solid rgba(77,166,255,.18); border-radius:18px; padding:28px 28px 24px; position:relative; overflow:hidden; }}
  .card::before {{ content:""; position:absolute; left:0; top:0; bottom:0; width:4px; background:linear-gradient(180deg,var(--accent-saffron),var(--white),var(--accent-green)); }}
  .card-head {{ margin-bottom:16px; display:flex; align-items:baseline; justify-content:space-between; gap:12px; flex-wrap:wrap; }}
  .card-head h2 {{ font-family:'Cinzel',serif; font-size:14px; letter-spacing:3px; text-transform:uppercase; color:var(--text-muted); font-weight:700; }}
  .count {{ font-size:13px; color:var(--accent-gold); font-weight:600; letter-spacing:.5px; }}

  .sub-list {{ display:grid; grid-template-columns:repeat(auto-fill,minmax(280px,1fr)); gap:12px; list-style:none; }}
  .sub-link {{ display:flex; flex-direction:column; gap:6px; height:100%; text-decoration:none; padding:16px 18px; border-radius:14px; background:rgba(77,166,255,.08); border:1px solid rgba(77,166,255,.24); transition:transform .2s ease, border-color .2s ease; }}
  .sub-link:hover {{ transform:translateY(-2px); border-color:var(--accent-gold); }}
  .sub-no {{ font-family:'Cinzel',serif; font-size:11px; letter-spacing:2px; color:var(--accent); }}
  .sub-name {{ font-size:19px; font-weight:700; color:var(--text); line-height:1.2; }}
  .sub-meta {{ font-size:13px; color:var(--text-muted); }}

  .tools {{ display:flex; flex-direction:column; gap:12px; }}
  .search {{ width:100%; padding:12px 14px; border-radius:12px; border:1px solid rgba(77,166,255,.3); background:rgba(0,0,0,.25); color:var(--text); font:inherit; font-size:16px; }}
  .chips {{ display:flex; flex-wrap:wrap; gap:8px; }}
  .chip {{ font:inherit; font-size:13.5px; font-weight:600; padding:5px 11px; border-radius:999px; border:1px solid rgba(77,166,255,.3); background:rgba(77,166,255,.08); color:var(--text); cursor:pointer; }}
  .chip[aria-pressed="true"] {{ background:var(--accent-gold); color:#1a1200; border-color:var(--accent-gold); }}
  .chip small {{ opacity:.7; margin-left:3px; }}
  .toc {{ display:flex; flex-wrap:wrap; gap:8px 16px; font-size:15px; }}
  .toc a {{ color:var(--accent); text-decoration:none; }}
  .toc a:hover {{ text-decoration:underline; }}
  .status {{ font-size:13.5px; color:var(--text-muted); }}

  .topic h2 {{ font-family:'Cinzel',serif; font-size:18px; color:var(--white); letter-spacing:1px; text-transform:none; }}
  .qs {{ list-style:none; display:flex; flex-direction:column; gap:12px; counter-reset:q; }}
  .q {{ padding:14px 16px; border-radius:12px; background:rgba(0,0,0,.18); border:1px solid rgba(255,255,255,.06); }}
  .q[hidden] {{ display:none; }}
  .q-text {{ font-size:17px; font-weight:600; color:var(--white); line-height:1.35; }}
  .q-text .qn {{ color:var(--accent-gold); margin-right:6px; }}
  .opts {{ list-style:none; margin:8px 0 0; display:grid; gap:4px; }}
  .opts li {{ font-size:16px; color:var(--text); padding-left:28px; position:relative; }}
  .opts li span {{ position:absolute; left:0; width:22px; color:var(--accent); font-weight:700; }}
  .meta {{ margin-top:8px; display:flex; flex-wrap:wrap; gap:6px; align-items:center; font-size:12.5px; color:var(--text-muted); }}
  .tag {{ padding:2px 8px; border-radius:999px; background:rgba(240,180,41,.12); color:var(--accent-gold); }}
  .fig {{ padding:2px 8px; border-radius:999px; background:rgba(255,153,51,.14); color:var(--accent-saffron); }}
  .src {{ margin-left:auto; }}

  .pager {{ display:flex; justify-content:space-between; gap:12px; flex-wrap:wrap; }}
  .pager a {{ text-decoration:none; color:var(--accent); font-weight:600; font-size:16px; }}
  .pager a:hover {{ color:var(--accent-gold); }}
  .note {{ font-size:14.5px; color:var(--text-muted); line-height:1.5; }}

  .passion-footer {{ position:fixed; bottom:0; left:0; right:0; background:var(--navy-light); padding:12px 16px; text-align:center; font-size:12.5px; color:#d3deea; border-top:1px solid rgba(255,255,255,.08); z-index:9998; }}
  .passion-footer a {{ color:#6dc5ff; text-decoration:none; }}
  .passion-footer .sep {{ color:rgba(255,255,255,.25); }}

  @media (max-width:600px) {{ .topbar {{ padding:10px 14px; }} .card {{ padding:20px 18px; }} .src {{ margin-left:0; }} }}
</style>
    <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8475586232518629"
      crossorigin="anonymous"></script>
</head>
<body>

<script src="/shared-header.js" data-variant="minimal"></script>
"""

FOOT = """
<footer class="passion-footer">
  <span>© 2026 <a href="https://passion2047.org" target="_blank">Passion2047</a></span>
  <span class="sep">|</span>
  <a href="{module}">Back to Module 10</a>
  <span class="sep">|</span>
  <a href="sitemap.html">Site Map</a>
</footer>
{script}
<script src="/p2047.js" defer></script>
</body>
</html>
"""

FILTER_JS = """<script>
(function () {
  var input = document.getElementById('q-search');
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip'));
  var items = Array.prototype.slice.call(document.querySelectorAll('.q'));
  var topics = Array.prototype.slice.call(document.querySelectorAll('.topic'));
  var status = document.getElementById('q-status');
  var active = '';
  function apply() {
    var words = input.value.toLowerCase().split(/\\s+/).filter(Boolean);
    var shown = 0;
    items.forEach(function (li) {
      var text = li.textContent.toLowerCase();
      var kws = (li.getAttribute('data-kw') || '').split('|');
      var ok = words.every(function (w) { return text.indexOf(w) !== -1; }) &&
               (!active || kws.indexOf(active) !== -1);
      li.hidden = !ok;
      if (ok) shown++;
    });
    topics.forEach(function (t) {
      t.hidden = !t.querySelector('.q:not([hidden])');
    });
    status.textContent = (words.length || active) ?
      shown + ' of ' + items.length + ' questions match' : items.length + ' questions';
  }
  input.addEventListener('input', apply);
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      var kw = c.getAttribute('data-kw');
      active = active === kw ? '' : kw;
      chips.forEach(function (o) { o.setAttribute('aria-pressed', String(o.getAttribute('data-kw') === active)); });
      apply();
    });
  });
  apply();
})();
</script>"""

SOURCE_SHORT = {}
SUB_IDS = ["10.%d" % i for i in range(1, 10)]


def esc(s):
    return html.escape(s, quote=True)


def crumbs(*parts):
    links = [
        '<a href="https://passion2047.org">Home</a>',
        '<a href="https://passion2047.org/civil-aviation">Civil Aviation</a>',
        '<a href="aircraft-maintenance-engineering.html">Aircraft Maintenance Engineering</a>',
        f'<a href="{MODULE_URL}">Module 10</a>',
    ]
    for label, href in parts[:-1]:
        links.append(f'<a href="{href}">{esc(label)}</a>')
    links.append(f'<span class="here">{esc(parts[-1][0])}</span>')
    return ('<nav class="crumbs" aria-label="Breadcrumb">\n  '
            + '<span class="sep">›</span>\n  '.join(links) + '\n</nav>\n')


def hero(num, title, lede):
    return (f'<section class="hero">\n  <div class="num">{esc(num)}</div>\n'
            '  <div class="eyebrow">DGCA AME Module 10 · Aviation Legislation</div>\n'
            f'  <h1>{esc(title)}</h1>\n  <p class="lede">{lede}</p>\n'
            '  <div class="tricolour"></div>\n</section>\n')


def refs_label(refs):
    out = []
    for r in refs:
        src, n = r.rsplit(" ", 1)
        out.append(f"{SOURCE_SHORT.get(src, src)} Q{n}")
    return ", ".join(out)


def kw_key(k):
    return re.sub(r"\s+", " ", k.lower()).strip()


def load_answers():
    """id|A-D or X|level|explanation. X = left out (needs a missing diagram, or no correct option)."""
    out = {}
    path = os.path.join(ROOT, "scripts", "data", "dgca_m10_answers.txt")
    with open(path, encoding="utf-8") as f:
        for line in f:
            parts = line.rstrip("\n").split("|", 3)
            if len(parts) == 4:
                out[parts[0]] = parts[1:]
    return out


def sub_chapters(sub, answers):
    """Topics become quiz chapters in the ModuleMock format. None if not all answered yet."""
    chapters = []
    for t in sub["topics"]:
        qs = []
        for q in t["questions"]:
            if q["id"] not in answers:
                return None
            a, lvl, e = answers[q["id"]]
            if a == "X":
                continue
            qs.append({"q": q["q"], "o": q["o"], "a": "ABCDE".index(a), "l": lvl, "e": e})
        if qs:
            chapters.append({"id": sub["id"] + "-" + str(len(chapters) + 1), "name": t["name"],
                             "car": "CAR 66-" + sub["id"], "qs": qs})
    return chapters


def sub_page(template, sub, chapters):
    """Build a sub-module page from ModuleMock.html, swapping in this sub-module's questions."""
    n = SUB_IDS.index(sub["id"]) + 1
    total = sum(len(c["qs"]) for c in chapters)
    page = template
    data = json.dumps(chapters, ensure_ascii=False).replace("</", "<\\/")
    page = re.sub(r"const DATA = \[.*?\];\n", lambda m: "const DATA = " + data + ";\n", page, count=1, flags=re.S)
    title = f"DGCA Questions {sub['id']}: {sub['title']}"
    page = re.sub(r"<title>.*?</title>", lambda m: f"<title>{esc(title)} | Passion2047</title>", page, count=1)
    page = re.sub(r"<header>.*?</header>", lambda m: (
        f"<header>\n  <h1>{esc(title)}</h1>\n"
        f"  <p>DGCA AME Module 10 · old exam questions, topic-wise, with answers and explanations · "
        f'<a href="{HUB}" style="color:#fff">All sub-modules</a> · '
        f'<a href="{MODULE_URL}" style="color:#fff">Module 10</a></p>\n</header>'), page, count=1, flags=re.S)
    page = re.sub(r'<div class="intro">.*?</div>', lambda m: (
        f'<div class="intro">Choose a topic to begin. {total} old DGCA questions on {esc(sub["title"])}, '
        'with repeated questions shown once. Once you choose an option, the correct answer is shown at once '
        'with its explanation.</div>'), page, count=1, flags=re.S)
    page = page.replace('const QUIZ = "module-mock-m3";', f'const QUIZ = "dgca-m10-{n:02d}";')
    page = re.sub(r'const QUIZ_TITLE = ".*?";', lambda m: f'const QUIZ_TITLE = {json.dumps(title)};', page, count=1)
    page = page.replace('"mt_m3_best_"', f'"dgca_m10_{n:02d}_best_"')
    page = page.replace('const L = "ABCD";', 'const L = "ABCDE";')
    page = page.replace("`Chapter ${i+1}: ${DATA[i].name}`", "`Topic ${i+1}: ${DATA[i].name}`")
    page = page.replace("`Chapter ${ch+1}: ${DATA[ch].name}`", "`Topic ${ch+1}: ${DATA[ch].name}`")
    page = page.replace("← Chapters", "← Topics").replace("Retry chapter", "Retry topic").replace("Choose another chapter", "Choose another topic")
    return page


def hub_page(data, ready):
    subs = data["submodules"]
    total = sum(s["count"] for s in subs)
    items = []
    for s in subs:
        topics = ", ".join(t["name"] for t in s["topics"])
        if s["id"] not in ready:
            items.append(
                f'      <li><span class="sub-link" style="opacity:.55">'
                f'<span class="sub-no">SUB-MODULE {esc(s["id"])} · COMING SOON</span>'
                f'<span class="sub-name">{esc(s["title"])}</span>'
                f'<span class="sub-meta">{s["count"]} questions · answers being added</span></span></li>')
            continue
        items.append(
            f'      <li><a class="sub-link" href="{s["slug"]}.html">'
            f'<span class="sub-no">SUB-MODULE {esc(s["id"])}</span>'
            f'<span class="sub-name">{esc(s["title"])}</span>'
            f'<span class="sub-meta">{s["count"]} questions · {esc(topics)}</span></a></li>')
    sources = "".join(f"<li>{esc(v)}</li>" for v in data["sources"].values())
    body = (
        crumbs(("DGCA Questions Topic-wise", ""))
        + hero("Module 10", "DGCA Questions Topic-wise",
               f'{total} old DGCA AME Module 10 questions, sorted into the 9 Module 10 sub-topics, '
               'then by topic and keyword.')
        + '<main class="wrap">\n'
        '  <article class="card">\n'
        f'    <div class="card-head"><h2>Choose a sub-module</h2><span class="count">{total} questions</span></div>\n'
        '    <ul class="sub-list">\n' + "\n".join(items) + '\n    </ul>\n  </article>\n'
        '  <article class="card">\n'
        '    <div class="card-head"><h2>About these questions</h2></div>\n'
        '    <p class="note">Collected from these question papers, with repeated questions shown once:</p>\n'
        f'    <ul class="note" style="margin:8px 0 0 20px">{sources}</ul>\n'
        '    <p class="note" style="margin-top:10px">Each sub-module opens as a practice quiz: pick an answer to see the correct one and an explanation. '
        'Questions on old rules that no longer apply (such as the old CAR Series L licensing categories), and questions with no correct option, are left out. Answers follow the current Indian CARs.</p>\n'
        '  </article>\n'
        '</main>\n')
    page = HEAD.format(title="DGCA Questions Topic-wise: Module 10 Aviation Legislation | Passion2047",
                       desc="Old DGCA AME Module 10 questions sorted into the 9 Module 10 sub-topics, topic-wise and keyword-wise.")
    return page + body + FOOT.format(module=MODULE_URL, script="")


def main():
    with open(DATA, encoding="utf-8") as f:
        data = json.load(f)
    with open(os.path.join(ROOT, "ModuleMock.html"), encoding="utf-8") as f:
        template = f.read()
    answers = load_answers()
    ready = set()
    written = []
    for s in data["submodules"]:
        chapters = sub_chapters(s, answers)
        path = os.path.join(ROOT, s["slug"] + ".html")
        if not chapters:
            if os.path.exists(path):
                os.remove(path)
            continue
        ready.add(s["id"])
        with open(path, "w", encoding="utf-8") as f:
            f.write(sub_page(template, s, chapters))
        written.append(s["slug"] + ".html")
    with open(os.path.join(ROOT, HUB), "w", encoding="utf-8") as f:
        f.write(hub_page(data, ready))
    written.append(HUB)
    print("\n".join(written))


if __name__ == "__main__":
    main()
