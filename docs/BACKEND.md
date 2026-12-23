# Yazılımcı notu: ön yüz ↔ sunucu

Site, `backend/` içindeki NestJS API'sine bağlıdır (`/api/v1`). İş kuralları yalnızca backend'dedir; ön yüz puan ya da sipariş hesaplamaz.

## Yapılandırma

Kök `.env` (örnek: `.env.example`) ya da ortam değişkenleri, `node build.mjs` sırasında sayfalara `<meta>` olarak yazılır:

| Değişken | Açıklama |
|---|---|
| `API_BASE_URL` | Örn. `https://api.herzamanaktif.com/api/v1`. Varsayılan `http://localhost:3000/api/v1`. |
| `SITE_URL` | Sitenin yayındaki kök adresi, örn. `https://herzamanaktif.com`. Verilirse paylaşım görselleri mutlak adresle yazılır; `canonical`, `robots.txt` ve `sitemap.xml` üretilir. |
| `GOOGLE_CLIENT_ID` | Normalde boş. Site, açık giriş yollarını ve Google istemci kimliğini API'den alır (`GET /auth/providers`). Yalnızca API'ye ulaşılamazsa kullanılacak bir yedektir. |

Backend tarafında `CORS_ORIGINS` sitenin adresini, `PUBLIC_APP_URL` sitenin kök adresini içermeli (aktivasyon e-postası, Strava ve Apple dönüşleri bu adrese yönlenir).

## Dosyalar

- `assets/js/api.js`: `window.HZA`. Tek API istemcisi, oturum deposu, yenileme, Türkçe hata ve etiketler.
- `assets/js/app.js`: giriş/kayıt, hediyeler ve sipariş, Hesabım, aktivasyon sayfası.
- `assets/js/admin.js`: `yonetim.html`, rol bazlı yönetim paneli.

## Oturum

