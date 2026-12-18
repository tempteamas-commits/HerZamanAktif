# Her Zaman Aktif Club — UI/UX Rehberi

Sürüm: 1.0  
Tarih: 17 Aralık 2026  
Platform: Responsive web  
Ana gereksinim kaynağı: `her-zaman-aktif-club.md`

## 1. Amaç ve kapsam

Bu belge, tasarımcı ve frontend ekibinin mevcut backend ile uyumlu bir kullanıcı ve yönetim arayüzü hazırlaması için ana rehberdir. İlk sürüm responsive web sitesidir; native mobil uygulama kapsam dışıdır.

Marka kimliği, logo, kesin renk paleti, tipografi ve animasyon dili henüz onaylanmamıştır. Bu belgedeki görsel sistem önerileri işlevsel başlangıç noktalarıdır; kesin marka kararı sayılmaz.

İlk sürümde bulunmayacak özellikler:

- Sosyal profil, akış, liderlik tablosu veya diğer üyelerin aktiviteleri
- Challenge, bonus puan, referans, sponsor kodu ve premium üyelik
- Sepet, ürün varyantları, stok ve finansman
- Kullanıcı veya admin tarafından manuel puan ekleme/çıkarma
- Kargo firması API entegrasyonu
- Native mobil uygulama

## 2. Deneyim ilkeleri

1. **Hareketi görünür kıl:** Kullanıcı her girişte bakiyesini, bekleyen aktivasyonlarını ve son aktivitelerini kolayca görmelidir.
2. **Puanı doğru anlat:** Bekleyen hak ile kazanılmış puan birbirine karıştırılmamalıdır. Puan ancak e-postadaki aktivasyon işlemi tamamlandığında bakiyeye eklenir.
3. **Kuralları işlem anında açıkla:** 30 dakikadan uzun aktivite, günlük ilk iki uygun aktivite ve yedi günlük aktivasyon süresi kritik noktalarda kısa şekilde gösterilmelidir.
4. **Güvenli ve geri bildirimli işlem:** Sipariş ve iptal gibi puan bakiyesini etkileyen işlemler onay adımı, yükleniyor durumu ve sonuç mesajı içermelidir.
5. **Durumu yalnız renkle anlatma:** Her durum renk, metin ve mümkünse ikonla birlikte sunulmalıdır.
6. **Mobil öncelikli düzen:** Temel görevler 360 px genişlikte eksiksiz çalışmalı; masaüstünde içerik gereksiz yere yayılmamalıdır.

## 3. Bilgi mimarisi

### Ziyaretçi alanı

- Ana sayfa
- Nasıl çalışır?
- Ödül mağazası
- Ürün detayı
- Giriş / üyelik
- Destek ve yasal metinler

### Üye alanı

- Panelim
- Aktivitelerim
- Puanlarım
- Ödüller
- Siparişlerim
- Adreslerim
- Profil ve Strava bağlantısı
- Puan aktivasyonu

### Yönetim alanı

Yetkiye göre menüler gizlenmelidir; ancak gerçek erişim kontrolünün backend tarafından yapıldığı unutulmamalıdır.

- Genel bakış ve istatistikler — `ANALYST`
- Kullanıcılar — `USER_MANAGER`
- Ürünler — `PRODUCT_MANAGER`
- Siparişler — `ORDER_MANAGER`
- Yetki yönetimi — `SUPER_ADMIN`
- Kuyruk/operasyon görünümü — `SUPER_ADMIN`

## 4. Navigasyon

### Ziyaretçi

Üst navigasyonda logo, “Nasıl Çalışır?”, “Ödüller” ve “Giriş Yap” bulunur. Mobilde menü açılır panel olabilir. Ödül mağazası üyelik gerektirmeden gezilebilir.

### Üye

Masaüstünde sol menü, mobilde alt navigasyon önerilir. Mobil alt navigasyonda en fazla beş öğe gösterin:

- Panel
- Aktiviteler
- Ödüller
- Siparişler
- Profil

