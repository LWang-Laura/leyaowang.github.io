# Redesign preservation checklist

Baseline: `master` at `3dc5ff1` (also the starting commit of `redesign/modern-editorial`).

- [x] Homepage biography retains its visible text, educational and lab affiliations, advisor and collaborator names, honors, and links.
- [x] Research introduction and all three direction headings and explanations retain their original wording.
- [x] All 24 dated news announcements and their links are present; six appear initially and 18 remain in the native expandable list.
- [x] All 14 publications are grouped by the three research areas (four training, six personalization, five evaluation), in source order within each section; PASB appears under two areas.
- [x] Every publication retains its title, full author string and order, contribution marks, paper URL, venue text, and category; Google Scholar and the contribution notes remain.
- [x] The existing portrait (`images/laura2.png`) and CV PDF (`assets/Resume_Leyao.pdf`) are unchanged.
- [x] Main routes `/`, `/publications/`, and `/cv/`, plus `/about/`, `/about.html`, and `/resume` redirects, are retained. _(Note: `/cv/` and all CV links are now gated by `show_cv` in `_config.yml`; while it is `false`, `/cv/` and `/resume` redirect to `/` and no CV entry points are shown. `_pages/cv.html` and `assets/Resume_Leyao.pdf` are kept unchanged.)_
- [x] Scholar, GitHub, LinkedIn, email, CV, internal navigation, CSS, image, and PDF URLs resolve under `/leyaowang.github.io`.
- [x] Existing SEO and canonical tags remain in the editorial layout.
- [x] Legacy collection examples are not used for the redesigned bibliography.

Source text flagged for editorial review, preserved verbatim: “Surveyy” in the EACL publication title; “Signifiant Contribution” in the publication note; and “AAA2025 (Oral)” in the MindVote news item versus “AAAI 2026 (Oral)” in the publication entry.
