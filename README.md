# ArgPortfolio

Personal Digital Portfolio

## Stylesheets

```text
css/
  theme.css        Design tokens (:root variables). Every page loads this first.
  base.css         Reset plus the elements shared by every page
  nav.css          Navigation bars and dropdowns
  gallery.css      Project preview grid, modal, and image lightbox
  interests.css    Interest card grid on the home page
  pages/
    landing.css    Core theme (navy/gold): home, projects index, research, contact
    404.css        Not-found page
    research.css   Research page (loads after landing.css)
    contact.css    Contact page (loads after landing.css)
```

Each project category keeps its own theme at `projects/<name>/css/theme.css`.

Pages link their stylesheets in this order, so that later files override
earlier ones:

1. `css/theme.css` — the default palette
2. `css/base.css` — shared page furniture
3. `css/nav.css` — navigation
4. any components the page uses (`gallery.css`, `interests.css`)
5. the page or category theme, which overrides only the tokens it needs

Colours are set through variables rather than by repeating rules. To restyle a
page, override variables such as `--nav-bg`, `--heading-color`, or
`--preview-box-mask` in its theme file; do not copy rules out of `base.css`.

## Pre Deployment Checklist

### Logging the galleries

- run `npm run generate:galleries` to generate the galleries.json file from the content folder. This is necessary for the gallery pages to function correctly.
