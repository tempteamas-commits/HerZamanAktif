/* HerZamanAktif — veri katmanı (ÖN İZLEME)
   Ekranlar yalnızca window.HZA içindeki işlevleri çağırır.
   Yazılımcı için: bu dosyadaki işlevlerin içini gerçek sunucu istekleriyle değiştirmek yeterli.
   İşlev adları ve dönen alanlar docs/BACKEND.md içinde.
   Şu an her şey tarayıcıda (localStorage) çalışır: gerçek hesap, Strava bağlantısı ya da gönderim yoktur.
   Puan, stok ve bakiye kontrolü canlıda mutlaka sunucuda yapılmalıdır. */
(() => {
  /* ---------- Katalog: herzamanaktif.com, 18 Aralık 2026 ---------- */
  const GIFTS = [
    { id: 'corap-seti', name: 'Spor Çorap Seti', category: 'Aksesuar', points: 150, stock: null, desc: 'Nefes alan kumaşı ve destekli tabanıyla üçlü spor çorap seti.' },
    { id: 'havlu', name: 'Mikrofiber Spor Havlusu', category: 'Aksesuar', points: 200, stock: null, desc: 'Çabuk kuruyan, çantanda yer kaplamayan yumuşak antrenman havlusu.' },
    { id: 'matara', name: 'Termal Spor Matara', category: 'Bisiklet', points: 300, stock: null, desc: 'Uzun sürüşlerde içeceğini saatlerce serin tutan sızdırmaz matara.' },
    { id: 'bel-cantasi', name: 'Koşu Bel Çantası', category: 'Koşu', points: 350, stock: null, desc: 'Telefonun, anahtarın ve jelin için sallanmayan, reflektörlü bel çantası.' },
    { id: 'kosu-yelegi', name: 'Koşu Yeleği', category: 'Koşu', points: 900, stock: null, desc: 'Hafif yapısı ve çift suluk cebiyle uzun koşularında yanında.' },
    { id: 'bisiklet-kaski', name: 'Aero Bisiklet Kaskı', category: 'Bisiklet', points: 1200, stock: null, desc: 'Havalandırmalı, hafif tasarım ve ayarlanabilir uyum.' },
    { id: 'dambil', name: 'Ayarlanabilir Dambıl', category: 'Fitness', points: 1500, stock: null, desc: 'Ev antrenmanların için kompakt, ağırlığı ayarlanabilir dambıl.' },
    { id: 'spor-bileklik', name: 'Akıllı Spor Bileklik', category: 'Fitness', points: 2500, stock: 5, desc: 'Nabzını, adımlarını ve antrenman süreni bileğinden takip et.' },
  ].map((g) => ({ ...g, image: `assets/img/hediye/${g.id}.webp` }));

  const CHALLENGES = [
    { id: 'pedal-50', sport: 'Bisiklet', name: '50 km pedal gücü', desc: 'İki hafta içinde toplam 50 kilometre pedal çevir.', unit: 'km', target: 50, bonus: 75, start: '2026-12-09', end: '2026-12-23' },
    { id: 'fitness-180', sport: 'Fitness', name: '180 dakika fitness serisi', desc: 'Üç hafta içinde toplam 180 dakika fitness antrenmanı yap.', unit: 'dk', target: 180, bonus: 60, start: '2026-12-09', end: '2026-12-30' },
  ];

  /* ---------- Puan kuralı ---------- */
  const RULES = {
    minMinutes: 30, base: 10, perKm: 1, welcome: 50,
    /* Kulüp onayladı: 18 Aralık 2026 */
    workoutsPerDay: 2, approveDays: 7, codesPerDay: 2, invitePoints: 25, inviteMax: 5, proofPoints: 10,
  };
  const pointsFor = (a) => (a.minutes > RULES.minMinutes ? RULES.base + Math.floor(a.km || 0) * RULES.perKm : 0);

  /* ---------- Örnek kodlar (canlıda yalnızca sunucuda durur) ---------- */
  const CODES = {
    'HZA-ETKINLIK': { label: 'Etkinlik kodu', points: 50 },
    'HZA-KAMPANYA': { label: 'Kampanya kodu', points: 30 },
    'HZA-KULUP': { label: 'Kulüp kodu', points: 20 },
    'HZA-ESKI': { label: 'Eski kod', points: 20, expired: true },
  };
  const cleanCode = (v) => String(v).toLocaleUpperCase('tr').replace(/İ/g, 'I').replace(/Ü/g, 'U').replace(/\s+/g, '');
  const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
  const daysLeft = (a) => Math.ceil((new Date(a.date).getTime() + RULES.approveDays * 864e5 - Date.now()) / 864e5);

  /* ---------- Örnek veriler ---------- */
  const DEMO_POINTS = 7500; // Sekiz hediyenin toplamı 7.100 puan; örnek hesap hepsini alabilir.
  const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString(); };
  const sampleActivities = () => [
    { id: 'a1', sport: 'Koşu', name: 'Sabah koşusu', km: 8.4, minutes: 47, date: daysAgo(1) },
    { id: 'a2', sport: 'Bisiklet', name: 'Sahil sürüşü', km: 32.6, minutes: 78, date: daysAgo(2) },
    { id: 'a3', sport: 'Fitness', name: 'Ağırlık antrenmanı', km: 0, minutes: 55, date: daysAgo(3) },
    { id: 'a4', sport: 'Koşu', name: 'Kısa tempo', km: 3.1, minutes: 19, date: daysAgo(4) },
    { id: 'a5', sport: 'Bisiklet', name: 'Akşam sürüşü', km: 21.4, minutes: 52, date: daysAgo(5) },
  ].map((a) => ({ ...a, approved: false }));

  /* ---------- Saklama ---------- */
  const KEY = 'hza-onizleme-2';
  let memory = null;
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return memory; } };
  const write = (s) => {
    memory = s;
    try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch { /* gizli pencere: bellekte kalır */ }
    dispatchEvent(new CustomEvent('hza:degisti'));
    return s;
  };
  const need = () => { const s = read(); if (!s) throw new Error('Önce hesabına girmelisin.'); return s; };
  const move = (s, label, points) => { s.points += points; s.history.unshift({ label, points, date: new Date().toISOString() }); };
  const taken = (s, id) => (s ? s.orders.filter((o) => o.giftId === id).length : 0);

  const progress = (s, c) => {
    if (!s) return 0;
    const from = new Date(c.start + 'T00:00:00'), to = new Date(c.end + 'T23:59:59');
    return s.activities
      .filter((a) => a.approved && a.sport === c.sport && new Date(a.date) >= from && new Date(a.date) <= to)
      .reduce((t, a) => t + (c.unit === 'km' ? a.km : a.minutes), 0);
  };

  window.HZA = {
    rules: RULES,
    pointsFor,
    daysLeft,

    /* Üye bilgisi; giriş yoksa null */
    member: () => read(),

    async gifts() { const s = read(); return GIFTS.map((g) => ({ ...g, stock: g.stock === null ? null : Math.max(0, g.stock - taken(s, g.id)) })); },

    async challenges() {
      const s = read();
      return CHALLENGES.map((c) => ({ ...c, progress: progress(s, c), ended: new Date() > new Date(c.end + 'T23:59:59') }));
    },

    async signUp({ name, email, city }) {
      const s = { demo: false, name, email, city, points: 0, strava: false, activities: [], proofs: [], codes: [], orders: [], history: [], bonuses: [] };
      move(s, 'Hoş geldin hediyesi', RULES.welcome);
      return write(s);
    },

    /* Canlıda: e-posta ve şifreyle giriş. Ön izlemede sunucu yok; şifre hiçbir yere yazılmaz. */
    async signIn() { throw new Error('Giriş, üyelik sistemi bağlanınca açılacak. Şimdilik örnek hesapla deneyebilirsin.'); },

    async signInDemo() {
      const s = { demo: true, name: 'Örnek Üye', email: '', city: '', points: 0, strava: true, activities: sampleActivities(), proofs: [], codes: [], orders: [], history: [], bonuses: [] };
      move(s, 'Örnek hesap bakiyesi', DEMO_POINTS);
      return write(s);
    },

    async signOut() { write(null); },

    /* Canlıda: Strava OAuth sayfasına yönlendirme */
    async connectStrava() { const s = need(); s.strava = true; if (!s.activities.length) s.activities = sampleActivities(); return write(s); },
    async disconnectStrava() { const s = need(); s.strava = false; return write(s); },

    /* Antrenmanı onaylar; puanı ve tamamlanan meydan okuma puanını ekler */
    async approve(id) {
      const s = need();
      const a = s.activities.find((x) => x.id === id);
      if (!a || a.approved) throw new Error('Bu antrenman zaten onaylanmış.');
      const points = pointsFor(a);
      if (!points) throw new Error('Puan için antrenmanın 30 dakikayı aşması gerekiyor.');
      if (daysLeft(a) <= 0) throw new Error('Bu antrenmanın onay süresi doldu.');
      if (s.activities.filter((x) => x.approved && sameDay(x.date, a.date)).length >= RULES.workoutsPerDay) throw new Error(`Aynı gün için en fazla ${RULES.workoutsPerDay} antrenman sayılır.`);
      a.approved = true;
      move(s, a.name, points);
      const completed = CHALLENGES.filter((c) => !s.bonuses.includes(c.id) && progress(s, c) >= c.target);
      completed.forEach((c) => { s.bonuses.push(c.id); move(s, c.name, c.bonus); });
      write(s);
      return { points, completed };
    },

    /* Etkinlik ya da kampanya kodu */
    async redeemCode(value) {
      const s = need(), code = cleanCode(value), c = CODES[code];
      if (!code) throw new Error('Kodunu yaz.');
      if (s.codes.some((x) => x.code === code)) throw new Error('Bu kodu daha önce kullandın.');
      if (!c) throw new Error('Bu kodu bulamadık. Harfleri kontrol edip tekrar dene.');
      if (c.expired) throw new Error('Bu kodun süresi dolmuş.');
      if (s.codes.filter((x) => sameDay(x.date, Date.now())).length >= RULES.codesPerDay) throw new Error(`Günde en fazla ${RULES.codesPerDay} kod girebilirsin. Yarın tekrar dene.`);
      s.codes.push({ code, date: new Date().toISOString() });
      move(s, c.label, c.points);
      write(s);
      return { points: c.points, balance: s.points };
    },

    /* Kişisel davet bağlantısı */
    async invite() {
      const s = need();
      if (!s.inviteCode) { s.inviteCode = Math.random().toString(36).slice(2, 8); write(s); }
      return { url: new URL(`katil.html?davet=${s.inviteCode}`, location.href).href, joined: 0 };
    },

    /* Strava kullanmayanlar için antrenman kanıtı. Ön izlemede dosya yüklenmez ve saklanmaz. */
    async sendProof({ sport, minutes }) {
      const s = need();
      if (Number(minutes) <= RULES.minMinutes) throw new Error('Puan için antrenmanın 30 dakikayı aşması gerekiyor.');
      s.proofs.unshift({ id: Date.now().toString(36), sport, minutes: Number(minutes), status: 'İnceleniyor', date: new Date().toISOString() });
      return write(s);
    },

    /* Hediye talebi. Teslimat bilgisi ön izlemede hiçbir yere kaydedilmez. */
    async claim(giftId, delivery) { // eslint-disable-line no-unused-vars
      const s = need();
      const g = (await this.gifts()).find((x) => x.id === giftId);
      if (!g) throw new Error('Bu hediye bulunamadı.');
      if (g.stock === 0) throw new Error('Bu hediye tükendi.');
      if (s.points < g.points) throw new Error('Bu hediye için puanın yetmiyor.');
      move(s, g.name, -g.points);
      const order = { id: Date.now().toString(36), giftId: g.id, name: g.name, image: g.image, points: g.points, status: 'Hazırlanıyor', date: new Date().toISOString() };
      s.orders.unshift(order);
      write(s);
      return { order, balance: s.points };
    },
  };
})();
