# Shafayat Uddin · Portfolio

[Live site](https://shafaex.netlify.app/) · [Projects](https://shafaex.netlify.app/projects)

Personal portfolio built with HTML, CSS and JavaScript. The homepage and Projects page share a single project list.

## Preview

Open `index.html` in a browser for a local preview. The site uses query parameters for local navigation. The [live site](https://shafaex.netlify.app/) supports direct page URLs, inline YouTube playback and Netlify Forms.

## Edit

- **Pages and navigation** — `index.html`, `index.css` and `index.js`.
- **Project previews** — `projects.js` handles the RydeKSA and VeggieVan tours and the shared SHafaex and SpecBuff player. RydeKSA styles live in `rydeksa.css`.
- **Emotes and contact** — Each has a matching JavaScript and CSS file.
- **Assets** — `IMG/web/` holds optimized images by project. Brochure images live in `IMG/Brochure/`. Shared fonts and transitions live in `assets/`.

In `index.html`, use `data-feature` to include a project on the homepage with a short description. Entries follow document order by default. Use `data-home-order` to place entries after the unnumbered projects, and `data-feature-title` to override a section heading. Add videos to the appropriate channel in `.playlist` with a YouTube video ID and a local thumbnail.

## Prepare the site

With Node.js installed, run the following from the repository root.

```sh
node scripts/prepare-site.mjs
```

The script prints the path to a temporary folder containing the public files and Netlify redirects. It does not publish anything. Use that folder for deployment. When adding assets, check that the script includes them.
