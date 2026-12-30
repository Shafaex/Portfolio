// Stage only the live website files into dist/ (Netlify) or a temporary preview folder.
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const files = [
  'index.html',
  'css/index.css',
  'css/transitions.css',
  'css/emotes.css',
  'css/rydeksa.css',
  'css/contact.css',
  'js/index.js',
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

include('assets/img/brand', /^(?:favicon\.png|profile\.webp|about\.webp|contact-qr\.png)$/);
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
}

for (const file of files) {
  const destination = join(output, file);
  mkdirSync(dirname(destination), { recursive: true });
  const source = join(root, file);
  if (file === 'index.html') {
    // Keep source paths relative for local previews, and root-relative for Netlify routes.
    const html = readFileSync(source, 'utf8');
    writeFileSync(destination, html.replace(/\b(src|href)="(?=(?:assets|css|js)\/)/g, '$1="/'));
  } else {
    copyFileSync(source, destination);
  }
}

// Route known SPA pages through index.html while leaving missing files as 404s.
writeFileSync(join(output, '_redirects'), [
  '/home / 301',
  '/connect /index.html 200',
  '/storefront/* /projects 301',
  '/PROJECTS/storefront/* /projects 301',
  ...['about', 'timeline', 'projects', 'contact', 'emotes', 'brochure'].map(page => '/' + page + ' /index.html 200'),
  '/favicon.png /assets/img/brand/favicon.png 301',
  ''
].join('\n'));

console.log(output);
