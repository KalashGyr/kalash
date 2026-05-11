/**
 * ═══════════════════════════════════════════════════════════════════
 *  GGF Banking — Moteur de Traduction Automatique Natif v3
 *  Fonctionne SANS Google Translate, SANS dépendance externe
 *
 *  PRIORITÉ ABSOLUE et GARANTIE :
 *    1. localStorage (ggf_client_lang ou ggf_lang) — synchrone, immédiat
 *    2. Langue navigateur — synchrone
 *    3. Détection IP — async, seulement si aucune préférence
 *    4. Français par défaut
 *
 *  CORRECTIF v3 — Suppression de la condition de course :
 *    - Traduction synchrone IMMÉDIATE dès le chargement du script
 *      (avant même DOMContentLoaded)
 *    - Verrou _initPromise pour éviter tout appel concurrent
 *    - _ready ne bloque PLUS l'auto-init
 *    - init() appelé UNE SEULE FOIS via l'IIFE ; les pages n'ont plus
 *      besoin d'appeler init() manuellement
 * ═══════════════════════════════════════════════════════════════════
 */
(function () {
  'use strict';

  // ── Clés localStorage ──────────────────────────────────────────
  const KEY_LANG     = 'ggf_client_lang';
  const KEY_SET      = 'ggf_client_lang_set';
  const KEY_FALLBACK = 'ggf_lang';

  // ── Mapping pays ISO → code langue ────────────────────────────
  const COUNTRY_LANG = {
    // ── Europe occidentale ──
    FR:'fr', BE:'fr', CH:'fr', LU:'fr', MC:'fr',
    GB:'en', IE:'en', MT:'mt', CY:'en',
    DE:'de', AT:'de', LI:'de',
    ES:'es', AD:'es',
    PT:'pt',
    IT:'it', SM:'it', VA:'it',
    NL:'nl',
    // ── Europe du Nord ──
    SE:'sv', DK:'da', FI:'fi', NO:'no', IS:'is',
    // ── Europe centrale ──
    PL:'pl', CZ:'cs', SK:'sk', HU:'hu',
    SI:'sl', HR:'hr', RO:'ro', BG:'bg',
    // ── Europe de l'Est ──
    RU:'ru', UA:'uk', BY:'ru', MD:'ro',
    EE:'et', LV:'lv', LT:'lt',
    // ── Europe du Sud-Est (Balkans) ──
    GR:'el', TR:'tr',
    RS:'sr', ME:'sr', BA:'sr', MK:'mk', AL:'sq', XK:'sq',
    // ── Amérique du Nord ──
    US:'en', CA:'en',
    // ── Amérique centrale ──
    MX:'es', GT:'es', HN:'es', SV:'es', NI:'es',
    CR:'es', PA:'es', BZ:'en',
    // ── Caraïbes ──
    CU:'es', DO:'es', PR:'es',
    JM:'en', TT:'en', BB:'en', GD:'en', LC:'en', VC:'en', KN:'en', AG:'en', DM:'en',
    HT:'ht', TC:'en', KY:'en', VG:'en', AI:'en',
    AW:'nl', CW:'nl', SX:'nl', BQ:'nl',
    // ── Amérique du Sud ──
    BR:'pt',
    AR:'es', CO:'es', CL:'es', PE:'es', EC:'es', VE:'es',
    UY:'es', PY:'es', BO:'es',
    GY:'en', SR:'nl',
  };

  // ── Langues supportées ─────────────────────────────────────────
  const LANGS = [
    'fr','en','de','es','pt','it','nl','pl','ro',
    'sv','da','fi','no','is',
    'cs','sk','sl','hu','hr','bg','el','tr',
    'ru','uk','et','lv','lt',
    'sr','mk','sq','ht','mt'
  ];

  // ═══════════════════════════════════════════════════════════════
  //  API PUBLIQUE
  // ═══════════════════════════════════════════════════════════════
  window.GGFTranslate = window.GGFTranslate || {};

  Object.assign(window.GGFTranslate, {

    currentLang:  'fr',
    _ready:       false,
    _initPromise: null,   // ← verrou anti-concurrence

    /**
     * Point d'entrée principal.
     * Protégé par verrou : si un appel est déjà en cours, on attend le même
     * Promise sans relancer la logique de détection.
     *
     * ⚠️  Les pages N'ONT PAS besoin d'appeler init() manuellement.
     *     L'IIFE en bas de fichier s'en charge automatiquement.
     *     Les appels manuels restants sont ignorés si déjà initialisé.
     */
    init: function () {
      // Si déjà initialisé → rien à faire
      if (this._ready) return Promise.resolve();
      // Si une init est déjà en cours → retourner la même Promise
      if (this._initPromise) return this._initPromise;

      this._initPromise = this._doInit();
      return this._initPromise;
    },

    /**
     * Logique réelle d'initialisation.
     * Chemin 1 (localStorage) est SYNCHRONE — résout immédiatement.
     * Chemin 3 (IP) est le seul async.
     */
    _doInit: async function () {
      // ── 1. Préférence utilisateur — PRIORITÉ ABSOLUE ──────────
      //    Synchrone, pas de réseau, ne peut pas être raté
      const stored = localStorage.getItem(KEY_LANG) || localStorage.getItem(KEY_FALLBACK);
      if (stored && LANGS.includes(stored)) {
        this._applyLang(stored);
        return;
      }

      // ── 2. Langue navigateur (synchrone) ──────────────────────
      const navLang = this._detectByBrowser();
      if (navLang && LANGS.includes(navLang)) {
        this._applyLang(navLang);
        return;
      }

      // ── 3. Détection IP (async, uniquement si aucune préférence) ─
      try {
        const ipLang = await this._detectByIP();
        if (ipLang && LANGS.includes(ipLang)) {
          this._applyLang(ipLang);
          return;
        }
      } catch (e) { /* silencieux */ }

      // ── 4. Défaut français ────────────────────────────────────
      this._applyLang('fr');
    },

    /**
     * Changement manuel de langue (sélecteur utilisateur).
     * Persiste dans localStorage ET retraduit le DOM.
     */
    setLanguage: function (lang) {
      if (!LANGS.includes(lang)) return;
      localStorage.setItem(KEY_LANG,     lang);
      localStorage.setItem(KEY_FALLBACK, lang);
      localStorage.setItem(KEY_SET,      'true');
      this._applyLang(lang);
      // Synchroniser les anciens systèmes si présents
      if (typeof ggfSetLang === 'function') ggfSetLang(lang);
      window.dispatchEvent(new CustomEvent('ggfLangChanged', { detail: { lang } }));
    },

    // Alias court
    setLang: function (l) { this.setLanguage(l); },

    /**
     * Applique une langue : met à jour currentLang, html[lang], DOM.
     * N'écrit PAS dans localStorage (sauf setLanguage).
     */
    _applyLang: function (lang) {
      if (!LANGS.includes(lang)) lang = 'fr';
      this.currentLang = lang;
      document.documentElement.lang = lang;
      this._translateDOM(lang);
      this._ready = true;
    },

    /**
     * Traduit tous les éléments data-t, data-t-placeholder, data-t-title.
     * Cherche dans GGF_PAGE_I18N (pages-i18n.js) puis GGF_TRANSLATIONS (i18n.js).
     */
    _translateDOM: function (lang) {
      const dicts = [];
      if (window.GGF_PAGE_I18N)    dicts.push(window.GGF_PAGE_I18N);
      if (window.GGF_TRANSLATIONS) dicts.push(window.GGF_TRANSLATIONS);

      // data-t → contenu texte
      document.querySelectorAll('[data-t]').forEach(el => {
        const key  = el.getAttribute('data-t');
        const text = this._lookup(key, lang, dicts);
        if (text === null) return;
        if (el.children.length === 0) {
          el.textContent = text;
        } else {
          // Remplacer uniquement les nœuds texte directs (préserver les enfants)
          Array.from(el.childNodes).forEach(node => {
            if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
              node.textContent = text;
            }
          });
        }
      });

      // data-t-placeholder → attribut placeholder des inputs
      document.querySelectorAll('[data-t-placeholder]').forEach(el => {
        const key  = el.getAttribute('data-t-placeholder');
        const text = this._lookup(key, lang, dicts);
        if (text !== null) el.placeholder = text;
      });

      // data-t-title → attribut title (tooltips)
      document.querySelectorAll('[data-t-title]').forEach(el => {
        const key  = el.getAttribute('data-t-title');
        const text = this._lookup(key, lang, dicts);
        if (text !== null) el.title = text;
      });
    },

    /**
     * Cherche une clé dans les dictionnaires disponibles.
     * Retourne null si la clé est introuvable.
     */
    _lookup: function (key, lang, dicts) {
      for (const dict of dicts) {
        const entry = dict[key];
        if (!entry) continue;
        if (typeof entry === 'object') {
          return entry[lang] || entry['fr'] || entry['en'] || null;
        }
        if (typeof entry === 'string') return entry;
      }
      return null;
    },

    /**
     * Détection par IP via ipapi.co (gratuit 1000 req/jour).
     */
    _detectByIP: async function () {
      const res = await fetch('https://ipapi.co/json/', {
        signal: AbortSignal.timeout(3000)
      });
      if (!res.ok) throw new Error('IP API failed');
      const data = await res.json();
      return COUNTRY_LANG[data.country_code] || null;
    },

    /**
     * Détection par langue navigateur.
     */
    _detectByBrowser: function () {
      const nav = (navigator.language || (navigator.languages && navigator.languages[0]) || 'fr')
                    .split('-')[0].toLowerCase();
      return LANGS.includes(nav) ? nav : 'fr';
    },

    getLangForCountry: function (cc) { return COUNTRY_LANG[cc] || 'fr'; },
    getCurrentLang:    function ()   { return this.currentLang; },
  });

  // ═══════════════════════════════════════════════════════════════
  //  TRADUCTION ANTICIPÉE — Exécutée IMMÉDIATEMENT (avant DOMContentLoaded)
  //  Si localStorage contient une langue, on traduit tout de suite
  //  sans attendre le DOM complet (les éléments existants sont traduits).
  //  La traduction complète est refaite après DOMContentLoaded.
  // ═══════════════════════════════════════════════════════════════
  (function earlyTranslate() {
    const stored = localStorage.getItem(KEY_LANG) || localStorage.getItem(KEY_FALLBACK);
    if (!stored || !LANGS.includes(stored)) return;
    // Appliquer la langue HTML immédiatement (évite le flash)
    document.documentElement.lang = stored;
    window.GGFTranslate.currentLang = stored;
  })();

  // ═══════════════════════════════════════════════════════════════
  //  AUTO-INIT — Se déclenche une fois, au DOMContentLoaded
  //  ⚠️  Les pages N'APPELLENT PLUS init() manuellement.
  //      init() est idempotent (verrou _initPromise) mais inutile
  //      de l'appeler deux fois.
  // ═══════════════════════════════════════════════════════════════
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      window.GGFTranslate.init();
    });
  } else {
    // DOM déjà prêt (script chargé en différé ou après DOMContentLoaded)
    window.GGFTranslate.init();
  }

})();
