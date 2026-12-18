# Her Zaman Aktif Club — İlerleme ve Eksikler Raporu

Rapor tarihi: 18 Aralık 2026  
Kapsam: Backend, güvenlik, test, dış servisler, production hazırlığı ve frontend teslim hazırlığı  
Ana gereksinim: `her-zaman-aktif-club.md`

## 1. Yönetici özeti

Her Zaman Aktif Club backendinin çekirdek işlevleri geliştirilmiş ve gerçek PostgreSQL üzerinde test edilmiştir. Üyelik, profil, Strava bağlantı altyapısı, aktivite değerlendirme, puan aktivasyonu, ödül siparişi, admin RBAC, e-posta kuyruğu, ürün görselleri, sağlık kontrolleri, Docker ve yedekleme altyapısı hazırdır.

Sistem henüz canlıya hazır kabul edilmemelidir. En önemli engeller Strava'nın ödül modeline yazılı onayı, Strava veri saklama/silme uyumu, gerçek Strava ve SMTP bilgileri, production nesne depolama, gerçek domain üzerinde Google/Apple testleri, hukuki metinler ve frontend geliştirmesidir.

| Alan | Durum | Açıklama |
|---|---|---|
| Çekirdek backend | Hazır | İş kuralları ve API'ler uygulanmış durumda |
| Veritabanı | Hazır | PostgreSQL, Prisma ve 4 migration mevcut |
| Puan motoru | Hazır ve testli | Eşzamanlılık, çift harcama, iade ve negatif bakiye testli |
| Google OAuth | Yapılandırıldı, canlı test bekliyor | Client ID mevcut; gerçek production token testi yapılmadı |
| Apple OAuth | Yapılandırıldı, canlı test bekliyor | Services/Team/Key ve callback kodu hazır; production domain testi yapılmadı |
| Strava | Kod ve retention hazır, dış onay/bilgi bekliyor | Client bilgileri, webhook ve yazılı kullanım onayı yok |
| E-posta | Altyapı hazır, sağlayıcı bekliyor | Queue/retry/recovery hazır; SMTP yok |
| Ürün görselleri | Yerelde hazır | MinIO testli; production S3 yok |
| Admin panel backend | Hazır | RBAC ve audit log uygulanmış durumda |
| Production altyapısı | Büyük ölçüde hazır | Docker, health, CI tanımı, backup/restore hazır; gerçek sunucuya dağıtılmadı |
| Frontend/UI | Geliştirilmedi | UI rehberi hazır; tasarımcı teslimi ve frontend uygulaması bekleniyor |
| Hukuk ve politika | Bekliyor | KVKK, üyelik, satış/iade ve Strava izinleri tamamlanmadı |

## 2. Tamamlanan backend çalışmaları

### 2.1 Mimari ve altyapı

- NestJS ve TypeScript ile modüler REST backend
- PostgreSQL ve Prisma ORM
- Redis ve BullMQ
- Swagger/OpenAPI dokümantasyonu
- Docker Compose ile PostgreSQL, Redis ve MinIO
- Production için çok aşamalı Docker imajı
- Merkezi configuration ve environment variable yapısı
- Beş veritabanı migration'ı
- Request ID içeren structured JSON logging
- Merkezi HTTP hata filtresi
- Liveness ve PostgreSQL/Redis readiness endpointleri

### 2.2 Authentication ve kullanıcı yönetimi

- Google ve Apple OIDC token imza, issuer ve audience doğrulaması
- 18 yaş kontrolü
- Zorunlu profil alanları
- Profil görüntüleme ve güvenli profil güncelleme
- OAuth e-posta adresinin profil API'sinden değiştirilememesi
- 15 dakikalık access token
- Hash'lenmiş, 30 günlük ve döndürülen refresh token
- Refresh token reuse tespiti
- Logout ve oturum iptali
- Askıya alınmış/kapalı kullanıcıların engellenmesi
- Adres ekleme, düzenleme, listeleme ve silme
- Siparişte kullanılmış adresin silinmesinin engellenmesi

