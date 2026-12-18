# Güvenlik

## Uygulanan kontroller

- Google/Apple OIDC issuer, audience ve JWKS imza doğrulaması.
- Apple web akışında kısa ömürlü imzalı `state`, rastgele `nonce`, beş dakika geçerli tek kullanımlık code exchange ve ES256 client-secret.
- 15 dakikalık JWT; 30 günlük hash'lenmiş ve döndürülen refresh tokenlar.
- Refresh rotasyonu, reuse tespiti ve oturum iptali.
- AES-256-GCM ile Strava token şifreleme.
- Backend RBAC ve son Super Admin'in silinmesini engelleme.
- Global validation whitelist, bilinmeyen alan reddi ve DTO doğrulaması.
- Helmet, CORS allowlist, request rate limiting ve auth için daha sıkı limit.
- JSON loglar; Authorization, cookie, OAuth tokenı, refresh tokenı ve aktivasyon tokenı redacted.
- Webhook subscription ID doğrulaması, idempotent iş kimliği ve delete tombstone.
- Dosya yüklemede JPEG/PNG/WebP allowlist ve 5 MB sınırı.
- Secret dosyaları Git dışında; `.env` repoya alınmaz.

## Super Admin bootstrap

Önce kullanıcı Google/Apple ile normal şekilde kayıt olmalıdır. Sistemde hiç Super Admin yokken:

```bash
npm run admin:bootstrap -- user@example.com
```

Komut parola oluşturmaz, doğrulanmamış kullanıcıyı kabul etmez ve mevcut Super Admin varsa çalışmaz. Sonraki rol atamaları yalnızca `SUPER_ADMIN` korumalı API üzerinden yapılır.

## Kalan güvenlik işleri

- Production secret manager/KMS bağlanmalı; `.env.production` sunucuda elle yönetilmemeli.
- WAF/reverse proxy rate limit ve TLS yapılandırılmalı.
- S3 zararlı içerik taraması ve image re-encode hattı eklenmeli.
- Sürekli çalışan API runtime imajı geliştirme ve optional bağımlılıkları içermez. İmajın kurulu bağımlılık ağacında Prisma CLI, `@prisma/config`, `deepmerge-ts` ve `effect` yoktur; bunlara ait dört yüksek bildirim yalnız lockfile ile build/migration aracında görünür. Runtime'da BullMQ'nun `semver` zincirine ait iki orta seviye bildirim kalmıştır. Kırıcı ana sürüm yükseltmeleri kontrollü ayrı çalışma gerektirir.
- Strava kaynak-veri minimizasyonu ve bağlantı kaldırma temizliği uygulanmıştır; bunun Strava şartları ve hukuki yükümlülüklerle yeterliliği yazılı onayla doğrulanmadan canlıya çıkılmamalıdır.
