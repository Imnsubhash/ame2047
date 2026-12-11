# AME2047

Aircraft Maintenance Engineering (AME) study pages: DGCA module questions, module mock tests,
practical simulators (task cards) and Module 13 avionics pages.

Copied from the fastlearn repository (passion2047.org) on 10 December 2026. The originals stay in fastlearn.

Hosted with GitHub Pages. Home page: `index.html`.

## DGCA Question Keywords

`dgca-keywords.html` lists the modules. Each module page (for example `aircraft-dgca-m14-keywords.html`)
is generated from that module's topic pages:

    python3 tools/build_keywords.py 14          # rebuild the page
    python3 tools/build_keywords.py 14 --check  # print the groups only

The keyword groups, their order and any manual fixes are in `tools/keyword_groups_m14.py`.
To add a module, copy that file as `keyword_groups_m<N>.py`, edit it, run the script and turn its card on in `dgca-keywords.html`.