Puan bakiyesi masaüstü üst çubukta, mobilde Panel başlığında görünür olmalıdır.

### Admin

Üye arayüzünden görsel olarak ayrışmalı; “Yönetim” etiketi açıkça gösterilmelidir. Kullanıcının yetkisi olmayan menüler gösterilmemelidir.

## 5. Kullanıcı akışları ve ekranlar

### 5.1 Ana sayfa

Amaç, sistemi üç adımda anlatmak ve ödül kataloğuna yönlendirmektir:

1. Google veya Apple ile üye ol.
2. Strava hesabını bağla ve uygun aktiviteyi tamamla.
3. E-postadaki hakkı yedi gün içinde aktifleştir, puanlarını ödülle değiştir.

İletişimde “her aktivite otomatik puandır” izlenimi verilmemelidir. “Uygun aktivite” ifadesi kullanılmalı ve kurallara bağlantı verilmelidir.

### 5.2 Giriş ve üyelik

Yalnız Google ve Apple giriş seçenekleri sunulur; e-posta/şifre formu tasarlanmaz.

Yeni kullanıcıdan şu bilgiler alınır:

- Ad
- Soyad
- Doğum tarihi
- Telefon
- Şehir
- İlgilenilen sporlar: koşu, bisiklet, padel, fitness

18 yaşından küçük kullanıcı üyeliği tamamlayamaz. Hata mesajı sakin ve açık olmalıdır. E-posta, doğrulanmış OAuth kimliğinden gelir; kullanıcıdan ayrıca yazması istenmez.

Üyelik akışı, Strava bağlantısı tamamlanana kadar bitmiş sayılmaz. Akış göstergesi önerisi:

1. Hesap
2. Profil
3. Strava bağlantısı
4. Tamamlandı

### 5.3 Strava bağlantısı

Bağlantı ekranında şunlar bulunmalıdır:

- Bağlantı durumu
- Bağlantı tarihi
- “Strava'ya Bağlan” veya “Bağlantıyı Kaldır” işlemi
- Hangi aktivite verilerinin ne amaçla kullanılacağına dair kısa açıklama
- Gizlilik metnine bağlantı

Bağlantı kaldırma öncesinde onay modalı gösterin. Kullanıcıya yeni aktivitelerin alınmayacağı açıklanmalıdır. Bekleyen hakların mevcut backend davranışında doğal son kullanma tarihine kadar geçerli olduğu belirtilmelidir.

Gerçek Strava izinleri ve ödül temelli kullanım onayı tamamlanmadan arayüzde entegrasyon “canlı ve onaylı” olarak sunulmamalıdır.

### 5.4 Üye paneli

Önerilen sıralama:

1. Toplam puan bakiyesi
2. Bekleyen aktivasyon kartları
3. Son aktiviteler
4. Son puan hareketleri
5. Son siparişler

Negatif bakiye mümkündür. Negatif değeri sıfıra yuvarlamayın veya gizlemeyin. Açıklama: “Bir aktivitenin sağlayıcı tarafından silinmesi ya da geçersiz hale gelmesi nedeniyle bakiye düzeltmesi yapılmış olabilir.”

Bekleyen aktivasyon kartında spor, aktivite tarihi, son kullanım zamanı ve “1 puanlık hak” gösterilir. E-posta bağlantısındaki token URL'den alınıp aktivasyon isteğinde kullanılmalıdır; token ekranda düz metin olarak gösterilmemelidir.

### 5.5 Aktivitelerim

Varsayılan sıralama en yeniden eskiye olmalıdır. Her satır/kart:

- Spor türü
- Tarih ve saat
- Hareket süresi
- Durum
- Uygun değilse kısa neden

Durum etiketleri:

| Backend değeri | Kullanıcı metni | Anlamı |
|---|---|---|
| `PENDING` | Aktivasyon bekliyor | Hak oluşturuldu, henüz puana çevrilmedi |
| `ACTIVATED` | Puan kazanıldı | 1 puan bakiyeye eklendi |
| `EXPIRED` | Süresi doldu | Yedi günlük süre içinde aktifleştirilmedi |
| `INELIGIBLE` | Uygun değil | Spor, süre, bağlantı zamanı veya günlük limit koşulu sağlanmadı |
| `REVOKED` | Geri alındı | Aktivite silindi veya geçersiz hale geldi |

