# Leyao (Laura) Wang — personal website

The homepage (`_pages/about.md`) and `/publications/` (`_pages/publications.md`) use the `glass` layout,
a Jekyll adaptation of the design of [w-r-s.github.io](https://github.com/w-r-s/w-r-s.github.io) by Rongsheng Wang.
That repository has no license file; its README invites reuse ("If you like it, feel free to steal this template").
Its HTML, CSS and JavaScript were adapted with credit (see the page footer and the headers of `assets/glass/*`);
none of the template author's content, images or analytics were kept. The Outfit font in `assets/glass/fonts/`
is licensed under the SIL Open Font License 1.1 (`assets/glass/fonts/Outfit-OFL.txt`).

## Editing content (no HTML needed)

- **Publications**: `_data/publications.yml`. One entry per paper: `id`, `short`, `title`, `authors`
  (wrap your name as `**Leyao Wang**` to bold it; `*` and `^` marks stay as typed), `venue`
  (empty shows "Preprint"), `paper_url`, `image` (file in `images/publications/`), `areas`
  (keys from `research_areas.yml`), and `selected: true` to show it on the homepage.
- **Research areas**: `_data/research_areas.yml`. Each area's `papers` list sets the homepage order;
  `thumb: true` shows a thumbnail chip and `core: true` bolds it in the "All N papers" list.
- **News**: `_data/news.yml`, newest first. `date: MM/YYYY` and a Markdown `body`.
  The six newest show on the homepage; "All news" opens the full list.
- **Service**: `_data/service.yml`, one entry per role with an ordered `venues` list (shown comma-separated).
- **Teaching**: `_data/teaching.yml`, the role label plus `groups`, each a `university` with its `courses` (`code`, `title`).
- **Awards**: `_data/awards.yml`, newest first: `date: MM/YYYY`, `title`, optional Markdown `details`.
- **Homepage publications**: papers with `selected: true` are listed first; the rest open with
  "Show all publications (N)". N and the area counts come from `publications.yml` automatically.
- **Navigation**: `_data/navigation.yml`. The CV link appears only when `show_cv: true` in `_config.yml`.

## Google Scholar citations badge

- The count lives in `_data/gs_data_shieldsio.json` (shields.io endpoint format) and is also served
  at `/assets/gs_data_shieldsio.json`. The badge is hidden if the value is missing or not a whole number.
- `.github/workflows/update-citations.yml` runs `scripts/update_scholar_citations.py` daily (07:23 UTC)
  and on demand (Actions → "Update Google Scholar citations" → Run workflow). It commits only when the
  count changes; if Scholar cannot be read, the last good count is kept and the run shows a warning.
- Scholar often blocks GitHub's servers. For reliable updates add a free [SerpApi](https://serpapi.com/)
  key as the repository secret `SERPAPI_KEY`. To change profiles, edit `SCHOLAR_ID` in the script.
- Scheduled workflows run only from the default branch (`master`), so updates start after this is merged.

The original Academic Pages documentation follows.

# Academic Pages
**Academic Pages is a Github Pages template for academic websites.**

![Academic Pages template example](images/homepage.png "Academic Pages template example")

# Getting Started

1. Register a GitHub account if you don't have one and confirm your e-mail (required!)
1. Click the "Use this template" button in the top right.
1. On the "New repository" page, enter your repository name as "[your GitHub username].github.io", which will also be your website's URL.
1. Set site-wide configuration and add your content.
1. Upload any files (like PDFs, .zip files, etc.) to the `files/` directory. They will appear at https://[your GitHub username].github.io/files/example.pdf.
1. Check status by going to the repository settings, in the "GitHub pages" section
1. (Optional) Use the Jupyter notebooks or python scripts in the `markdown_generator` folder to generate markdown files for publications and talks from a TSV file.

See more info at https://academicpages.github.io/

## Running locally

When you are initially working your website, it is very useful to be able to preview the changes locally before pushing them to GitHub. To work locally you will need to:

1. Clone the repository and made updates as detailed above.
1. Make sure you have ruby-dev, bundler, and nodejs installed
    
    On most Linux distribution and [Windows Subsystem Linux](https://learn.microsoft.com/en-us/windows/wsl/about) the command is:
    ```bash
    sudo apt install ruby-dev ruby-bundler nodejs
    ```
    On MacOS the commands are:
    ```bash
    brew install ruby
    brew install node
    gem install bundler
    ```
1. Run `bundle install` to install ruby dependencies. If you get errors, delete Gemfile.lock and try again.
1. Run `jekyll serve -l -H localhost` to generate the HTML and serve it from `localhost:4000` the local server will automatically rebuild and refresh the pages on change.

If you are running on Linux it may be necessary to install some additional dependencies prior to being able to run locally: `sudo apt install build-essential gcc make`

## Using Docker

Working from a different OS, or just want to avoid installing dependencies? You can use the provided `Dockerfile` to build a container that will run the site for you if you have [Docker](https://www.docker.com/) installed.

Start by build the container:

```bash
docker build -t jekyll-site .
```

Next, run the container:
```bash
docker run -p 4000:4000 --rm -v $(pwd):/usr/src/app jekyll-site
```

# Maintenance

Bug reports and feature requests to the template should be [submitted via GitHub](https://github.com/academicpages/academicpages.github.io/issues/new/choose). For questions concerning how to style the template, please feel free to start a [new discussion on GitHub](https://github.com/academicpages/academicpages.github.io/discussions).

This repository was forked (then detached) by [Stuart Geiger](https://github.com/staeiou) from the [Minimal Mistakes Jekyll Theme](https://mmistakes.github.io/minimal-mistakes/), which is © 2016 Michael Rose and released under the MIT License (see LICENSE.md). It is currently being maintained by [Robert Zupko](https://github.com/rjzupkoii) and additional maintainers would be welcomed.

## Bugfixes and enhancements

If you have bugfixes and enhancements that you would like to submit as a pull request, you will need to [fork](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/fork-a-repo) this repository as opposed to using it as a template. This will also allow you to [synchronize your copy](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/syncing-a-fork) of template to your fork as well.

Unfortunately, one logistical issue with a template theme like Academic Pages that makes it a little tricky to get bug fixes and updates to the core theme. If you use this template and customize it, you will probably get merge conflicts if you attempt to synchronize. If you want to save your various .yml configuration files and markdown files, you can delete the repository and fork it again. Or you can manually patch.

---
<div align="center">
    
![pages-build-deployment](https://github.com/academicpages/academicpages.github.io/actions/workflows/pages/pages-build-deployment/badge.svg)
[![GitHub contributors](https://img.shields.io/github/contributors/academicpages/academicpages.github.io.svg)](https://github.com/academicpages/academicpages.github.io/graphs/contributors)
[![GitHub release](https://img.shields.io/github/v/release/academicpages/academicpages.github.io)](https://github.com/academicpages/academicpages.github.io/releases/latest)
[![GitHub license](https://img.shields.io/github/license/academicpages/academicpages.github.io?color=blue)](https://github.com/academicpages/academicpages.github.io/blob/master/LICENSE)

[![GitHub stars](https://img.shields.io/github/stars/academicpages/academicpages.github.io)](https://github.com/academicpages/academicpages.github.io)
[![GitHub forks](https://img.shields.io/github/forks/academicpages/academicpages.github.io)](https://github.com/academicpages/academicpages.github.io/fork)
</div>
