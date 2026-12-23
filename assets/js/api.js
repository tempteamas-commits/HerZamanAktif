/* HerZamanAktif — veri katmanı.
   Ekranlar (app.js, admin.js) sunucuyla yalnızca window.HZA üzerinden konuşur.
   - API adresi sayfadaki <meta name="hza-api"> etiketinden gelir (build.mjs, .env -> API_BASE_URL).
   - İş kuralı burada yoktur: puan, uygunluk, bakiye ve sipariş kararlarını backend verir.
   - Token'lar log, adres çubuğu ya da hata mesajına yazılmaz. Google/Apple kimlik token'ları hiç saklanmaz. */
(() => {
  const meta = (n) => document.querySelector(`meta[name="${n}"]`)?.content || '';
  const config = { api: meta('hza-api').replace(/\/+$/, ''), googleClientId: meta('hza-google-client') };
  const TIMEOUT_MS = 15000;

  /* ---------- Türkçe etiketler (backend enum değerleri kullanıcıya gösterilmez) ---------- */
  const labels = {
    sport: { RUNNING: 'Koşu', CYCLING: 'Bisiklet', PADEL: 'Padel', FITNESS: 'Fitness' },
    activity: { PENDING: 'Puanını al', ACTIVATED: 'Puan kazanıldı', EXPIRED: 'Süresi doldu', INELIGIBLE: 'Uygun değil', REVOKED: 'Geri alındı' },
    // Uygun olmama nedenleri; bilinmeyen kod gelirse genel metin gösterilir.
    reason: {
      DAILY_LIMIT: 'Günün ilk iki uygun aktivitesi zaten sayıldı.',
      UNSUPPORTED_SPORT: 'Bu spor türü puan kapsamında değil.',
      MOVING_TIME_NOT_OVER_1800: 'Hareket süresi 30 dakikayı aşmadı.',
      BEFORE_CONNECTION: 'Aktivite, Strava bağlantısından önce yapılmış.',
      DELETED_BY_PROVIDER: 'Aktivite Strava’dan silindi.',
      NO_LONGER_ELIGIBLE: 'Aktivite güncellendi ve artık koşulları sağlamıyor.',
    },
    order: { RECEIVED: 'Sipariş alındı', PREPARING: 'Hazırlanıyor', SHIPPED: 'Kargoya verildi', DELIVERED: 'Teslim edildi', CANCELLED: 'İptal edildi' },
    ledger: { ACTIVITY_EARN: 'Aktivite puanı', ORDER_SPEND: 'Hediye siparişi', ORDER_REFUND: 'Sipariş iptal iadesi', ACTIVITY_REVERSAL: 'Aktivite düzeltmesi', PHOTO_EARN: 'Fotoğraflı aktivite', CODE_EARN: 'Kod', CHALLENGE_BONUS: 'Meydan okuma', INVITE_BONUS: 'Arkadaş daveti' },
    photo: { REVIEW: 'İnceleniyor', APPROVED: 'Onaylandı', REJECTED: 'Kabul edilmedi' },
    userStatus: { ACTIVE: 'Aktif', SUSPENDED: 'Askıya alındı', CLOSED: 'Kapatıldı' },
    rewardStatus: { ACTIVE: 'Yayında', INACTIVE: 'Yayında değil', REMOVED: 'Kaldırıldı' },
    role: { SUPER_ADMIN: 'Süper yönetici', USER_MANAGER: 'Kullanıcı yönetimi', PRODUCT_MANAGER: 'Ürün yönetimi', ORDER_MANAGER: 'Sipariş yönetimi', ANALYST: 'Analiz' },
    queue: { email: 'Aktivasyon e-postaları', 'email-recovery': 'E-posta kurtarma', 'strava-webhooks': 'Strava olayları', 'strava-retention': 'Strava veri temizliği', 'point-expiry': 'Hak süre sonu', 'point-expiry-sweep': 'Süre sonu taraması' },
  };
  const ORDER_FLOW = ['RECEIVED', 'PREPARING', 'SHIPPED', 'DELIVERED'];

  /* ---------- Hatalar ---------- */
  // Backend'in teknik mesajı kullanıcıya gösterilmez; durum koduna ve bilinen mesajlara göre Türkçe metin üretilir.
  const KNOWN = [
    [/property sizes? should not exist/i, 'Sunucu beden bilgisini henüz desteklemiyor.'],
    [/Size (not available|required)/i, 'Bu beden şu anda seçilemiyor. Başka bir beden seç.'],
    [/Insufficient points/i, 'Bu hediye için yeterli puanın bulunmuyor.'],
    [/Minimum age is 18/i, 'Üyelik için 18 yaşını doldurmuş olman gerekiyor.'],
    [/Address used by an order/i, 'Bu adres bir siparişte kullanıldığı için silinemiyor. Bilgilerini düzenleyebilirsin.'],
    [/Shipped orders cannot be cancelled/i, 'Kargoya verilen sipariş iptal edilemez.'],
    [/Activation already used/i, 'Bu puan daha önce alınmış.'],
    [/Activation expired/i, 'Bu puanın yedi günlük süresi dolmuş.'],
    [/no longer eligible/i, 'Bu hak artık geçerli değil. Aktivite silinmiş ya da koşulları sağlamıyor olabilir.'],
    [/Activation not found/i, 'Bu bağlantı bu hesaba ait değil ya da geçersiz.'],
    [/Account not registered/i, 'Bu hesapla henüz üye olunmamış.'],
    [/Account already registered/i, 'Bu hesapla zaten üyesin. Giriş yapabilirsin.'],
    [/Email already registered/i, 'Bu e-posta adresi başka bir giriş yöntemiyle kayıtlı. O yöntemle giriş yap.'],
    [/Account is not active/i, 'Hesabın şu anda kullanıma kapalı. Destek ekibine yazabilirsin.'],
    [/Verified email required/i, 'Bu hesabın e-posta adresi doğrulanmamış.'],
    [/already connected to another Club account|Strava account is already connected/i, 'Bu Strava hesabı başka bir üyeliğe bağlı.'],
    [/Strava deauthorization failed/i, 'Strava bağlantısı şu anda kaldırılamadı. Lütfen biraz sonra tekrar dene.'],
    [/Connect a sport provider/i, 'Üyeliğini tamamlamak için Strava hesabını bağla.'],
    [/Insufficient admin permission/i, 'Bu alanı görüntüleme yetkin bulunmuyor.'],
    [/Cannot remove the last Super Admin/i, 'Son süper yöneticinin yetkisi kaldırılamaz.'],
    [/Cargo company and tracking number/i, 'Kargoya vermek için kargo firması ve takip numarası gerekli.'],
    [/Order cannot move from/i, 'Sipariş bu duruma geçirilemiyor. Liste yenilendi, tekrar bak.'],
    [/Reward not found/i, 'Bu hediye artık mağazada değil.'],
    [/Order not found/i, 'Sipariş bulunamadı.'],
    [/Address not found/i, 'Adres bulunamadı.'],
    [/(STRAVA_[A-Z_]+|DATA_ENCRYPTION_KEY) .*not configured/i, 'Strava bağlantısı henüz açılmadı.'],
    [/Points code not found/i, 'Bu kodu bulamadık. Yazımını kontrol edip tekrar dene.'],
    [/Points code already used/i, 'Bu kodu daha önce kullandın.'],
    [/Points code expired/i, 'Bu kodun süresi dolmuş.'],
    [/Daily code limit/i, 'Bugünkü kod hakkın doldu. Yarın tekrar dene.'],
    [/Photo activity too short/i, 'Aktivite 30 dakikayı aşmalı.'],
    [/Photo activity too old/i, 'Yalnızca son yedi günün aktivitesi gönderilebilir.'],
    [/Daily activity limit/i, 'O gün için iki aktivite zaten sayılmış. Bu fotoğraf puana dönüşemez.'],
    [/Photo already sent/i, 'Bu gün için aynı spordan bir fotoğraf zaten gönderdin.'],
    [/Image could not be read/i, 'Bu dosya açılamadı. JPEG, PNG ya da WebP bir fotoğraf seç.'],
    [/Email code is invalid or expired/i, 'Kod hatalı ya da süresi dolmuş. Kontrol et ya da yeni kod iste.'],
    [/(APPLE_[A-Z_]+|GOOGLE_CLIENT_ID|EMAIL_LOGIN).* not configured|verifier is not configured/i, 'Bu giriş yöntemi henüz açılmadı.'],
    [/Identity ticket is invalid or expired/i, 'Giriş süresi doldu. Lütfen hesabınla yeniden devam et.'],
    [/Invalid (GOOGLE|APPLE) identity token/i, 'Hesabın doğrulanamadı. Lütfen tekrar dene.'],
    [/Apple private key is (not available|invalid)|Apple authorization code exchange failed|Apple token endpoint/i, 'Apple ile giriş şu anda tamamlanamıyor. Lütfen biraz sonra tekrar dene.'],
    [/Object storage is not configured/i, 'Görsel depolama henüz yapılandırılmadı.'],
    [/Only JPEG, PNG and WebP|Validation failed \(.*(type|size)/i, 'Görsel JPEG, PNG ya da WebP olmalı ve 5 MB’ı aşmamalı.'],
    [/Image must be at most 5 MB|File too large/i, 'Görsel 5 MB’ı aşmamalı.'],
  ];
  const byStatus = (s) =>
    s === 400 ? 'Bilgilerde eksik ya da hatalı bir alan var. Kontrol edip tekrar dene.'
    : s === 401 ? 'Oturumun sona erdi. Lütfen tekrar giriş yap.'
    : s === 403 ? 'Bu işlem için yetkin bulunmuyor.'
    : s === 404 ? 'Aradığın kayıt bulunamadı.'
    : s === 409 ? 'İşlem şu anki durumla çakışıyor. Sayfayı yenileyip tekrar dene.'
    : s === 413 ? 'Dosya çok büyük.'
    : s === 429 ? 'Çok fazla deneme yapıldı. Lütfen bir dakika bekleyip tekrar dene.'
    : 'İşlemi şu anda tamamlayamadık. Lütfen tekrar dene.';

  class HzaError extends Error {
    constructor({ status = 0, kind, detail = '', requestId = '' }) {
      const text = [].concat(detail).join(' ');
      const known = KNOWN.find(([re]) => re.test(text));
      super(kind === 'network' ? (typeof navigator !== 'undefined' && navigator.onLine === false ? 'İnternet bağlantın yok gibi görünüyor. Bağlanınca tekrar dene.' : 'Şu anda sunucumuza ulaşamıyoruz. Birazdan tekrar dene.')
        : kind === 'timeout' ? 'Sunucu zamanında yanıt vermedi. Lütfen tekrar dene.'
        : known ? known[1] : byStatus(status));
      this.name = 'HzaError';
      this.status = status;
      this.requestId = requestId; // yalnızca destek için gösterilir
      this.kind = kind || (status === 403 && /Connect a sport provider/i.test(text) ? 'onboarding'
        : status === 404 && /Account not registered/i.test(text) ? 'not-registered'
        : status === 401 ? 'auth' : status === 403 ? 'forbidden' : status === 404 ? 'not-found'
        : status === 409 ? 'conflict' : status === 429 ? 'rate-limit' : status >= 500 ? 'server' : status === 400 ? 'validation' : 'unknown');
      // Backend'in alan doğrulama mesajları (400): formda alanı işaretlemek için.
      this.fields = status === 400 ? [].concat(detail).map((m) => String(m).split(' ')[0]).filter((f) => /^[a-zA-Z.]+$/.test(f)) : [];
    }
  }

  /* ---------- Oturum ---------- */
  // Erişim token'ı 15 dk yaşar; refresh token her yenilemede değişir. İkisi de yalnızca bu anahtarda durur
  // ki sekmeler aynı oturumu paylaşsın ve aynı refresh token iki kez kullanılmasın.
  const KEY = 'hza-oturum';
  let mem = null; // localStorage kapalıysa (gizli pencere) bellekte tutulur
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return mem; } };
  const save = (s) => {
    mem = s;
    try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch { /* bellekte kalır */ }
  };
  const expOf = (jwt) => { try { return JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp * 1000; } catch { return 0; } };
  const setTokens = ({ accessToken, refreshToken }) => save({ accessToken, refreshToken, exp: expOf(accessToken) });

  const ended = () => {
    save(null); cache.clear();
    dispatchEvent(new CustomEvent('hza:oturum', { detail: { signedIn: false } }));
  };

  // Tek uçuşta yenileme: aynı sayfadaki paralel istekler tek bir yenilemeyi bekler; sekmeler arası
  // Web Locks ile sıraya girer. Kilidi alan sekme, başka sekme zaten yenilediyse yeniden istek atmaz.
  let refreshing = null;
  const refresh = (stale) => {
    refreshing ??= (async () => {
      const run = async () => {
        const s = load();
        if (!s?.refreshToken) return null;
        if (s.accessToken !== stale && s.exp - Date.now() > 30000) return s; // başka sekme yeniledi
        let res;
        try {
          res = await fetch(`${config.api}/auth/refresh`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ refreshToken: s.refreshToken }) });
        } catch { return 'offline'; } // ağ yoksa oturumu silme; sonra tekrar denenir
        if (!res.ok) { if (res.status === 401 || res.status === 403) ended(); return res.status === 429 ? 'offline' : null; }
        setTokens(await res.json());
        return load();
      };
      try { return navigator.locks ? await navigator.locks.request('hza-refresh', run) : await run(); }
      finally { refreshing = null; }
    })();
    return refreshing;
  };

  /* ---------- İstek ---------- */
  const errorFrom = async (res) => {
    let body = {};
    try { body = await res.json(); } catch { /* gövde yok */ }
    return new HzaError({ status: res.status, detail: body.message ?? body.error ?? '', requestId: body.requestId || res.headers.get('x-request-id') || '' });
  };

  /**
   * request(path, { method, body, auth, headers, form, timeout })
   * auth: true -> Bearer eklenir; 401'de bir kez yenilenip tekrar denenir, yine 401 ise oturum kapanır.
   * auth: 'optional' -> oturum varsa eklenir.
   */
  async function request(path, { method = 'GET', body, auth = true, headers = {}, form, timeout = TIMEOUT_MS } = {}) {
    // Yerel inceleme: örnek hesap açıksa cevap ornek-hesap.js'ten gelir (yalnızca localhost).
    if (window.HZA_ORNEK?.karsila(path, body)) return window.HZA_ORNEK.cevap(path, { method, body });
    if (!config.api) throw new HzaError({ kind: 'network' });
    const send = async (session) => {
      const h = { ...headers };
      if (body !== undefined && !form) h['content-type'] = 'application/json';
      if (auth && session?.accessToken) h.authorization = `Bearer ${session.accessToken}`;
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), timeout);
      try {
        return await fetch(`${config.api}${path}`, { method, headers: h, body: form ?? (body === undefined ? undefined : JSON.stringify(body)), signal: ctl.signal });
      } catch (e) {
        throw new HzaError({ kind: e?.name === 'AbortError' ? 'timeout' : 'network' });
      } finally { clearTimeout(timer); }
    };
    let session = auth ? load() : null;
    if (auth === true && !session) { throw new HzaError({ status: 401 }); }
    if (session && session.exp - Date.now() < 20000) { const r = await refresh(session.accessToken); session = r && r !== 'offline' ? r : session; }
    let res = await send(session);
    if (res.status === 401 && session) {
      const r = await refresh(session.accessToken);
      if (!r) { ended(); throw new HzaError({ status: 401 }); }
      if (r === 'offline') throw new HzaError({ kind: 'network' });
      res = await send(r);
      if (res.status === 401) { ended(); throw await errorFrom(res); }
    }
    if (!res.ok) throw await errorFrom(res);
    if (res.status === 204) return null;
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  /* ---------- Önbellek: aynı sayfada aynı veriyi iki kez istememek için ---------- */
  const cache = new Map();
  const once = (key, fn) => { if (!cache.has(key)) cache.set(key, fn().catch((e) => { cache.delete(key); throw e; })); return cache.get(key); };
  const changed = (what) => { cache.clear(); dispatchEvent(new CustomEvent('hza:degisti', { detail: { what } })); };

  /* ---------- Google ve Apple ---------- */
  let gisLoading;
  const loadGoogle = () => (gisLoading ??= new Promise((ok, fail) => {
    if (window.google?.accounts?.id) return ok(window.google);
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = () => ok(window.google); s.onerror = () => { gisLoading = null; fail(new HzaError({ kind: 'network' })); };
    document.head.append(s);
  }));

  const pickProof = (p) => (p?.identityTicket ? { identityTicket: p.identityTicket } : { idToken: p?.idToken });
  const auth = {
    /**
     * Hangi giriş yolları açık, Google istemci kimliği ne: { google: { enabled, clientId }, apple: { enabled } }.
     * Google istemci kimliğinin tek kaynağı backend'dir (API'nin token doğruladığı değerin aynısı).
     * API'ye ulaşılamazsa null döner; ekran sayfadaki meta değeriyle devam eder.
     */
    providers: () => once('providers', () => request('/auth/providers', { auth: false })).catch(() => null),
    /**
     * Giriş. proof: Google'dan gelen kimlik token'ı (metin) ya da { identityTicket } (Apple dönüşü).
     * Üye değilse { registered: false } döner; kanıt çağırana kalır, saklanmaz.
     */
    async login(provider, proof) {
      const body = typeof proof === 'string' ? { provider, idToken: proof } : { provider, ...pickProof(proof) };
      try {
        const r = await request('/auth/login', { method: 'POST', auth: false, body });
        setTokens(r); changed('oturum');
        dispatchEvent(new CustomEvent('hza:oturum', { detail: { signedIn: true } }));
        return { registered: true, user: r.user };
      } catch (e) { if (e.kind === 'not-registered') return { registered: false }; throw e; }
    },
    /** data: { provider, idToken | identityTicket, firstName, lastName, birthDate (YYYY-AA-GG), phone, city, sports[] } */
    async register(data) {
      const r = await request('/auth/register', { method: 'POST', auth: false, body: data });
      setTokens(r); changed('oturum');
      dispatchEvent(new CustomEvent('hza:oturum', { detail: { signedIn: true } }));
      return r.user;
    },
    async logout() {
      const s = load();
      try { if (s?.refreshToken) await request('/auth/logout', { method: 'POST', auth: false, body: { refreshToken: s.refreshToken } }); }
      catch { /* sunucuya ulaşılamasa da tarayıcıdaki oturum silinir */ }
      ended();
    },
    /** Google Identity Services düğmesini çizer. onToken(idToken) her girişte bir kez çağrılır. */
    async renderGoogle(el, onToken, clientId = config.googleClientId) {
      if (!clientId) throw new HzaError({ status: 503, detail: 'GOOGLE_CLIENT_ID not configured' });
      const g = await loadGoogle();
      g.accounts.id.initialize({ client_id: clientId, callback: (r) => r?.credential && onToken(r.credential), ux_mode: 'popup', context: 'signin', itp_support: true });
      g.accounts.id.renderButton(el, { type: 'standard', theme: el.closest('.giris') ? 'outline' : 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', locale: 'tr', width: Math.min(400, el.clientWidth || 320) });
    },
    /** Apple'a yönlendirir. Dönüşte API, tarayıcıyı giris.html#apple=<tek kullanımlık kod> adresine gönderir. */
    async startApple() { const { url } = await request('/auth/apple/authorize', { auth: false }); location.assign(url); },
    /** E-posta ile giriş ve üyelik: adrese 6 haneli kod gider. Şifre yoktur. { deneme } yalnızca localhost'ta, sunucu yokken döner. */
    async emailStart(email) {
      try { await request('/auth/email/start', { method: 'POST', auth: false, body: { email } }); return {}; } catch (e) {
        if (e.kind === 'network' && window.HZA_ORNEK) return window.HZA_ORNEK.epostaBaslat(email);
        if (e.status === 404) throw new HzaError({ status: 503, detail: 'EMAIL_LOGIN not configured' });
        throw e;
      }
    },
    /** Kodu kimlik biletine çevirir: { identityTicket, identity: { email } }. Bilet login/register'da provider: 'EMAIL' ile kullanılır. */
    emailVerify: (email, code) => request('/auth/email/verify', { method: 'POST', auth: false, body: { email, code } }),
    /** Tek kullanımlık kodu 30 dakikalık kimlik biletine çevirir: { identityTicket, identity: { email }, profile: { firstName, lastName } } */
    appleExchange: (code) => request('/auth/apple/exchange', { method: 'POST', auth: false, body: { code } }),
  };

  /* ---------- Üye ---------- */
  /* Fotoğraf tarayıcıda küçültülür ve yeniden kaydedilir; böylece konum gibi gizli bilgiler (EXIF) hiç gönderilmez. */
  const kucult = async (file, enBuyuk) => {
    try {
      const b = await createImageBitmap(file), k = Math.min(1, enBuyuk / Math.max(b.width, b.height)), c = document.createElement('canvas');
      c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
      return c;
    } catch { throw new HzaError({ status: 400, detail: 'Image could not be read' }); }
  };
  const me = {
    signedIn: () => !!load()?.refreshToken,
    /** Profil + Strava özeti + adminRoles. Oturum yoksa null. */
    async profile() { if (!me.signedIn()) return null; try { return await once('profile', () => request('/me/profile')); } catch (e) { if (e.status === 401) return null; throw e; } },
    async updateProfile(data) { const p = await request('/me/profile', { method: 'PATCH', body: data }); changed('profil'); return p; },
    /** { balance, pendingActivations[], activities[], pointHistory[], orders[] } — üyelik tamamlanmadıysa 403 (kind: onboarding) */
    dashboard: () => once('dashboard', () => request('/me/dashboard')),
    /** Bakiye; negatif olabilir. */
    async balance() { const r = await once('balance', () => request('/me/points/balance')); return r?._sum?.amount ?? 0; },
    addresses: () => once('addresses', () => request('/me/addresses')),
    async addAddress(d) { const a = await request('/me/addresses', { method: 'POST', body: d }); changed('adres'); return a; },
    async updateAddress(id, d) { const a = await request(`/me/addresses/${encodeURIComponent(id)}`, { method: 'PATCH', body: d }); changed('adres'); return a; },
    async deleteAddress(id) { await request(`/me/addresses/${encodeURIComponent(id)}`, { method: 'DELETE' }); changed('adres'); },
    /** E-postadaki aktivasyon token'ıyla 1 puanlık hakkı puana çevirir. */
    /** Bekleyen 1 puanlık hakkı panelden alır; e-postadaki bağlantıya gerek kalmaz. id: dashboard().pendingActivations[].id */
    async claim(id) { const r = await request(`/me/points/pending-activations/${encodeURIComponent(id)}/activate`, { method: 'POST' }); changed('puan'); return r; },
    /**
     * Strava dışındaki puan yolları: { photo, code, invite, challenges }. Açık olmayan yol cevapta bulunmaz.
     * Uç henüz yoksa ya da ulaşılamazsa null döner; ekran o yolları "Yakında" diye gösterir.
     */
    earn: () => once('earn', () => request('/me/earn')).catch((e) => { if (e.status === 401) throw e; return null; }),
    async redeem(code) { const r = await request('/me/codes', { method: 'POST', body: { code } }); changed('puan'); return r; },
    /** d: { sport, day (YYYY-AA-GG), minutes, file } */
    async sendPhoto({ file, ...d }) {
      let r;
      if (window.HZA_ORNEK?.acik()) r = await request('/me/photos', { method: 'POST', body: { ...d, image: (await kucult(file, 480)).toDataURL('image/jpeg', 0.7) } });
      else {
        const blob = await kucult(file, 1600).then((c) => new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85)));
        const form = new FormData(); Object.entries(d).forEach(([k, v]) => form.append(k, v)); form.append('file', blob, 'aktivite.jpg');
        r = await request('/me/photos', { method: 'POST', form, timeout: 60000 });
      }
      changed('foto'); return r;
    },
    /** Yeni üyenin geldiği davet kodunu bildirir. Üyelikten hemen sonra bir kez çağrılır. */
    useInvite: (code) => request('/me/invite', { method: 'POST', body: { code } }),
    async activate(token) { const r = await request('/me/points/activate', { method: 'POST', body: { token } }); changed('puan'); return r; },
  };

  /* ---------- Hediyeler (herkese açık) ---------- */
  const rewards = {
    list: () => once('rewards', () => request('/rewards', { auth: false })),
    get: (id) => request(`/rewards/${encodeURIComponent(id)}`, { auth: false }),
  };

  /* ---------- Siparişler ---------- */
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));
  const orders = {
    list: () => once('orders', () => request('/me/orders')),
    get: (id) => request(`/me/orders/${encodeURIComponent(id)}`),
    newKey: uuid,
    /**
     * Tek kullanıcı eylemi = tek Idempotency-Key. Ağ hatası ya da zaman aşımında önce siparişler
     * kontrol edilir; sipariş oluşmamışsa AYNI anahtarla bir kez daha gönderilir (backend çift sipariş açmaz).
     */
    async create({ rewardId, addressId, size }, key) {
      const startedAt = Date.now() - 60000;
      const post = () => request('/me/orders', { method: 'POST', body: { rewardId, addressId, ...(size ? { size } : {}) }, headers: { 'Idempotency-Key': key }, timeout: 20000 });
      try { const o = await post(); changed('siparis'); return o; } catch (e) {
        if (e.kind !== 'network' && e.kind !== 'timeout') throw e;
        cache.delete('orders');
        const found = (await request('/me/orders').catch(() => [])).find((o) => o.rewardId === rewardId && new Date(o.createdAt).getTime() >= startedAt);
        if (found) { changed('siparis'); return found; }
        const o = await post(); changed('siparis'); return o;
      }
    },
    async cancel(id) { const o = await request(`/me/orders/${encodeURIComponent(id)}/cancel`, { method: 'POST' }); changed('siparis'); return o; },
  };

  /* ---------- Strava ---------- */
  const strava = {
    /** { configured, liveVerified } — herkese açık */
    status: () => once('strava-status', () => request('/strava/status', { auth: false })),
    async connect() { const { url } = await request('/strava/connect'); location.assign(url); },
    async disconnect() { await request('/strava/connection', { method: 'DELETE' }); changed('strava'); },
  };

  /* ---------- Yönetim (yetkiyi backend denetler; menü gizlemek güvenlik değildir) ---------- */
  const enc = encodeURIComponent;
  const upload = (path, file, onProgress) => new Promise((ok, fail) => {
    if (window.HZA_ORNEK?.acik()) return fail(new HzaError({ status: 503, detail: 'Object storage is not configured' }));
    // fetch yükleme ilerlemesi vermediği için XHR. 401'de bir kez yenilenir.
    const go = (session, retried) => {
      const x = new XMLHttpRequest();
      x.open('POST', `${config.api}${path}`);
      if (session?.accessToken) x.setRequestHeader('authorization', `Bearer ${session.accessToken}`);
      x.timeout = 60000;
      x.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
      x.onload = async () => {
        if (x.status === 401 && !retried) { const r = await refresh(session?.accessToken); if (r && r !== 'offline') return go(r, true); ended(); }
        let body = {}; try { body = JSON.parse(x.responseText || '{}'); } catch { /* boş */ }
        if (x.status >= 200 && x.status < 300) ok(body);
        else fail(new HzaError({ status: x.status, detail: body.message ?? body.error ?? '', requestId: body.requestId || '' }));
      };
      x.onerror = () => fail(new HzaError({ kind: 'network' }));
      x.ontimeout = () => fail(new HzaError({ kind: 'timeout' }));
      const fd = new FormData(); fd.append('file', file); x.send(fd);
    };
    go(load(), false);
  });
  const admin = {
    analytics: () => request('/admin/analytics'),
    users: () => request('/admin/users'),
    user: (id) => request(`/admin/users/${enc(id)}`),
    setUserStatus: (id, status) => request(`/admin/users/${enc(id)}/status`, { method: 'PATCH', body: { status } }),
    setRoles: (id, roles) => request(`/admin/users/${enc(id)}/admin-roles`, { method: 'PATCH', body: { roles } }),
    rewards: () => request('/admin/rewards'),
    createReward: (d) => request('/admin/rewards', { method: 'POST', body: d }),
    updateReward: (id, d) => request(`/admin/rewards/${enc(id)}`, { method: 'PATCH', body: d }),
    removeReward: (id) => request(`/admin/rewards/${enc(id)}`, { method: 'DELETE' }),
    uploadImage: (id, file, onProgress) => upload(`/admin/rewards/${enc(id)}/image`, file, onProgress),
    deleteImage: (id) => request(`/admin/rewards/${enc(id)}/image`, { method: 'DELETE' }),
    orders: () => request('/admin/orders'),
    updateOrder: (id, d) => request(`/admin/orders/${enc(id)}`, { method: 'PATCH', body: d }),
    /** Onay bekleyen aktivite fotoğrafları */
    photos: () => request('/admin/photos'),
    reviewPhoto: (id, status) => request(`/admin/photos/${enc(id)}`, { method: 'PATCH', body: { status } }).then((r) => { changed('foto'); return r; }),
    queues: () => request('/admin/queues'),
    failedJobs: (q) => request(`/admin/queues/${enc(q)}/failed`),
    retryJob: (q, job) => request(`/admin/queues/${enc(q)}/${enc(job)}/retry`, { method: 'POST' }),
  };

  // Başka sekmede giriş/çıkış olursa bu sekme de güncellensin.
  addEventListener('storage', (e) => { if (e.key === KEY) { cache.clear(); dispatchEvent(new CustomEvent('hza:oturum', { detail: { signedIn: !!e.newValue } })); } });

  window.HZA = { config, labels, ORDER_FLOW, HzaError, request, auth, me, rewards, orders, strava, admin };
})();
