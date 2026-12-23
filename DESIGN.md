# HerZamanAktif — Tasarım sistemi (v5)

Kaynaklar: marka brifi (koyu tema, güçlü yeşil, spor fotoğrafları) ve kullanıcının referansları
(Pliability, Drift Running Club, True Form, Athlete Showcase, BARC, onboarding ekranları, Peloton).
Referanslardan alınan: nötr siyah zeminler, tek bir limon-yeşili vurgu, fotoğrafı kaplayan başlıklar,
yüzen hap menü, uzun fotoğraf kartları, gri→renk kartlar. Kopyalanan marka, metin veya rakam yok.

## Renk
| Rol | Değer | Not |
|---|---|---|
| Zemin | `#0B0B0B` | Saf kömür; yeşil ton yok |
| Bölüm zemini | `#141414` | Alternatif bölümler |
| Yüzey | `#1C1C1C` / `#262626` | Kart, iskelet |
| Metin | `#F4F4F0` | Kırık beyaz |
| İkincil metin | `#B9B9B3` | Zemin üzerinde ~9:1 |
| Üst veri | `#8A8A84` | Zemin üzerinde ~5:1 |
| Marka yeşili | `#9CF04A` | **GEÇİCİ** — nihai HEX marka ekibinden gelecek |
| Yeşil üstü metin | `#0B0B0B` / `#2B4A12` | |

Yeşil yalnızca ana eylemlerde, küçük durum işaretlerinde ve bir büyük yüzeyde (kapanış kartı) kullanılır.

## Tipografi
- Tek aile: **Unageo**. Başlık 500, cümle düzeni, harf aralığı -.035em; metin 400; düğme ve etiket 500. Büyük harfli başlık ve 600 üstü kalınlık kullanılmaz.
- Logo: aynı ekranda ya yatay yazı ya ikon. Masaüstünde menü yazı, altlık ikon; telefonda iç sayfalarda menü ikon, altlık yazı.
- Ölçek: ana sayfa h1 ≤ 108px · sayfa h1 ≤ 144px · h2 ≤ 64px · kart başlığı ≤ 44px · gövde 17px · küçük 15px.
- Başlıkların üstünde küçük "etiket" (eyebrow) yok.

## Sayfa başına düzen
| Sayfa | Referans | Kendine özgü bileşen |
|---|---|---|
| Ana sayfa | BARC, Pliability, Athlete, AA Drink (ritim) | Ortalanmış hero · cümle içi fotoğraflar · üç adım · seçili hediyeler · puan ve kod · spor sekmeleri · açık meydan okumalar · etkinlikler · büyük fotoğraf · sorular · yeşil kapanış |
| Nasıl çalışır | Athlete Showcase | Basamaklı başlık · hero'nun üstüne kayan açık sayfa · dört adım kartı · üç koşul · kurallar |
| Kulüp | Drift | Kayık başlık · manifesto · çizilen rota · vaat kartları · değer listesi |
| Hediyeler | True Form | Üç uzun fotoğraf kartı · sekiz hediyelik mağaza · hediye alma penceresi · sorular |
| Meydan okumalar | Bölünmüş hero | Metin paneli ve fotoğraf · ilerleme satırları · zaman çizelgesi · liderlik tablosu bandı |
| Etkinlikler | Takvim | Metin ve fotoğraf · takvim satırları (örnek program) · etkinlik türleri |
| SSS | Okuma sayfası | Arama · konu menüsü · gruplu sorular |
| Katıl | Onboarding ekranları | Kayıt paneli · Hesabım’dan üç gerçek parça |
| Hesabım | — | Yeşil bakiye kartı · antrenman onayı · hediyelerim · puan hareketleri |
| KVKK | Okuma sayfası | Düz metin |

## Sadelik kuralları (AI slop önlemi)
- Başlıkta renkli kelime yok; tek istisna ana sayfadaki yeşil "/".
- Cam efekti yalnızca üst menüde.
- Metinli düğmede ok yok.
- Başlık üstü etiket, rakam şeridi, süs çizgisi veya süs ikonu yok. Numara yalnızca gerçek sıralamada.
- Veri yoksa sahte sayaç veya ürün kartı çizilmez; kısa bir boş durum mesajı yazılır. Etkinlik takvimi kullanıcı kararıyla örnek veriyle doludur ve “Örnek program” notunu taşır.
- Footer’da logo sırayla ikon ve yatay yazı olur; ikisi aynı anda görünmez.
- Hesabım → Puan ekle: üstte alınmayı bekleyen puanlar, altta dört yol kartı. Açılmamış yol “Yakında” etiketiyle durur.
- Giriş yap: tam ekran fotoğraf, solda başlık, sağda giriş düğmeleri. Üyelik formu açılınca panel koyu zemine oturur, telefonda fotoğraf kalkar.
- Bölüm başlıkları solda durur. Tıklanmayan fotoğraf fareyle büyümez.
- Aynı iş tek adla anılır: “bağlantıyı aç”. “Aktifleştir” ve “aktivasyon” ekranda kullanılmaz.
- Bir fotoğraf sitede en fazla iki kez kullanılır.
- Kesinleşmeyen özellik yazılmaz; puan kuralı ve hediyeler herzamanaktif.com ile aynı tutulur. Sunucu bağlanana kadar ön izleme notları kalır.

