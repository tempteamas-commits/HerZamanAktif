// HerZamanAktif — basit statik sayfa üreticisi.
// src/pages/*.html dosyalarını src/layout.html ile birleştirip proje köküne yazar.
// Kullanım: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const layout = fs.readFileSync(path.join(root, 'src/layout.html'), 'utf8');

// Stil veya script değişince tarayıcı eski kopyayı kullanmasın diye sürüm damgası.
const version = createHash('md5')
  .update(fs.readFileSync(path.join(root, 'assets/css/style.css')))
  .update(fs.readFileSync(path.join(root, 'assets/js/main.js')))
  .update(fs.readFileSync(path.join(root, 'assets/js/api.js')))
  .update(fs.readFileSync(path.join(root, 'assets/js/app.js')))
  .digest('hex')
  .slice(0, 8);

// Site haritası: üst menüde dört başlık, altlarında ilgili sayfalar.
// [sayfa, menüdeki ad, alt sayfalar]
const nav = [
  ['nasil-calisir', 'Nasıl çalışır?'],
  ['puan-topla', 'Puan topla', [['puan-topla', 'Puan yolları'], ['meydan-okumalar', 'Meydan okumalar']]],
  ['hediyeler', 'Hediyeler'],
  ['kulup', 'Kulüp', [['kulup', 'Hakkımızda'], ['etkinlikler', 'Etkinlikler'], ['sss', 'Sık sorulanlar']]],
];
const inGroup = (item, page) => item[0] === page || (item[2] || []).some(([slug]) => slug === page);
const link = (slug, label, page) => `<a href="${slug}.html"${slug === page ? ' aria-current="page"' : ''}>${label}</a>`;

const navHtml = (page) =>
  nav
    .map((item) => {
      const [slug, label, sub] = item;
      const cur = slug === page ? ' aria-current="page"' : inGroup(item, page) ? ' aria-current="true"' : '';
      if (!sub) return `          <li><a href="${slug}.html"${cur}>${label}</a></li>`;
      // Alt sayfalar üst başlığa tıklamadan görünür: fareyle üzerine gelince, klavyede ve dokunmatikte ok düğmesiyle.
      return `          <li class="nav__group" data-group><a href="${slug}.html"${cur}>${label}</a><button type="button" aria-expanded="false" aria-controls="alt-${slug}"><span class="sr-only">${label} alt sayfaları</span><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2.5 4.5 3.5 3.5 3.5-3.5"/></svg></button><ul class="nav__drop" id="alt-${slug}">${sub.map(([s, l]) => `<li>${link(s, l, page)}</li>`).join('')}</ul></li>`;
    })
    .join('\n');

const mobileHtml = (page) =>
  [['index', 'Ana sayfa'], ...nav]
    .map(([slug, label, sub]) => {
      const kids = (sub || []).filter(([s]) => s !== slug).map(([s, l]) => `<li>${link(s, l, page)}</li>`).join('');
      return `        <li>${link(slug, label, page)}${kids ? `<ul>${kids}</ul>` : ''}</li>`;
    })
    .join('\n');

// Bulunulan grubun sayfaları, menünün hemen altında sekme gibi durur.
const subHtml = (page) => {
  const item = nav.find((n) => n[2] && inGroup(n, page));
  if (!item) return '';
  return `<nav class="subnav" aria-label="${item[1]} sayfaları">${item[2].map(([s, l]) => link(s, l, page)).join('')}</nav>`;
};

const pagesDir = path.join(root, 'src/pages');
// Her sayfanın açılış fotoğrafları: bağlantının üstüne gelince önceden indirilir, geçiş boş sayfaya açılmaz.
const covers = Object.fromEntries(fs.readdirSync(pagesDir).filter((f) => f.endsWith('.html')).map((f) =>
  [f, [...fs.readFileSync(path.join(pagesDir, f), 'utf8').matchAll(/<img[^>]*src="([^"]+)"[^>]*fetchpriority="high"/g)].map((m) => m[1])]).filter(([, v]) => v.length));
for (const file of fs.readdirSync(pagesDir).filter((f) => f.endsWith('.html'))) {
  const src = fs.readFileSync(path.join(pagesDir, file), 'utf8');
  const m = src.match(/^<!--meta\s+(\{[\s\S]*?\})\s*-->\s*/);
  if (!m) throw new Error(`${file}: <!--meta {...} --> başlığı yok`);
  const meta = JSON.parse(m[1]);
  const page = file.replace(/\.html$/, '');
  const body = src.slice(m[0].length).replace(/^/gm, '    ').trimEnd();
  const html = layout
    .replaceAll('{{TITLE}}', meta.title)
    .replaceAll('{{DESC}}', meta.desc)
    .replaceAll('{{PAGE}}', page)
    .replaceAll('{{V}}', version)
    .replace('{{KAPAK}}', () => JSON.stringify(covers))
    .replaceAll('{{NAME}}', meta.title.includes(' — ') && page !== 'index' ? meta.name || meta.title.split(' — ')[0] : '')
    .replaceAll('{{GROUP}}', subHtml(page) ? ' class="has-sub"' : '')
    .replace('{{NAV}}', navHtml(page))
    .replace('{{NAV_MOBILE}}', mobileHtml(page))
    .replace('{{SUBNAV}}', subHtml(page))
    .replace('{{BODY}}', body);
  fs.writeFileSync(path.join(root, file), html);
  console.log('yazıldı:', file);
}
