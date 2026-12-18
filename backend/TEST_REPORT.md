# Test Raporu

## Otomatik testler

- Son doğrulama: 18 Aralık 2026.
- Build: başarılı.
- Birim: 16/16 başarılı.
- HTTP entegrasyon: Apple state/nonce authorize akışı, geçersiz callback reddi, auth koruması, profil güncelleme/alan whitelist'i, validation, refresh rotasyonu/reuse, logout ve RBAC dahil 10/10 başarılı.
- PostgreSQL/MinIO iş kuralı entegrasyonu: Strava retention ve bağlantı kaldırma temizliği dahil 9/9 başarılı.
- Toplam e2e: 19/19 başarılı.
- Production Docker imajı: başarılı build; gerçek PostgreSQL ve Redis ile `/api/v1/health/ready` sonucu `ready`.
- Runtime kurulu bağımlılık ağacı: Prisma CLI ve ona bağlı yüksek bildirimli paketler imajda yok; BullMQ zincirinde 2 orta seviye bildirim kalıyor. Lockfile taraması build/migration araçlarındaki 4 yüksek bildirimi ayrıca raporlar.
- CI workflow: PostgreSQL, Redis ve MinIO ile migration, build, unit ve e2e adımları tanımlandı.
- Yedekleme: gerçek PostgreSQL'den custom-format dump üretildi ve içerik kataloğu doğrulandı.
- Geri yükleme tatbikatı: geçici `club_restore_test` veritabanına başarıyla geri yüklendi, 5 migration kaydı doğrulandı ve geçici veritabanı kaldırıldı.

Gerçek PostgreSQL üzerinde doğrulanan kritik senaryolar:

- Günün ilk iki uygun aktivitesi hak kazanır, üçüncü kazanmaz.
- Delete-before-create tombstone aktivitenin sonradan puan kazanmasını engeller.
- Aynı aktivasyon tokenıyla eşzamanlı isteklerde yalnızca bir puan yazılır.
- Aynı bakiye ile eşzamanlı iki siparişte çift harcama olmaz.
- Eşzamanlı iptalde yalnızca bir iade kaydı oluşur.
- Aktivite geri alımı bakiyeyi negatife düşürebilir.
- Refresh token rotasyonu, reuse tespiti ve logout çalışır.
- Yedi gün sonunda ham Strava verisi temizlenirken HMAC kör indeks üzerinden webhook eşleştirmesi sürer.
- Strava bağlantısı kaldırıldığında provider kimlikleri ve kaynak detayları temizlenir; bekleyen aktivasyon hakkı korunur.

## Çalıştırma

```bash
npm test
DATABASE_URL=postgresql://club:club@localhost:5432/club_test STRAVA_SUBSCRIPTION_ID=test-sub npm run test:e2e
```

Google ve Apple uygulama tanımları yerelde yapılandırılmıştır ancak gerçek production domaininde tarayıcıyla doğrulanmamıştır. Gerçek Strava, SMTP ve production S3 testleri kimlik bilgileri olmadığı için yapılmamıştır.