Günlük ilk iki uygun aktivite kuralı bilgi notunda açıkça anlatılmalıdır. Sonradan silinen bir aktivitenin yerine üçüncü aktivite geriye dönük puan kazandırmaz.

### 5.6 Puanlarım

Üstte güncel bakiye, altında değiştirilemez işlem geçmişi gösterilir.

| Backend değeri | Kullanıcı metni | İşaret |
|---|---|---|
| `ACTIVITY_EARN` | Aktivite puanı | `+` |
| `ORDER_SPEND` | Ödül siparişi | `−` |
| `ORDER_REFUND` | Sipariş iptal iadesi | `+` |
| `ACTIVITY_REVERSAL` | Aktivite düzeltmesi | `−` |

Manuel puan ekleme veya çıkarma kontrolü hiçbir kullanıcı ya da admin ekranında bulunmamalıdır.

### 5.7 Ödül mağazası

Katalog ve ürün detayı herkese açıktır. Kartlarda ürün görseli, ad, spor kategorisi ve puan bedeli bulunur. Üye olmayan kullanıcı “Üye Ol / Giriş Yap” çağrısı görür.

İlk sürümde:

- Sepet yoktur.
- Tek ürün doğrudan sipariş edilir.
- Beden, renk veya numara seçimi yoktur.
- Stok adedi gösterilmez.
- Para, taksit veya finansman dili kullanılmaz.

### 5.8 Sipariş oluşturma

Akış:

1. Ürün detayından “Puanla Al” seçilir.
2. Kullanıcı kayıtlı adres seçer veya yeni adres ekler.
3. Özet ekranında ürün, puan bedeli, mevcut bakiye ve işlem sonrası tahmini bakiye gösterilir.
4. “Siparişi Oluştur” ile işlem bir kez gönderilir.
5. Başarılı durumda sipariş numarası ve durum gösterilir.

Frontend her yeni sipariş denemesinde benzersiz bir `Idempotency-Key` üretmeli ve aynı kullanıcı eyleminin ağ tekrarı boyunca aynı anahtarı kullanmalıdır. Buton istek sürerken devre dışı bırakılmalıdır. Zaman aşımında kullanıcıya kesin olarak “başarısız” denmeden önce sipariş listesi yenilenmelidir.

Yetersiz bakiye mesajı mevcut bakiye ile gereken puanı açıkça göstermelidir.

### 5.9 Siparişlerim

Durum zaman çizgisi:

`Sipariş alındı → Hazırlanıyor → Kargoya verildi → Teslim edildi`

| Backend değeri | Kullanıcı metni |
|---|---|
| `RECEIVED` | Sipariş alındı |
| `PREPARING` | Hazırlanıyor |
| `SHIPPED` | Kargoya verildi |
| `DELIVERED` | Teslim edildi |
| `CANCELLED` | İptal edildi |

Kargoya verilen siparişte kargo firması ve takip numarası gösterilir. Kullanıcı yalnız `RECEIVED` veya `PREPARING` aşamasında iptal edebilir. İptal onayında puanın otomatik iade edileceği açıklanır. Tekrarlanan iptal işlemi ikinci bir iade oluşturmaz.

### 5.10 Adreslerim

Alanlar: adres başlığı, alıcı adı, telefon, şehir, ilçe, açık adres ve isteğe bağlı posta kodu. Daha önce siparişte kullanılmış adres silinemeyebilir; bu durumda silme yerine açıklayıcı mesaj gösterin. Siparişte adresin anlık kopyası saklandığı için eski sipariş detayında güncel adres yerine sipariş anındaki teslimat adresi gösterilmelidir.

### 5.11 Profil

