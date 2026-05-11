/**
 * ═══════════════════════════════════════════════════════════════════════════
 * GGF RIB/IBAN Generator — Module JS client (Browser-side)
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * RÈGLE PERSISTANTE : Ce module doit TOUJOURS couvrir les 80 pays de GGF :
 *   Europe (38) + Amériques Nord/Central (10) + Caraïbes (20) + Amériques Sud (12)
 *
 * Usage :
 *   const rib = GGF_RIB.generate('FR', '12345678901');
 *   GGF_RIB.renderCard(rib, containerElement);
 *   GGF_RIB.copyIBAN(rib.iban);
 *
 * Ce fichier est le miroir côté client de src/services/BankingService.js
 * Synchroniser toujours les deux fichiers ensemble.
 * ═══════════════════════════════════════════════════════════════════════════
 */

const GGF_RIB = (function() {
  'use strict';

  // ─────────────────────────────────────────────────────────────────────────
  // Configuration IBAN/RIB par pays — 80 pays couverts
  // ─────────────────────────────────────────────────────────────────────────
  const COUNTRY_CONFIG = {
    // ── Zone Euro ────────────────────────────────────────────────────────────
    FR: { bankCode:'30006', branchCode:'00011', bban_len:23, currency:'EUR', bic:'GGFIFRPP', ribSupport:true,  name:'France',           flag:'🇫🇷' },
    DE: { bankCode:'30060', branchCode:'00100', bban_len:18, currency:'EUR', bic:'GGFIDEFF', ribSupport:false, name:'Deutschland',      flag:'🇩🇪' },
    ES: { bankCode:'00810', branchCode:'0001',  bban_len:20, currency:'EUR', bic:'GGFIESBB', ribSupport:false, name:'España',           flag:'🇪🇸' },
    IT: { bankCode:'03069', branchCode:'01600', bban_len:23, currency:'EUR', bic:'GGFIITGG', ribSupport:false, name:'Italia',           flag:'🇮🇹' },
    PT: { bankCode:'00355', branchCode:'00001', bban_len:21, currency:'EUR', bic:'GGFIPT22', ribSupport:false, name:'Portugal',         flag:'🇵🇹' },
    NL: { bankCode:'GGFI',  branchCode:'',      bban_len:14, currency:'EUR', bic:'GGFINL2A', ribSupport:false, name:'Nederland',        flag:'🇳🇱' },
    BE: { bankCode:'539',   branchCode:'',      bban_len:12, currency:'EUR', bic:'GGFIBEBS', ribSupport:false, name:'Belgique',         flag:'🇧🇪' },
    AT: { bankCode:'20111', branchCode:'',      bban_len:16, currency:'EUR', bic:'GGFIATWW', ribSupport:false, name:'Österreich',       flag:'🇦🇹' },
    LU: { bankCode:'0019',  branchCode:'',      bban_len:16, currency:'EUR', bic:'GGFILULL', ribSupport:false, name:'Luxembourg',       flag:'🇱🇺' },
    IE: { bankCode:'GGFI',  branchCode:'930003',bban_len:18, currency:'EUR', bic:'GGFIIE2D', ribSupport:false, name:'Ireland',          flag:'🇮🇪' },
    FI: { bankCode:'310',   branchCode:'',      bban_len:14, currency:'EUR', bic:'GGFIFIHH', ribSupport:false, name:'Suomi',            flag:'🇫🇮' },
    GR: { bankCode:'011',   branchCode:'00200', bban_len:23, currency:'EUR', bic:'GGFIGRAA', ribSupport:false, name:'Ελλάδα',           flag:'🇬🇷' },
    SK: { bankCode:'0900',  branchCode:'',      bban_len:20, currency:'EUR', bic:'GGFISKBX', ribSupport:false, name:'Slovensko',        flag:'🇸🇰' },
    SI: { bankCode:'29000', branchCode:'',      bban_len:15, currency:'EUR', bic:'GGFISI2X', ribSupport:false, name:'Slovenija',        flag:'🇸🇮' },
    EE: { bankCode:'22',    branchCode:'',      bban_len:16, currency:'EUR', bic:'GGFIEEHH', ribSupport:false, name:'Eesti',            flag:'🇪🇪' },
    LV: { bankCode:'GGFI',  branchCode:'',      bban_len:17, currency:'EUR', bic:'GGFILV22', ribSupport:false, name:'Latvija',          flag:'🇱🇻' },
    LT: { bankCode:'40100', branchCode:'',      bban_len:16, currency:'EUR', bic:'GGFILT22', ribSupport:false, name:'Lietuva',          flag:'🇱🇹' },
    MT: { bankCode:'GGFI',  branchCode:'01011', bban_len:27, currency:'EUR', bic:'GGFIMTML', ribSupport:false, name:'Malta',            flag:'🇲🇹' },
    CY: { bankCode:'0020',  branchCode:'01200', bban_len:24, currency:'EUR', bic:'GGFICYBC', ribSupport:false, name:'Κύπρος',           flag:'🇨🇾' },
    HR: { bankCode:'1001005',branchCode:'',     bban_len:17, currency:'EUR', bic:'GGFIHR2X', ribSupport:false, name:'Hrvatska',         flag:'🇭🇷' },
    ME: { bankCode:'535',   branchCode:'',      bban_len:18, currency:'EUR', bic:'GGFIMEME', ribSupport:false, name:'Crna Gora',        flag:'🇲🇪' },
    XK: { bankCode:'GGFI',  branchCode:'',      bban_len:16, currency:'EUR', bic:'GGFIXKXK', ribSupport:false, name:'Kosovë',           flag:'🇽🇰' },

    // ── Europe hors zone Euro ─────────────────────────────────────────────────
    GB: { bankCode:'GGFI',  branchCode:'200452',bban_len:18, currency:'GBP', bic:'GGFIGB2L', ribSupport:false, name:'United Kingdom',   flag:'🇬🇧' },
    CH: { bankCode:'30151', branchCode:'',      bban_len:17, currency:'CHF', bic:'GGFICHZZ', ribSupport:false, name:'Schweiz',          flag:'🇨🇭' },
    SE: { bankCode:'5000',  branchCode:'',      bban_len:20, currency:'SEK', bic:'GGFISESS', ribSupport:false, name:'Sverige',          flag:'🇸🇪' },
    DK: { bankCode:'0040',  branchCode:'',      bban_len:14, currency:'DKK', bic:'GGFIDKKK', ribSupport:false, name:'Danmark',          flag:'🇩🇰' },
    NO: { bankCode:'9710',  branchCode:'',      bban_len:11, currency:'NOK', bic:'GGFINOBB', ribSupport:false, name:'Norge',            flag:'🇳🇴' },
    IS: { bankCode:'0133',  branchCode:'26',    bban_len:22, currency:'ISK', bic:'GGFIISRE', ribSupport:false, name:'Ísland',           flag:'🇮🇸' },
    PL: { bankCode:'10202', branchCode:'0000',  bban_len:24, currency:'PLN', bic:'GGFIPLPK', ribSupport:false, name:'Polska',           flag:'🇵🇱' },
    CZ: { bankCode:'0800',  branchCode:'',      bban_len:20, currency:'CZK', bic:'GGFICZPP', ribSupport:false, name:'Česko',            flag:'🇨🇿' },
    HU: { bankCode:'117',   branchCode:'30002', bban_len:24, currency:'HUF', bic:'GGFIHUHE', ribSupport:false, name:'Magyarország',     flag:'🇭🇺' },
    RO: { bankCode:'GGFI',  branchCode:'',      bban_len:20, currency:'RON', bic:'GGFIROB3', ribSupport:false, name:'România',          flag:'🇷🇴' },
    BG: { bankCode:'GGFI',  branchCode:'9105',  bban_len:18, currency:'BGN', bic:'GGFIBGSF', ribSupport:false, name:'България',         flag:'🇧🇬' },
    RS: { bankCode:'265',   branchCode:'',      bban_len:18, currency:'RSD', bic:'GGFIRSRS', ribSupport:false, name:'Srbija',           flag:'🇷🇸' },
    BA: { bankCode:'199',   branchCode:'',      bban_len:16, currency:'BAM', bic:'GGFIBABA', ribSupport:false, name:'Bosna i Hercegovina',flag:'🇧🇦' },
    MK: { bankCode:'250',   branchCode:'',      bban_len:15, currency:'MKD', bic:'GGFIMKMK', ribSupport:false, name:'Македонија',       flag:'🇲🇰' },
    AL: { bankCode:'212',   branchCode:'',      bban_len:24, currency:'ALL', bic:'GGFIALAL', ribSupport:false, name:'Shqipëria',        flag:'🇦🇱' },
    MD: { bankCode:'GGFI',  branchCode:'',      bban_len:20, currency:'MDL', bic:'GGFIMDMD', ribSupport:false, name:'Moldova',          flag:'🇲🇩' },

    // ── Amérique du Nord ──────────────────────────────────────────────────────
    US: { bankCode:'GGFI',  branchCode:'021000',bban_len:25, currency:'USD', bic:'GGFIUSP3', ribSupport:false, name:'United States',    flag:'🇺🇸' },
    CA: { bankCode:'003',   branchCode:'00011', bban_len:16, currency:'CAD', bic:'GGFICATT', ribSupport:false, name:'Canada',           flag:'🇨🇦' },

    // ── Amérique Centrale ─────────────────────────────────────────────────────
    MX: { bankCode:'72226', branchCode:'',      bban_len:18, currency:'MXN', bic:'GGFIMXMM', ribSupport:false, name:'México',           flag:'🇲🇽' },
    GT: { bankCode:'GGFI',  branchCode:'',      bban_len:22, currency:'GTQ', bic:'GGFIGTGG', ribSupport:false, name:'Guatemala',        flag:'🇬🇹' },
    HN: { bankCode:'GGF',   branchCode:'',      bban_len:18, currency:'HNL', bic:'GGFIHNGG', ribSupport:false, name:'Honduras',         flag:'🇭🇳' },
    SV: { bankCode:'GGFI',  branchCode:'',      bban_len:24, currency:'USD', bic:'GGFISVSS', ribSupport:false, name:'El Salvador',      flag:'🇸🇻' },
    NI: { bankCode:'GGFI',  branchCode:'',      bban_len:26, currency:'NIO', bic:'GGFININN', ribSupport:false, name:'Nicaragua',        flag:'🇳🇮' },
    CR: { bankCode:'15202', branchCode:'',      bban_len:18, currency:'CRC', bic:'GGFICRSS', ribSupport:false, name:'Costa Rica',       flag:'🇨🇷' },
    PA: { bankCode:'GGFI',  branchCode:'',      bban_len:24, currency:'USD', bic:'GGFIPAPP', ribSupport:false, name:'Panamá',           flag:'🇵🇦' },
    BZ: { bankCode:'GGFI',  branchCode:'',      bban_len:14, currency:'BZD', bic:'GGFIBZBB', ribSupport:false, name:'Belize',           flag:'🇧🇿' },

    // ── Caraïbes ──────────────────────────────────────────────────────────────
    CU: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'CUP', bic:'GGFICUBA', ribSupport:false, name:'Cuba',             flag:'🇨🇺' },
    DO: { bankCode:'GGFI',  branchCode:'0001',  bban_len:24, currency:'DOP', bic:'GGFIDOSD', ribSupport:false, name:'República Dominicana',flag:'🇩🇴' },
    PR: { bankCode:'GGFI',  branchCode:'021052',bban_len:25, currency:'USD', bic:'GGFIUSP3', ribSupport:false, name:'Puerto Rico',      flag:'🇵🇷' },
    JM: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'JMD', bic:'GGFIJMJM', ribSupport:false, name:'Jamaica',          flag:'🇯🇲' },
    TT: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'TTD', bic:'GGFITTTT', ribSupport:false, name:'Trinidad & Tobago',flag:'🇹🇹' },
    BB: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'BBD', bic:'GGFIBBBB', ribSupport:false, name:'Barbados',         flag:'🇧🇧' },
    GD: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'XCD', bic:'GGFIGDGD', ribSupport:false, name:'Grenada',          flag:'🇬🇩' },
    LC: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'XCD', bic:'GGFILCLC', ribSupport:false, name:'Saint Lucia',      flag:'🇱🇨' },
    VC: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'XCD', bic:'GGFIVCVC', ribSupport:false, name:'Saint Vincent',    flag:'🇻🇨' },
    KN: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'XCD', bic:'GGFIKNKN', ribSupport:false, name:'Saint Kitts & Nevis',flag:'🇰🇳' },
    AG: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'XCD', bic:'GGFIAGAG', ribSupport:false, name:'Antigua & Barbuda',flag:'🇦🇬' },
    DM: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'XCD', bic:'GGFIDMDM', ribSupport:false, name:'Dominica',         flag:'🇩🇲' },
    TC: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'USD', bic:'GGFITCTC', ribSupport:false, name:'Turks & Caicos',   flag:'🇹🇨' },
    KY: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'KYD', bic:'GGFIKYKY', ribSupport:false, name:'Cayman Islands',   flag:'🇰🇾' },
    VG: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'USD', bic:'GGFIVGVG', ribSupport:false, name:'British Virgin Islands',flag:'🇻🇬' },
    AI: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'XCD', bic:'GGFIAIAI', ribSupport:false, name:'Anguilla',         flag:'🇦🇮' },
    HT: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'HTG', bic:'GGFIHTHT', ribSupport:false, name:'Haïti',            flag:'🇭🇹' },
    AW: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'AWG', bic:'GGFIAWAW', ribSupport:false, name:'Aruba',            flag:'🇦🇼' },
    CW: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'ANG', bic:'GGFICWCW', ribSupport:false, name:'Curaçao',          flag:'🇨🇼' },
    SX: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'ANG', bic:'GGFISXSX', ribSupport:false, name:'Sint Maarten',     flag:'🇸🇽' },

    // ── Amérique du Sud ───────────────────────────────────────────────────────
    BR: { bankCode:'0033',  branchCode:'0001',  bban_len:25, currency:'BRL', bic:'GGFIBRBR', ribSupport:false, name:'Brasil',           flag:'🇧🇷' },
    AR: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'ARS', bic:'GGFIARAT', ribSupport:false, name:'Argentina',        flag:'🇦🇷' },
    CO: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'COP', bic:'GGFICOBC', ribSupport:false, name:'Colombia',         flag:'🇨🇴' },
    CL: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'CLP', bic:'GGFICLCL', ribSupport:false, name:'Chile',            flag:'🇨🇱' },
    PE: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'PEN', bic:'GGFIPEBB', ribSupport:false, name:'Perú',             flag:'🇵🇪' },
    EC: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'USD', bic:'GGFIECEC', ribSupport:false, name:'Ecuador',          flag:'🇪🇨' },
    VE: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'VES', bic:'GGFIVEBB', ribSupport:false, name:'Venezuela',        flag:'🇻🇪' },
    UY: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'UYU', bic:'GGFIUYUU', ribSupport:false, name:'Uruguay',          flag:'🇺🇾' },
    PY: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'PYG', bic:'GGFIPYPY', ribSupport:false, name:'Paraguay',         flag:'🇵🇾' },
    BO: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'BOB', bic:'GGFIBOBO', ribSupport:false, name:'Bolivia',          flag:'🇧🇴' },
    GY: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'GYD', bic:'GGFIGYGG', ribSupport:false, name:'Guyana',           flag:'🇬🇾' },
    SR: { bankCode:'GGFI',  branchCode:'',      bban_len:18, currency:'SRD', bic:'GGFISRSR', ribSupport:false, name:'Suriname',         flag:'🇸🇷' },
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Algorithmes IBAN — implémentation navigateur (sans BigInt fallback)
  // ─────────────────────────────────────────────────────────────────────────
  function calcIBANCheckDigits(cc, bban) {
    const rearranged = bban + cc + '00';
    const numeric = rearranged.split('').map(c => {
      const code = c.charCodeAt(0);
      if (code >= 48 && code <= 57) return c;
      if (code >= 65 && code <= 90) return String(code - 55);
      return '0';
    }).join('');
    let remainder = 0;
    for (const ch of numeric) {
      remainder = (remainder * 10 + parseInt(ch)) % 97;
    }
    return String(98 - remainder).padStart(2, '0');
  }

  function calcRIBKey(bankCode, branchCode, accountNumber) {
    const weights = [89, 15, 3];
    const table = {A:1,B:2,C:3,D:4,E:5,F:6,G:7,H:8,I:9,J:1,K:2,L:3,M:4,N:5,O:6,P:7,Q:8,R:9,S:2,T:3,U:4,V:5,W:6,X:7,Y:8,Z:9};
    const toNum = s => s.split('').map(c => { const code = c.charCodeAt(0); return (code >= 48 && code <= 57) ? c : String(table[c.toUpperCase()] || 0); }).join('');
    const s = toNum(bankCode) + toNum(branchCode) + toNum(accountNumber);
    let sum = 0;
    for (let i = 0; i < s.length; i++) sum += parseInt(s[i]) * weights[i % 3];
    return String(97 - (sum % 97)).padStart(2, '0');
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Génération d'un numéro de compte pseudo-aléatoire déterministe
  // basé sur userId + timestamp (cohérence sans DB côté client)
  // ─────────────────────────────────────────────────────────────────────────
  function pseudoAccountNumber(seed) {
    // Simple hash DJB2 pour cohérence
    let h = 5381;
    for (let i = 0; i < seed.length; i++) h = (h * 33 ^ seed.charCodeAt(i)) >>> 0;
    return String(h % 100000000000).padStart(11, '0');
  }

  // ─────────────────────────────────────────────────────────────────────────
  // API publique
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Génère un objet RIB/IBAN complet pour un pays donné
   * @param {string} countryCode  Code ISO 3166-1 alpha-2 (ex: 'FR', 'BR', 'JM')
   * @param {string} accountNumber  Numéro de compte 11 chiffres (optionnel)
   * @returns {Object} { iban, bic, bankCode, branchCode, accountKey, accountNumber, currency, countryName, flag, ribFormat, formatted }
   */
  function generate(countryCode, accountNumber) {
    const cc  = (countryCode || 'FR').toUpperCase();
    const cfg = COUNTRY_CONFIG[cc] || COUNTRY_CONFIG['FR'];

    const bankCode   = cfg.bankCode;
    const branchCode = cfg.branchCode;
    const accNum     = accountNumber || pseudoAccountNumber(cc + Date.now().toString());

    let bban, accountKey;

    if (cfg.ribSupport) {
      // Format RIB français : banque(5) + guichet(5) + compte(11) + clé(2) = 23
      const acc11 = accNum.toString().padStart(11, '0').slice(-11);
      accountKey  = calcRIBKey(bankCode, branchCode, acc11);
      bban        = bankCode.padStart(5,'0') + branchCode.padStart(5,'0') + acc11 + accountKey;
    } else {
      const parts  = [bankCode, branchCode, accNum].filter(Boolean).join('');
      const filler = '00000000000000000000';
      bban         = (parts + filler).replace(/[^A-Z0-9]/gi, '').slice(0, cfg.bban_len).padEnd(cfg.bban_len, '0');
      accountKey   = bban.slice(-2);
    }

    const checkDigits = calcIBANCheckDigits(cc, bban);
    const iban = cc + checkDigits + bban;

    // Formatage IBAN en groupes de 4
    const formatted = iban.match(/.{1,4}/g).join(' ');

    return {
      iban,
      formatted,
      bic:          cfg.bic,
      bankCode:     bankCode.toString().padStart(5,'0').slice(0,5),
      branchCode:   branchCode.toString().padStart(5,'0').slice(0,5),
      accountKey,
      accountNumber: accNum,
      currency:     cfg.currency,
      countryName:  cfg.name,
      flag:         cfg.flag,
      countryCode:  cc,
      ribFormat:    cfg.ribSupport ? 'FR_RIB' : 'IBAN_GENERIC',
    };
  }

  /**
   * Formate un IBAN brut en groupes de 4 caractères
   */
  function formatIBAN(iban) {
    return (iban || '').replace(/\s/g,'').match(/.{1,4}/g)?.join(' ') || iban;
  }

  /**
   * Vérifie si un pays est supporté
   */
  function isSupported(countryCode) {
    return !!(COUNTRY_CONFIG[(countryCode||'').toUpperCase()]);
  }

  /**
   * Rend la carte RIB complète dans un conteneur DOM
   * @param {Object} rib  Résultat de generate()
   * @param {HTMLElement} container  Élément cible
   * @param {Object} [opts]  options { showRIBRows: bool, theme: 'dark'|'light' }
   */
  function renderCard(rib, container, opts) {
    if (!container) return;
    const theme  = (opts && opts.theme === 'light') ? 'light' : 'dark';
    const showFR = rib.ribFormat === 'FR_RIB' && (opts === undefined || opts.showRIBRows !== false);

    const bg     = theme === 'dark'  ? 'background:linear-gradient(135deg,#0A2F5C 0%,#1a4a8a 100%)' : 'background:#f8fafc';
    const textPrimary   = theme === 'dark' ? '#ffffff' : '#0A2F5C';
    const textSecondary = theme === 'dark' ? 'rgba(255,255,255,0.6)' : '#64748b';
    const borderColor   = theme === 'dark' ? 'rgba(255,255,255,0.15)' : '#e2e8f0';
    const rowBg         = theme === 'dark' ? 'rgba(255,255,255,0.08)' : '#f1f5f9';

    const ribRows = showFR ? `
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:8px">
        <div style="background:${rowBg};border-radius:8px;padding:8px 10px">
          <div style="font-size:10px;color:${textSecondary};text-transform:uppercase;letter-spacing:.05em">Code banque</div>
          <div style="font-family:monospace;font-size:13px;font-weight:700;color:${textPrimary};margin-top:2px">${rib.bankCode}</div>
        </div>
        <div style="background:${rowBg};border-radius:8px;padding:8px 10px">
          <div style="font-size:10px;color:${textSecondary};text-transform:uppercase;letter-spacing:.05em">Code guichet</div>
          <div style="font-family:monospace;font-size:13px;font-weight:700;color:${textPrimary};margin-top:2px">${rib.branchCode}</div>
        </div>
        <div style="background:${rowBg};border-radius:8px;padding:8px 10px">
          <div style="font-size:10px;color:${textSecondary};text-transform:uppercase;letter-spacing:.05em">Clé RIB</div>
          <div style="font-family:monospace;font-size:13px;font-weight:700;color:${textPrimary};margin-top:2px">${rib.accountKey}</div>
        </div>
      </div>` : '';

    container.innerHTML = `
      <div style="${bg};border-radius:16px;padding:20px 22px;color:${textPrimary};font-family:Inter,system-ui,sans-serif;position:relative;overflow:hidden">
        <!-- Watermark -->
        <div style="position:absolute;right:-20px;top:-20px;width:120px;height:120px;border-radius:50%;background:rgba(255,255,255,0.04)"></div>
        <div style="position:absolute;right:20px;top:20px;width:70px;height:70px;border-radius:50%;background:rgba(255,255,255,0.04)"></div>

        <!-- Header -->
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:16px">
          <div>
            <div style="font-size:11px;color:${textSecondary};text-transform:uppercase;letter-spacing:.08em">GGF Banking</div>
            <div style="font-size:14px;font-weight:700;margin-top:2px">${rib.flag} ${rib.countryName}</div>
          </div>
          <div style="text-align:right">
            <div style="font-size:10px;color:${textSecondary}">Devise</div>
            <div style="font-size:16px;font-weight:800;color:#FACC15">${rib.currency}</div>
          </div>
        </div>

        <!-- IBAN -->
        <div style="background:${rowBg};border:1px solid ${borderColor};border-radius:10px;padding:12px 14px;margin-bottom:10px">
          <div style="font-size:10px;color:${textSecondary};text-transform:uppercase;letter-spacing:.06em;margin-bottom:4px">IBAN</div>
          <div style="font-family:monospace;font-size:14px;font-weight:700;letter-spacing:.04em;word-break:break-all;color:${textPrimary}">${rib.formatted}</div>
        </div>

        <!-- BIC + Num compte -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">
          <div style="background:${rowBg};border-radius:10px;padding:10px 12px">
            <div style="font-size:10px;color:${textSecondary};text-transform:uppercase;letter-spacing:.05em">BIC / SWIFT</div>
            <div style="font-family:monospace;font-size:13px;font-weight:700;color:${textPrimary};margin-top:3px">${rib.bic}</div>
          </div>
          <div style="background:${rowBg};border-radius:10px;padding:10px 12px">
            <div style="font-size:10px;color:${textSecondary};text-transform:uppercase;letter-spacing:.05em">N° compte</div>
            <div style="font-family:monospace;font-size:13px;font-weight:700;color:${textPrimary};margin-top:3px">${rib.accountNumber}</div>
          </div>
        </div>

        ${ribRows}

        <!-- Copy button -->
        <button onclick="GGF_RIB.copyIBAN('${rib.iban}', this)"
          style="margin-top:12px;width:100%;background:rgba(250,204,21,0.15);border:1px solid rgba(250,204,21,0.4);color:#FACC15;font-weight:600;font-size:12px;padding:9px;border-radius:8px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;transition:all .2s">
          <i class="fas fa-copy"></i> Copier l'IBAN
        </button>
      </div>`;
  }

  /**
   * Copie l'IBAN dans le presse-papier avec feedback visuel sur le bouton
   */
  function copyIBAN(iban, btn) {
    const clean = (iban || '').replace(/\s/g,'');
    navigator.clipboard.writeText(clean).then(() => {
      if (btn) {
        const orig = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-check"></i> Copié !';
        btn.style.background = 'rgba(34,197,94,0.2)';
        btn.style.borderColor = 'rgba(34,197,94,0.5)';
        btn.style.color = '#4ade80';
        setTimeout(() => { btn.innerHTML = orig; btn.style = ''; }, 2000);
      }
    }).catch(() => {
      // Fallback textarea
      const ta = document.createElement('textarea');
      ta.value = clean;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      if (btn) {
        btn.innerHTML = '<i class="fas fa-check"></i> Copié !';
        setTimeout(() => { btn.innerHTML = '<i class="fas fa-copy"></i> Copier l\'IBAN'; }, 2000);
      }
    });
  }

  /**
   * Retourne les informations d'un pays (devise, drapeau, nom)
   */
  function getCountryInfo(countryCode) {
    return COUNTRY_CONFIG[(countryCode||'').toUpperCase()] || null;
  }

  /**
   * Liste tous les pays supportés avec leurs infos
   */
  function getSupportedCountries() {
    return Object.entries(COUNTRY_CONFIG).map(([code, cfg]) => ({
      code, name: cfg.name, flag: cfg.flag, currency: cfg.currency, bic: cfg.bic
    }));
  }

  // API publique
  return { generate, formatIBAN, isSupported, renderCard, copyIBAN, getCountryInfo, getSupportedCountries, COUNTRY_CONFIG };

})();
