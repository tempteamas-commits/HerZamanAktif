# Her Zaman Aktif Club backend

UI'dan bağımsız NestJS/PostgreSQL backend başlangıcı. Ana gereksinim kaynağı kullanıcı tarafından sağlanan `her-zaman-aktif-club.md` dosyasıdır.

## Çalıştırma

1. `.env.example` dosyasını `.env` olarak kopyalayın ve geliştirme sırlarını değiştirin.
2. `docker compose up -d`
3. `npm install`
4. `npx prisma migrate dev --name init`
5. `npm run start:dev`

Swagger: `http://localhost:3000/docs` — sağlık kontrolü: `GET /api/v1/health`.
Readiness: `GET /api/v1/health/ready`.

Üye API'sinde profil güncelleme (`PATCH /api/v1/me/profile`) ve kullanıcıya özel sipariş liste/detay uçları (`GET /api/v1/me/orders`, `GET /api/v1/me/orders/:orderId`) bulunur.

İlk migration repoya dahildir. Docker çalışmıyorsa şema ve testler doğrulanabilir, ancak veritabanına uygulama testi yapılamaz.

## Güvenlik ve entegrasyon durumu

- Google ve Apple token doğrulayıcıları resmi OIDC imza anahtarlarını kullanır; ilgili client ID olmadan etkin değildir.
- Strava OAuth bağlantısı, şifreli token saklama, token yenileme, webhook doğrulama ve idempotent webhook worker’ı hazırdır. Spor eşlemesi kasıtlı olarak dar tutulur; gerçek izinler ve kimlik bilgileri olmadan canlı kabul edilmez.
- Her uygun aktivite ayrı ve idempotent bir BullMQ e-posta işi üretir. SMTP bilgileri olmadan worker bilinçli olarak başarısız olur ve canlı gönderim iddia edilmez.
- Ürün görselleri S3 uyumlu nesne depolamada tutulur; yerel geliştirmede MinIO hazırdır. Production için yönetilen S3 veya ayrı, güvenli MinIO kümesi ve gerçek kimlik bilgileri gerekir.
- Tokenlar düz metin saklanmamalıdır; `SportConnection` alanları uygulama katmanında KMS/anahtar ile şifrelenmiş değer bekler.

Kesinleşmeyen davranışlar [docs/open-decisions.md](docs/open-decisions.md) içinde tutulur.

## Teknik belgeler

- `BACKEND_AUDIT.md`: gereksinim ve kod farkları.
- `SECURITY.md`: güvenlik modeli ve Super Admin kurulumu.
- `TEST_REPORT.md`: birim ve PostgreSQL entegrasyon testleri.
- `DEPLOYMENT.md`: production, yedekleme ve geri yükleme.
- `UI_GUIDE.md`: responsive kullanıcı/admin arayüzü ve frontend entegrasyon rehberi.

## Operasyon komutları

```bash
sh scripts/db-backup.sh
sh scripts/db-restore.sh /path/to/club.dump
```

GitHub Actions doğrulama hattı `.github/workflows/ci.yml` içindedir.
