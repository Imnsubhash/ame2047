# DGCA question tools (moved from the passion2047 / fastlearn repo, Dec 2026)

`gen_dgca_m*.py` build the DGCA topic-wise question pages from `data/dgca_m*_questions.json`
and `data/dgca_m*_answers.txt`.

Careful: these scripts were written for passion2047.org. Running one **overwrites** the
matching `aircraft-dgca-m*.html` pages with the passion2047 layout and branding, and loses
later edits made directly to those pages on trulyame.tech (for example the Module 10 changes).
Use them as a source for the questions, or update them to the AME2047 layout before running.
