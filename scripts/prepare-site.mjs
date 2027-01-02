// Stage only the live website files into dist/ (Netlify) or a temporary preview folder.
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const files = [
  'css/index.css',
  'css/desktop.css',
  'css/transitions.css',
  'css/emotes.css',
  'css/rydeksa.css',
  'css/contact.css',
  'js/index.js',
  'js/desktop.js',
  'js/playground.js',
  'js/vendor/codemirror.js',
  'js/emotes.js',
  'js/projects.js',
  'js/contact.js',
  'assets/fonts/LICENSE',
  'assets/fonts/inter-latin-wght-normal.woff2',
];

function include(folder, pattern) {
  for (const name of readdirSync(join(root, folder))) {
    if (pattern.test(name)) files.push(join(folder, name));
  }
}

include('assets/img/brand', /^(?:favicon\.png|profile\.webp|about\.webp|contact-qr\.png|og-preview\.png)$/);
include('assets/img/skills', /^(?:html|css|js|ils|ps)\.webp$|^final-cut-pro\.png$/);
include('assets/img/brochure', /^project-brochure-\d+\.jpg$/);
include('assets/img/home', /^\d+(-preview)?\.webp$/);
include('assets/img/emotes', /^\d+-\d+a?\.webp$/);
include('assets/img/toolkit', /\.(svg|jpg)$/);
include('assets/img/saint-martin', /^(?:horizon\.jpg|preview\.mp4)$/);
include('assets/img/youtube', /^(?:shafaex|specbuff|qP_HXfvKE8A|z6UdZNKzVfM|iPz-lw3oodY)\.jpg$/);
include('assets/img/veggievan', /^(?:(?:home|shop|basket|van)\.webp|mobile-(?:home|shop|basket)\.jpg)$/);
include('assets/img/rydeksa', /^(?:icon|map|pickup|vehicle|booking|guests|saved)\.webp$|^(?:app-store|dunes)\.svg$/);

const isNetlify = process.argv.includes('--netlify');
const output = isNetlify
  ? join(root, 'dist')
  : mkdtempSync(join(tmpdir(), 'shafaex-site-'));

if (isNetlify) {
  rmSync(output, { recursive: true, force: true });
  mkdirSync(output, { recursive: true });
}

// Generate a shareable document for each entry point, even for crawlers without JS.
const template = readFileSync(join(root, 'index.html'), 'utf8')
  .replace(/\b(src|href)="(?=(?:assets|css|js)\/)/g, '$1="/');
const pages = JSON.parse(template.match(/<script type="application\/json" id="page-meta">([\s\S]*?)<\/script>/)[1]);
const origin = new URL(template.match(/<link rel="canonical" href="([^"]+)"/)[1]).origin;
const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

for (const [route, meta] of Object.entries(pages)) {
  const home = route === 'home';
  const url = origin + (home ? '/' : '/' + route);
  const imageUrl = origin + '/assets/img/' + (meta.image || 'brand/og-preview.png');
  const imageAlt = meta.alt || 'Shafayat Uddin - Building and sharing the journey.';
  const fields = {
    description: meta.description, 'og:title': meta.title, 'og:description': meta.description,
    'og:url': url, 'og:image': imageUrl, 'og:image:secure_url': imageUrl, 'og:image:alt': imageAlt,
    'twitter:title': meta.title, 'twitter:description': meta.description,
    'twitter:image': imageUrl, 'twitter:image:alt': imageAlt
  };
  const html = template
    .replace(/<title>.*?<\/title>/, '<title>' + escape(meta.title) + '</title>')
    .replace(/(<link rel="canonical" href=")[^"]+/, '$1' + url)
    .replace(/(<meta (?:property|name)="([^"]+)" content=")[^"]*/g,
      (tag, prefix, field) => Object.hasOwn(fields, field) ? prefix + escape(fields[field]) : tag)
    .replace(/<section id="view-([a-z]+)"[^>]*>/g, (tag, page) =>
      tag.replace(' hidden', '').replace(/>$/, page === route ? '>' : ' hidden>'));
  writeFileSync(join(output, home ? 'index.html' : route + '.html'), html);
}

for (const file of files) {
  const destination = join(output, file);
  mkdirSync(dirname(destination), { recursive: true });
  const source = join(root, file);
  copyFileSync(source, destination);
}

// Keep the existing public URLs and legacy bookmarks.
writeFileSync(join(output, '_redirects'), [
  '/home / 301',
  '/connect /contact.html 200',
  '/storefront/* /projects 301',
  '/PROJECTS/storefront/* /projects 301',
  ...Object.keys(pages).filter(page => page !== 'home').map(page => '/' + page + ' /' + page + '.html 200'),
  '/favicon.png /assets/img/brand/favicon.png 301',
  ''
].join('\n'));

console.log(output);