Profil ekranında kişisel bilgiler, seçili sporlar ve Strava bağlantı özeti bulunur. Ad, soyad, doğum tarihi, telefon, şehir ve spor tercihleri güncellenebilir. Doğrulanmış OAuth e-posta adresi bu ekrandan değiştirilemez; doğum tarihi güncellendiğinde 18 yaş kuralı yeniden doğrulanır.

### 5.12 Destek

Destek üyelik gerektirmemelidir. Destek e-posta adresi görünür ve tıklanabilir olmalıdır. SSS içinde puan koşulları, aktivasyon süresi, Strava bağlantısı ve sipariş iptali ele alınmalıdır.

## 6. Yönetim arayüzü

### 6.1 Genel bakış

Gösterilebilecek mevcut metrikler:

- Toplam üye
- Spor dalına göre aktivite sayısı
- Kazanılan puan
- Harcanan puan
- Bekleyen sipariş
- Tamamlanan sipariş

“Aktif kullanıcı”, son 30 günde en az bir aktivitesi bulunan benzersiz kullanıcıdır ve backend tarafından `activeUsers` alanında sağlanır.

### 6.2 Kullanıcı yönetimi

Liste: ad soyad, e-posta, telefon, şehir, sporlar, durum, aktivite ve sipariş sayısı. Detay: profil, aktiviteler, bakiye, puan geçmişi ve siparişler.

Durum işlemleri `ACTIVE`, `SUSPENDED`, `CLOSED` ile sınırlıdır. Puan düzenleme kontrolü eklenmez.

### 6.3 Ürün yönetimi

Alanlar: ad, açıklama, spor kategorisi, puan bedeli, durum ve görsel. Görseller yalnız JPEG, PNG veya WebP ve en fazla 5 MB olabilir. Yükleme sırasında ilerleme, hata ve önizleme gösterin. Ürün silme işlemi fiziksel silme gibi anlatılmamalı; kayıt `REMOVED` durumuna geçer.

### 6.4 Sipariş yönetimi

Yalnız ileri durum geçişleri sunulur:

- `RECEIVED → PREPARING`
- `PREPARING → SHIPPED`
- `SHIPPED → DELIVERED`

`SHIPPED` seçildiğinde kargo firması ve takip numarası zorunludur. Admin iptal/iade akışı tanımlı olmadığı için admin arayüzünde iptal kontrolü bulunmamalıdır.

### 6.5 Yetki yönetimi

Roller ayrı ayrı atanabilir. Son Super Admin'in yetkisini kaldırmaya izin verilmez. Rol değişiklikleri öncesinde hedef kullanıcı ve atanacak roller açıkça özetlenmelidir.

### 6.6 Operasyon görünümü

Super Admin için kuyrukların bekleyen, geciken ve başarısız iş sayıları gösterilebilir. Başarısız işi yeniden deneme işlemi onay istemeli ve sonucu bildirmelidir. Bu ekran son kullanıcıya gösterilmez.

## 7. Görsel sistem önerisi

Bu bölüm marka tasarımcısı tarafından değiştirilebilir.

### Renk rolleri

Sabit renk kodlarından önce semantik token kullanın:

- `brand-primary`: ana eylemler ve aktif navigasyon
- `surface`, `surface-raised`, `border`: zemin ve ayrımlar
- `text-primary`, `text-secondary`, `text-inverse`
- `success`: kazanılan puan ve tamamlanan işlem
- `warning`: aktivasyon süresi yaklaşan hak ve bekleyen durum
- `danger`: iptal, geri alınan aktivite ve doğrulama hatası
- `info`: nötr bilgilendirme

Metin ve arka plan kontrastı WCAG 2.2 AA düzeyini karşılamalıdır. Başarı ve hata yalnız yeşil/kırmızıyla anlatılmamalıdır.

### Tipografi

- Gövde metni minimum 16 px
- Satır yüksekliği yaklaşık 1.5
- Sayısal puan değerlerinde hizalı rakam özelliği tercih edilir
- En fazla üç temel başlık seviyesi kullanılır
- Tamamı büyük harf uzun metinlerde kullanılmaz

### Boşluk ve yerleşim

