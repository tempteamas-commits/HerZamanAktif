// HerZamanAktif — basit statik sayfa üreticisi.
// src/pages/*.html dosyalarını src/layout.html ile birleştirip proje köküne yazar.
// Kullanım: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const layout = fs.readFileSync(path.join(root, 'src/layout.html'), 'utf8');

// Ortam ayarları: önce ortam değişkenleri, yoksa kökteki .env (depoya girmez, örnek: .env.example).
// API adresi hiçbir bileşende sabit yazılmaz; sayfalara <meta> olarak basılır, api.js oradan okur.
const dotenv = (() => {
  try {
    return Object.fromEntries(fs.readFileSync(path.join(root, '.env'), 'utf8').split('\n')
      .map((l) => l.trim()).filter((l) => l && !l.startsWith('#') && l.includes('='))
      .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')]));
  } catch { return {}; }
})();
const env = (k, d = '') => process.env[k] ?? dotenv[k] ?? d;
const attr = (v) => String(v).replace(/[&"<>]/g, (c) => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' }[c]));
const config = {
  api: env('API_BASE_URL', 'http://localhost:3000/api/v1').replace(/\/+$/, ''),
  google: env('GOOGLE_CLIENT_ID'),
  // Sitenin yayındaki kök adresi (örn. https://herzamanaktif.com). Verilirse paylaşım görseli mutlak adresle yazılır,
  // canonical, robots.txt ve sitemap.xml üretilir. Boşsa yalnızca göreli paylaşım görseli yazılır.
  site: env('SITE_URL').replace(/\/+$/, ''),
};
if (config.site && !/^https:\/\//.test(config.site)) throw new Error(`SITE_URL https:// ile başlamalı: ${config.site}`);
if (!/^https?:\/\//.test(config.api)) throw new Error(`API_BASE_URL geçersiz: ${config.api}`);
// İsteğe bağlı yedek: site Google istemci kimliğini normalde API'den (GET /auth/providers) alır.
if (config.google && !/^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(config.google)) throw new Error('GOOGLE_CLIENT_ID bir Google web istemci kimliği değil (<sayı>-<kimlik>.apps.googleusercontent.com)');

// Stil veya script değişince tarayıcı eski kopyayı kullanmasın diye sürüm damgası.
const version = createHash('md5')
  .update(fs.readFileSync(path.join(root, 'assets/css/style.css')))
  .update(fs.readFileSync(path.join(root, 'assets/js/main.js')))
  .update(fs.readFileSync(path.join(root, 'assets/js/api.js')))
  .update(fs.readFileSync(path.join(root, 'assets/js/ornek-hesap.js')))
  .update(fs.readFileSync(path.join(root, 'assets/js/app.js')))
  .update(fs.readFileSync(path.join(root, 'assets/js/admin.js')))
  .update(fs.readFileSync(path.join(root, 'assets/js/takvim.js')))
  .update(fs.readFileSync(path.join(root, 'assets/js/motion.js')))
  .digest('hex')
  .slice(0, 8);

// Site haritası: üst menüde üç başlık, altlarında ilgili sayfalar.
// [sayfa, menüdeki ad, alt sayfalar]
const nav = [
  ['nasil-calisir', 'Nasıl çalışır?'],
  ['hediyeler', 'Hediyeler'],
  ['kulup', 'Kulüp', [['kulup', 'Kulüp'], ['etkinlikler', 'Etkinlikler'], ['sss', 'Sık sorulanlar']]],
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

// Fotoğraflara telefon için küçük sürümler eklenir (assets/img/foto/800 ve /1200; üretim: docs/README notu).
// Kapak fotoğrafı ekranı kaplar; diğerleri telefonda tam, geniş ekranda en fazla yarım genişliktedir.
const fotoDir = path.join(root, 'assets/img/foto');
const responsive = (html) => html.replace(/<img\b([^>]*?)\ssrc="assets\/img\/foto\/([a-z0-9-]+)\.webp"([^>]*)>/g, (all, a, name, b) => {
  if (/srcset=/.test(all) || !fs.existsSync(path.join(fotoDir, '800', `${name}.webp`))) return all;
  const set = `assets/img/foto/800/${name}.webp 800w, assets/img/foto/1200/${name}.webp 1200w, assets/img/foto/${name}.webp 1800w`;
  const sizes = /fetchpriority="high"/.test(all) ? '100vw' : /inline-pic/.test(a) ? '160px' : '(max-width: 640px) 100vw, 50vw';
  return `<img${a} src="assets/img/foto/${name}.webp" srcset="${set}" sizes="${sizes}"${b}>`;
});

const pagesDir = path.join(root, 'src/pages');
// Birleştirilen sayfalar: eski ad → [yeni sayfa, bölüm]. Kaynakları kalsa da sayfa olarak üretilmez.
const tasinan = { 'puan-topla': ['nasil-calisir', 'puan-yollari'] };
const sayfalar = fs.readdirSync(pagesDir).filter((f) => f.endsWith('.html') && !(f.replace(/\.html$/, '') in tasinan));
// Her sayfanın açılış fotoğrafları: bağlantının üstüne gelince önceden indirilir, geçiş boş sayfaya açılmaz.
const covers = Object.fromEntries(sayfalar.map((f) =>
  [f, [...fs.readFileSync(path.join(pagesDir, f), 'utf8').matchAll(/<img[^>]*src="([^"]+)"[^>]*fetchpriority="high"/g)].map((m) => m[1])]).filter(([, v]) => v.length));
for (const file of sayfalar) {
  const src = fs.readFileSync(path.join(pagesDir, file), 'utf8');
  const m = src.match(/^<!--meta\s+(\{[\s\S]*?\})\s*-->\s*/);
  if (!m) throw new Error(`${file}: <!--meta {...} --> başlığı yok`);
  const meta = JSON.parse(m[1]);
  const page = file.replace(/\.html$/, '');
  const body = responsive(src.slice(m[0].length)).replace(/^/gm, '    ').trimEnd();
  const og = `${config.site ? config.site + '/' : ''}assets/img/paylas/${page}.jpg`;
  const head = [`<meta property="og:image" content="${attr(og)}">`, '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">', '<meta name="twitter:card" content="summary_large_image">']
    .concat(config.site ? [`<link rel="canonical" href="${attr(config.site + (page === 'index' ? '/' : `/${page}.html`))}">`] : []).join('\n  ');
  const html = layout
    .replaceAll('{{TITLE}}', meta.title)
    .replaceAll('{{DESC}}', meta.desc)
    .replaceAll('{{PAGE}}', page)
    .replaceAll('{{V}}', version)
    .replace('{{API}}', attr(config.api))
    .replace('{{GOOGLE}}', attr(config.google))
    .replace('{{KAPAK}}', () => JSON.stringify(covers))
    .replaceAll('{{NAME}}', meta.title.includes(' — ') && page !== 'index' ? meta.name || meta.title.split(' — ')[0] : '')
    .replaceAll('{{GROUP}}', subHtml(page) ? ' class="has-sub"' : '')
    .replace('{{NAV}}', navHtml(page))
    .replace('{{NAV_MOBILE}}', mobileHtml(page))
    .replace('{{SUBNAV}}', subHtml(page))
    .replace('{{HEAD}}', head)
    .replace('{{BODY}}', body);
  fs.writeFileSync(path.join(root, file), html);
  console.log('yazıldı:', file);
}
// Birleştirilen eski adresler: kaydedilmiş bağlantılar yeni sayfaya gider.
for (const [eski, [yeni, bolum]] of Object.entries(tasinan)) {
  const hedef = `${yeni}.html#${bolum}`;
  fs.writeFileSync(path.join(root, `${eski}.html`), `<!DOCTYPE html>\n<html lang="tr">\n<head>\n  <meta charset="utf-8">\n  <title>HerZamanAktif</title>\n  <meta name="robots" content="noindex">\n  <meta http-equiv="refresh" content="0; url=${hedef}">\n  <link rel="canonical" href="${config.site ? config.site + '/' : ''}${yeni}.html">\n</head>\n<body><p>Bu sayfa taşındı: <a href="${hedef}">Nasıl çalışır?</a></p></body>\n</html>\n`);
}
if (config.site) {
  const pages = sayfalar.filter((f) => !['yonetim.html', 'hesabim.html', 'aktiflestir.html'].includes(f));
  fs.writeFileSync(path.join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((f) => `  <url><loc>${config.site}/${f === 'index.html' ? '' : f}</loc></url>`).join('\n')}\n</urlset>\n`);
  fs.writeFileSync(path.join(root, 'robots.txt'), `User-agent: *\nDisallow: /yonetim.html\nDisallow: /hesabim.html\nDisallow: /aktiflestir.html\nSitemap: ${config.site}/sitemap.xml\n`);
}
console.log('API:', config.api, '| Google istemci kimliği:', config.google ? 'sayfada yedek olarak var' : "API'den alınacak (GET /auth/providers)");