### 2.3 Sign in with Apple

- Services ID: `com.herzamanaktif.com`
- Team ID ve Key ID environment üzerinden yapılandırıldı
- `.p8` anahtarı Git ve container imajı dışında tutuluyor
- Apple authorization URL üretimi
- Kısa ömürlü imzalı `state`
- Rastgele `nonce`
- `form_post` callback kabulü
- ES256 Apple client-secret üretimi
- Authorization code/token exchange altyapısı
- Apple ID token doğrulaması ve nonce eşleştirmesi
- Hassas callback verilerinin loglardan maskelenmesi

Production return URL'nin Apple panelinde şu değerle kayıtlı olması gerekir:

`https://api.herzamanaktif.com/api/v1/auth/apple/callback`

### 2.4 Strava ve aktivite motoru

- Strava OAuth bağlantı başlatma ve callback
- OAuth state doğrulaması
- Erişim ve refresh tokenlarının AES-256-GCM ile şifrelenmesi
- Token yenileme
- Bağlantı kaldırma ve Strava deauthorize çağrısı
- Webhook doğrulama ve subscription ID kontrolü
- Webhook olaylarını BullMQ üzerinden işleme
- Tekrarlanan webhook olaylarında idempotency
- Delete-before-create olay sırası için tombstone
- Aktivite güncelleme ve silme işleme
- Desteklenen spor eşlemeleri
- İstanbul gün sınırı
- `moving_time > 1800` kontrolü
- Günlük ilk iki uygun aktivite kuralı
- Silinen/geçersiz aktivitenin puanını geri alma
- Yeniden bağlanma ve eski aktivite kabul etmeme kuralları
- Yedi günlük kaynak-veri minimizasyon worker'ı
- Ham provider kimliklerinin HMAC kör indekse dönüştürülmesi
- Bağlantı kaldırmada provider bağlantısı ve aktivite ayrıntılarının anlık temizlenmesi
- Temizlik sonrasında puan defteri, sipariş geçmişi ve bekleyen aktivasyonların korunması

Strava kodu dış servis bilgileri olmadığı için gerçek Strava hesabıyla doğrulanmamıştır.

### 2.5 Puan motoru

- Her uygun aktivite için 1 puanlık bekleyen hak
- Yedi günlük aktivasyon süresi
- Her aktivite için ayrı ve hash'lenmiş aktivasyon tokenı
- Aktivasyon tokenının şifreli recovery kopyası
- Tek kullanımlık/idempotent aktivasyon
- Değiştirilemez puan defteri
- Kazanma, harcama, iade ve aktivite geri alma kayıt tipleri
- Negatif bakiye desteği
- Kullanıcı/admin tarafından manuel puan müdahalesi olmaması
- Delayed expiry işi ve periyodik veritabanı sweeper yedeği

### 2.6 Ödül ve sipariş sistemi

- Halka açık ödül listesi ve ürün detayı
- Tek ürünle doğrudan sipariş
- Kullanıcıya ait sipariş listesi ve detayı
- Adres seçimi
- Sipariş anındaki adresin immutable kopyası
- Idempotency-Key zorunluluğu
- Serializable transaction ile atomik puan harcama
- Yetersiz bakiyenin reddedilmesi
- Eşzamanlı siparişlerde çift harcama koruması
- Alındı, hazırlanıyor, kargoya verildi, teslim edildi ve iptal edildi durumları
- Kargoya verilmeden kullanıcı iptali
- Tek seferlik otomatik puan iadesi
- Kargo firması ve takip numarası yönetimi

Sepet, stok, ürün varyantı ve finansman özellikle kapsam dışında bırakılmıştır.

### 2.7 Ürün görselleri