## Hareket
- Tek fikir logodaki eğik çizgi. Açılış, sayfa geçişi, fotoğraf ve düğme dolgusu aynı eğik kesimi kullanır.
- İlk giriş: koşucu hız dilimleri hâlinde gelip birleşir, yıldız oturur, harfler yükselir; sonra koşucu fırlar ve perdeyi peşinden çeker. 2,5 sn, oturumda bir kez, yalnızca ana sayfada. Tıklama, kaydırma ya da tuş açılışı hızlandırır, kesmez.
- Sayfa geçişi: 1,1 sn. Eski sayfa kararıp geride kalır, yeni sayfa altından yerine oturur, aradaki yeşil şerit hızla genişler ve içinden koşucu geçer. Üst menü yerinde kalır, seçili sayfa işareti kayar. Geri tuşunda ters yönde, koşucusuz oynar.
- Geçişle gelen sayfanın zemini ve fotoğrafı yerindedir; yalnızca yazı ve kartlar oynar. `motion.js` geçiş bitince başlar.
- Bağlantının üstüne gelince sayfa ve açılış fotoğrafı önceden indirilir.
- Her sayfanın girişi kendine özgüdür: ana sayfada pencere açılır, Kulüp'te harfler yükselir, Hediyeler'de kartlar dağıtılır, Nasıl çalışır'da satırlar iki yandan gelir.
- Kaydırma: başlık kelimeleri satırın altından çıkar, fotoğraf eğik açılır ve içinde kayar, çizgiler çizilir, puanlar sayılır, cümleler okudukça yanar.
- Kaydırma süreleri kısadır: fotoğraf 0,7 sn, başlık 0,7 sn, kartlar arası 0,05 sn; öğe ekrana girer girmez başlar.
- Puan değişince üst menüdeki ve hesaptaki sayı akar.
- `prefers-reduced-motion` açıkken hiçbiri çalışmaz, içerik gizli kalmaz.
- Dosyalar: `assets/js/motion.js` (kaydırma), `style.css` v14 bölümü (giriş, geçiş, dokunuş).

## Fotoğraf
`assets/img/foto/` içindeki görseller Higgsfield (Nano Banana Pro, beğenilen Socials kareleri stil referansı) ile üretildi ve
`sosyal-medya/gorseller/begenilenler/ANALIZ.md` kurallarına uyar: açık hava, sert güneş, koyu mavi gök, alttan ya da tepeden kamera,
tek net hareket, kıyafette tek sıcak renk, logo ve yazı yok, İzmir doğası. Yapay zekâ görselidir; gerçek üye gibi tanıtılmaz.
Kulübün kendi çekimleri gelince aynı dosya adlarıyla değiştirilmelidir. Promptlar: `docs/gorsel-promptlari.json`.

## Yön bulma
- Üst menüde üç başlık: Nasıl çalışır?, Hediyeler, Kulüp. Yeni sayfa bir başlığın altına girer (`build.mjs` içindeki `nav`).
- Menü hiçbir genişlikte kaydırınca kaybolmaz; 860px altında üç çizgi ve sayfa adı görünür.
- H1 her zaman sayfanın menüdeki adıdır. Slogan başlık olmaz.
- Ana sayfa bölümlerinin adları menüdeki sayfa adlarıyla aynıdır; her bölüm kendi sayfasına tek düğmeyle gider.
- Ana sayfada her ekranda tek konu ve kısa metin; koyu, açık ve fotoğraflı zeminler sırayla gelir.

## İç sayfalar (v10)
- Ana sayfadaki ritim geçerli: her ekranda tek konu, zeminler sırayla değişir.
- Her sayfa “sıradaki” iki sayfaya büyük bağlantıyla biter (`.next`).
- Nasıl çalışır?: numaralı adım kartları · örnek koşunun puan hesabı · fotoğraflı davet.
- Kulüp: manifesto · vizyon ve misyon · çizilen rota · vaat kartları · değerler.
- Hediyeler: üç fotoğraf kartı · mağaza · puan yetmezse · sorular.
- Meydan okumalar: metin paneli ve fotoğraf · açık hedefler · zaman çizelgesi · liderlik tablosu bandı.
- Etkinlikler: metin ve fotoğraf · takvim · etkinlik türleri.

## Menü ve ana fikir (v11)
- Ana fikir her yerde aynı dört adımla anlatılır: Strava'yı bağla, Sporunu yap, Bağlantıyı aç, Hediyeni seç. Üyelikten sonra ilki bittiği için üçü kalır.
- Alt sayfalar üst menüde açılır listede görünür. Üye girişi “Giriş yap” ile ayrı durur.
- Telefonda “Kulübe katıl” altta sabittir; sayfanın kendi düğmesi görünürken çekilir.
- Düğmeler gittikleri sayfayı söyler: “Hediyelere git”.
- Hediyelerde puanın yanına kaç koşu ettiği yazılmaz.
- Üye giriş yaptıysa sayfalardaki “Kulübe katıl” düğmeleri “Hesabıma git” olur.

## Düzen ve erişim sınırları (v13)
- Kutu ve fotoğraf içindeki yazı kenara en az 20px uzak durur (`--edge`).
- Fotoğraf üstündeki metnin altında yeterli koyuluk bulunur; kontrast en az 4,5:1.
- Telefonda her düğme ve bağlantı en az 44px yüksekliktedir.
- Klavye odağı koyu zeminde yeşil, açık ve yeşil zeminde siyahtır.
