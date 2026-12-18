# Backend gaps (frontend entegrasyonu)

Bu dosya, statik siteyi (`../src`, `../assets/js/api.js`, `app.js`, `admin.js`) bu backend'e bağlarken bulunan eksikleri listeler. İş kuralları değiştirilmedi.

## Bu çalışmada kapatılanlar

| Eksik | Çözüm |
|---|---|
| UI, kullanıcının yönetici rollerini bilmiyordu | `GET /me/profile` artık `adminRoles: string[]` döndürüyor. Yetki yine backend'de kontrol ediliyor. |
| Kayıtlı olmayan kimlikle giriş ile diğer hatalar ayırt edilemiyordu | `POST /auth/{provider}/login`: kayıt yoksa `404 Account not registered`, aktif değilse `403`. `register`: kimlik varsa `409 Account already registered`, e-posta başka yöntemle kayıtlıysa `409`. |
| `GET /rewards/:id` bulunamayınca `200 null` dönüyordu | Artık `404`. |
| Strava callback JSON döndürüyordu; tarayıcı API sayfasında kalıyordu | `303` ile `hesabim.html?strava=bagli` veya `?strava=hata&neden=iptal\|izin\|baska-hesap\|eksik\|genel` adresine yönleniyor. Kapsam (`activity:read`/`activity:read_all`) kontrol ediliyor. |
| Apple `form_post` callback'i tokenları JSON olarak döndürüyordu | Callback, Redis'te 120 sn geçerli, tek kullanımlık bir kod üretiyor ve `giris.html#apple=<kod>` adresine `303` ile yönleniyor. Site kodu `POST /auth/apple/exchange` ile değiştiriyor. Token URL'ye hiç yazılmıyor. |
| Aktivasyon bağlantısı `/activate-point?token=` idi (sitede yok, token sorguda) | `PUBLIC_APP_URL` + `PUBLIC_ACTIVATION_PATH` (varsayılan `/aktiflestir.html`) ve token **fragment** içinde (`#token=`). Sayfa tokenı hemen URL'den siliyor. |
| `GET /me/dashboard` aktivasyon `tokenHash`, şifreli teslim tokenı ve sağlayıcı aktivite kimliğini döndürüyordu | Yalnızca gereken alanlar seçiliyor. |
| Saklama süresi dolmuş (null `activityDay`) aktiviteler en üstte sıralanıyordu | `nulls: 'last'` sıralaması (üye paneli ve yönetici kullanıcı detayı). |
| Yönetici kullanıcı listesinde roller yoktu | `GET /admin/users` `adminRoles` içeriyor. |
| Başarısız kuyruk işleri görülemiyordu | `GET /admin/queues/:queue/failed` (SUPER_ADMIN). İş verisi (token, e-posta) döndürülmüyor; yalnızca kimlik, ad, deneme sayısı, kısaltılmış hata nedeni. |
| Callback sorgu parametreleri (`code`, `state`, `token`) loglara düşüyordu | pino-http istek serileştiricisi bu değerleri ve `Location` başlığını gizliyor. |

Testler: `test/ui-integration.e2e-spec.ts` yukarıdakileri kapsar.

## Açık kalanlar

1. **Aktivasyon e-postasını yeniden gönderme yok.** E-posta kaybolursa üye bekleyen hakkını aktifleştiremez. Öneri: `POST /me/points/pending-activations/:id/resend` (oran sınırlı, eski tokenı geçersiz kılan). UI şu an yalnızca "e-postanı kontrol et" diyor.
2. **Refresh token `localStorage` içinde.** Backend tokenları JSON gövdesinde döndürüyor; site bu yüzden onları `localStorage`'da tutuyor (ID tokenlar hiç saklanmıyor). Daha güvenli seçenek: refresh token'ı `HttpOnly; Secure; SameSite=Strict` çerezde döndürmek ve CSRF korumalı bir `/auth/refresh`. Bu bir backend tasarım kararı.
3. **`GET /me/points/balance` yanıtı Prisma `aggregate` biçiminde** (`{ _sum: { amount } }`). İstemci bunu okuyor; `{ balance: number }` gibi sabit bir sözleşme önerilir.
4. **Yönetici listeleri 200 kayıtla sınırlı**, arama/sayfalama yok (`/admin/users`, `/admin/orders`). Üye sayısı arttığında gerekli olacak.
5. **Sipariş listesinde sayfalama yok** (`GET /me/orders`). Zaman aşımı sonrası idempotency kontrolü tüm listeyi okuyor.
6. **MinIO/S3 yükleme e2e testi bu ortamda çalıştırılamadı** (Docker ve MinIO host'u yok). Diğer 27 e2e testi geçti.
7. **Canlı doğrulanmayanlar:** Google, Apple, Strava, SMTP ve S3 gerçek hesaplarla denenmedi. Testler sahte kimlik doğrulayıcılarla yapıldı.
8. **İş kararı gerekenler:** ödül puan maliyetleri (etkinlik başına 1 puan kuralına göre), KVKK/sözleşme metinlerinin hukuk incelemesi, Apple özel e-posta aktarımı (`docs/open-decisions.md`).