- S3 uyumlu nesne depolama servisi
- Yerel MinIO
- Ürün görseli yükleme, değiştirme ve silme
- JPEG, PNG ve WebP allowlist
- 5 MB dosya boyutu sınırı
- Eski görselin nesne depolamadan kaldırılması

### 2.8 Admin ve RBAC

- `SUPER_ADMIN`
- `USER_MANAGER`
- `PRODUCT_MANAGER`
- `ORDER_MANAGER`
- `ANALYST`
- Güvenli ilk Super Admin bootstrap komutu
- Varsayılan admin parolası kullanılmaması
- Son Super Admin'in yetkisinin kaldırılmasının engellenmesi
- Kullanıcı liste/detay/durum yönetimi
- Ürün ve görsel yönetimi
- Sipariş ve kargo yönetimi
- Son 30 günlük aktif kullanıcı dahil analitik metrikleri
- Queue durum ve failed job retry işlemleri
- Kritik admin işlemleri için audit log
- Herhangi bir manuel puan API'sinin bulunmaması

### 2.9 E-posta ve queue dayanıklılığı

- Aktivasyon e-postası queue'su
- Beş denemeli retry
- Failed job görünürlüğü
- İlk enqueue başarısızlığında şifreli token recovery
- Recovery worker
- Aktivasyon süresi sonu delayed job
- DB tabanlı expiry sweep yedeği

SMTP bilgileri olmadığı için gerçek e-posta gönderimi doğrulanmamıştır.

## 3. Güvenlik durumu

Uygulanan kontroller:

- JWT ve refresh token güvenliği
- Backend RBAC
- DTO validation, whitelist ve bilinmeyen alan reddi
- Global rate limiting: dakikada 120 istek
- Auth uçlarında dakikada 10 istek
- Helmet güvenlik headerları
- CORS allowlist
- OAuth, refresh ve aktivasyon tokenlarının loglardan maskelenmesi
- Strava webhook subscription doğrulaması
- Idempotent kritik işlemler
- Serializable transaction kullanımı
- Secret dosyalarının Git dışında tutulması
- Production container'ın root olmayan kullanıcıyla çalışması
- Request ID ve merkezi hata yönetimi

Bilinen güvenlik/operasyon riskleri:

- BullMQ `semver` zincirinde iki orta seviye dependency bildirimi
- Build/migration araçlarının lockfile taramasında Prisma CLI zincirine ait dört yüksek bildirim
- Production secret manager/KMS henüz bağlı değil
- WAF/reverse proxy/TLS production ortamında kurulmadı
- Görsel zararlı içerik taraması ve yeniden kodlama hattı yok
- Strava retention uygulandı; yeterliliği yazılı Strava/hukuk onayıyla doğrulanmadı

## 4. Test ve doğrulama durumu

Son yerel doğrulama: 18 Aralık 2026.

| Kontrol | Sonuç |
|---|---|
| TypeScript/Nest build | Başarılı |
| Birim testleri | 16/16 başarılı |
| HTTP entegrasyon testleri | 10/10 başarılı |
| PostgreSQL/MinIO iş kuralı testleri | 9/9 başarılı |
| Toplam e2e | 19/19 başarılı |
| PostgreSQL migration | 5/5 uygulanmış |
| Production Docker build | Başarılı |
| PostgreSQL/Redis readiness | `ready` |
| MinIO görsel yükleme/silme | Başarılı |
| PostgreSQL backup | Başarılı |
| Geçici veritabanına restore tatbikatı | Başarılı |
| Apple `.p8` PKCS8 doğrulaması | Başarılı |
| Gerçek Google girişi | Bekliyor |
| Gerçek Apple girişi | Bekliyor |
| Gerçek Strava akışı | Bekliyor |
| Gerçek SMTP gönderimi | Bekliyor |
| Production S3 testi | Bekliyor |

Gerçek PostgreSQL üzerinde test edilen kritik senaryolar:

