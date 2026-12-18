# Her Zaman Aktif Club — Claude UI Entegrasyon Teslimi

Tarih: 18 Aralık 2026  
Amaç: Tasarımcı tarafından Claude ile hazırlanan UI'ı mevcut backend API'sine bağlamak

## Claude için görev

Mevcut UI tasarımını koru ve bu paketteki NestJS backendine bağla. Backend iş kurallarını değiştirme, frontend içinde alternatif puan/sipariş mantığı üretme. Animasyon ve görsel tasarım UI katmanında kalmalı; bütün yetki ve kritik iş kuralları backend tarafından uygulanmalıdır.

Önce şu dosyaları tamamen oku:

1. `UI_GUIDE.md`
2. `PROJECT_STATUS_REPORT.md`
3. `README.md`
4. `docs/open-decisions.md`
5. `prisma/schema.prisma`
6. `src/**/*.controller.ts`
7. `.env.example`

## Değiştirilemeyecek kurallar

- Kullanıcı yalnız Google veya Apple ile giriş yapar; e-posta/parola formu ekleme.
- Kullanıcı en az 18 yaşında olmalıdır.
- Üyeliğin tamamlanması için profil ve Strava bağlantısı gerekir.
- Desteklenen sporlar koşu, bisiklet, padel ve fitnesstir.
- Aktivite hareket süresi 30 dakikadan uzun olmalıdır (`moving_time > 1800`).
- İstanbul gününe göre yalnız ilk iki uygun aktivite hak kazanır.
- Her uygun aktivite ayrı 1 puanlık ve 7 gün geçerli aktivasyon hakkı üretir.
- Puan yalnız e-postadaki aktivasyon tamamlanınca kazanılır.
- Negatif bakiye mümkündür; UI bunu gizlememelidir.
- Manuel puan ekleme/çıkarma UI veya admin ekranı oluşturma.
- Ödül kataloğu üye olmayanlara açıktır; sipariş için üyelik gerekir.
- İlk sürümde sepet yoktur; tek ürün doğrudan sipariş edilir.
- Stok, varyant, beden, renk, finansman ve ödeme akışı ekleme.
- Sipariş yalnız kargoya verilmeden önce iptal edilebilir ve puan bir kez iade edilir.
- Admin yetkileri role göre ayrıdır.

## API erişimi

- Local API: `http://localhost:3000/api/v1`
- Swagger: `http://localhost:3000/docs`
- Production hedefi: `https://api.herzamanaktif.com/api/v1`
- Bearer token: `Authorization: Bearer <accessToken>`
- Sipariş oluşturma: en fazla 128 karakterlik benzersiz `Idempotency-Key` header zorunludur.

Frontend tek bir environment değişkeni kullanmalıdır:

```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

Kullanılan framework Next.js ise karşılığı `NEXT_PUBLIC_API_BASE_URL` olabilir. API adresini component içine sabitleme.

## Temel endpointler

### Authentication

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `GET /auth/apple/authorize`
- `POST /auth/apple/callback`

Google login/register için frontend Google'dan aldığı `idToken` değerini backend'e gönderir.

Apple web girişi `GET /auth/apple/authorize` ile başlatılır. Production callback:

`https://api.herzamanaktif.com/api/v1/auth/apple/callback`

### Üye

- `GET /me/profile`
- `PATCH /me/profile`
- `GET /me/dashboard`
- `GET /me/addresses`
- `POST /me/addresses`
- `PATCH /me/addresses/:id`
- `DELETE /me/addresses/:id`
- `GET /me/points/balance`
- `POST /me/points/activate`
- `GET /me/orders`
- `GET /me/orders/:orderId`
- `POST /me/orders`
- `POST /me/orders/:orderId/cancel`

### Ödüller

- `GET /rewards`
- `GET /rewards/:id`

Bu iki endpoint halka açıktır.

### Strava

- `GET /strava/status`
- `GET /strava/connect`
- `GET /strava/callback`
- `DELETE /strava/connection`

Webhook endpointleri UI tarafından çağrılmaz.

### Admin

- Ürünler: `/admin/rewards`
- Ürün görseli: `/admin/rewards/:id/image`
- Siparişler: `/admin/orders`
- Kullanıcılar: `/admin/users`
- Roller: `/admin/users/:id/admin-roles`
- Analitik: `/admin/analytics`
- Queue durumu: `/admin/queues`

Admin menülerini rol bazında göster; ancak UI gizlemesinin güvenlik kontrolü olmadığını unutma. Backend 403 yanıtlarını ayrıca işle.

## Oturum yönetimi

