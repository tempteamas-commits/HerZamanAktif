# Yazılımcı notu: ön yüzü sunucuya bağlama

Ekranlar (`assets/js/app.js`) veriyi yalnızca `window.HZA` üzerinden alır. `assets/js/api.js` şu an tarayıcıda çalışan bir ön izlemedir. İşlev adlarını ve dönen alanları koruyup içlerini gerçek isteklerle değiştirmek yeterli. Üye verisi değişince `hza:degisti` olayı yayınlanır, ekranlar kendini yeniler.

| İşlev | Ne yapar | Döndürdüğü |
|---|---|---|
| `member()` | Girişli üye (eşzamanlı okunur; sayfa açılışında önbelleğe alın) | `null` ya da `{ demo, name, city, points, strava, activities[], orders[], history[], bonuses[], proofs[], codes[] }` |
| `gifts()` | Hediye listesi | `[{ id, name, category, points, stock, desc, image }]`, `stock: null` = stokta, `0` = tükendi |
| `challenges()` | Meydan okumalar | `[{ id, sport, name, desc, unit, target, bonus, start, end, progress, ended }]` |
| `signUp({ name, email, city })` | Kayıt | üye |
| `signIn({ email, password })` | `giris.html` formu; ön izlemede her zaman hata verir, şifre saklanmaz | üye; hatada kullanıcıya gösterilecek `Error.message` |
| `signInDemo()` | Örnek hesap; canlıda kaldırın | üye |
| `signOut()` | Çıkış | |
| `connectStrava()` / `disconnectStrava()` | Canlıda Strava OAuth | üye |
| `approve(activityId)` | Antrenmanı onaylar | `{ points, completed[] }` |
| `claim(giftId, { name, phone, city, district, address })` | Hediye talebi | `{ order, balance }` |
| `redeemCode(code)` | Etkinlik ya da kampanya kodu | `{ points, balance }` |
| `invite()` | Kişisel davet bağlantısı (`katil.html?davet=…`) | `{ url, joined }` |
| `sendProof({ sport, minutes, file })` | Strava'sız antrenman kanıtı; ekip onaylar | üye |

`activities[]`: `{ id, sport, name, km, minutes, date, approved }`
`orders[]`: `{ id, giftId, name, image, points, status, date }`
`history[]`: `{ label, points, date }`
`proofs[]`: `{ id, sport, minutes, status, date }`
Hata durumunda `throw new Error('Türkçe mesaj')`; mesaj ekranda gösterilir.

## Kurallar (herzamanaktif.com, 18 Aralık 2026)
- 30 dakikayı **aşan** antrenman: 10 puan + her tam kilometre için 1 puan.
- Yeni üyeye 50 puan.
- Meydan okuma puanı, hedefi tamamlayan antrenman onaylanınca bir kez eklenir. Ayrıca katılmak gerekmez.
- Meydan okumaların başlangıç tarihi eski sitede yazmıyor; `2026-12-09` bitiş tarihinden hesaplanan varsayımdır.

## Onaylanan ek kurallar (18 Aralık 2026)
AA Drink'in puan sisteminden uyarlandı; sayılar `HZA.rules` içinde durur. Sayfa metinlerinde de geçer (`puan-topla.html`, `sss.html`), değişirse ikisini birlikte güncelleyin.
- Günde en fazla 2 antrenman ve 2 kod.
- Antrenman 7 gün içinde onaylanmazsa puana dönüşmez.
- Arkadaş daveti 25 puan, en fazla 5 arkadaş. Puan, arkadaşın kaydı tamamlanınca verilsin.
- Fotoğrafla kanıt 10 puan, ekip onayıyla.
- Strava'ya elle eklenen antrenman sayılmaz (Strava yanıtındaki `manual` alanı).

## Kodlar
- Her kodun puanı, geçerlilik tarihi ve kullanım sınırı sunucuda tanımlansın. Ön izlemedeki örnek kodları (`HZA-ETKINLIK`, `HZA-KAMPANYA`, `HZA-KULUP`, süresi dolmuş `HZA-ESKI`) canlıya taşımayın.
- Kodlar tahmin edilemez olsun; art arda yanlış denemeyi sınırlayın.
- QR için bağlantı: `puan-topla.html?kod=KOD`. Kod alana yazılı gelir, üye düğmeye basarak ekler.

## Sunucuda yapılması gerekenler
- Puan, bakiye ve stok kontrolü. Tarayıcıdan gelen puana güvenmeyin; `claim` tek işlemde bakiyeyi ve stoğu düşürsün, çift tıklamada ikinci talep açmasın.
- Strava anahtarı ve token'lar yalnızca sunucuda dursun.
- Giriş, şifre, şifremi unuttum ve Google ile giriş adımları.
- Teslimat bilgisinin saklanması ve silinmesi (KVKK).

## Strava koşulları
Kaynak: https://www.strava.com/legal/api_policy (1 Haziran 2026 tarihli metin)
- Madde 2.3: bir üyenin Strava verisi yalnızca o üyeye gösterilebilir. Madde 6.1, 9.999 ve altı sporcu kapasiteli uygulamaları bu sınırın dışında tutuyor. İki madde çelişkili göründüğü için **liderlik tablosu** yapılmadan önce Strava'dan yazılı onay alın.
- Bağlantı düğmesinde Strava'nın resmi görselini kullanın; şu anki düğme yer tutucudur.
- Madde 6.2: Strava verisinin önbellekte tutulma süresi sınırlı (metinde yedi gün geçiyor). Antrenman kayıtlarını ve puan geçmişini nasıl saklayacağınızı bu maddeye göre planlayın.
- Metinde puan karşılığı hediye veren uygulamalar için açık bir izin ya da yasak bulamadım; başvuruda Strava'ya sorun.
