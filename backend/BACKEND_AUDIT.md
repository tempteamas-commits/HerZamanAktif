# Backend Teknik Denetimi

Denetim tarihi: 17 Aralık 2026. Ana kaynak: `her-zaman-aktif-club.md`.

## Sonuç

Çekirdek iş kuralları uygulanmıştır: 18+, Google/Apple kimliği, zorunlu Strava bağlantısı, dört spor, `moving_time > 1800`, İstanbul gün sınırı, günlük ilk iki uygun aktivite, yedi günlük aktivasyon, değiştirilemez puan defteri, negatif bakiye, tek ürün siparişi, otomatik harcama/iade ve admin puan müdahalesinin olmaması.

## Denetimde düzeltilen önemli bulgular

- **Kritik:** Sipariş idempotency anahtarı kullanıcı kimliğini içermiyordu. Anahtar artık kullanıcıya bağlıdır; kullanıcılar arası sipariş sızıntısı kapatıldı.
- **Kritik:** Delete webhook create webhook'tan önce gelirse aktivite sonradan puan kazanabiliyordu. Provider tombstone kaydı eklendi.
- **Yüksek:** Strava webhook POST abonelik kimliği doğrulanmıyordu. `STRAVA_SUBSCRIPTION_ID` zorunlu kontrolü eklendi.
- **Yüksek:** Global rate limiting yoktu. Dakikada 120, auth uçlarında dakikada 10 istek sınırı eklendi.
- **Yüksek:** İlk Super Admin güvenli kurulamıyordu. Yalnızca doğrulanmış mevcut kullanıcıyı yetkilendiren tek kullanımlık komut eklendi.
- **Orta:** CORS tamamen kapalıydı. Açık origin yerine environment allowlist kullanılıyor.
- **Orta:** Readiness yalnızca sabit `ok` dönüyordu. PostgreSQL ve Redis canlı kontrolü eklendi.
- **Orta:** Merkezi hata/log standardı yoktu. Request ID, JSON log ve hassas alan maskeleme eklendi.
- **Orta:** Failed queue işleri görünür değildi. Queue durum ve kontrollü retry admin uçları eklendi.
- **Orta:** Ürün görsel depolama yoktu. S3 uyumlu yükleme/silme ve tür/boyut kontrolü eklendi.
- **Tamamlama:** Güvenli profil güncelleme, kullanıcıya özel sipariş liste/detay uçları ve son 30 günlük aktif kullanıcı analitiği eklendi.
- **Production:** GitHub Actions CI hattı ile çalıştırılabilir PostgreSQL yedekleme/geri yükleme araçları eklendi; gerçek yerel veritabanında geri yükleme tatbikatı tamamlandı.
- **Gizlilik:** Yedi günlük Strava kaynak-veri minimizasyonu, HMAC kör indeksleri ve bağlantı kaldırmada anlık provider veri temizliği eklendi. Puan defteri ile sipariş kayıtları korunur.

## Gereksinim farkları ve kalan riskler

- Google Client ID ile Apple Services/Team/Key bilgileri ve yerel `.p8` yapılandırılmıştır; gerçek tarayıcı OAuth akışları production domaininde henüz doğrulanmamıştır. Strava, SMTP ve production S3 kimlik bilgileri yoktur.
- E-posta işi 5 kez retry eder. İlk enqueue başarısız olursa token şifreli olarak veritabanında kalır ve recovery worker yeniden kuyruğa alır. Süre sonu delayed job'ı için de periyodik DB sweeper yedektir.
- Strava ham aktivite kimliği, hareket süresi ve kesin zamanları yedi gün sonra günlük worker ile temizlenir. Aktif bağlantıda webhook eşleştirmesi için geri çevrilemez HMAC kör indeks tutulur; bağlantı kaldırıldığında bu bağlantı da temizlenir. Yazılı Strava onayı ve hukuk incelemesi yine zorunludur.
- Strava ödül temelli kullanım modeline açık izin vermemektedir. Yazılı Strava onayı canlıya çıkış engelidir.
- Strava'nın duyurduğu yeni API adresi 4 Ocak 2027'de kullanıma açıldığında geçiş test edilmelidir. Adres `STRAVA_API_BASE_URL` ile yapılandırılabilir hale getirildi.
- Sepet, stok, varyant ve finansman bilinçli olarak zorunlu hale getirilmemiştir.
- Aktif kullanıcı tanımı ve diğer kesinleşmemiş uç durumlar `docs/open-decisions.md` içindedir.

## Strava resmî kaynakları

- API Agreement: https://www.strava.com/legal/api
- API Policy: https://www.strava.com/legal/api_policy
- Developer portal: https://developers.strava.com/
- Developer changelog: https://developers.strava.com/docs/changelog/

Policy; kullanıcı verisini yalnızca ilgili kullanıcıya göstermeyi, silmeleri en geç 48 saatte yansıtmayı, yetki iptalinde veriyi silmeyi ve cache'i yedi günle sınırlandırmayı gerektirir. Ödül modeli için açık bir izin tespit edilmedi.
