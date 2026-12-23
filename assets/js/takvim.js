/* HerZamanAktif — etkinlik takvimi (etkinlikler.html)

   ÖRNEK VERİ: Aşağıdaki etkinlikler tasarım içindir, gerçek buluşmalar değildir.
   Yayına çıkmadan önce gerçekleriyle değiştirilir ve sayfadaki "Örnek program" notu kaldırılır.

   Gerçek etkinlikte `gun` ve `hafta` yerine tarih yazılır:  tarih: '2027-02-06'
   Örneklerde `gun` haftanın günüdür (0 pazar … 6 cumartesi), `hafta` kaç hafta sonrası olduğudur;
   böylece takvim hep önümüzdeki günleri gösterir. Tarihi geçen etkinlik kendiliğinden düşer. */
(() => {
  const ETKINLIKLER = [
    { gun: 6, hafta: 0, saat: '09:00', spor: 'Koşu', ad: 'Sahil koşusu', yer: 'Kordon, İzmir', olcu: '5 km', seviye: 'Yeni başlayanlara uygun', bulusma: 'Gündoğdu Meydanı', metin: 'Sohbet edebileceğin hızda, düz bir parkur. Bitişte birlikte esniyoruz.' },
    { gun: 0, hafta: 0, saat: '08:30', spor: 'Bisiklet', ad: 'Körfez turu', yer: 'İnciraltı, İzmir', olcu: '30 km', seviye: 'Orta seviye', bulusma: 'İnciraltı Kent Ormanı girişi', metin: 'Bisiklet yolundan grup sürüşü. Kask zorunlu, yanına su al.' },
    { gun: 3, hafta: 0, saat: '19:30', spor: 'Fitness', ad: 'Açık hava antrenmanı', yer: 'Bostanlı, İzmir', olcu: '60 dk', seviye: 'Her seviye', bulusma: 'Bostanlı sahili, çim alan', metin: 'Vücut ağırlığıyla kuvvet ve kondisyon. Mat ve havlu getirmen yeterli.' },
    { gun: 6, hafta: 1, saat: '17:00', spor: 'Padel', ad: 'Padel tanışma maçları', yer: 'Bornova, İzmir', olcu: '90 dk', seviye: 'Yeni başlayanlara uygun', bulusma: 'Kort girişi', metin: 'Eşler yerinde belirlenir, herkes birkaç kısa maç oynar.' },
    { gun: 0, hafta: 2, saat: '08:00', spor: 'Koşu', ad: 'Patika koşusu', yer: 'Balçova, İzmir', olcu: '9 km', seviye: 'Orta seviye', bulusma: 'Teleferik alt istasyonu', metin: 'Çamların arasında inişli çıkışlı bir rota. Patika ayakkabısı öneririz.' },
  ];

  const kutu = document.querySelector('[data-takvim]');
  if (!kutu) return;

  const bugun = new Date(); bugun.setHours(0, 0, 0, 0);
  const tarihi = (e) => {
    if (e.tarih) return new Date(`${e.tarih}T00:00:00`);
    const d = new Date(bugun);
    d.setDate(d.getDate() + (((e.gun - d.getDay() + 7) % 7) || 7) + e.hafta * 7);
    return d;
  };
  const yaz = (d, o) => d.toLocaleDateString('tr-TR', o);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const liste = ETKINLIKLER.map((e) => ({ ...e, d: tarihi(e) })).filter((e) => e.d >= bugun).sort((a, b) => a.d - b.d || a.saat.localeCompare(b.saat));

  kutu.innerHTML = liste.length ? liste.map((e) => `<details>
      <summary>
        <time class="etk__gun" datetime="${yaz(e.d, { year: 'numeric' })}-${String(e.d.getMonth() + 1).padStart(2, '0')}-${String(e.d.getDate()).padStart(2, '0')}T${e.saat}"><strong>${e.d.getDate()}</strong><span class="etk__uzun">${yaz(e.d, { month: 'long' })} <br>${yaz(e.d, { weekday: 'long' })}</span><span class="etk__kisa" aria-hidden="true">${yaz(e.d, { month: 'short' })}, ${yaz(e.d, { weekday: 'short' })}</span></time>
        <span class="etk__ad"><strong>${esc(e.ad)}</strong><span>${esc(e.yer)}</span></span>
        <span class="etk__bilgi"><span>${esc(e.saat)}</span><span>${esc(e.spor)} · ${esc(e.olcu)}</span></span>
      </summary>
      <div class="etk__ayrinti">
        <p>${esc(e.metin)}</p>
        <dl><div><dt>Buluşma yeri</dt><dd>${esc(e.bulusma)}</dd></div><div><dt>Seviye</dt><dd>${esc(e.seviye)}</dd></div></dl>
      </div>
    </details>`).join('')
    : '<p class="etk__bos">Yeni etkinlikler yakında burada.</p>';
})();