- Tokenlar `localStorage` `hza-oturum` anahtarında (`accessToken`, `refreshToken`, `exp`). Google/Apple ID tokenları hiçbir yere yazılmaz.
- Erişim tokenının süresi dolmak üzereyse ya da istek `401` dönerse **tek** yenileme yapılır. Aynı sayfadaki eşzamanlı istekler aynı yenilemeyi bekler; sekmeler arasında `navigator.locks` kullanılır. Yenileme başarısızsa oturum silinir ve `hza:oturum` olayı yayınlanır.
- Apple: callback, `giris.html#apple=<kod>` adresine döner; kod `POST /auth/apple/exchange` ile 30 dakikalık bir kimlik biletine (`identityTicket`) çevrilir, URL temizlenir. Bilet yalnızca sayfanın belleğinde tutulur ve login/register'da kullanılır.
- Google ve Apple kurulumu: `backend/AUTH_SETUP.md`.
- **E-posta ile giriş (backend'de henüz yok, eklenecek).** Şifre yoktur; adrese 6 haneli kod gider. Sitenin beklediği uçlar:
  - `POST /auth/email/start` `{ email }` → `204`. Adresin üye olup olmadığını belli etmeden her zaman aynı cevabı verir.
  - `POST /auth/email/verify` `{ email, code }` → `{ identityTicket, identity: { email } }` (Apple'daki 30 dakikalık biletin aynısı). Hatalı ya da süresi dolmuş kodda `400` ve `Email code is invalid or expired`.
  - `POST /auth/login` ve `POST /auth/register`, `provider: "EMAIL"` ile bu bileti kabul eder; `AuthProvider` enum'una `EMAIL` eklenir.
  - `GET /auth/providers` cevabına `email: { enabled }` eklenmesi önerilir.
  - Öneri: kod 10 dakika geçerli ve tek kullanımlık olsun, özeti (hash) saklansın, 5 hatalı denemede düşsün; adres ve IP başına istek sınırı konsun.
  - Uç yokken (`404`) site “Bu giriş yöntemi henüz açılmadı” der. Localhost'ta sunucu hiç yoksa akış `ornek-hesap.js` ile denenebilir.
- Aktivasyon: e-postadaki `aktiflestir.html#token=…` bağlantısı açılınca token `sessionStorage`'a alınır ve URL'den silinir.

## Sipariş idempotency

Her "Siparişi ver" tıklamasına bir UUID verilir. Ağ hatası ya da zaman aşımında önce `GET /me/orders` ile siparişin oluşup oluşmadığına bakılır, yoksa **aynı anahtarla** tekrar denenir. Düğme istek bitene kadar kilitlidir.

## Hatalar

`HZA.HzaError` alanları: `status`, `kind` (`auth`, `forbidden`, `not-found`, `conflict`, `validation`, `rate-limit`, `server`, `network`, `timeout`, `onboarding`, `not-registered`), Türkçe `message`, `requestId`. Destek kodu (`requestId`) yalnızca sunucu hatalarında gösterilir. `403` yanıtları arayüz gizlemesinden bağımsız olarak ayrıca işlenir.

## Yerelde uçtan uca deneme

```bash
cd backend && docker compose up -d   # Postgres + Redis (ya da yerel kurulum)
```

```bash
cd backend && npm ci && npx prisma migrate deploy
```

Gerçek Google/Apple hesapları olmadan denemek için yalnızca yerelde çalışan test sunucusu (sahte kimlik doğrulayıcı; `NODE_ENV=production` ise çalışmaz):

```bash
cd backend && npx ts-node test/harness/ui-server.ts
```

```bash
cd backend && npx ts-node test/harness/seed-ui.ts rewards
```

```bash
node build.mjs && python3 serve.py
```

Bu sunucuda kimlik tokenı `GOOGLE:<sub>:<eposta>` biçimindedir. Eksik endpoint'ler ve kararlar: `backend/BACKEND_GAPS.md`.

## Puan ekleme yolları (backend'de henüz yok, eklenecek)

Hesabım'daki **Puan ekle** sekmesi dört yolu gösterir: spor yap (Strava ya da fotoğraf), kod gir, meydan okuma, arkadaş daveti. Puan değerleri herzamanaktif.com'dan alındı (aktivite 1, meydan okuma 5, davet 5); kodun değeri koda göredir. Kararları backend verir, site yalnızca gösterir.

| Uç | Beklenen |
| --- | --- |
| `POST /me/points/pending-activations/:id/activate` | Bekleyen hakkı e-posta bağlantısı olmadan panelden alır (`her-zaman-aktif-club.md`, bölüm 4). Kurallar ve hatalar `POST /me/points/activate` ile aynı. Uç yokken (`404`) site üyeyi e-postadaki bağlantıya yönlendirir. |
| `GET /me/earn` | `{ photo: { points, items: [{ id, sport, day, minutes, status }] }, code: { perDay }, invite: { code, points, joined, earned }, challenges: [{ id, title, points, unit, target, progress, endsAt, completedAt }] }`. Açık olmayan yolun alanı gönderilmez; o kart “Yakında” görünür. Uç hiç yoksa üç kart da “Yakında” olur. |
| `POST /me/codes` `{ code }` | `{ points }`. Hatalar: `404 Points code not found`, `409 Points code already used`, `409 Points code expired`, `409 Daily code limit reached`. İstek sınırı konmalı. |
| `POST /me/photos` (multipart: `sport`, `day`, `minutes`, `file`) | `{ id, status: "REVIEW" }`. Hatalar: `400 Photo activity too short`, `400 Photo activity too old` (yedi gün), `409 Photo already sent`. Fotoğraf günde iki aktivite sınırına dahildir. Site görseli küçültür ve konum bilgisini (EXIF) siler; backend yine de doğrulamalı. |
| `POST /me/invite` `{ code }` | Yeni üyenin geldiği daveti kaydeder. Kendi kodu ve ikinci kod reddedilir. Davet eden, yeni üyenin ilk Strava puanında bir kez 5 puan alır. |
| `GET /admin/photos`, `PATCH /admin/photos/:id` `{ status: "APPROVED" \| "REJECTED" }` | Onay kuyruğu (`USER_MANAGER`). Kayıtta `imageUrl` ve `user { firstName, lastName }` bulunur. Onayda 1 puan eklenir; sınır doluysa `409 Daily activity limit reached`. |

Yeni `LedgerType` değerleri: `PHOTO_EARN`, `CODE_EARN`, `CHALLENGE_BONUS`, `INVITE_BONUS`.

## Beden (backend'de henüz yok, eklenecek)

Ayakkabı, tişört, çorap ve kask gibi hediyelerde üye bedenini siparişte seçer. Arayüz hazır; alan gelmediği sürece beden adımı görünmez.

| Yer | Beklenen |
| --- | --- |
| `Reward.sizes: String[]` (varsayılan `[]`) | `GET /rewards`, `GET /rewards/:id`, `GET /admin/rewards` cevabında döner. Boşsa beden sorulmaz. Stokta olmayan beden listeden çıkarılır. |
| `POST /admin/rewards`, `PATCH /admin/rewards/:id` | `sizes` kabul eder. Bugün `forbidNonWhitelisted` yüzünden `400 property sizes should not exist` döner; site bunu yöneticiye açıklar. |
| `POST /me/orders` `{ rewardId, addressId, size? }` | `size` yalnızca bedenli hediyede gönderilir. Hatalar: `400 Size required`, `409 Size not available`. |
| `Order.size: String?` | `GET /me/orders`, `GET /me/dashboard` ve `GET /admin/orders` içinde döner; Hesabım ve yönetimde hediye adının yanında görünür. |

`sizes` eklenmeden bedenli ürün yayına alınmamalı: sipariş bedensiz oluşur.

## Arayüz dili

Ziyaretçinin gördüğü metinlerde **"hediye"** kullanılır, "ödül" kullanılmaz (API alan adları `reward` olarak kalabilir). Hitap "sen".

Sunucuya ulaşılamazsa (ağ hatası, zaman aşımı, 5xx) mağaza ve ana sayfa, seçilen markalı hediyeleri puansız **örnek katalog** olarak gösterir (`app.js`, `ORNEK`); sipariş açılmaz. Görseller temsilîdir (yapay zekâ, logosuz). Gerçek katalog girilirken ad, marka ve modeli birlikte taşır (“Nike Pegasus 41 Koşu Ayakkabısı”); izinsiz marka fotoğrafı ya da logosu yüklenmez.