- Günlük ilk iki uygun aktivite
- Üçüncü aktivitenin reddedilmesi
- Delete-before-create webhook sırası
- Eşzamanlı puan aktivasyonu
- Çift puan kazanmanın engellenmesi
- Eşzamanlı sipariş ve çift harcama koruması
- Çift iptal/iadenin engellenmesi
- Aktivite geri alımı ve negatif bakiye
- Sipariş sahipliği izolasyonu
- Refresh rotasyonu ve reuse tespiti
- Admin RBAC
- Manuel puan API'sinin bulunmaması

## 5. Production ve operasyon durumu

Tamamlananlar:

- Production Dockerfile
- Production Docker Compose
- Ayrı migration servisi
- PostgreSQL ve Redis persistent volume
- Health/readiness endpointleri
- Structured logging
- Queue monitoring/retry API'leri
- GitHub Actions CI workflow tanımı
- Çalıştırılabilir backup/restore araçları
- Gerçek yerel backup/restore tatbikatı
- Environment variable dokümantasyonu

Henüz doğrulanmayanlar:

- GitHub Actions workflow'un gerçek GitHub repository üzerinde ilk çalışması
- Production sunucu kurulumu
- DNS ve TLS
- Reverse proxy/WAF
- Production secret manager
- Merkezi log ve alarm servisi
- Otomatik zamanlanmış/veri merkezi dışı yedekleme
- Production geri yükleme tatbikatı

## 6. Hazır belgeler

- `README.md`
- `BACKEND_AUDIT.md`
- `SECURITY.md`
- `TEST_REPORT.md`
- `DEPLOYMENT.md`
- `.env.example`
- `UI_GUIDE.md`
- `docs/open-decisions.md`
- Bu rapor: `PROJECT_STATUS_REPORT.md`

## 7. Eksikler ve canlıya çıkış engelleri

### P0 — Canlıya çıkmadan zorunlu

1. **Strava yazılı onayı**  
   Aktivite karşılığı puan ve fiziksel ödül modelinin Strava API koşullarına uygun olduğuna dair yazılı onay alınmalı.

2. **Strava kimlik bilgileri ve webhook**  
   Client ID, Client Secret, webhook verify token ve gerçek subscription ID sağlanmalı.

3. **Strava retention yaklaşımının dış onayı**  
   Yedi günlük minimizasyon ve bağlantı kaldırma temizliği uygulanmıştır. HMAC kör indeks ve saklanan Club muhasebe kayıtlarının Strava koşulları ile hukuki yükümlülüklere uygunluğu yazılı olarak doğrulanmalıdır.

4. **Production domain ve OAuth testi**  
   `api.herzamanaktif.com` yayınlanmalı; Google ve Apple gerçek kullanıcı girişleri uçtan uca test edilmeli.

5. **SMTP sağlayıcısı**  
   SMTP/API bilgileri, gönderen adresi ve destek e-postası sağlanmalı; teslimat, retry ve spam itibarı test edilmeli.

6. **Production nesne depolama**  
   Yönetilen S3 veya güvenli MinIO sağlanmalı; bucket politikası, erişim ve yedekleme ayarlanmalı.

7. **Production secret yönetimi**  
   JWT, veri şifreleme anahtarı, Apple `.p8`, SMTP, Strava ve S3 bilgileri secret manager/KMS üzerinden bağlanmalı.

8. **Hukuki metinler**  
   KVKK, üyelik, çerez, mesafeli satış, teslimat ve iade metinleri hukuk incelemesinden geçmeli.

9. **Frontend**  
   Responsive ziyaretçi, üye ve admin arayüzü geliştirilmelidir. Şu anda yalnız UI/UX rehberi vardır.

### P1 — Production kalitesi için yüksek öncelik

- Merkezi monitoring, hata takibi ve alarm
- Reverse proxy, TLS ve WAF
- S3 görsel yeniden kodlama/zararlı içerik taraması
- Production yedekleme otomasyonu ve periyodik restore tatbikatı
- Load, stress ve soak testleri
- Gerçek queue failure/SMTP kesinti tatbikatı
- Google/Apple hesap kapatma veya provider erişim iptali senaryoları
- Apple private relay e-posta teslimatının doğrulanması
- CI'ın GitHub üzerindeki ilk başarılı çalışması

