# HerZamanAktif — web sitesi (taslak)

Koyu tema, güçlü yeşil ve kaydırma efektleri içeren, çok sayfalı statik site.

## Sayfalar

| Dosya | Sayfa |
|---|---|
| `index.html` | Ana sayfa |
| `nasil-calisir.html` | Nasıl çalışır? (üç adım) |
| `puan-topla.html` | Puan topla (beş yol, kod, kurallar) |
| `meydan-okumalar.html` | Meydan okumalar |
| `hediyeler.html` | Hediyeler (mağaza) |
| `kulup.html` | Kulüp (manifesto, vizyon, misyon, değerler) |
| `etkinlikler.html` | Etkinlikler (takvim gerçek tarihleri bekliyor) |
| `sss.html` | Sık sorulanlar |
| `katil.html` | Kulübe katıl |
| `giris.html` | Giriş yap (üyelik sistemi bekleniyor) |
| `hesabim.html` | Hesabım |
| `kvkk.html` | KVKK Aydınlatma Metni |

## Düzenleme

Kök klasördeki `.html` dosyalarını doğrudan düzenlemeyin; bu dosyalar üretilir.

- Ortak üst menü ve alt bilgi: `src/layout.html`
- Sayfa içerikleri: `src/pages/*.html`
- Tasarım: `assets/css/style.css` (renkler en üstte; yeşil `--green` **geçici** bir öneridir)
- Efektler: `assets/js/motion.js` (kaydırma), `assets/css/style.css` v14 bölümü (açılış, sayfa geçişi, düğmeler), `assets/js/main.js` (menü, sekmeler). GSAP, ScrollTrigger ve Lenis CDN'den yüklenir.

Değişiklikten sonra sayfaları yeniden üretin:

```bash
node build.mjs
```

Yerelde açmak için:

```bash
python3 serve.py
```

## Bekleyen gerçek içerikler

- Fotoğraflar: `assets/img/stock/` altındakiler geçicidir.
- Logo: `assets/brand/` içindeki PNG'ler logo görselinden kesilmiş **geçici** dosyalardır; vektör (SVG) logolar gelince değiştirilmeli.
- Kesin yeşil renk kodu ve marka fontları.
- Etkinlik takvimi, liderlik tablosu kuralları, iletişim kanalı ve giriş sistemi. Sitede “Taslak” etiketi ya da boş durum olarak görünürler.

## v3 notları
- Tasarım kararları: `DESIGN.md`.
- Fontlar: Sofia Sans Condensed + Sofia Sans (Google Fonts).
- Fotoğraflar `assets/img/stock/` altında geçici örneklerdir; gerçek görseller gelince aynı dosya adlarıyla değiştirilebilir.

## Mağaza ve hesap (ön izleme)
Hediyeler, puanlar ve meydan okumalar `assets/js/api.js` içinde. Sunucu bağlantısı için: `docs/BACKEND.md`.