- Access token ömrü 15 dakikadır.
- Refresh token döndürülür; her refresh işleminde eski token geçersizleşir.
- 401 yanıtında yalnız bir refresh denemesi yap.
- Aynı refresh tokenı paralel isteklerde birden fazla kez kullanma.
- Refresh başarısızsa oturumu temizleyip giriş ekranına yönlendir.
- Tokenları log, analytics, URL query veya hata raporuna yazma.
- Apple/Google ID tokenlarını kalıcı localStorage'a yazma.

## Sipariş güvenliği

Her kullanıcı eylemi için UUID üret:

```ts
const idempotencyKey = crypto.randomUUID();
```

Ağ tekrarlarında aynı kullanıcı eylemi için aynı anahtarı tekrar kullan. Yeni kullanıcı tıklaması yeni anahtar üretir. İstek sürerken butonu devre dışı bırak. Zaman aşımında tekrar sipariş oluşturmadan önce `GET /me/orders` ile sonucu kontrol et.

## Durum etiketleri

### Aktivite

- `PENDING` → Aktivasyon bekliyor
- `ACTIVATED` → Puan kazanıldı
- `EXPIRED` → Süresi doldu
- `INELIGIBLE` → Uygun değil
- `REVOKED` → Geri alındı

Retention sonrasında eski aktivitelerin kesin saat, hareket süresi veya provider kimliği `null` olabilir. UI bu alanları zorunlu kabul etmemeli; tarih için `activityDay`, yoksa nötr “Ayrıntı saklanmıyor” metni kullanılmalıdır.

### Sipariş

- `RECEIVED` → Sipariş alındı
- `PREPARING` → Hazırlanıyor
- `SHIPPED` → Kargoya verildi
- `DELIVERED` → Teslim edildi
- `CANCELLED` → İptal edildi

### Puan hareketi

- `ACTIVITY_EARN` → Aktivite puanı
- `ORDER_SPEND` → Ödül siparişi
- `ORDER_REFUND` → Sipariş iptal iadesi
- `ACTIVITY_REVERSAL` → Aktivite düzeltmesi

## Hata yönetimi

Backend hata gövdesinde şu alanlar bulunur:

- `statusCode`
- `error`
- `message`
- `path`
- `requestId`
- `timestamp`

Teknik mesajı doğrudan göstermeyin. Kullanıcı dostu Türkçe mesaj üretin; destek gerektiğinde `requestId` gösterilebilir.

Özellikle ayır:

- `400`: Form veya validation hatası
- `401`: Oturum yok/sona ermiş
- `403`: Yetki yok veya onboarding tamamlanmamış
- `404`: Kayıt bulunamadı
- `409`: Yetersiz puan, geçersiz durum geçişi veya çakışma
- `429`: Çok fazla istek
- `5xx`: Geçici servis problemi

## Dosya yükleme

Admin ürün görseli:

- `multipart/form-data`
- Alan adı: `file`
- JPEG, PNG veya WebP
- Maksimum 5 MB

## Frontend teslim kriterleri

- Responsive mobil ve masaüstü
- Ziyaretçi, üye ve admin akışları
- Loading, empty, error, disabled ve success durumları
- Klavye erişilebilirliği ve görünür focus
- WCAG 2.2 AA kontrast hedefi
- `prefers-reduced-motion`
- Backend enumlarının Türkçeleştirilmesi
- Negatif bakiye görünümü
- Retention nedeniyle nullable aktivite alanları
- 401 refresh kuyruğu
- Sipariş idempotency
- RBAC bazlı admin navigasyonu
- Token ve kişisel verilerin loglardan uzak tutulması

## Mevcut doğrulama durumu

- Build başarılı
- Birim testleri: 16/16
- Entegrasyon testleri: 19/19
- PostgreSQL migration: 5/5
- Production Docker build başarılı
- Backup/restore tatbikatı başarılı

Gerçek Google/Apple production login, Strava, SMTP ve production S3 henüz canlı doğrulanmamıştır. UI'da bunları “canlı doğrulandı” şeklinde göstermeyin.

## Claude'dan beklenen çalışma biçimi

1. Mevcut UI projesini incele; tasarımı sıfırdan değiştirme.
2. API client, auth store ve refresh kontrolünü merkezi oluştur.
3. Mock verileri kaldırırken ekran tasarımını koru.
4. Endpointleri bir service katmanından çağır.
5. Formları backend DTO'larıyla eşleştir.
6. Tüm loading/error/empty durumlarını tamamla.
7. Backend iş kuralını frontend'e kopyalama; backend yanıtını esas al.
8. Her entegrasyon adımından sonra frontend test/build çalıştır.
9. Eksik backend endpointi görürsen uydurma; `BACKEND_GAPS.md` içinde açıkça raporla.
10. Secret veya gerçek `.env` değerlerini commit etme.
