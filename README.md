# HerZamanAktif — web sitesi (taslak)

Koyu tema, güçlü yeşil ve kaydırma efektleri içeren, çok sayfalı statik site.

## Sayfalar

| Dosya | Sayfa |
|---|---|
| `index.html` | Ana sayfa |
| `nasil-calisir.html` | Nasıl çalışır? (dört adım, puan kurallarının tamamı) |
| `puan-topla.html` | Eski adres; `nasil-calisir.html#kurallar` bölümüne yönlendirir (`build.mjs` üretir) |
| `hediyeler.html` | Hediyeler (mağaza) |
| `kulup.html` | Kulüp (manifesto, vizyon, misyon, değerler) |
| `etkinlikler.html` | Etkinlikler. Takvim şu an **örnek veri** gösterir: `assets/js/takvim.js` |
| `sss.html` | Sık sorulanlar |
| `katil.html` | Kulübe katıl |
| `giris.html` | Google, Apple ya da e-posta koduyla giriş |
| `hesabim.html` | Hesabım (puanlar, Strava, siparişler, adresler) |
| `aktiflestir.html` | E-postadaki puan aktivasyon bağlantısı |
| `yonetim.html` | Rol bazlı yönetim paneli |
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

- Fotoğraflar: `assets/img/foto/` altındakiler Higgsfield ile üretilmiş yapay zekâ görselleridir (Socials görsel kuralları, İzmir). Gerçek üye fotoğrafı gibi tanıtılmazlar; kulübün kendi çekimleri gelince değiştirilmeli.
- Logo: `assets/brand/` içindeki PNG'ler logo görselinden kesilmiş **geçici** dosyalardır; vektör (SVG) logolar gelince değiştirilmeli.
- Kesin yeşil renk kodu ve marka fontları.
- Gerçek etkinlikler (yayından önce `assets/js/takvim.js` içindeki örneklerin yerine yazılır, sayfadaki “Örnek program” notu kaldırılır) ve iletişim kanalı. Sitede “Taslak” etiketi ya da boş durum olarak görünürler.
- Gerçek hediye kataloğu ve puan maliyetleri (yönetim panelinden eklenir).

## v3 notları
- Tasarım kararları: `DESIGN.md`.
- Yerel inceleme: `giris.html` içindeki “Yönetici olarak gir” düğmesi 500 puanlık örnek hesabı açar (`assets/js/ornek-hesap.js`). Yalnızca localhost’ta tanımlanır, sunucuya istek atmaz ve gerçek yetki vermez. Gerçek yönetici yetkisini backend verir.
- Font: Unageo 400/500/600 (SIL OFL 1.1), `assets/fonts/` içinde yerel.
- Logo kullanımı: ya yatay yazı (`yazi-tek`) ya ikon (`amblem`); ikisi yan yana ya da üst üste konmaz.
- Fotoğraflar `assets/img/foto/` altındadır; promptlar `docs/gorsel-promptlari.json` dosyasında. Gerçek çekimler aynı dosya adlarıyla değiştirilebilir.

## Sunucu (backend)
`backend/` klasöründe NestJS + PostgreSQL + Redis API'si var (`backend/README.md`). Site ona `assets/js/api.js` ile bağlanır.

API adresini ve Google istemci kimliğini kök `.env` dosyasına yazın (örnek `.env.example`), sonra `node build.mjs` çalıştırın. Ayrıntılar: `docs/BACKEND.md`. Eksikler: `backend/BACKEND_GAPS.md`.
