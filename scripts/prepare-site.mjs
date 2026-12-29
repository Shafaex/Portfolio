// Stage only the files used by the website. Never copy the entire IMG or PROJECTS tree.
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const files = [
  'index.html', 'index.css', 'index.js', 'emotes.css', 'emotes.js', 'contact.css', 'contact.js',
  'rydeksa.css', 'projects.js',
  'assets/transitions.css', 'assets/fonts/LICENSE', 'assets/fonts/inter-latin-wght-normal.woff2',
  'IMG/favicon.png', 'IMG/web/profile.webp', 'IMG/web/about.webp', 'IMG/web/contact-qr.png',
  'IMG/web/ils.webp', 'IMG/web/ps.webp', 'IMG/web/final-cut-pro.png',
  'IMG/web/html.webp', 'IMG/web/css.webp', 'IMG/web/js.webp',
];

function include(folder, pattern) {
  for (const name of readdirSync(join(root, folder))) {
    if (pattern.test(name)) files.push(join(folder, name));
  }
}
include('IMG/Brochure', /^project-brochure-\d+\.jpg$/);
include('IMG/web/home', /^\d+(-preview)?\.webp$/);
include('IMG/web/emotes', /^\d+-\d+a?\.webp$/);
include('IMG/web/toolkit', /\.(svg|jpg)$/);
include('IMG/web/saint-martin', /^(?:horizon\.jpg|preview\.mp4)$/);
include('IMG/web/youtube', /^(?:shafaex|specbuff|qP_HXfvKE8A|z6UdZNKzVfM|iPz-lw3oodY)\.jpg$/);
include('IMG/web/veggievan', /^(?:(?:home|shop|basket|van)\.webp|mobile-(?:home|shop|basket)\.jpg)$/);
include('IMG/web/rydeksa', /^(?:icon|map|pickup|vehicle|booking|guests|saved)\.webp$|^(?:app-store|dunes)\.svg$/);

// Netlify publishes a fixed directory. Manual builds still use a fresh temporary folder.
const output = process.argv.includes('--netlify')
  ? join(root, 'dist')
  : mkdtempSync(join(tmpdir(), 'shafaex-site-'));
for (const file of files) {
  const destination = join(output, file);
  mkdirSync(dirname(destination), { recursive: true });
  const source = join(root, file);
  if (file === 'index.html') {
    // Browsers can preload assets before the router removes a trailing slash.
    // Keep the source file relative for local previews opened in Finder.
    const html = readFileSync(source, 'utf8');
    writeFileSync(destination, html.replace(/\b(src|href)="(?=IMG\/|assets\/|[\w-]+\.(?:css|js)")/g, '$1="/'));
  } else {
    copyFileSync(source, destination);
  }
}
// Serve only known portfolio paths through the shared document, leaving missing files as 404s.
writeFileSync(join(output, '_redirects'), [
  '/home / 301',
  // Serve old bookmarks without looping through a cached /contact -> /connect redirect.
  '/connect /index.html 200',
  // Retired project bookmarks return to the list.
  '/storefront/* /projects 301',
  '/PROJECTS/storefront/* /projects 301',
  ...['about', 'timeline', 'projects', 'contact', 'emotes', 'brochure'].map(page => '/' + page + ' /index.html 200'),
  '/favicon.png /IMG/favicon.png 301',
  ''
].join('\n'));
console.log(output);