4 veya 8 px tabanlı boşluk sistemi kullanın. İçerik genişliği genel sayfalarda yaklaşık 1200 px, form ve okuma ekranlarında 640–760 px ile sınırlandırılabilir. Dokunma hedefleri en az 44×44 px olmalıdır.

### İkon ve görseller

İkonlar dekorasyon yerine durum ve eylemi desteklemelidir. Ürün görseli bulunmadığında tutarlı bir placeholder kullanılmalı; kırık görsel ikonu bırakılmamalıdır. Spor ikonları metin etiketiyle birlikte gösterilmelidir.

## 8. Animasyon ilkeleri

Animasyonlar daha sonra tasarımcı tarafından sağlanacaktır. Uygulama altyapısı şu sınırlara uygun olmalıdır:

- Geçişler çoğunlukla 150–300 ms
- Puan kazanımı kısa, bir kez oynayan ve sonucu geciktirmeyen geri bildirim
- Sonsuz veya dikkat dağıtan hareketlerden kaçınma
- `prefers-reduced-motion` desteği
- Animasyon tamamlanmasa bile işlem sonucunun metinle görünür olması
- Sipariş veya aktivasyon isteği sürerken animasyonun tekrar gönderimi tetiklememesi

## 9. Ortak bileşenler

- Uygulama kabuğu ve navigasyon
- Puan bakiye kartı
- Aktivasyon hakkı kartı ve süre göstergesi
- Aktivite satırı/kartı
- Durum rozeti
- Ürün kartı
- Sipariş durum zaman çizgisi
- Adres kartı ve adres formu
- Onay modalı
- Toast/bildirim alanı
- Skeleton yükleme
- Boş durum
- Sayfa düzeyinde hata ve tekrar deneme
- Yetki yok ekranı
- Dosya yükleme alanı
- Veri tablosu, filtre ve mobil kart karşılığı

Her modal klavyeyle kullanılabilir, odağı içeride tutar ve kapanınca odağı tetikleyen öğeye döndürür.

## 10. Durum, hata ve boş ekran dili

Teknik backend mesajları doğrudan kullanıcıya gösterilmemelidir. `requestId` destek amacıyla ayrıntı bölümünde gösterilebilir.

Örnek metinler:

- Yükleniyor: “Bilgilerin hazırlanıyor…”
- Boş aktivite: “Henüz bir aktiviten görünmüyor. Strava bağlantını kontrol edip ilk hareketini tamamlayabilirsin.”
- Boş sipariş: “Henüz bir ödül siparişin yok.”
- Aktivasyon başarılı: “1 puan bakiyene eklendi.”
- Aktivasyon süresi dolmuş: “Bu aktivasyon hakkının yedi günlük süresi dolmuş.”
- Yetersiz puan: “Bu ödül için yeterli puanın bulunmuyor.”
- Bağlantı sorunu: “İşlemi şu anda tamamlayamadık. Lütfen tekrar dene.”
- Yetki yok: “Bu alanı görüntüleme yetkin bulunmuyor.”

401 yanıtında oturum bir kez refresh edilmeli; başarısızsa giriş ekranına dönülmelidir. 403, 404, 409, 429 ve 5xx durumları birbirinden ayrılmalıdır. 429 için kullanıcıya kısa süre beklemesi söylenmelidir.

## 11. Responsive davranış

Önerilen kırılım yaklaşımı:

- Küçük: 360–767 px
- Orta: 768–1023 px
- Büyük: 1024 px ve üzeri

Tablolar mobilde yatay kaydırmaya zorlanmak yerine öncelikli alanları içeren kartlara dönüşmelidir. Birincil işlem başparmak erişiminde kalmalı, sabit alt işlem alanı içerik veya klavye üzerine binmemelidir.

## 12. Erişilebilirlik ve içerik

