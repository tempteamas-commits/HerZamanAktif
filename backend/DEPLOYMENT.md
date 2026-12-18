# Deployment ve Operasyon

## Production

1. `.env.example` esas alınarak secret manager üzerinden `.env.production` sağlayın.
2. TLS terminasyonu yapan reverse proxy/WAF kullanın.
3. `docker compose -f docker-compose.production.yml up -d --build` çalıştırın. Tek seferlik `migrate` servisi tamamlanmadan API başlamaz.
4. `GET /api/v1/health/ready` ile PostgreSQL ve Redis'i doğrulayın.

Production dosyası PostgreSQL ve Redis'i kalıcı volume ile çalıştırır. Nesne depolama production ortamında yönetilen S3 veya ayrı MinIO kümesi olmalıdır.

## Environment değişkenleri

- Zorunlu çekirdek: `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, `DATA_ENCRYPTION_KEY`, `CORS_ORIGINS`.
- OAuth: `GOOGLE_CLIENT_ID`, `APPLE_CLIENT_ID`; authorization-code akışı kullanılacaksa ayrıca `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY_PATH`.
- Strava: `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET`, `STRAVA_API_BASE_URL`, `STRAVA_REDIRECT_URI`, `STRAVA_WEBHOOK_VERIFY_TOKEN`, `STRAVA_SUBSCRIPTION_ID`.
- E-posta: `EMAIL_FROM`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `PUBLIC_APP_URL`.
- Depolama: `S3_ENDPOINT`, `S3_PUBLIC_URL`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_FORCE_PATH_STYLE`.

`JWT_SECRET` en az 32 rastgele byte, `DATA_ENCRYPTION_KEY` tam 32 byte base64 olmalıdır. Production değerleri repoya yazılmaz.

Google OAuth istemcisinde yetkili JavaScript kaynakları `http://localhost:3000` ve `https://herzamanaktif.com` olarak tanımlanmıştır. Mevcut backend Google Identity Services tarafından frontend'e verilen ID tokenını `POST /api/v1/auth/login` veya `POST /api/v1/auth/register` üzerinden doğrular; Google redirect callback endpointi kullanmaz. Google Console'daki `http://localhost:8000/auth/google/callback` ve `https://api.herzamanaktif.com/auth/google/callback` kayıtları ancak ileride authorization-code redirect akışı uygulanırsa kullanılacaktır.

Apple audience değeri `com.herzamanaktif.com` olarak yapılandırılmıştır. Web tabanlı Sign in with Apple için bu identifier'ın Apple Developer hesabında bir **Services ID** olarak yapılandırılması ve ana App ID ile ilişkilendirilmesi gerekir. Apple panelindeki production return URL tam olarak `https://api.herzamanaktif.com/api/v1/auth/apple/callback` olmalıdır. Yalnızca native App ID oluşturulmuş olması web girişini tamamlamaz.

Apple Team ID `5UT4GC78G4`, Key ID `DDYB2M59ZX` olarak belirlenmiştir. `.p8` anahtarı repoya veya container imajına kopyalanmaz; production secret volume/secret manager üzerinden `APPLE_PRIVATE_KEY_PATH` konumuna bağlanır. Yerel `secrets/` klasörü ve tüm `.p8` dosyaları Git tarafından dışlanır.

Frontend Apple girişini `GET /api/v1/auth/apple/authorize` ile başlatır. Apple, `application/x-www-form-urlencoded` gövdeyi `POST /api/v1/auth/apple/callback` adresine gönderir. Backend imzalı ve 10 dakika geçerli `state`, rastgele `nonce`, tek kullanımlık authorization code değişimi ve Apple ID token doğrulaması uygular. Callback yanıtındaki doğrulanmış `idToken`, mevcut login/register akışında kullanılır.

Strava, yeni `https://api-v3.strava.com` API adresini 4 Ocak 2027'de kullanıma açacağını duyurdu. O tarihe kadar varsayılan `https://www.strava.com/api/v3` kalır; geçiş döneminde `STRAVA_API_BASE_URL` staging ortamında doğrulandıktan sonra production değeri değiştirilmelidir.

## Yedekleme

```bash
sh scripts/db-backup.sh
```

Yedekleri şifreli, erişim kontrollü ve farklı bir lokasyonda tutun. Düzenli geri yükleme tatbikatı yapın.

## Geri yükleme

Bakım penceresinde boş hedef veritabanına:

```bash
sh scripts/db-restore.sh /path/to/club-YYYYMMDDTHHMMSSZ.dump
```

Önce staging üzerinde doğrulayın. Production geri yüklemesi veri kaybı yaratabileceği için onaylı runbook olmadan uygulanmamalıdır.

## Sürekli doğrulama

`.github/workflows/ci.yml`; Node 22 üzerinde PostgreSQL, Redis ve MinIO'yu başlatır, migration'ları gerçek test veritabanına uygular ve build, birim testleri ile entegrasyon testlerini çalıştırır. Workflow herhangi bir repository secret kullanmaz; yalnız CI'ya özel geçici değerlerle çalışır.

## Queue operasyonu

`GET /api/v1/admin/queues` failed/delayed sayılarını gösterir. `POST /api/v1/admin/queues/:queue/:jobId/retry` yalnızca Super Admin içindir. Alarm eşikleri production gözlemleme sisteminde tanımlanmalıdır.
