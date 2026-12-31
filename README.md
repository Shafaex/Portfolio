# Shafayat Uddin

## Version 2.1

- Load page images on demand and keep still frames visible while video previews start.
- Restore the previous scroll position on return from project details.
- Improve mobile photo captions, contact form focus and navigation spacing.
- Generate a separate title, description and share URL for each page.

Personal portfolio built with plain HTML, CSS and JavaScript.

Live site: [shafaex.netlify.app](https://shafaex.netlify.app/)

## Structure

```
.
├── index.html          # All routes and shared SVG icons
├── css/
│   ├── index.css       # Layout, theme tokens, About, Timeline, Projects and Brochure
│   ├── transitions.css # View transitions
│   ├── rydeksa.css     # RydeKSA interactive phone preview
│   ├── emotes.css      # Twitch emotes showcase and detail gallery
│   └── contact.css     # Contact Mail composer and business card
├── js/
│   ├── index.js        # Router, theme toggle, homepage gallery, Essentials and Brochure
│   ├── projects.js     # RydeKSA tour, VeggieVan preview, Twitch chat and YouTube player
│   ├── emotes.js       # Emote pack picker, stage preview and lightbox
│   └── contact.js      # Netlify form submission, card flip, vCard and Dhaka clock
├── assets/
│   ├── fonts/          # Self-hosted Inter variable font
│   └── img/            # Optimized WebP, JPG, PNG, SVG and video assets by section
├── scripts/
│   └── prepare-site.mjs # Builds page HTML, public assets and Netlify redirects
└── netlify.toml
```

## Local preview

Run any static server from the repository root, or stage a production build into `dist/` and serve that:

```sh
node scripts/prepare-site.mjs --netlify
```

## Deployment

Pushing to `main` triggers Netlify to run `node scripts/prepare-site.mjs --netlify` and publish `dist/`.