- WCAG 2.2 AA hedeflenmelidir.
- Tüm işlevler klavyeyle kullanılmalıdır.
- Görünür odak halkası kaldırılmamalıdır.
- Form alanlarında kalıcı etiket kullanılmalı; placeholder etiket yerine geçmemelidir.
- Hatalar ilgili alanla programatik olarak ilişkilendirilmelidir.
- Canlı güncellenen işlem sonucu uygun `aria-live` alanında duyurulmalıdır.
- Görsellere anlamlı alternatif metin yazılmalıdır.
- Tarihler Türkiye biçiminde, saatler `Europe/Istanbul` zaman diliminde gösterilmelidir.
- Arayüz dili Türkçe olmalı; backend enum değerleri kullanıcıya gösterilmemelidir.
- Dil motive edici ama sağlık veya performans garantisi vermeyen bir tonda olmalıdır.

## 13. Frontend–API entegrasyon notları

- API tabanı: `/api/v1`
- Swagger: `/docs`
- Access token yalnız gereken isteklerde `Authorization: Bearer …` ile gönderilir.
- Apple web girişi `GET /auth/apple/authorize` ile başlatılır; Apple dönüşü API callback tarafından doğrulandıktan sonra alınan `idToken` mevcut login veya kayıt isteğinde kullanılır.
- Refresh token güvenli biçimde saklanmalı; log, analitik olay veya hata raporuna yazılmamalıdır.
- Aktivasyon tokenı URL'den alındıktan sonra geçmişte veya analitikte açık bırakılmamalıdır.
- Sipariş oluşturma isteği benzersiz ve en fazla 128 karakterlik `Idempotency-Key` başlığı gerektirir.
- Üye paneli verileri `GET /me/dashboard` ile toplu alınabilir.
- Ürün listesi ve detayı halka açıktır.
- Profil `PATCH /me/profile`, sipariş listesi `GET /me/orders` ve kullanıcıya ait sipariş detayı `GET /me/orders/:orderId` üzerinden yönetilir.
- Görsel yükleme `multipart/form-data` ve `file` alanıyla yapılır.
- Sağlık kontrolü UI özelliği değildir; operasyon amaçlıdır.

## 14. Analitik ve gizlilik

Ürün analitiği eklenirse kişisel aktivite ayrıntısı, OAuth tokenı, aktivasyon tokenı, adres, telefon veya e-posta olay payload'ına konmamalıdır. Ölçülebilecek anonim olaylar:

- Üyelik adımı görüntülendi/tamamlandı
- Strava bağlantısı başlatıldı/sonuçlandı
- Aktivasyon başlatıldı/sonuçlandı
- Ürün görüntülendi
- Sipariş başlatıldı/sonuçlandı
- Sipariş iptali başlatıldı/sonuçlandı

Çerez, KVKK, mesafeli satış/iade ve üyelik metinleri hukuk incelemesi tamamlanmadan nihai kabul edilmemelidir.

## 15. Tasarım teslim paketi

Tasarımcıdan beklenen minimum teslim:

- Mobil ve masaüstü temel ekranlar
- Bileşen kütüphanesi ve tokenlar
- Normal, hover, focus, disabled, loading, success ve error durumları
- Boş, kısmi veri ve uzun içerik örnekleri
- Negatif bakiye ve süresi dolmuş aktivasyon örnekleri
- Tüm sipariş ve aktivite durumları
- Admin rol varyasyonları
- Animasyon özellikleri ve reduced-motion karşılıkları
- Geliştiriciye ölçü, asset ve davranış açıklamaları

## 16. Açık tasarım kararları

Aşağıdakiler iş kuralı değildir ve tasarım/ürün onayı bekler:

- Logo, renk paleti, tipografi ve illüstrasyon stili
- Ana sayfa pazarlama metni ve görsel hikâye
- Açık/koyu tema ihtiyacı
- Tam breakpoint değerleri
- Aktivasyon sayfasının giriş öncesi yönlendirme davranışı
- Destek sayfasındaki nihai SSS ve yasal metinler
- Ürün kataloğu filtrelerinin ilk sürüm kapsamı

Bu kararlar kesinleşirken puan, aktivasyon, sipariş ve yetki kuralları değiştirilmemelidir.
