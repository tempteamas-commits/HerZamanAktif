# Her Zaman Aktif Club — Backend proje gereksinimleri

Bu belge geliştirme sohbetine aktarılmak üzere hazırlanmıştır. Kullanıcı tarafından belirlenen kurallar aşağıdadır. AA Drink (https://aa-drink.com/) işleyiş açısından referanstır; marka ve yazılım kopyalanmayacaktır.

## 1. Amaç ve kapsam
- Spor yapan insanların hiçbir bedel ödemeden fiziksel spor ürünleri kazanabileceği bir topluluk oluşturmak.
- Hedef kitle tüm sporcular; üyelik ücretsiz, minimum yaş 18. Başka üyelik kısıtı yok.
- İlk dört spor ve hediye kategorisi: Running (Koşu), Cycling (Bisiklet), Padel, Fitness.
- Kullanıcılar yalnızca kendi aktivitelerini ve puanlarını görür; sosyal profil veya diğer üyelerin aktiviteleri yok.
- İlk sürüm responsive web sitesi; native mobil uygulama yok. Geçici işlevsel UI kullanılacak, tasarımcı daha sonra animasyonlu UI sağlayacak. Öncelik backend; arayüzden bağımsız API.

## 2. Kimlik ve üyelik
- Google ve Apple ile giriş.
- Zorunlu profil bilgileri: ad, soyad, doğum tarihi, telefon, e-posta, şehir, ilgilenilen spor dalları.
- 18 yaş kontrolü.
- Üyelik akışında spor uygulaması bağlamak zorunlu.
- İlk sürüm yalnızca Strava; ileride diğer sağlayıcılar eklenebilir.
- Aynı anda yalnızca bir spor uygulaması bağlı olabilir.
- Bir Strava hesabı yalnızca bir Club hesabına bağlanabilir.
- Yalnızca bağlantı kurulduktan sonra yapılan aktiviteler geçerli; geçmiş aktiviteler puan kazandırmaz.
- Bağlantı kaldırıldığında önceden aktif edilmiş puanlar korunur.

## 3. Aktivite ve puan kuralları
- Desteklenen spor kategorilerindeki her geçerli aktivite 1 puan kazandırır.
- Strava moving_time (hareket süresi) kesinlikle 1800 saniyeden uzun olmalı; tam 30 dakika geçersiz.
- Günlük maksimum iki aktivite, iki puan. Aynı spor dalında iki ayrı aktivite kabul edilir.
- Günün ilk iki uygun aktivitesi hak kazanır; üçüncü ve sonrası kazanmaz.
- Gün sınırı Türkiye saati (Europe/Istanbul, UTC+3), gece 00.00. Gece yarısını geçen aktivite bittiği güne aittir.
- Manuel olarak Strava'ya eklenen aktiviteler ilk sürümde kabul edilir; ileride değişebilir.
- Aynı aktivite tekrar puan kazandıramaz.
- Puanlar ortak bakiyede birikir; farklı hediye kategorilerinde harcanabilir (önceki kısa yanıt bu şekilde yorumlandı).
- Puan kuralları kodda sabit; admin panelinden değiştirilemez.

## 4. Aktivasyon ve puan yaşam döngüsü
- Uygun aktivite algılandığında 1 puanlık bekleyen aktivasyon hakkı oluşturulur.
- Her uygun aktivite için ayrı bir e-posta gönderilir. E-posta sitedeki aktivasyon alanına yönlendirir.
- Kullanıcı e-posta bağlantısı olmadan kendi panelinden de puanını aktif edebilir.
- 7 gün içinde aktif edilmeyen hak kaybolur. Aktif edilen puanlar süresiz kalır.
- İlk sürümde hatırlatma e-postası yok; tek aktivasyon e-postası yeterli.
- Aktivite silinirse veya hareket süresi 30 dakika ve altına düşürülürse kazanılmış puan otomatik geri alınır.
- Bakiye yetersizse eksiye düşebilir; sonraki kazançlar negatif bakiyeyi kapatır.
- Yöneticiler manuel puan ekleyemez veya düşüremez.
- Kullanıcı paneli: toplam bakiye, aktivasyon bekleyen haklar, geçmiş aktiviteler, puan işlem geçmişi, hediye siparişleri.

## 5. Hediye mağazası
- Yalnızca fiziksel spor ürünleri; dört ayrı kategori.
- Mağaza, ürün detayları ve puan değerleri üye olmayan ziyaretçilere de açık; sipariş için üyelik gerekir.
- Ürünler ilk sürümde tek seçenekli ve standart beden; beden, renk, numara varyantları daha sonra değerlendirilecek.
- İlk sürümde stok takibi planlanmıyor; ileride değerlendirilecek.
- Yeterli bakiye varsa aynı hediye birden fazla kez alınabilir.
- Admin ürün ekleyebilir, düzenleyebilir, kaldırabilir, görsel yükleyebilir ve gerekli puanı değiştirebilir.
- Gerçek ürün listesi ve puan fiyatları henüz belirlenmedi.

## 6. Sipariş ve teslimat
- Yeterli puanla hediye seçildiğinde sipariş otomatik oluşturulur ve puan bakiyeden düşer; ön yönetici onayı yok.
- Kullanıcı teslimat adresini profiline kaydedebilir.
- Kargo ücreti şimdilik Club tarafından karşılanacak; ileride değişebilir.
- Kullanıcı sipariş durumunu panelinden takip eder: sipariş alındı, hazırlanıyor, kargoya verildi, teslim edildi.
- Kargo firması, takip numarası ve durum admin panelinden manuel güncellenir; ilk sürümde kargo API entegrasyonu yok.
- Sipariş durum değişikliklerinde e-posta gönderilmez.
- Kargoya verilmeden önce kullanıcı siparişi iptal edebilir; harcanan puanlar otomatik iade edilir.
- Hasarlı veya yanlış gönderilen ürünler dışında iade/değişim planlanmıyor; mevzuata uygunluğu lansman öncesi doğrulanmalı.
- Sepet sistemi kesinleşmedi. İlk sürüm için doğrudan tek ürün siparişi önerildi, kullanıcı onayı bekliyor.

## 7. Yönetim paneli
- Ürün, sipariş ve kullanıcı yönetimi ayrı yetkilere sahip olacak.
- Super Admin tüm yönetim yetkilerine sahip, yönetici hesapları oluşturabilir ve yetki atayabilir. Manuel puan müdahalesi Super Admin dahil hiçbir yöneticiye verilmez.
- Kullanıcı profili, aktiviteleri, bakiye ve sipariş geçmişi görüntülenebilir.
- Kural ihlali veya hile durumunda kullanıcı hesabı askıya alınabilir veya kalıcı kapatılabilir.
- Ürün yönetimi ve manuel sipariş/kargo yönetimi.
- İstatistikler: toplam üye, aktif kullanıcı, spor dalına göre aktivite sayıları, kazanılan ve harcanan puanlar, bekleyen ve tamamlanan siparişler.
- Destek için e-posta adresi yeterli; ticket sistemi yok.

## 8. Teknik mimari (öneri, kesin kullanıcı kararı değil)
- NestJS + TypeScript, PostgreSQL, Prisma, Redis + BullMQ, REST API + Swagger, Docker Compose, Jest.
- Modüller: Auth, Users, Strava, Activities, Points, Rewards, Orders, Addresses, Email, Admin, RBAC, Analytics, Audit Logs.
- Strava OAuth ve webhook/senkronizasyon; sağlayıcı adaptörü ile gelecekte yeni spor uygulamaları eklenebilmeli.
- Puan hareketleri değiştirilemez işlem defteriyle izlenmeli; kazanma, harcama, iptal iadesi ve aktivite geri alımı ayrı işlem türleri olmalı.
- Tekrarlanan webhook, aktivasyon ve sipariş istekleri idempotent olmalı. Puan harcama ve sipariş oluşturma atomik transaction içinde yapılmalı; eşzamanlı istekler bakiyeyi hatalı düşürmemeli.
- Yetki kontrolleri backend'de uygulanmalı. Kritik admin işlemleri audit log ile izlenmeli.
- Önerilen geliştirme sırası: veri modeli ve altyapı; auth/profil; Strava ve aktivite motoru; puan aktivasyonu/e-posta; mağaza ve sipariş; admin/RBAC; testler; geçici UI.

## 9. Test edilmesi gereken temel senaryolar
- 1800 saniye: 0 puan; 1801 saniye: 1 bekleyen hak.
- Aynı gün iki uygun aktivite: iki hak; üçüncü: sıfır ek hak.
- Aynı spor dalında iki farklı aktivite kabul edilir.
- Gece yarısını geçen aktivite bitiş gününe yazılır.
- Bağlantı öncesi aktivite kabul edilmez; aynı Strava hesabı ikinci Club hesabına bağlanamaz.
- Her uygun aktivite ayrı e-posta üretir; tekrarlanan webhook ikinci hak/e-posta üretmez.
- Süresi dolan hak aktive edilemez; aynı hak iki defa aktive edilemez.
- Aktif puanlı aktivite silinirse veya süre eşiğinin altına düşerse bir puan geri alınır; bakiye 0 ise -1 olur.
- Yetersiz bakiye ile sipariş reddedilir; aynı anda yapılan siparişler çift harcamaya yol açmaz.
- Kargoya verilmemiş sipariş iptalinde puan bir kez iade edilir; kargoya verilmiş sipariş kullanıcı tarafından iptal edilemez.
- Admin manuel puan değiştiremez; rol dışı işlemler reddedilir.

## 10. Açık kararlar ve canlıya çıkış bağımlılıkları
- Hediye finansmanı (kendi bütçesi veya sponsor) henüz belirlenmedi.
- Sepet, stok takibi, ürün varyantları, kargo ücreti politikası ileride değerlendirilecek.
- Aktivasyon süresinin tam başlangıç anı, geç gelen veya sırası değişen Strava kayıtları, silinen ilk iki aktivitenin yerine üçüncünün geçip geçmeyeceği, yeniden bağlanma sonrası eski aktivitelerin denetimi, bekleyen hakların bağlantı kaldırılınca durumu ve aktivitenin yeniden uygun hale gelmesi gibi teknik uç durumlar kesinleşmedi. Bunları belgelenmiş varsayımlarla ele al; iş kuralı olarak kesinleşmiş gösterme.
- Aktif kullanıcı metriğinin tanımı ve adres sayısı gibi detaylar henüz kesinleşmedi.
- Strava API koşulları, ödül amaçlı kullanım izni, OAuth uygulama onayı, webhook erişimi ve spor türü eşleştirmeleri doğrulanmalı. Bağlantı kaldırıldıktan sonra veri erişimi/geri alma kuralları sağlayıcı politikalarıyla uyumlu olmalı.
- Google/Apple OAuth, Strava, e-posta sağlayıcısı ve depolama için gerçek kimlik bilgileri gerekli. Gizli anahtarlar repoya yazılmamalı.
- KVKK, veri saklama/silme, üyelik koşulları, hediye/iade ve vergi yükümlülükleri lansman öncesinde doğrulanmalı.
- Marka görsel kimliği, sayfa içeriği ve animasyonlar tasarımcıya bırakıldı. Önceki konuşmadaki bonus puan, challenge, referans, sponsor kodu, premium üyelik gibi fikirler ilk sürüm için onaylanmadı; kapsam dışı tutulmalı.

## 11. Cowork / geliştirici için talimat
Bu belgeyi proje gereksinimleri kaynağı olarak kullan. Mevcut repo varsa önce incele. Backend'i modüler ve UI'dan bağımsız geliştir. Kesinleşmiş iş kurallarını değiştirme; açık kararları açıkça belgeleyerek ilerle. Dış servis erişimi yoksa mock/test adaptörleriyle geliştir, gerçek entegrasyonun çalıştığını iddia etme. Bu belge plan ve karar aktarımıdır; tamamlanmış yazılım değildir.
