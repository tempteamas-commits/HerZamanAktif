# Açık kararlar ve geçici varsayımlar

Bu dosya kesinleşmiş iş kurallarından ayrı tutulur. Varsayımlar yapılandırılabilir veya izole edilmiştir.

- İlk sürümde sepet yoktur; tek ürün doğrudan sipariş edilir. Bu, gereksinimdeki öneriyi ilerlemeyi engellemeyen teknik varsayım olarak uygular.
- Aktivasyon süresi, aktivitenin sisteme ilk kez uygun olarak kaydedildiği anda başlar.
- Geç gelen aktiviteler `endedAt` sırasına göre günlük ilk iki uygun aktiviteyi geriye dönük değiştirmez; ilk işlenen iki hak korunur.
- İlk iki aktiviteden biri silinirse günün üçüncü aktivitesi geriye dönük hak kazanmaz.
- Bağlantı kaldırıldığında bekleyen aktivasyon hakları doğal son kullanma tarihine kadar geçerlidir.
- Yeniden bağlanma yalnızca yeni bağlantı zamanından sonraki aktiviteleri kabul eder.
- Uygunsuz hale gelip geri alınan aktivite sonradan yeniden uygun olsa bile otomatik tekrar puan üretmez; manuel inceleme süreci henüz tanımlı değildir.
- Kullanıcı başına adres sayısı için ilk sürümde yapay limit uygulanmaz.
- “Aktif kullanıcı” analitik metriği şimdilik son 30 günde en az bir aktivitesi olan kullanıcıdır.
- Kargo ücreti Club tarafından karşılanır; sipariş modelinde kullanıcıya ücret alanı yoktur.
- Stok, varyant, finansman, sponsor, challenge, bonus, referans ve premium üyelik kapsam dışıdır.
- Strava spor eşlemesi şimdilik dar tutulur: Run/VirtualRun/TrailRun → Running; Ride/VirtualRide/MountainBikeRide/GravelRide → Cycling; Padel → Padel; WeightTraining/Workout/Crossfit → Fitness. Diğer türler izinler ve ürün kararı doğrulanana kadar puan kazanmaz.

## Canlıya çıkış bağımlılıkları

Google ve Apple uygulama tanımları yerel olarak yapılandırılmıştır ancak production domaininde gerçek kullanıcıyla doğrulanmamıştır. Strava OAuth/webhook, e-posta sağlayıcısı ve production nesne depolama kimlik bilgileri yoktur. Strava’nın ödül amaçlı kullanıma izni, spor türü eşlemeleri ve veri silme/saklama koşulları doğrulanmadan canlı entegrasyon kabul edilmemelidir. KVKK, mesafeli satış/iade, vergi ve üyelik metinleri ayrıca hukuk incelemesi gerektirir.
