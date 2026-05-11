/**
 * ═══════════════════════════════════════════════════════════
 *  GGF Banking — Moteur de Traduction Automatique Invisible
 *  Basé sur Google Translate (widget caché)
 *  Détection : localStorage → préférence profil → IP géoloc
 * ═══════════════════════════════════════════════════════════
 */

(function() {
    'use strict';

    // ── Langues supportées ────────────────────────────────────
    const SUPPORTED_LANGS = {
        'fr': { name: 'Français',    flag: '🇫🇷', googleCode: 'fr' },
        'en': { name: 'English',     flag: '🇬🇧', googleCode: 'en' },
        'es': { name: 'Español',     flag: '🇪🇸', googleCode: 'es' },
        'pt': { name: 'Português',   flag: '🇵🇹', googleCode: 'pt' },
        'de': { name: 'Deutsch',     flag: '🇩🇪', googleCode: 'de' },
        'it': { name: 'Italiano',    flag: '🇮🇹', googleCode: 'it' },
        'nl': { name: 'Nederlands',  flag: '🇳🇱', googleCode: 'nl' },
        'pl': { name: 'Polski',      flag: '🇵🇱', googleCode: 'pl' },
        'ro': { name: 'Română',      flag: '🇷🇴', googleCode: 'ro' },
        'sv': { name: 'Svenska',     flag: '🇸🇪', googleCode: 'sv' },
        'da': { name: 'Dansk',       flag: '🇩🇰', googleCode: 'da' },
        'fi': { name: 'Suomi',       flag: '🇫🇮', googleCode: 'fi' },
        'no': { name: 'Norsk',       flag: '🇳🇴', googleCode: 'no' },
        'cs': { name: 'Čeština',     flag: '🇨🇿', googleCode: 'cs' },
        'hu': { name: 'Magyar',      flag: '🇭🇺', googleCode: 'hu' },
        'el': { name: 'Ελληνικά',    flag: '🇬🇷', googleCode: 'el' },
        'tr': { name: 'Türkçe',      flag: '🇹🇷', googleCode: 'tr' },
        'ar': { name: 'العربية',     flag: '🇸🇦', googleCode: 'ar' },
        'ru': { name: 'Русский',     flag: '🇷🇺', googleCode: 'ru' },
        'uk': { name: 'Українська',  flag: '🇺🇦', googleCode: 'uk' },
        'bg': { name: 'Български',   flag: '🇧🇬', googleCode: 'bg' },
        'hr': { name: 'Hrvatski',    flag: '🇭🇷', googleCode: 'hr' },
        'sk': { name: 'Slovenčina',  flag: '🇸🇰', googleCode: 'sk' },
        'sl': { name: 'Slovenščina', flag: '🇸🇮', googleCode: 'sl' },
        'lt': { name: 'Lietuvių',    flag: '🇱🇹', googleCode: 'lt' },
        'lv': { name: 'Latviešu',    flag: '🇱🇻', googleCode: 'lv' },
        'et': { name: 'Eesti',       flag: '🇪🇪', googleCode: 'et' },
    };

    // ── Correspondance pays ISO → langue ─────────────────────
    const COUNTRY_LANG_MAP = {
        // Europe
        'FR':'fr','BE':'fr','CH':'fr','LU':'fr','MC':'fr','FR':'fr',
        'GB':'en','IE':'en','MT':'en','CY':'en',
        'DE':'de','AT':'de','LI':'de',
        'ES':'es','AD':'es',
        'PT':'pt',
        'IT':'it','SM':'it','VA':'it',
        'NL':'nl',
        'PL':'pl',
        'RO':'ro',
        'SE':'sv',
        'DK':'da',
        'FI':'fi',
        'NO':'no',
        'CZ':'cs',
        'HU':'hu',
        'GR':'el',
        'TR':'tr',
        'UA':'uk',
        'BG':'bg',
        'HR':'hr',
        'SK':'sk',
        'SI':'sl',
        'LT':'lt',
        'LV':'lv',
        'EE':'et',
        'RS':'sr',
        'BA':'bs',
        'AL':'sq',
        'MK':'mk',
        'ME':'sr',
        'GE':'ka',
        'AM':'hy',
        'AZ':'az',
        'BY':'ru','RU':'ru','MD':'ro',
        'IS':'is',
        // Amérique du Nord
        'US':'en','CA':'en','MX':'es','BM':'en',
        // Amérique Centrale & Caraïbes
        'GT':'es','BZ':'es','HN':'es','SV':'es','NI':'es','CR':'es','PA':'es',
        'CU':'es','JM':'en','TT':'en','BS':'en','BB':'en','DO':'es',
        'LC':'en','VC':'en','GD':'en','AG':'en','DM':'en','KN':'en',
        'HT':'fr','GP':'fr','MQ':'fr','GF':'fr','MF':'fr',
        'TC':'en','KY':'en','VI':'en','PR':'es',
        // Amérique du Sud
        'BR':'pt','CO':'es','AR':'es','PE':'es','VE':'es','CL':'es',
        'EC':'es','BO':'es','PY':'es','UY':'es','GY':'en','SR':'nl',
        'FK':'en',
    };

    const STORAGE_KEY = 'ggf_client_lang';
    const STORAGE_KEY_SET = 'ggf_client_lang_set'; // true si l'utilisateur a choisi manuellement

    // ── API publique ──────────────────────────────────────────
    window.GGFTranslate = {
        currentLang: 'fr',
        supported: SUPPORTED_LANGS,
        countryMap: COUNTRY_LANG_MAP,

        /**
         * Initialise le moteur au chargement de la page
         * Lit ggf_client_lang EN PREMIER, puis ggf_lang (i18n.js) comme fallback
         */
        init: async function() {
            // 1. Lire la préférence stockée (ggf_client_lang ou ggf_lang)
            const stored = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('ggf_lang');
            const manualSet = localStorage.getItem(STORAGE_KEY_SET) === 'true';

            if (stored && SUPPORTED_LANGS[stored]) {
                this.currentLang = stored;
                // Synchroniser les deux clés
                localStorage.setItem(STORAGE_KEY, stored);
                localStorage.setItem('ggf_lang', stored);
                this._applyGoogleTranslate(stored);
                return;
            }

            // 2. Détecter via IP géolocalisation (silencieux)
            if (!manualSet) {
                try {
                    const detected = await this._detectLangByIP();
                    if (detected && detected !== 'fr') {
                        this.currentLang = detected;
                        localStorage.setItem(STORAGE_KEY, detected);
                        localStorage.setItem('ggf_lang', detected);
                        this._applyGoogleTranslate(detected);
                        return;
                    }
                } catch(e) {
                    // Silencieux — on reste en français par défaut
                }
            }

            // 3. Défaut : français
            this.currentLang = 'fr';
            this._applyGoogleTranslate('fr');
        },

        /**
         * Détection de langue par IP via API géoloc gratuite
         */
        _detectLangByIP: async function() {
            // Utilise ipapi.co (gratuit, 1000 req/jour)
            const res = await fetch('https://ipapi.co/json/', {
                signal: AbortSignal.timeout(3000)
            });
            if (!res.ok) throw new Error('IP API failed');
            const data = await res.json();
            const countryCode = data.country_code || '';
            return this.getLangForCountry(countryCode);
        },

        /**
         * Retourne la langue associée à un code pays ISO
         */
        getLangForCountry: function(countryCode) {
            return COUNTRY_LANG_MAP[countryCode] || 'fr';
        },

        /**
         * Change la langue manuellement (appelé depuis le profil ou le login)
         * Synchronise les deux systèmes : ggf_client_lang ET ggf_lang
         */
        setLanguage: function(langCode) {
            if (!SUPPORTED_LANGS[langCode]) return;
            this.currentLang = langCode;
            localStorage.setItem(STORAGE_KEY, langCode);        // ggf_client_lang
            localStorage.setItem(STORAGE_KEY_SET, 'true');
            localStorage.setItem('ggf_lang', langCode);         // synchroniser i18n.js
            this._applyGoogleTranslate(langCode);
            // Déclencher la mise à jour des traductions natives
            if (typeof applyI18nToDOM === 'function') applyI18nToDOM();
            if (typeof applyLandingTranslations === 'function') applyLandingTranslations();
            if (typeof updateAuthI18n === 'function') updateAuthI18n();
            // Événement global pour les composants
            window.dispatchEvent(new CustomEvent('langChanged', { detail: { lang: langCode } }));
        },

        // Alias court pour la compatibilité avec le sélecteur HTML
        setLang: function(langCode) { this.setLanguage(langCode); },

        /**
         * Active Google Translate de façon invisible
         * Injecte le widget caché et force la traduction
         */
        _applyGoogleTranslate: function(langCode) {
            if (langCode === 'fr') {
                // Supprimer toute traduction active
                this._removeTranslation();
                return;
            }

            const googleCode = SUPPORTED_LANGS[langCode]?.googleCode || langCode;

            // Injection du cookie Google Translate (domaine + path root)
            const hostname = window.location.hostname;
            document.cookie = `googtrans=/fr/${googleCode}; path=/; domain=${hostname}`;
            document.cookie = `googtrans=/fr/${googleCode}; path=/`;

            // Injecter le div caché requis par Google Translate (s'il n'existe pas déjà)
            if (!document.getElementById('google_translate_element')) {
                const div = document.createElement('div');
                div.id = 'google_translate_element';
                div.style.cssText = 'position:absolute;left:-9999px;top:-9999px;width:0;height:0;overflow:hidden;opacity:0;pointer-events:none;';
                document.body.appendChild(div);
            }

            // Cacher la barre Google Translate immédiatement
            this._hideGoogleBar();

            const self = this;

            // Charger le script Google Translate si pas encore chargé
            if (!window.google?.translate?.TranslateElement) {
                window.googleTranslateElementInit = () => {
                    try {
                        new window.google.translate.TranslateElement({
                            pageLanguage: 'fr',
                            includedLanguages: Object.values(SUPPORTED_LANGS).map(l => l.googleCode).join(','),
                            autoDisplay: false,
                            layout: window.google.translate.TranslateElement.InlineLayout.SIMPLE
                        }, 'google_translate_element');
                        // Polling robuste : attendre que le select soit prêt (jusqu'à 8s)
                        self._pollForceSelectLang(googleCode, 0);
                    } catch(e) { /* silencieux */ }
                };

                const script = document.createElement('script');
                script.src = '//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
                script.async = true;
                script.onerror = () => {/* silencieux */};
                document.head.appendChild(script);
            } else {
                // Script déjà chargé, polling pour forcer la langue
                self._pollForceSelectLang(googleCode, 0);
            }
        },

        /**
         * Polling robuste : tente de forcer la langue toutes les 300ms
         * jusqu'à 8 secondes (mobile lent / réseau 4G)
         */
        _pollForceSelectLang: function(googleCode, attempt) {
            const MAX_ATTEMPTS = 27; // 27 × 300ms = ~8s
            const self = this;
            try {
                const select = document.querySelector('.goog-te-combo');
                if (select) {
                    select.value = googleCode;
                    select.dispatchEvent(new Event('change'));
                    return; // Succès — arrêter le polling
                }
            } catch(e) { /* silencieux */ }

            if (attempt < MAX_ATTEMPTS) {
                setTimeout(() => self._pollForceSelectLang(googleCode, attempt + 1), 300);
            }
        },

        /**
         * Force la sélection de langue dans le widget Google Translate caché
         * (alias conservé pour compatibilité)
         */
        _forceSelectLang: function(googleCode) {
            this._pollForceSelectLang(googleCode, 0);
        },

        /**
         * Supprime la traduction (retour au français)
         */
        _removeTranslation: function() {
            // Supprimer les cookies Google Translate
            document.cookie = 'googtrans=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
            document.cookie = 'googtrans=; path=/; domain=' + window.location.hostname + '; expires=Thu, 01 Jan 1970 00:00:00 GMT';

            // Si la page était traduite, recharger proprement
            const frame = document.getElementById(':1.container') || document.querySelector('.goog-te-banner-frame');
            if (frame) {
                try {
                    const restore = document.querySelector('.goog-te-banner-frame');
                    if (restore) restore.contentWindow.document.querySelector('.goog-te-button button')?.click();
                } catch(e) {}
                window.location.reload();
            }
        },

        /**
         * Cache la barre Google Translate visuellement
         */
        _hideGoogleBar: function() {
            const style = document.getElementById('ggf-translate-hide') || document.createElement('style');
            style.id = 'ggf-translate-hide';
            style.textContent = `
                body { top: 0 !important; }
                .goog-te-banner-frame, .skiptranslate,
                #goog-gt-tt, .goog-te-balloon-frame,
                .goog-tooltip, .goog-tooltip-content,
                .goog-te-spinner-pos { display: none !important; visibility: hidden !important; }
                .goog-te-combo { display: none !important; }
                iframe.goog-te-banner-frame { display: none !important; }
            `;
            if (!document.getElementById('ggf-translate-hide')) {
                document.head.appendChild(style);
            }
        },

        /**
         * Retourne le nom d'affichage de la langue courante
         */
        getCurrentLangName: function() {
            return SUPPORTED_LANGS[this.currentLang]?.name || 'Français';
        },

        /**
         * Retourne le drapeau de la langue courante
         */
        getCurrentLangFlag: function() {
            return SUPPORTED_LANGS[this.currentLang]?.flag || '🇫🇷';
        },

        /**
         * ─────────────────────────────────────────────────────
         *  TRADUCTION DES CONTRATS
         *  Retourne les textes traduits pour un contrat
         *  selon la langue du client
         * ─────────────────────────────────────────────────────
         */
        getContractTexts: function(langCode, contractType) {
            const lang = langCode || this.currentLang || 'fr';
            const texts = CONTRACT_TEXTS[lang] || CONTRACT_TEXTS['fr'];
            const typeTexts = CONTRACT_TYPE_TEXTS[lang] || CONTRACT_TYPE_TEXTS['fr'];
            return { ...texts, ...typeTexts[contractType] };
        },

        /**
         * Détecte la langue à utiliser pour le contrat d'un client
         * Priorité : profil client → préférence stockée → défaut FR
         */
        getClientContractLang: function(clientData) {
            // 1. Langue explicitement définie dans le profil client
            if (clientData?.langue && SUPPORTED_LANGS[clientData.langue]) {
                return clientData.langue;
            }
            // 2. Langue stockée dans localStorage
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored && SUPPORTED_LANGS[stored]) return stored;
            // 3. Langue du contrat lui-même
            if (clientData?.contractLang && SUPPORTED_LANGS[clientData.contractLang]) {
                return clientData.contractLang;
            }
            // 4. Défaut
            return 'fr';
        }
    };

    // ── Textes de contrat multilingues ────────────────────────
    const CONTRACT_TEXTS = {
        'fr': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Siège social : Paris, France',
            bankRegNum: 'Établissement de crédit agréé — N° ACPR 789654',
            bankSwift: 'SWIFT/BIC : GGFBFRPP',
            officialDoc: 'DOCUMENT OFFICIEL',
            refDoc: 'Référence',
            dateDoc: 'Date d\'émission',
            clientTitle: 'Emprunteur / Client',
            clientName: 'Nom & Prénom',
            clientNum: 'Numéro client',
            clientAddr: 'Adresse',
            clientEmail: 'Email',
            clientPhone: 'Téléphone',
            financeTitle: 'Conditions Financières',
            amount: 'Montant accordé',
            rate: 'Taux d\'intérêt annuel',
            duration: 'Durée',
            months: 'mois',
            monthly: 'Mensualité TTC',
            totalCost: 'Coût total du crédit',
            totalRepay: 'Total à rembourser',
            insuranceFee: 'Prime d\'assurance mensuelle',
            insuranceTotal: 'Coût total assurance',
            clausesTitle: 'Clauses et Conditions',
            signatureTitle: 'Signatures',
            bankSig: 'Pour GGF Banking S.A.',
            clientSig: 'Signature du Client',
            legalNotice: 'Avertissement légal',
            legalText: 'Un crédit vous engage et doit être remboursé. Vérifiez vos capacités de remboursement avant de vous engager. Taux Annuel Effectif Global (TAEG) calculé selon la directive européenne 2008/48/CE.',
            printBtn: 'Imprimer / Sauvegarder PDF',
            closeBtn: 'Fermer',
            signHere: 'Signature',
            dateSigned: 'Date de signature',
            readAndApproved: 'Lu et approuvé',
            place: 'Fait à',
            onDate: 'Le',
            pageOf: 'Page',
            confid: 'Document confidentiel — Usage exclusif du destinataire',
            annualRate: 'par an',
            taeg: 'TAEG',
            watermarks: { pret:'CONTRAT OFFICIEL', assurance:'ASSURANCE CRÉDIT', preaccord:'PRÉ-ACCORD' },
        },
        'en': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Registered office: Paris, France',
            bankRegNum: 'Licensed credit institution — Reg. No. ACPR 789654',
            bankSwift: 'SWIFT/BIC: GGFBFRPP',
            officialDoc: 'OFFICIAL DOCUMENT',
            refDoc: 'Reference',
            dateDoc: 'Issue date',
            clientTitle: 'Borrower / Client',
            clientName: 'Full Name',
            clientNum: 'Client Number',
            clientAddr: 'Address',
            clientEmail: 'Email',
            clientPhone: 'Phone',
            financeTitle: 'Financial Terms',
            amount: 'Loan Amount',
            rate: 'Annual Interest Rate',
            duration: 'Duration',
            months: 'months',
            monthly: 'Monthly Payment (incl. tax)',
            totalCost: 'Total Cost of Credit',
            totalRepay: 'Total Repayable',
            insuranceFee: 'Monthly Insurance Premium',
            insuranceTotal: 'Total Insurance Cost',
            clausesTitle: 'Terms and Conditions',
            signatureTitle: 'Signatures',
            bankSig: 'For GGF Banking S.A.',
            clientSig: 'Client Signature',
            legalNotice: 'Legal Notice',
            legalText: 'A loan is a commitment that must be repaid. Check your repayment capacity before committing. Annual Percentage Rate (APR) calculated in accordance with European Directive 2008/48/EC.',
            printBtn: 'Print / Save as PDF',
            closeBtn: 'Close',
            signHere: 'Signature',
            dateSigned: 'Signing date',
            readAndApproved: 'Read and approved',
            place: 'Signed at',
            onDate: 'On',
            pageOf: 'Page',
            confid: 'Confidential document — For the exclusive use of the addressee',
            annualRate: 'per year',
            taeg: 'APR',
            watermarks: { pret:'OFFICIAL CONTRACT', assurance:'CREDIT INSURANCE', preaccord:'PRE-AGREEMENT' },
        },
        'es': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Domicilio social: París, Francia',
            bankRegNum: 'Entidad de crédito autorizada — N.° ACPR 789654',
            bankSwift: 'SWIFT/BIC: GGFBFRPP',
            officialDoc: 'DOCUMENTO OFICIAL',
            refDoc: 'Referencia',
            dateDoc: 'Fecha de emisión',
            clientTitle: 'Prestatario / Cliente',
            clientName: 'Nombre y Apellidos',
            clientNum: 'Número de cliente',
            clientAddr: 'Dirección',
            clientEmail: 'Correo electrónico',
            clientPhone: 'Teléfono',
            financeTitle: 'Condiciones Financieras',
            amount: 'Importe concedido',
            rate: 'Tipo de interés anual',
            duration: 'Plazo',
            months: 'meses',
            monthly: 'Cuota mensual (IVA incluido)',
            totalCost: 'Coste total del crédito',
            totalRepay: 'Total a reembolsar',
            insuranceFee: 'Prima mensual del seguro',
            insuranceTotal: 'Coste total del seguro',
            clausesTitle: 'Cláusulas y Condiciones',
            signatureTitle: 'Firmas',
            bankSig: 'Por GGF Banking S.A.',
            clientSig: 'Firma del cliente',
            legalNotice: 'Aviso legal',
            legalText: 'Un crédito es un compromiso que debe ser reembolsado. Compruebe su capacidad de pago antes de comprometerse. Tasa Anual Equivalente (TAE) calculada según la Directiva europea 2008/48/CE.',
            printBtn: 'Imprimir / Guardar como PDF',
            closeBtn: 'Cerrar',
            signHere: 'Firma',
            dateSigned: 'Fecha de firma',
            readAndApproved: 'Leído y aprobado',
            place: 'Firmado en',
            onDate: 'El',
            pageOf: 'Página',
            confid: 'Documento confidencial — Uso exclusivo del destinatario',
            annualRate: 'anual',
            taeg: 'TAE',
            watermarks: { pret:'CONTRATO OFICIAL', assurance:'SEGURO DE CRÉDITO', preaccord:'PRE-ACUERDO' },
        },
        'pt': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Sede social: Paris, França',
            bankRegNum: 'Instituição de crédito autorizada — N.º ACPR 789654',
            bankSwift: 'SWIFT/BIC: GGFBFRPP',
            officialDoc: 'DOCUMENTO OFICIAL',
            refDoc: 'Referência',
            dateDoc: 'Data de emissão',
            clientTitle: 'Mutuário / Cliente',
            clientName: 'Nome completo',
            clientNum: 'Número de cliente',
            clientAddr: 'Morada',
            clientEmail: 'E-mail',
            clientPhone: 'Telefone',
            financeTitle: 'Condições Financeiras',
            amount: 'Montante concedido',
            rate: 'Taxa de juro anual',
            duration: 'Prazo',
            months: 'meses',
            monthly: 'Prestação mensal (IVA incluído)',
            totalCost: 'Custo total do crédito',
            totalRepay: 'Total a reembolsar',
            insuranceFee: 'Prémio mensal do seguro',
            insuranceTotal: 'Custo total do seguro',
            clausesTitle: 'Cláusulas e Condições',
            signatureTitle: 'Assinaturas',
            bankSig: 'Pela GGF Banking S.A.',
            clientSig: 'Assinatura do cliente',
            legalNotice: 'Aviso legal',
            legalText: 'Um crédito é um compromisso que deve ser reembolsado. Verifique a sua capacidade de reembolso antes de se comprometer. Taxa Anual de Encargos Efectiva Global (TAEG) calculada de acordo com a Diretiva europeia 2008/48/CE.',
            printBtn: 'Imprimir / Guardar como PDF',
            closeBtn: 'Fechar',
            signHere: 'Assinatura',
            dateSigned: 'Data de assinatura',
            readAndApproved: 'Lido e aprovado',
            place: 'Assinado em',
            onDate: 'Em',
            pageOf: 'Página',
            confid: 'Documento confidencial — Uso exclusivo do destinatário',
            annualRate: 'ao ano',
            taeg: 'TAEG',
            watermarks: { pret:'CONTRATO OFICIAL', assurance:'SEGURO DE CRÉDITO', preaccord:'PRÉ-ACORDO' },
        },
        'de': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Eingetragener Sitz: Paris, Frankreich',
            bankRegNum: 'Zugelassenes Kreditinstitut — Reg.-Nr. ACPR 789654',
            bankSwift: 'SWIFT/BIC: GGFBFRPP',
            officialDoc: 'OFFIZIELLES DOKUMENT',
            refDoc: 'Referenz',
            dateDoc: 'Ausstellungsdatum',
            clientTitle: 'Kreditnehmer / Kunde',
            clientName: 'Vor- und Nachname',
            clientNum: 'Kundennummer',
            clientAddr: 'Adresse',
            clientEmail: 'E-Mail',
            clientPhone: 'Telefon',
            financeTitle: 'Finanzielle Konditionen',
            amount: 'Kreditbetrag',
            rate: 'Jährlicher Zinssatz',
            duration: 'Laufzeit',
            months: 'Monate',
            monthly: 'Monatliche Rate (inkl. MwSt.)',
            totalCost: 'Gesamtkosten des Kredits',
            totalRepay: 'Gesamtrückzahlungsbetrag',
            insuranceFee: 'Monatliche Versicherungsprämie',
            insuranceTotal: 'Gesamtkosten der Versicherung',
            clausesTitle: 'Klauseln und Bedingungen',
            signatureTitle: 'Unterschriften',
            bankSig: 'Für GGF Banking S.A.',
            clientSig: 'Unterschrift des Kunden',
            legalNotice: 'Rechtlicher Hinweis',
            legalText: 'Ein Kredit ist eine Verpflichtung, die zurückgezahlt werden muss. Prüfen Sie Ihre Rückzahlungsfähigkeit, bevor Sie sich verpflichten. Effektiver Jahreszins (EJZ) gemäß EU-Richtlinie 2008/48/EG berechnet.',
            printBtn: 'Drucken / Als PDF speichern',
            closeBtn: 'Schließen',
            signHere: 'Unterschrift',
            dateSigned: 'Datum der Unterzeichnung',
            readAndApproved: 'Gelesen und genehmigt',
            place: 'Unterzeichnet in',
            onDate: 'Am',
            pageOf: 'Seite',
            confid: 'Vertrauliches Dokument — Ausschließlich für den Empfänger',
            annualRate: 'pro Jahr',
            taeg: 'EJZ',
            watermarks: { pret:'OFFIZIELLER VERTRAG', assurance:'KREDITVERSICHERUNG', preaccord:'VORVERTRAG' },
        },
        'it': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Sede legale: Parigi, Francia',
            bankRegNum: 'Istituto di credito autorizzato — N. ACPR 789654',
            bankSwift: 'SWIFT/BIC: GGFBFRPP',
            officialDoc: 'DOCUMENTO UFFICIALE',
            refDoc: 'Riferimento',
            dateDoc: 'Data di emissione',
            clientTitle: 'Mutuatario / Cliente',
            clientName: 'Nome e Cognome',
            clientNum: 'Numero cliente',
            clientAddr: 'Indirizzo',
            clientEmail: 'Email',
            clientPhone: 'Telefono',
            financeTitle: 'Condizioni Finanziarie',
            amount: 'Importo concesso',
            rate: 'Tasso d\'interesse annuo',
            duration: 'Durata',
            months: 'mesi',
            monthly: 'Rata mensile (IVA inclusa)',
            totalCost: 'Costo totale del credito',
            totalRepay: 'Totale da rimborsare',
            insuranceFee: 'Premio assicurativo mensile',
            insuranceTotal: 'Costo totale assicurazione',
            clausesTitle: 'Clausole e Condizioni',
            signatureTitle: 'Firme',
            bankSig: 'Per GGF Banking S.A.',
            clientSig: 'Firma del cliente',
            legalNotice: 'Avviso legale',
            legalText: 'Un credito è un impegno che deve essere rimborsato. Verificate la vostra capacità di rimborso prima di impegnarvi. Tasso Annuo Effettivo Globale (TAEG) calcolato secondo la Direttiva europea 2008/48/CE.',
            printBtn: 'Stampa / Salva come PDF',
            closeBtn: 'Chiudi',
            signHere: 'Firma',
            dateSigned: 'Data di firma',
            readAndApproved: 'Letto e approvato',
            place: 'Firmato a',
            onDate: 'Il',
            pageOf: 'Pagina',
            confid: 'Documento riservato — Ad uso esclusivo del destinatario',
            annualRate: 'annuo',
            taeg: 'TAEG',
            watermarks: { pret:'CONTRATTO UFFICIALE', assurance:'ASSICURAZIONE CREDITO', preaccord:'PRE-ACCORDO' },
        },
        'nl': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Maatschappelijke zetel: Parijs, Frankrijk',
            bankRegNum: 'Vergunde kredietinstelling — Reg.nr. ACPR 789654',
            bankSwift: 'SWIFT/BIC: GGFBFRPP',
            officialDoc: 'OFFICIEEL DOCUMENT',
            refDoc: 'Referentie',
            dateDoc: 'Uitgiftedatum',
            clientTitle: 'Lener / Klant',
            clientName: 'Voor- en achternaam',
            clientNum: 'Klantnummer',
            clientAddr: 'Adres',
            clientEmail: 'E-mail',
            clientPhone: 'Telefoon',
            financeTitle: 'Financiële Voorwaarden',
            amount: 'Toegekend bedrag',
            rate: 'Jaarlijkse rentevoet',
            duration: 'Looptijd',
            months: 'maanden',
            monthly: 'Maandelijkse betaling (incl. btw)',
            totalCost: 'Totale kredietkosten',
            totalRepay: 'Totaal terug te betalen',
            insuranceFee: 'Maandelijkse verzekeringspremie',
            insuranceTotal: 'Totale verzekeringskosten',
            clausesTitle: 'Clausules en Voorwaarden',
            signatureTitle: 'Handtekeningen',
            bankSig: 'Voor GGF Banking S.A.',
            clientSig: 'Handtekening klant',
            legalNotice: 'Juridische mededeling',
            legalText: 'Een lening is een verplichting die terugbetaald moet worden. Controleer uw terugbetalingscapaciteit voordat u zich verbindt. Jaarlijks Kostenpercentage (JKP) berekend overeenkomstig EU-richtlijn 2008/48/EG.',
            printBtn: 'Afdrukken / Opslaan als PDF',
            closeBtn: 'Sluiten',
            signHere: 'Handtekening',
            dateSigned: 'Datum ondertekening',
            readAndApproved: 'Gelezen en goedgekeurd',
            place: 'Ondertekend te',
            onDate: 'Op',
            pageOf: 'Pagina',
            confid: 'Vertrouwelijk document — Uitsluitend bestemd voor de geadresseerde',
            annualRate: 'per jaar',
            taeg: 'JKP',
            watermarks: { pret:'OFFICIEEL CONTRACT', assurance:'KREDIETVERZEKERING', preaccord:'VOORAKKOORD' },
        },
        'pl': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Siedziba rejestrowa: Paryż, Francja',
            bankRegNum: 'Licencjonowana instytucja kredytowa — Nr ACPR 789654',
            bankSwift: 'SWIFT/BIC: GGFBFRPP',
            officialDoc: 'DOKUMENT URZĘDOWY',
            refDoc: 'Numer referencyjny',
            dateDoc: 'Data wystawienia',
            clientTitle: 'Kredytobiorca / Klient',
            clientName: 'Imię i nazwisko',
            clientNum: 'Numer klienta',
            clientAddr: 'Adres',
            clientEmail: 'E-mail',
            clientPhone: 'Telefon',
            financeTitle: 'Warunki Finansowe',
            amount: 'Przyznana kwota',
            rate: 'Roczna stopa procentowa',
            duration: 'Okres',
            months: 'miesięcy',
            monthly: 'Rata miesięczna (z VAT)',
            totalCost: 'Całkowity koszt kredytu',
            totalRepay: 'Całkowita kwota do spłaty',
            insuranceFee: 'Miesięczna składka ubezpieczeniowa',
            insuranceTotal: 'Całkowity koszt ubezpieczenia',
            clausesTitle: 'Klauzule i Warunki',
            signatureTitle: 'Podpisy',
            bankSig: 'W imieniu GGF Banking S.A.',
            clientSig: 'Podpis klienta',
            legalNotice: 'Informacja prawna',
            legalText: 'Kredyt jest zobowiązaniem, które należy spłacić. Sprawdź swoją zdolność kredytową przed podjęciem zobowiązania. Rzeczywista Roczna Stopa Oprocentowania (RRSO) obliczona zgodnie z dyrektywą europejską 2008/48/WE.',
            printBtn: 'Drukuj / Zapisz jako PDF',
            closeBtn: 'Zamknij',
            signHere: 'Podpis',
            dateSigned: 'Data podpisu',
            readAndApproved: 'Przeczytano i zaakceptowano',
            place: 'Podpisano w',
            onDate: 'Dnia',
            pageOf: 'Strona',
            confid: 'Dokument poufny — Wyłącznie do użytku adresata',
            annualRate: 'rocznie',
            taeg: 'RRSO',
            watermarks: { pret:'UMOWA OFICJALNA', assurance:'UBEZPIECZENIE KREDYTU', preaccord:'WSTĘPNA UMOWA' },
        },
        'ro': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Sediu social: Paris, Franța',
            bankRegNum: 'Instituție de credit autorizată — Nr. ACPR 789654',
            bankSwift: 'SWIFT/BIC: GGFBFRPP',
            officialDoc: 'DOCUMENT OFICIAL',
            refDoc: 'Referință',
            dateDoc: 'Data emiterii',
            clientTitle: 'Împrumutat / Client',
            clientName: 'Nume și prenume',
            clientNum: 'Număr client',
            clientAddr: 'Adresă',
            clientEmail: 'Email',
            clientPhone: 'Telefon',
            financeTitle: 'Condiții Financiare',
            amount: 'Suma acordată',
            rate: 'Rata anuală a dobânzii',
            duration: 'Durată',
            months: 'luni',
            monthly: 'Rată lunară (TVA inclus)',
            totalCost: 'Costul total al creditului',
            totalRepay: 'Total de rambursat',
            insuranceFee: 'Primă lunară de asigurare',
            insuranceTotal: 'Cost total asigurare',
            clausesTitle: 'Clauze și Condiții',
            signatureTitle: 'Semnături',
            bankSig: 'Pentru GGF Banking S.A.',
            clientSig: 'Semnătura clientului',
            legalNotice: 'Mențiune legală',
            legalText: 'Un credit este un angajament care trebuie rambursat. Verificați capacitatea de rambursare înainte de a vă angaja. Dobânda Anuală Efectivă (DAE) calculată conform Directivei europene 2008/48/CE.',
            printBtn: 'Tipărire / Salvare ca PDF',
            closeBtn: 'Închide',
            signHere: 'Semnătură',
            dateSigned: 'Data semnăturii',
            readAndApproved: 'Citit și aprobat',
            place: 'Semnat la',
            onDate: 'La data de',
            pageOf: 'Pagina',
            confid: 'Document confidențial — Exclusiv pentru destinatar',
            annualRate: 'pe an',
            taeg: 'DAE',
            watermarks: { pret:'CONTRACT OFICIAL', assurance:'ASIGURARE CREDIT', preaccord:'PRE-ACORD' },
        },
        'tr': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Kayıtlı Merkez: Paris, Fransa',
            bankRegNum: 'Lisanslı kredi kuruluşu — ACPR No. 789654',
            bankSwift: 'SWIFT/BIC: GGFBFRPP',
            officialDoc: 'RESMİ BELGE',
            refDoc: 'Referans',
            dateDoc: 'Düzenleme tarihi',
            clientTitle: 'Borçlu / Müşteri',
            clientName: 'Ad Soyad',
            clientNum: 'Müşteri numarası',
            clientAddr: 'Adres',
            clientEmail: 'E-posta',
            clientPhone: 'Telefon',
            financeTitle: 'Mali Koşullar',
            amount: 'Onaylanan tutar',
            rate: 'Yıllık faiz oranı',
            duration: 'Süre',
            months: 'ay',
            monthly: 'Aylık ödeme (KDV dahil)',
            totalCost: 'Toplam kredi maliyeti',
            totalRepay: 'Geri ödenecek toplam',
            insuranceFee: 'Aylık sigorta primi',
            insuranceTotal: 'Toplam sigorta maliyeti',
            clausesTitle: 'Hükümler ve Koşullar',
            signatureTitle: 'İmzalar',
            bankSig: 'GGF Banking S.A. adına',
            clientSig: 'Müşteri imzası',
            legalNotice: 'Yasal Uyarı',
            legalText: 'Bir kredi, geri ödenmesi gereken bir yükümlülüktür. Taahhütte bulunmadan önce geri ödeme kapasitenizi kontrol ediniz. Yıllık Maliyet Oranı (YMO), 2008/48/EC sayılı AB Direktifi uyarınca hesaplanmıştır.',
            printBtn: 'Yazdır / PDF olarak Kaydet',
            closeBtn: 'Kapat',
            signHere: 'İmza',
            dateSigned: 'İmza tarihi',
            readAndApproved: 'Okundu ve onaylandı',
            place: 'İmzalandığı yer',
            onDate: 'Tarih',
            pageOf: 'Sayfa',
            confid: 'Gizli belge — Yalnızca alıcıya özeldir',
            annualRate: 'yıllık',
            taeg: 'YMO',
            watermarks: { pret:'RESMİ SÖZLEŞME', assurance:'KREDİ SİGORTASI', preaccord:'ÖN ANLAŞMA' },
        },
        'ar': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'المقر الاجتماعي: باريس، فرنسا',
            bankRegNum: 'مؤسسة ائتمانية مرخصة — رقم ACPR 789654',
            bankSwift: 'SWIFT/BIC: GGFBFRPP',
            officialDoc: 'وثيقة رسمية',
            refDoc: 'المرجع',
            dateDoc: 'تاريخ الإصدار',
            clientTitle: 'المقترض / العميل',
            clientName: 'الاسم الكامل',
            clientNum: 'رقم العميل',
            clientAddr: 'العنوان',
            clientEmail: 'البريد الإلكتروني',
            clientPhone: 'رقم الهاتف',
            financeTitle: 'الشروط المالية',
            amount: 'المبلغ الممنوح',
            rate: 'معدل الفائدة السنوي',
            duration: 'المدة',
            months: 'شهراً',
            monthly: 'القسط الشهري (شامل الضريبة)',
            totalCost: 'إجمالي تكلفة الائتمان',
            totalRepay: 'الإجمالي الواجب السداد',
            insuranceFee: 'القسط الشهري للتأمين',
            insuranceTotal: 'إجمالي تكلفة التأمين',
            clausesTitle: 'البنود والشروط',
            signatureTitle: 'التوقيعات',
            bankSig: 'نيابةً عن GGF Banking S.A.',
            clientSig: 'توقيع العميل',
            legalNotice: 'تنبيه قانوني',
            legalText: 'القرض التزام يجب سداده. تحقق من قدرتك على السداد قبل الالتزام. معدل النسبة السنوية الإجمالية (TAEG) محسوب وفق التوجيه الأوروبي 2008/48/CE.',
            printBtn: 'طباعة / حفظ كـ PDF',
            closeBtn: 'إغلاق',
            signHere: 'التوقيع',
            dateSigned: 'تاريخ التوقيع',
            readAndApproved: 'تمت القراءة والموافقة',
            place: 'موقّع في',
            onDate: 'بتاريخ',
            pageOf: 'صفحة',
            confid: 'وثيقة سرية — للمستلم حصراً',
            annualRate: 'سنوياً',
            taeg: 'TAEG',
            watermarks: { pret:'عقد رسمي', assurance:'تأمين ائتماني', preaccord:'اتفاق مبدئي' },
            rtl: true,
        },
        'ru': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Юридический адрес: Париж, Франция',
            bankRegNum: 'Лицензированная кредитная организация — № ACPR 789654',
            bankSwift: 'SWIFT/BIC: GGFBFRPP',
            officialDoc: 'ОФИЦИАЛЬНЫЙ ДОКУМЕНТ',
            refDoc: 'Номер документа',
            dateDoc: 'Дата выдачи',
            clientTitle: 'Заёмщик / Клиент',
            clientName: 'Фамилия и имя',
            clientNum: 'Номер клиента',
            clientAddr: 'Адрес',
            clientEmail: 'Электронная почта',
            clientPhone: 'Телефон',
            financeTitle: 'Финансовые условия',
            amount: 'Сумма кредита',
            rate: 'Годовая процентная ставка',
            duration: 'Срок',
            months: 'месяцев',
            monthly: 'Ежемесячный платёж (с НДС)',
            totalCost: 'Полная стоимость кредита',
            totalRepay: 'Итого к погашению',
            insuranceFee: 'Ежемесячная страховая премия',
            insuranceTotal: 'Общая стоимость страхования',
            clausesTitle: 'Условия и положения',
            signatureTitle: 'Подписи',
            bankSig: 'От имени GGF Banking S.A.',
            clientSig: 'Подпись клиента',
            legalNotice: 'Правовое уведомление',
            legalText: 'Кредит — это обязательство, которое необходимо погасить. Проверьте свою платёжеспособность перед подписанием. Полная стоимость кредита (ПСК) рассчитана в соответствии с Директивой ЕС 2008/48/ЕС.',
            printBtn: 'Печать / Сохранить как PDF',
            closeBtn: 'Закрыть',
            signHere: 'Подпись',
            dateSigned: 'Дата подписания',
            readAndApproved: 'Прочитано и одобрено',
            place: 'Подписано в',
            onDate: 'Дата',
            pageOf: 'Страница',
            confid: 'Конфиденциальный документ — исключительно для адресата',
            annualRate: 'в год',
            taeg: 'ПСК',
            watermarks: { pret:'ОФИЦИАЛЬНЫЙ ДОГОВОР', assurance:'КРЕДИТНОЕ СТРАХОВАНИЕ', preaccord:'ПРЕДВАРИТЕЛЬНОЕ СОГЛАШЕНИЕ' },
        },
        'uk': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Юридична адреса: Париж, Франція',
            bankRegNum: 'Ліцензована кредитна організація — № ACPR 789654',
            bankSwift: 'SWIFT/BIC: GGFBFRPP',
            officialDoc: 'ОФІЦІЙНИЙ ДОКУМЕНТ',
            refDoc: 'Номер документа',
            dateDoc: 'Дата видачі',
            clientTitle: 'Позичальник / Клієнт',
            clientName: 'Прізвище та ім\'я',
            clientNum: 'Номер клієнта',
            clientAddr: 'Адреса',
            clientEmail: 'Електронна пошта',
            clientPhone: 'Телефон',
            financeTitle: 'Фінансові умови',
            amount: 'Сума кредиту',
            rate: 'Річна відсоткова ставка',
            duration: 'Строк',
            months: 'місяців',
            monthly: 'Щомісячний платіж (з ПДВ)',
            totalCost: 'Повна вартість кредиту',
            totalRepay: 'Всього до погашення',
            insuranceFee: 'Щомісячна страхова премія',
            insuranceTotal: 'Загальна вартість страхування',
            clausesTitle: 'Умови та положення',
            signatureTitle: 'Підписи',
            bankSig: 'Від імені GGF Banking S.A.',
            clientSig: 'Підпис клієнта',
            legalNotice: 'Правове повідомлення',
            legalText: 'Кредит — це зобов\'язання, яке необхідно погасити. Перевірте свою платоспроможність перед підписанням. Повна вартість кредиту розрахована відповідно до Директиви ЄС 2008/48/ЄС.',
            printBtn: 'Друк / Зберегти як PDF',
            closeBtn: 'Закрити',
            signHere: 'Підпис',
            dateSigned: 'Дата підписання',
            readAndApproved: 'Прочитано і схвалено',
            place: 'Підписано у',
            onDate: 'Дата',
            pageOf: 'Сторінка',
            confid: 'Конфіденційний документ — виключно для адресата',
            annualRate: 'на рік',
            taeg: 'ПВК',
            watermarks: { pret:'ОФІЦІЙНИЙ ДОГОВІР', assurance:'КРЕДИТНЕ СТРАХУВАННЯ', preaccord:'ПОПЕРЕДНЯ УГОДА' },
        },
        'sv': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Säte: Paris, Frankrike',
            bankRegNum: 'Auktoriserat kreditinstitut — Nr ACPR 789654',
            bankSwift: 'SWIFT/BIC : GGFBFRPP',
            officialDoc: 'OFFICIELLT DOKUMENT',
            refDoc: 'Referens',
            dateDoc: 'Utfärdandedatum',
            clientTitle: 'Låntagare / Kund',
            clientName: 'Namn',
            clientNum: 'Kundnummer',
            clientAddr: 'Adress',
            clientEmail: 'E-post',
            clientPhone: 'Telefon',
            financeTitle: 'Ekonomiska villkor',
            amount: 'Beviljat belopp',
            rate: 'Årlig ränta',
            duration: 'Löptid',
            months: 'månader',
            monthly: 'Månadsbetalning',
            totalCost: 'Total kreditkostnad',
            totalRepay: 'Totalt att återbetala',
            insuranceFee: 'Månatlig försäkringspremie',
            insuranceTotal: 'Total försäkringskostnad',
            legalTitle: 'Rättslig ram',
            legalText: 'Detta avtal regleras av gällande kreditlagstiftning.',
            signTitle: 'Underskrifter',
            bankSignature: 'Bankens underskrift',
            clientSignature: 'Kundens underskrift',
            printBtn: 'Spara som PDF',
            closeBtn: 'Stäng',
            signHere: 'Underskrift',
            dateSigned: 'Datum för underskrift',
            readAndApproved: 'Läst och godkänt',
            place: 'Upprättat i',
            onDate: 'Den',
            pageOf: 'Sida',
            confid: 'Konfidentiellt dokument — Endast för mottagaren',
            annualRate: 'per år',
            taeg: 'ÅRSEFFEKTIV RÄNTA',
            watermarks: { pret:'OFFICIELLT AVTAL', assurance:'KREDITFÖRSÄKRING', preaccord:'FÖRAVTAL' },
        },
        'da': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Hjemsted: Paris, Frankrig',
            bankRegNum: 'Autoriseret kreditinstitut — Nr. ACPR 789654',
            bankSwift: 'SWIFT/BIC : GGFBFRPP',
            officialDoc: 'OFFICIELT DOKUMENT',
            refDoc: 'Reference',
            dateDoc: 'Udstedelsesdato',
            clientTitle: 'Låntager / Kunde',
            clientName: 'Navn',
            clientNum: 'Kundenummer',
            clientAddr: 'Adresse',
            clientEmail: 'E-mail',
            clientPhone: 'Telefon',
            financeTitle: 'Finansielle betingelser',
            amount: 'Bevilget beløb',
            rate: 'Årlig rente',
            duration: 'Løbetid',
            months: 'måneder',
            monthly: 'Månedlig betaling',
            totalCost: 'Samlet kreditomkostning',
            totalRepay: 'Samlet tilbagebetalingsbeløb',
            insuranceFee: 'Månedlig forsikringspræmie',
            insuranceTotal: 'Samlet forsikringsomkostning',
            legalTitle: 'Retsgrundlag',
            legalText: 'Denne aftale er underlagt gældende kreditlovgivning.',
            signTitle: 'Underskrifter',
            bankSignature: 'Bankens underskrift',
            clientSignature: 'Kundens underskrift',
            printBtn: 'Gem som PDF',
            closeBtn: 'Luk',
            signHere: 'Underskrift',
            dateSigned: 'Dato for underskrift',
            readAndApproved: 'Læst og godkendt',
            place: 'Udstedt i',
            onDate: 'Den',
            pageOf: 'Side',
            confid: 'Fortroligt dokument — Udelukkende til modtageren',
            annualRate: 'pr. år',
            taeg: 'ÅOP',
            watermarks: { pret:'OFFICIEL KONTRAKT', assurance:'KREDITFORSIKRING', preaccord:'FORHÅNDSAFTALE' },
        },
        'fi': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Kotipaikka: Pariisi, Ranska',
            bankRegNum: 'Valtuutettu luottolaitos — Nro ACPR 789654',
            bankSwift: 'SWIFT/BIC : GGFBFRPP',
            officialDoc: 'VIRALLINEN ASIAKIRJA',
            refDoc: 'Viite',
            dateDoc: 'Myöntämispäivä',
            clientTitle: 'Lainanottaja / Asiakas',
            clientName: 'Nimi',
            clientNum: 'Asiakasnumero',
            clientAddr: 'Osoite',
            clientEmail: 'Sähköposti',
            clientPhone: 'Puhelin',
            financeTitle: 'Taloudelliset ehdot',
            amount: 'Myönnetty summa',
            rate: 'Vuosikorko',
            duration: 'Laina-aika',
            months: 'kuukautta',
            monthly: 'Kuukausierä',
            totalCost: 'Luoton kokonaiskustannus',
            totalRepay: 'Takaisinmaksettava kokonaissum',
            insuranceFee: 'Kuukausittainen vakuutusmaksu',
            insuranceTotal: 'Vakuutuksen kokonaiskustannus',
            legalTitle: 'Oikeudellinen perusta',
            legalText: 'Tämä sopimus on luottolainsäädännön mukainen.',
            signTitle: 'Allekirjoitukset',
            bankSignature: 'Pankin allekirjoitus',
            clientSignature: 'Asiakkaan allekirjoitus',
            printBtn: 'Tallenna PDF:nä',
            closeBtn: 'Sulje',
            signHere: 'Allekirjoitus',
            dateSigned: 'Allekirjoituspäivä',
            readAndApproved: 'Luettu ja hyväksytty',
            place: 'Laadittu',
            onDate: 'Päivänä',
            pageOf: 'Sivu',
            confid: 'Luottamuksellinen asiakirja — Vain vastaanottajalle',
            annualRate: 'vuodessa',
            taeg: 'TODELLINEN VUOSIKORKO',
            watermarks: { pret:'VIRALLINEN SOPIMUS', assurance:'LUOTTOVAKUUTUS', preaccord:'ESISOPIMUS' },
        },
        'no': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Forretningsadresse: Paris, Frankrike',
            bankRegNum: 'Godkjent kredittinstitusjon — Nr. ACPR 789654',
            bankSwift: 'SWIFT/BIC : GGFBFRPP',
            officialDoc: 'OFFISIELT DOKUMENT',
            refDoc: 'Referanse',
            dateDoc: 'Utstedelsesdato',
            clientTitle: 'Låntaker / Kunde',
            clientName: 'Navn',
            clientNum: 'Kundenummer',
            clientAddr: 'Adresse',
            clientEmail: 'E-post',
            clientPhone: 'Telefon',
            financeTitle: 'Finansielle betingelser',
            amount: 'Innvilget beløp',
            rate: 'Årlig rente',
            duration: 'Løpetid',
            months: 'måneder',
            monthly: 'Månedlig betaling',
            totalCost: 'Totale kredittkostnader',
            totalRepay: 'Totalt å tilbakebetale',
            insuranceFee: 'Månedlig forsikringspremie',
            insuranceTotal: 'Totale forsikringskostnader',
            legalTitle: 'Rettsgrunnlag',
            legalText: 'Denne avtalen er underlagt gjeldende kredittlovgivning.',
            signTitle: 'Underskrifter',
            bankSignature: 'Bankens underskrift',
            clientSignature: 'Kundens underskrift',
            printBtn: 'Lagre som PDF',
            closeBtn: 'Lukk',
            signHere: 'Underskrift',
            dateSigned: 'Dato for underskrift',
            readAndApproved: 'Lest og godkjent',
            place: 'Utstedt i',
            onDate: 'Den',
            pageOf: 'Side',
            confid: 'Konfidensielt dokument — Kun for mottakeren',
            annualRate: 'per år',
            taeg: 'ÅRK',
            watermarks: { pret:'OFFISIELL KONTRAKT', assurance:'KREDITFORSIKRING', preaccord:'FORHÅNDSAVTALE' },
        },
        'cs': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Sídlo: Paříž, Francie',
            bankRegNum: 'Oprávněná úvěrová instituce — č. ACPR 789654',
            bankSwift: 'SWIFT/BIC : GGFBFRPP',
            officialDoc: 'ÚŘEDNÍ DOKUMENT',
            refDoc: 'Reference',
            dateDoc: 'Datum vydání',
            clientTitle: 'Dlužník / Klient',
            clientName: 'Jméno a příjmení',
            clientNum: 'Číslo klienta',
            clientAddr: 'Adresa',
            clientEmail: 'E-mail',
            clientPhone: 'Telefon',
            financeTitle: 'Finanční podmínky',
            amount: 'Schválená částka',
            rate: 'Roční úroková sazba',
            duration: 'Doba trvání',
            months: 'měsíců',
            monthly: 'Měsíční splátka',
            totalCost: 'Celkové náklady na úvěr',
            totalRepay: 'Celková částka ke splacení',
            insuranceFee: 'Měsíční pojistné',
            insuranceTotal: 'Celkové náklady na pojištění',
            legalTitle: 'Právní rámec',
            legalText: 'Tato smlouva se řídí platnou úvěrovou legislativou.',
            signTitle: 'Podpisy',
            bankSignature: 'Podpis banky',
            clientSignature: 'Podpis klienta',
            printBtn: 'Uložit jako PDF',
            closeBtn: 'Zavřít',
            signHere: 'Podpis',
            dateSigned: 'Datum podpisu',
            readAndApproved: 'Přečteno a schváleno',
            place: 'Vystaveno v',
            onDate: 'Dne',
            pageOf: 'Strana',
            confid: 'Důvěrný dokument — Výhradně pro příjemce',
            annualRate: 'ročně',
            taeg: 'RPSN',
            watermarks: { pret:'OFICIÁLNÍ SMLOUVA', assurance:'ÚVĚROVÉ POJIŠTĚNÍ', preaccord:'PŘEDSMLOUVA' },
        },
        'hu': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Székhely: Párizs, Franciaország',
            bankRegNum: 'Engedélyezett hitelintézet — ACPR-sz.: 789654',
            bankSwift: 'SWIFT/BIC : GGFBFRPP',
            officialDoc: 'HIVATALOS DOKUMENTUM',
            refDoc: 'Hivatkozás',
            dateDoc: 'Kiállítás dátuma',
            clientTitle: 'Hitelfelvevő / Ügyfél',
            clientName: 'Név',
            clientNum: 'Ügyfélszám',
            clientAddr: 'Cím',
            clientEmail: 'E-mail',
            clientPhone: 'Telefon',
            financeTitle: 'Pénzügyi feltételek',
            amount: 'Jóváhagyott összeg',
            rate: 'Éves kamatláb',
            duration: 'Futamidő',
            months: 'hónap',
            monthly: 'Havi törlesztőrészlet',
            totalCost: 'A hitel teljes költsége',
            totalRepay: 'Összes visszafizetendő összeg',
            insuranceFee: 'Havi biztosítási díj',
            insuranceTotal: 'Biztosítás teljes költsége',
            legalTitle: 'Jogi keretrendszer',
            legalText: 'Ez a szerződés a hatályos hitelezési jogszabályok szerint szabályozott.',
            signTitle: 'Aláírások',
            bankSignature: 'A bank aláírása',
            clientSignature: 'Az ügyfél aláírása',
            printBtn: 'Mentés PDF-ként',
            closeBtn: 'Bezárás',
            signHere: 'Aláírás',
            dateSigned: 'Az aláírás dátuma',
            readAndApproved: 'Elolvasva és jóváhagyva',
            place: 'Kelt',
            onDate: 'Dátum',
            pageOf: 'Oldal',
            confid: 'Bizalmas dokumentum — Kizárólag a címzett részére',
            annualRate: 'évente',
            taeg: 'THM',
            watermarks: { pret:'HIVATALOS SZERZŐDÉS', assurance:'HITELFEDEZETI BIZTOSÍTÁS', preaccord:'ELŐSZERZŐDÉS' },
        },
        'el': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Έδρα: Παρίσι, Γαλλία',
            bankRegNum: 'Αδειοδοτημένο πιστωτικό ίδρυμα — Αρ. ACPR 789654',
            bankSwift: 'SWIFT/BIC : GGFBFRPP',
            officialDoc: 'ΕΠΙΣΗΜΟ ΕΓΓΡΑΦΟ',
            refDoc: 'Αναφορά',
            dateDoc: 'Ημερομηνία έκδοσης',
            clientTitle: 'Δανειολήπτης / Πελάτης',
            clientName: 'Ονοματεπώνυμο',
            clientNum: 'Αριθμός πελάτη',
            clientAddr: 'Διεύθυνση',
            clientEmail: 'Email',
            clientPhone: 'Τηλέφωνο',
            financeTitle: 'Οικονομικοί Όροι',
            amount: 'Εγκεκριμένο ποσό',
            rate: 'Ετήσιο επιτόκιο',
            duration: 'Διάρκεια',
            months: 'μήνες',
            monthly: 'Μηνιαία δόση',
            totalCost: 'Συνολικό κόστος πίστωσης',
            totalRepay: 'Συνολικό ποσό αποπληρωμής',
            insuranceFee: 'Μηνιαίο ασφάλιστρο',
            insuranceTotal: 'Συνολικό κόστος ασφάλισης',
            legalTitle: 'Νομικό πλαίσιο',
            legalText: 'Η παρούσα σύμβαση διέπεται από την ισχύουσα πιστωτική νομοθεσία.',
            signTitle: 'Υπογραφές',
            bankSignature: 'Υπογραφή τράπεζας',
            clientSignature: 'Υπογραφή πελάτη',
            printBtn: 'Αποθήκευση ως PDF',
            closeBtn: 'Κλείσιμο',
            signHere: 'Υπογραφή',
            dateSigned: 'Ημερομηνία υπογραφής',
            readAndApproved: 'Διαβάστηκε και εγκρίθηκε',
            place: 'Εκδόθηκε στην/στον',
            onDate: 'Ημερομηνία',
            pageOf: 'Σελίδα',
            confid: 'Εμπιστευτικό έγγραφο — Αποκλειστικά για τον παραλήπτη',
            annualRate: 'ετησίως',
            taeg: 'ΣΕΠΕ',
            watermarks: { pret:'ΕΠΙΣΗΜΗ ΣΥΜΒΑΣΗ', assurance:'ΑΣΦΑΛΕΙΑ ΠΙΣΤΩΣΗΣ', preaccord:'ΠΡΟΣΥΜΦΩΝΟ' },
        },
        'bg': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Седалище: Париж, Франция',
            bankRegNum: 'Лицензирана кредитна институция — №ACPR 789654',
            bankSwift: 'SWIFT/BIC : GGFBFRPP',
            officialDoc: 'ОФИЦИАЛЕН ДОКУМЕНТ',
            refDoc: 'Референция',
            dateDoc: 'Дата на издаване',
            clientTitle: 'Кредитополучател / Клиент',
            clientName: 'Три имена',
            clientNum: 'Клиентски номер',
            clientAddr: 'Адрес',
            clientEmail: 'Имейл',
            clientPhone: 'Телефон',
            financeTitle: 'Финансови условия',
            amount: 'Одобрена сума',
            rate: 'Годишна лихва',
            duration: 'Срок',
            months: 'месеца',
            monthly: 'Месечна вноска',
            totalCost: 'Обща цена на кредита',
            totalRepay: 'Обща сума за погасяване',
            insuranceFee: 'Месечна застрахователна премия',
            insuranceTotal: 'Обща застрахователна стойност',
            legalTitle: 'Правна рамка',
            legalText: 'Настоящото споразумение се урежда от действащото кредитно законодателство.',
            signTitle: 'Подписи',
            bankSignature: 'Подпис на банката',
            clientSignature: 'Подпис на клиента',
            printBtn: 'Запази като PDF',
            closeBtn: 'Затвори',
            signHere: 'Подпис',
            dateSigned: 'Дата на подписване',
            readAndApproved: 'Прочетено и одобрено',
            place: 'Издадено в',
            onDate: 'На дата',
            pageOf: 'Страница',
            confid: 'Поверителен документ — Само за получателя',
            annualRate: 'годишно',
            taeg: 'ГПК',
            watermarks: { pret:'ОФИЦИАЛЕН ДОГОВОР', assurance:'КРЕДИТНА ЗАСТРАХОВКА', preaccord:'ПРЕДВАРИТЕЛЕН ДОГОВОР' },
        },
        'hr': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Sjedište: Pariz, Francuska',
            bankRegNum: 'Ovlaštena kreditna institucija — Br. ACPR 789654',
            bankSwift: 'SWIFT/BIC : GGFBFRPP',
            officialDoc: 'SLUŽBENI DOKUMENT',
            refDoc: 'Referenca',
            dateDoc: 'Datum izdavanja',
            clientTitle: 'Zajmoprimac / Klijent',
            clientName: 'Ime i prezime',
            clientNum: 'Broj klijenta',
            clientAddr: 'Adresa',
            clientEmail: 'E-pošta',
            clientPhone: 'Telefon',
            financeTitle: 'Financijski uvjeti',
            amount: 'Odobreni iznos',
            rate: 'Godišnja kamatna stopa',
            duration: 'Rok otplate',
            months: 'mjeseci',
            monthly: 'Mjesečna rata',
            totalCost: 'Ukupni troškovi kredita',
            totalRepay: 'Ukupan iznos za otplatu',
            insuranceFee: 'Mjesečna premija osiguranja',
            insuranceTotal: 'Ukupni troškovi osiguranja',
            legalTitle: 'Pravni okvir',
            legalText: 'Ovaj ugovor uređen je važećim kreditnim zakonodavstvom.',
            signTitle: 'Potpisi',
            bankSignature: 'Potpis banke',
            clientSignature: 'Potpis klijenta',
            printBtn: 'Spremi kao PDF',
            closeBtn: 'Zatvori',
            signHere: 'Potpis',
            dateSigned: 'Datum potpisa',
            readAndApproved: 'Pročitano i odobreno',
            place: 'Izdano u',
            onDate: 'Dana',
            pageOf: 'Stranica',
            confid: 'Povjerljiv dokument — Isključivo za primatelja',
            annualRate: 'godišnje',
            taeg: 'EKS',
            watermarks: { pret:'SLUŽBENI UGOVOR', assurance:'KREDITNO OSIGURANJE', preaccord:'PREDUGOVOR' },
        },
        'sk': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Sídlo: Paríž, Francúzsko',
            bankRegNum: 'Oprávnená úverová inštitúcia — č. ACPR 789654',
            bankSwift: 'SWIFT/BIC : GGFBFRPP',
            officialDoc: 'ÚRADNÝ DOKUMENT',
            refDoc: 'Referencia',
            dateDoc: 'Dátum vydania',
            clientTitle: 'Dlžník / Klient',
            clientName: 'Meno a priezvisko',
            clientNum: 'Číslo klienta',
            clientAddr: 'Adresa',
            clientEmail: 'E-mail',
            clientPhone: 'Telefón',
            financeTitle: 'Finančné podmienky',
            amount: 'Schválená suma',
            rate: 'Ročná úroková sadzba',
            duration: 'Doba trvania',
            months: 'mesiacov',
            monthly: 'Mesačná splátka',
            totalCost: 'Celkové náklady na úver',
            totalRepay: 'Celková suma na splatenie',
            insuranceFee: 'Mesačné poistné',
            insuranceTotal: 'Celkové náklady poistenia',
            legalTitle: 'Právny rámec',
            legalText: 'Táto zmluva sa riadi platnou úverovou legislatívou.',
            signTitle: 'Podpisy',
            bankSignature: 'Podpis banky',
            clientSignature: 'Podpis klienta',
            printBtn: 'Uložiť ako PDF',
            closeBtn: 'Zavrieť',
            signHere: 'Podpis',
            dateSigned: 'Dátum podpisu',
            readAndApproved: 'Prečítané a schválené',
            place: 'Vystavené v',
            onDate: 'Dňa',
            pageOf: 'Strana',
            confid: 'Dôverný dokument — Výhradne pre príjemcu',
            annualRate: 'ročne',
            taeg: 'RPMN',
            watermarks: { pret:'OFICIÁLNA ZMLUVA', assurance:'ÚVEROVÉ POISTENIE', preaccord:'PREDZMLUVA' },
        },
        'sl': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Sedež: Pariz, Francija',
            bankRegNum: 'Pooblaščena kreditna institucija — Št. ACPR 789654',
            bankSwift: 'SWIFT/BIC : GGFBFRPP',
            officialDoc: 'URADNI DOKUMENT',
            refDoc: 'Referenca',
            dateDoc: 'Datum izdaje',
            clientTitle: 'Posojilojemalec / Stranka',
            clientName: 'Ime in priimek',
            clientNum: 'Številka stranke',
            clientAddr: 'Naslov',
            clientEmail: 'E-pošta',
            clientPhone: 'Telefon',
            financeTitle: 'Finančni pogoji',
            amount: 'Odobren znesek',
            rate: 'Letna obrestna mera',
            duration: 'Trajanje',
            months: 'mesecev',
            monthly: 'Mesečna rata',
            totalCost: 'Skupni stroški kredita',
            totalRepay: 'Skupni znesek za vračilo',
            insuranceFee: 'Mesečna premija zavarovanja',
            insuranceTotal: 'Skupni stroški zavarovanja',
            legalTitle: 'Pravni okvir',
            legalText: 'Ta pogodba se ureja z veljavno kreditno zakonodajo.',
            signTitle: 'Podpisi',
            bankSignature: 'Podpis banke',
            clientSignature: 'Podpis stranke',
            printBtn: 'Shrani kot PDF',
            closeBtn: 'Zapri',
            signHere: 'Podpis',
            dateSigned: 'Datum podpisa',
            readAndApproved: 'Prebrano in odobreno',
            place: 'Izdano v',
            onDate: 'Dne',
            pageOf: 'Stran',
            confid: 'Zaupni dokument — Izključno za prejemnika',
            annualRate: 'letno',
            taeg: 'EOM',
            watermarks: { pret:'URADNA POGODBA', assurance:'KREDITNO ZAVAROVANJE', preaccord:'PREDPOGODBA' },
        },
        'lt': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Buveinė: Paryžius, Prancūzija',
            bankRegNum: 'Licencijuota kredito įstaiga — Nr. ACPR 789654',
            bankSwift: 'SWIFT/BIC : GGFBFRPP',
            officialDoc: 'OFICIALUS DOKUMENTAS',
            refDoc: 'Nuoroda',
            dateDoc: 'Išdavimo data',
            clientTitle: 'Skolininkas / Klientas',
            clientName: 'Vardas ir pavardė',
            clientNum: 'Kliento numeris',
            clientAddr: 'Adresas',
            clientEmail: 'El. paštas',
            clientPhone: 'Telefonas',
            financeTitle: 'Finansinės sąlygos',
            amount: 'Patvirtinta suma',
            rate: 'Metinė palūkanų norma',
            duration: 'Trukmė',
            months: 'mėnesių',
            monthly: 'Mėnesio įmoka',
            totalCost: 'Visos kredito išlaidos',
            totalRepay: 'Bendra grąžintina suma',
            insuranceFee: 'Mėnesinis draudimo mokestis',
            insuranceTotal: 'Visos draudimo išlaidos',
            legalTitle: 'Teisinis pagrindas',
            legalText: 'Ši sutartis reglamentuojama galiojančiais kredito įstatymais.',
            signTitle: 'Parašai',
            bankSignature: 'Banko parašas',
            clientSignature: 'Kliento parašas',
            printBtn: 'Išsaugoti kaip PDF',
            closeBtn: 'Uždaryti',
            signHere: 'Parašas',
            dateSigned: 'Pasirašymo data',
            readAndApproved: 'Perskaityta ir patvirtinta',
            place: 'Išduota',
            onDate: 'Data',
            pageOf: 'Puslapis',
            confid: 'Konfidencialus dokumentas — Tik gavėjui',
            annualRate: 'per metus',
            taeg: 'BVKKMN',
            watermarks: { pret:'OFICIALI SUTARTIS', assurance:'KREDITO DRAUDIMAS', preaccord:'IŠANKSTINĖ SUTARTIS' },
        },
        'lv': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Juridiskā adrese: Parīze, Francija',
            bankRegNum: 'Licencēta kredītiestāde — Nr. ACPR 789654',
            bankSwift: 'SWIFT/BIC : GGFBFRPP',
            officialDoc: 'OFICIĀLS DOKUMENTS',
            refDoc: 'Atsauce',
            dateDoc: 'Izdošanas datums',
            clientTitle: 'Aizņēmējs / Klients',
            clientName: 'Vārds, uzvārds',
            clientNum: 'Klienta numurs',
            clientAddr: 'Adrese',
            clientEmail: 'E-pasts',
            clientPhone: 'Tālrunis',
            financeTitle: 'Finanšu nosacījumi',
            amount: 'Apstiprinātā summa',
            rate: 'Gada procentu likme',
            duration: 'Ilgums',
            months: 'mēneši',
            monthly: 'Ikmēneša maksājums',
            totalCost: 'Kopējās kredīta izmaksas',
            totalRepay: 'Kopā atmaksājamā summa',
            insuranceFee: 'Ikmēneša apdrošināšanas prēmija',
            insuranceTotal: 'Kopējās apdrošināšanas izmaksas',
            legalTitle: 'Juridiskais pamats',
            legalText: 'Šis līgums reglamentēts ar spēkā esošajiem kreditēšanas tiesību aktiem.',
            signTitle: 'Paraksti',
            bankSignature: 'Bankas paraksts',
            clientSignature: 'Klienta paraksts',
            printBtn: 'Saglabāt kā PDF',
            closeBtn: 'Aizvērt',
            signHere: 'Paraksts',
            dateSigned: 'Parakstīšanas datums',
            readAndApproved: 'Izlasīts un apstiprināts',
            place: 'Izdots',
            onDate: 'Datums',
            pageOf: 'Lapa',
            confid: 'Konfidenciāls dokuments — Tikai saņēmējam',
            annualRate: 'gadā',
            taeg: 'GPL',
            watermarks: { pret:'OFICIĀLS LĪGUMS', assurance:'KREDĪTA APDROŠINĀŠANA', preaccord:'PRIEKŠLĪGUMS' },
        },
        'et': {
            bankName: 'GGF Banking S.A.',
            bankAddress: 'Asukoht: Pariis, Prantsusmaa',
            bankRegNum: 'Litsentseeritud krediidiasutus — nr ACPR 789654',
            bankSwift: 'SWIFT/BIC : GGFBFRPP',
            officialDoc: 'AMETLIK DOKUMENT',
            refDoc: 'Viide',
            dateDoc: 'Väljastamise kuupäev',
            clientTitle: 'Laenuvõtja / Klient',
            clientName: 'Nimi',
            clientNum: 'Kliendi number',
            clientAddr: 'Aadress',
            clientEmail: 'E-post',
            clientPhone: 'Telefon',
            financeTitle: 'Rahalised tingimused',
            amount: 'Kinnitatud summa',
            rate: 'Aastane intressimäär',
            duration: 'Kestus',
            months: 'kuud',
            monthly: 'Igakuine makse',
            totalCost: 'Krediidi kogukulud',
            totalRepay: 'Tagasimakstav kogusumma',
            insuranceFee: 'Igakuine kindlustusmakse',
            insuranceTotal: 'Kindlustuse kogukulud',
            legalTitle: 'Õiguslik raamistik',
            legalText: 'Käesolev leping on reguleeritud kehtiva krediidiseadusandlusega.',
            signTitle: 'Allkirjad',
            bankSignature: 'Panga allkiri',
            clientSignature: 'Kliendi allkiri',
            printBtn: 'Salvesta PDF-ina',
            closeBtn: 'Sulge',
            signHere: 'Allkiri',
            dateSigned: 'Allkirjastamise kuupäev',
            readAndApproved: 'Loetud ja heaks kiidetud',
            place: 'Väljastatud',
            onDate: 'Kuupäev',
            pageOf: 'Leht',
            confid: 'Konfidentsiaalne dokument — Ainult saajale',
            annualRate: 'aastas',
            taeg: 'KKM',
            watermarks: { pret:'AMETLIK LEPING', assurance:'KREDIIDIKINDLUSTUS', preaccord:'EELLEPING' },
        },
    };

    // ── Textes spécifiques par type de contrat ────────────────
    const CONTRACT_TYPE_TEXTS = {
        'fr': {
            pret: {
                docTitle: 'CONTRAT DE PRÊT PERSONNEL',
                docSubtitle: 'Contrat de crédit à la consommation',
                art1Title: 'Objet du Contrat',
                art1Text: 'Le présent contrat a pour objet de définir les conditions dans lesquelles GGF Banking S.A. (ci-après « la Banque ») consent un crédit personnel au client (ci-après « l\'Emprunteur »).',
                art2Title: 'Modalités de Remboursement',
                art2Text: 'Le remboursement s\'effectue par prélèvement mensuel automatique à la date anniversaire du déblocage des fonds. Tout retard entraîne des pénalités de retard au taux légal en vigueur.',
                art3Title: 'Garanties et Sûretés',
                art3Text: 'Le présent crédit n\'est assorti d\'aucune garantie réelle. La Banque se réserve le droit de demander une assurance emprunteur.',
                art4Title: 'Conditions de Résiliation',
                art4Text: 'L\'Emprunteur dispose d\'un délai de rétractation de 14 jours à compter de la signature. Le remboursement anticipé est autorisé, avec application éventuelle d\'une indemnité de remboursement anticipé.',
            },
            assurance: {
                docTitle: 'CONTRAT D\'ASSURANCE CRÉDIT',
                docSubtitle: 'Assurance décès-invalidité emprunteur',
                art1Title: 'Objet et Garanties',
                art1Text: 'La présente assurance garantit le remboursement du crédit en cas de décès, d\'incapacité totale de travail ou d\'invalidité permanente de l\'Emprunteur.',
                art2Title: 'Exclusions de Garantie',
                art2Text: 'Sont exclus des garanties : les actes intentionnels, les sinistres résultant de pratiques sportives à risque, les maladies préexistantes non déclarées.',
                art3Title: 'Obligations de l\'Assuré',
                art3Text: 'L\'assuré s\'engage à déclarer tout changement de situation (état de santé, activité professionnelle) dans un délai de 30 jours.',
                art4Title: 'Résiliation',
                art4Text: 'L\'assurance prend fin avec le remboursement total du crédit. Droit de renonciation de 30 jours après signature.',
            },
            preaccord: {
                docTitle: 'PRÉ-ACCORD DE PRÊT',
                docSubtitle: 'Document d\'engagement préliminaire',
                art1Title: 'Objet du Pré-Accord',
                art1Text: 'Ce document constitue une offre préliminaire de crédit, soumise à l\'acceptation définitive par la Banque après vérification des pièces justificatives.',
                art2Title: 'Conditions Suspensives',
                art2Text: 'Le présent pré-accord est soumis aux conditions suspensives suivantes : fourniture et validation de l\'ensemble des justificatifs demandés ; absence de modification défavorable de la situation financière du demandeur.',
                art3Title: 'Durée de Validité',
                art3Text: 'Ce pré-accord est valable 30 jours à compter de la date d\'émission. Passé ce délai, une nouvelle demande devra être soumise.',
                art4Title: 'Non-Engagement',
                art4Text: 'Ce document ne constitue pas un accord définitif de crédit et n\'engage pas la Banque jusqu\'à la signature du contrat final.',
            },
        },
        'en': {
            pret: {
                docTitle: 'PERSONAL LOAN AGREEMENT',
                docSubtitle: 'Consumer credit contract',
                art1Title: 'Purpose of the Agreement',
                art1Text: 'This agreement defines the terms under which GGF Banking S.A. (hereinafter "the Bank") grants a personal loan to the client (hereinafter "the Borrower").',
                art2Title: 'Repayment Terms',
                art2Text: 'Repayment is made by automatic monthly direct debit on the anniversary date of the fund release. Any delay will incur late payment penalties at the current legal rate.',
                art3Title: 'Guarantees and Securities',
                art3Text: 'This loan is not secured by any collateral. The Bank reserves the right to require borrower insurance.',
                art4Title: 'Termination Conditions',
                art4Text: 'The Borrower has a 14-day withdrawal period from the date of signing. Early repayment is permitted, with possible application of an early repayment fee.',
            },
            assurance: {
                docTitle: 'CREDIT INSURANCE AGREEMENT',
                docSubtitle: 'Borrower death and disability insurance',
                art1Title: 'Purpose and Coverage',
                art1Text: 'This insurance covers the repayment of the loan in the event of the Borrower\'s death, total incapacity to work, or permanent disability.',
                art2Title: 'Exclusions from Coverage',
                art2Text: 'Exclusions include: intentional acts, losses resulting from high-risk sports activities, undeclared pre-existing conditions.',
                art3Title: 'Obligations of the Insured',
                art3Text: 'The insured agrees to declare any change in circumstances (health, professional activity) within 30 days.',
                art4Title: 'Termination',
                art4Text: 'Insurance ends upon full repayment of the loan. 30-day withdrawal right after signing.',
            },
            preaccord: {
                docTitle: 'LOAN PRE-AGREEMENT',
                docSubtitle: 'Preliminary commitment document',
                art1Title: 'Purpose of the Pre-Agreement',
                art1Text: 'This document constitutes a preliminary loan offer, subject to final acceptance by the Bank following verification of supporting documents.',
                art2Title: 'Suspensive Conditions',
                art2Text: 'This pre-agreement is subject to the following suspensive conditions: submission and validation of all required supporting documents; no adverse change in the applicant\'s financial situation.',
                art3Title: 'Validity Period',
                art3Text: 'This pre-agreement is valid for 30 days from the date of issue. After this period, a new application must be submitted.',
                art4Title: 'Non-Commitment',
                art4Text: 'This document does not constitute a definitive loan agreement and does not bind the Bank until the final contract is signed.',
            },
        },
        'es': {
            pret: {
                docTitle: 'CONTRATO DE PRÉSTAMO PERSONAL',
                docSubtitle: 'Contrato de crédito al consumo',
                art1Title: 'Objeto del Contrato',
                art1Text: 'Este contrato tiene por objeto definir las condiciones en las que GGF Banking S.A. (en adelante "el Banco") concede un crédito personal al cliente (en adelante "el Prestatario").',
                art2Title: 'Condiciones de Reembolso',
                art2Text: 'El reembolso se efectúa mediante domiciliación bancaria mensual en la fecha aniversario del desembolso. Cualquier retraso genera penalidades al tipo legal vigente.',
                art3Title: 'Garantías y Avales',
                art3Text: 'Este crédito no está respaldado por ninguna garantía real. El Banco se reserva el derecho de exigir un seguro de vida del prestatario.',
                art4Title: 'Condiciones de Rescisión',
                art4Text: 'El Prestatario dispone de un plazo de desistimiento de 14 días a partir de la firma. Se admite el reembolso anticipado, con posible aplicación de una comisión.',
            },
            assurance: {
                docTitle: 'CONTRATO DE SEGURO DE CRÉDITO',
                docSubtitle: 'Seguro de vida e invalidez del prestatario',
                art1Title: 'Objeto y Garantías',
                art1Text: 'Este seguro garantiza el reembolso del crédito en caso de fallecimiento, incapacidad total de trabajo o invalidez permanente del Prestatario.',
                art2Title: 'Exclusiones de Cobertura',
                art2Text: 'Se excluyen: actos intencionados, siniestros derivados de deportes de riesgo, enfermedades preexistentes no declaradas.',
                art3Title: 'Obligaciones del Asegurado',
                art3Text: 'El asegurado se compromete a declarar cualquier cambio de situación (salud, actividad profesional) en un plazo de 30 días.',
                art4Title: 'Rescisión',
                art4Text: 'El seguro finaliza con el reembolso total del crédito. Derecho de renuncia de 30 días tras la firma.',
            },
            preaccord: {
                docTitle: 'PRE-ACUERDO DE PRÉSTAMO',
                docSubtitle: 'Documento de compromiso preliminar',
                art1Title: 'Objeto del Pre-Acuerdo',
                art1Text: 'Este documento constituye una oferta preliminar de crédito, sujeta a aceptación definitiva por parte del Banco tras la verificación de la documentación.',
                art2Title: 'Condiciones Suspensivas',
                art2Text: 'Este pre-acuerdo está sujeto a las siguientes condiciones suspensivas: entrega y validación de todos los documentos requeridos; ausencia de cambios adversos en la situación financiera del solicitante.',
                art3Title: 'Validez',
                art3Text: 'Este pre-acuerdo es válido por 30 días desde la fecha de emisión. Transcurrido ese plazo, deberá presentarse una nueva solicitud.',
                art4Title: 'No Vinculación',
                art4Text: 'Este documento no constituye un acuerdo definitivo de crédito y no vincula al Banco hasta la firma del contrato final.',
            },
        },
        'pt': {
            pret: { docTitle: 'CONTRATO DE EMPRÉSTIMO PESSOAL', docSubtitle: 'Contrato de crédito ao consumo', art1Title: 'Objeto do Contrato', art1Text: 'Este contrato define as condições em que a GGF Banking S.A. ("o Banco") concede um empréstimo pessoal ao cliente ("o Mutuário").', art2Title: 'Condições de Reembolso', art2Text: 'O reembolso é efectuado por débito directo mensal na data aniversário do desembolso. Qualquer atraso implica juros de mora à taxa legal vigente.', art3Title: 'Garantias', art3Text: 'Este empréstimo não está garantido por qualquer colateral. O Banco reserva-se o direito de exigir um seguro de vida do mutuário.', art4Title: 'Rescisão', art4Text: 'O Mutuário dispõe de um prazo de retractação de 14 dias após a assinatura. É admitido o reembolso antecipado com eventual comissão.' },
            assurance: { docTitle: 'CONTRATO DE SEGURO DE CRÉDITO', docSubtitle: 'Seguro de vida e invalidez do mutuário', art1Title: 'Objeto e Cobertura', art1Text: 'Este seguro garante o reembolso do empréstimo em caso de morte, incapacidade total ou invalidez permanente do Mutuário.', art2Title: 'Exclusões', art2Text: 'Estão excluídos: actos intencionais, sinistros resultantes de desportos de risco, doenças preexistentes não declaradas.', art3Title: 'Obrigações do Segurado', art3Text: 'O segurado compromete-se a declarar qualquer alteração de situação (saúde, actividade profissional) no prazo de 30 dias.', art4Title: 'Rescisão', art4Text: 'O seguro termina com o reembolso total do empréstimo. Direito de renúncia de 30 dias após a assinatura.' },
            preaccord: { docTitle: 'PRÉ-ACORDO DE EMPRÉSTIMO', docSubtitle: 'Documento de compromisso preliminar', art1Title: 'Objeto do Pré-Acordo', art1Text: 'Este documento constitui uma oferta preliminar de crédito, sujeita à aceitação definitiva pelo Banco após verificação dos documentos comprovativos.', art2Title: 'Condições Suspensivas', art2Text: 'Este pré-acordo está sujeito à entrega e validação de todos os documentos exigidos e à ausência de alterações desfavoráveis na situação financeira do requerente.', art3Title: 'Validade', art3Text: 'Este pré-acordo é válido por 30 dias a contar da data de emissão.', art4Title: 'Não Vinculação', art4Text: 'Este documento não constitui um acordo definitivo de crédito.' },
        },
        'de': {
            pret: { docTitle: 'DARLEHENSVERTRAG', docSubtitle: 'Verbraucherkreditvertrag', art1Title: 'Vertragsgegenstand', art1Text: 'Dieser Vertrag regelt die Bedingungen, unter denen GGF Banking S.A. ("die Bank") dem Kunden ("der Kreditnehmer") einen Privatkredit gewährt.', art2Title: 'Rückzahlungsmodalitäten', art2Text: 'Die Rückzahlung erfolgt monatlich per Lastschrift am Jahrestag der Auszahlung. Verzögerungen führen zu Verzugszinsen zum gesetzlichen Zinssatz.', art3Title: 'Sicherheiten', art3Text: 'Dieser Kredit ist nicht durch dingliche Sicherheiten besichert. Die Bank behält sich vor, eine Restschuldversicherung zu verlangen.', art4Title: 'Kündigungsbedingungen', art4Text: 'Der Kreditnehmer hat ein 14-tägiges Widerrufsrecht ab Unterzeichnung. Vorzeitige Rückzahlung ist möglich, ggf. gegen Vorfälligkeitsentschädigung.' },
            assurance: { docTitle: 'KREDITVERSICHERUNGSVERTRAG', docSubtitle: 'Restschuldversicherung des Kreditnehmers', art1Title: 'Versicherungsgegenstand und Leistungen', art1Text: 'Diese Versicherung sichert die Kreditrückzahlung im Todesfall, bei vollständiger Arbeitsunfähigkeit oder dauerhafter Invalidität des Kreditnehmers ab.', art2Title: 'Ausschlüsse', art2Text: 'Ausgeschlossen sind: vorsätzliche Handlungen, Schäden aus Risikosportarten, nicht gemeldete Vorerkrankungen.', art3Title: 'Pflichten des Versicherungsnehmers', art3Text: 'Der Versicherungsnehmer verpflichtet sich, jede Änderung seiner Situation innerhalb von 30 Tagen zu melden.', art4Title: 'Kündigung', art4Text: 'Die Versicherung endet mit vollständiger Rückzahlung des Kredits. 30-tägiges Widerrufsrecht nach Unterzeichnung.' },
            preaccord: { docTitle: 'VORVERTRAG', docSubtitle: 'Vorläufiges Verpflichtungsdokument', art1Title: 'Gegenstand des Vorvertrags', art1Text: 'Dieses Dokument stellt ein vorläufiges Kreditangebot dar, das nach Prüfung der Unterlagen durch die Bank endgültig akzeptiert wird.', art2Title: 'Aufschiebende Bedingungen', art2Text: 'Dieser Vorvertrag steht unter den Bedingungen: Vorlage und Prüfung aller geforderten Dokumente; keine nachteilige Änderung der finanziellen Lage des Antragstellers.', art3Title: 'Gültigkeitsdauer', art3Text: 'Dieser Vorvertrag gilt 30 Tage ab Ausstellungsdatum.', art4Title: 'Unverbindlichkeit', art4Text: 'Dieses Dokument stellt keine endgültige Kreditvereinbarung dar.' },
        },
        'it': {
            pret: { docTitle: 'CONTRATTO DI PRESTITO PERSONALE', docSubtitle: 'Contratto di credito al consumo', art1Title: 'Oggetto del Contratto', art1Text: 'Il presente contratto definisce le condizioni alle quali GGF Banking S.A. ("la Banca") concede un prestito personale al cliente ("il Mutuatario").', art2Title: 'Modalità di Rimborso', art2Text: 'Il rimborso avviene tramite addebito mensile automatico alla data anniversario dell\'erogazione. Eventuali ritardi comportano penali al tasso legale vigente.', art3Title: 'Garanzie', art3Text: 'Il presente prestito non è assistito da garanzie reali. La Banca si riserva di richiedere un\'assicurazione sul credito.', art4Title: 'Condizioni di Risoluzione', art4Text: 'Il Mutuatario dispone di 14 giorni di recesso dalla firma. Il rimborso anticipato è consentito, con eventuale commissione.' },
            assurance: { docTitle: 'CONTRATTO DI ASSICURAZIONE CREDITO', docSubtitle: 'Assicurazione vita e invalidità del mutuatario', art1Title: 'Oggetto e Garanzie', art1Text: 'La presente assicurazione garantisce il rimborso del credito in caso di morte, incapacità totale al lavoro o invalidità permanente del Mutuatario.', art2Title: 'Esclusioni', art2Text: 'Sono esclusi: atti intenzionali, sinistri derivanti da sport ad alto rischio, malattie preesistenti non dichiarate.', art3Title: 'Obblighi dell\'Assicurato', art3Text: 'L\'assicurato si impegna a dichiarare qualsiasi cambiamento di situazione entro 30 giorni.', art4Title: 'Risoluzione', art4Text: 'L\'assicurazione termina con il rimborso totale del credito. Diritto di recesso entro 30 giorni dalla firma.' },
            preaccord: { docTitle: 'PRE-ACCORDO DI PRESTITO', docSubtitle: 'Documento di impegno preliminare', art1Title: 'Oggetto del Pre-Accordo', art1Text: 'Questo documento costituisce un\'offerta preliminare di credito soggetta ad accettazione definitiva da parte della Banca.', art2Title: 'Condizioni Sospensive', art2Text: 'Il pre-accordo è soggetto alla presentazione di tutti i documenti richiesti e all\'assenza di variazioni sfavorevoli della situazione finanziaria.', art3Title: 'Validità', art3Text: 'Il pre-accordo è valido 30 giorni dalla data di emissione.', art4Title: 'Non Impegno', art4Text: 'Il presente documento non costituisce un accordo definitivo di credito.' },
        },
    };

    // Copier les textes FR pour les langues sans type-texte spécifique
    ['nl','pl','ro','sv','da','fi','no','cs','hu','el','ar','ru','uk','bg','hr','sk','sl','lt','lv','et','tr'].forEach(l => {
        if (!CONTRACT_TYPE_TEXTS[l]) {
            CONTRACT_TYPE_TEXTS[l] = CONTRACT_TYPE_TEXTS['fr'];
        }
    });

    // ── Auto-initialisation au chargement ─────────────────────
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => window.GGFTranslate.init());
    } else {
        window.GGFTranslate.init();
    }

})();