### P2 — Sonraki sürüme bırakılabilecekler

- Sepet
- Stok yönetimi
- Beden, renk ve numara varyantları
- Sponsor kodu
- Challenge
- Bonus puan
- Referans sistemi
- Premium üyelik
- Native mobil uygulama
- Kargo API entegrasyonu

Bu maddeler ilk sürümün zorunlu kapsamı değildir.

## 8. Kullanıcıdan/dış ekiplerden gerekenler

| Gereken | Durum |
|---|---|
| Google Client ID | Sağlandı |
| Apple Services ID | Sağlandı |
| Apple Team ID ve Key ID | Sağlandı |
| Apple `.p8` | Sağlandı ve güvenli klasörde |
| Apple production return URL kaydı | Kullanıcı tarafından teyit edilmeli |
| Strava Client ID/Secret | Bekleniyor |
| Strava webhook bilgileri | Bekleniyor |
| Strava yazılı kullanım onayı | Bekleniyor |
| SMTP sağlayıcı bilgileri | Bekleniyor |
| Gönderen/destek e-posta adresi | Bekleniyor |
| Production S3/MinIO | Bekleniyor |
| Production sunucu/hosting | Bekleniyor |
| DNS erişimi | Bekleniyor |
| Ürün kataloğu, görseller ve puanlar | Bekleniyor |
| Kargo firmaları | Bekleniyor |
| Hukuki metinler | Bekleniyor |
| Tasarımcı UI teslimi | Bekleniyor |

## 9. Kesinleşmemiş veya geçici kararlar

- İlk sürümde sepet yerine doğrudan tek ürün siparişi uygulanmıştır.
- Aktivasyon süresi aktivitenin sisteme uygun kaydedildiği anda başlar.
- Geç gelen aktiviteler günlük ilk iki hakkı geriye dönük değiştirmez.
- İlk iki aktiviteden biri silinse bile üçüncü aktivite sonradan hak kazanmaz.
- Strava bağlantısı kaldırıldığında bekleyen haklar süre sonuna kadar geçerlidir.
- Yeniden bağlantı yalnız yeni bağlantı zamanından sonraki aktiviteleri kabul eder.
- Geri alınan aktivite sonradan yeniden uygun olsa bile otomatik puan üretmez.
- Aktif kullanıcı son 30 günde en az bir aktivitesi olan kullanıcıdır.
- Kargo ücretini Club karşılar.
- Adres sayısı için ilk sürümde yapay limit yoktur.

Bu kararlar `docs/open-decisions.md` içinde ayrı tutulmaktadır.

## 10. Önerilen devam sırası

1. Strava başvurusunu, retention yaklaşımı ve ödül modeli için yazılı kullanım onayını al.
2. SMTP sağlayıcısını bağla ve gerçek e-posta testini yap.
3. Production S3 ve secret manager bağlantısını tamamla.
4. API'yi `api.herzamanaktif.com` üzerinde TLS ile yayınla.
5. Google ve Apple gerçek giriş testlerini tamamla.
6. Tasarımcı teslimiyle frontend ve admin panelini geliştir.
7. Hukuki metinleri yerleştir.
8. Load/security/restore testlerini production benzeri staging ortamında çalıştır.
9. Kontrollü pilot kullanıcı grubuyla yayına geç.

## 11. Sonuç

Proje backend açısından prototip seviyesini geçmiş, testli bir uygulama temelidir. Çekirdek puan ve sipariş kuralları uygulanmıştır. Ancak dış servislerin gerçek bağlantıları, Strava politika uyumu, production altyapısı, hukuk ve frontend tamamlanmadan sistem canlı ve kullanıma hazır olarak değerlendirilmemelidir.
