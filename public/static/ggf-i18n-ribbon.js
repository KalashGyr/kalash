(function () {
  'use strict'

  var ORIG_ggfSetLang = (typeof window.ggfSetLang === 'function') ? window.ggfSetLang : null

  var LS_KEY    = 'ggf_client_lang'
  var LS_FB     = 'ggf_lang'
  var LS_SET    = 'ggf_client_lang_set'

  var LANGS = [
    { code:'fr', name:'Français',   flag:'🇫🇷' },
    { code:'en', name:'English',    flag:'🇬🇧' },
    { code:'es', name:'Español',    flag:'🇪🇸' },
    { code:'pt', name:'Português',  flag:'🇵🇹' },
    { code:'de', name:'Deutsch',    flag:'🇩🇪' },
    { code:'it', name:'Italiano',   flag:'🇮🇹' },
    { code:'nl', name:'Nederlands', flag:'🇳🇱' },
    { code:'pl', name:'Polski',     flag:'🇵🇱' },
    { code:'ro', name:'Română',     flag:'🇷🇴' },
    { code:'sv', name:'Svenska',    flag:'🇸🇪' },
    { code:'da', name:'Dansk',      flag:'🇩🇰' },
    { code:'fi', name:'Suomi',      flag:'🇫🇮' },
    { code:'no', name:'Norsk',      flag:'🇳🇴' },
    { code:'cs', name:'Čeština',    flag:'🇨🇿' },
    { code:'hu', name:'Magyar',     flag:'🇭🇺' },
    { code:'el', name:'Ελληνικά',   flag:'🇬🇷' },
    { code:'tr', name:'Türkçe',     flag:'🇹🇷' },
    { code:'ru', name:'Русский',    flag:'🇷🇺' },
    { code:'uk', name:'Українська', flag:'🇺🇦' },
    { code:'bg', name:'Български',  flag:'🇧🇬' },
    { code:'hr', name:'Hrvatski',   flag:'🇭🇷' },
    { code:'sk', name:'Slovenčina', flag:'🇸🇰' },
    { code:'sl', name:'Slovenščina',flag:'🇸🇮' },
    { code:'lt', name:'Lietuvių',   flag:'🇱🇹' },
    { code:'lv', name:'Latviešu',   flag:'🇱🇻' },
    { code:'et', name:'Eesti',      flag:'🇪🇪' },
    { code:'is', name:'Íslenska',   flag:'🇮🇸' },
    { code:'sr', name:'Srpski',     flag:'🇷🇸' },
    { code:'mk', name:'Македонски', flag:'🇲🇰' },
    { code:'sq', name:'Shqip',      flag:'🇦🇱' },
    { code:'ht', name:'Kreyòl',     flag:'🇭🇹' },
  ]

  var LANG_MAP = {}
  LANGS.forEach(function (l) { LANG_MAP[l.code] = l })

  function getCurrentLang() {
    return localStorage.getItem(LS_KEY)
        || localStorage.getItem(LS_FB)
        || (function () {
             var nav = (navigator.language || navigator.userLanguage || 'fr').toLowerCase().split('-')[0]
             return nav
           })()
  }

  function setLang(lang) {
    if (!LANG_MAP[lang]) return

    if (ORIG_ggfSetLang) {
      ORIG_ggfSetLang(lang)
    } else {
      localStorage.setItem(LS_KEY, lang)
      localStorage.setItem(LS_FB,  lang)
      localStorage.setItem(LS_SET, 'true')
      if (window.GGFTranslate && typeof window.GGFTranslate.setLanguage === 'function') {
        window.GGFTranslate.setLanguage(lang)
      }
      if (typeof applyLandingTranslations === 'function') applyLandingTranslations()
      if (typeof applyI18nToDOM === 'function') applyI18nToDOM()
      window.dispatchEvent(new CustomEvent('langChanged', { detail: { lang: lang } }))
      var token = localStorage.getItem('ggf_token') || localStorage.getItem('token')
      if (token) {
        fetch('/api/user/language', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
          body: JSON.stringify({ lang: lang })
        }).catch(function () {})
      }
    }

    updateRibbon(lang)
  }

  function updateRibbon(lang) {
    var ribbon = document.getElementById('ggf-lang-ribbon')
    if (!ribbon) return
    var cur = ribbon.querySelector('.ggf-lang-current')
    if (cur) {
      var l = LANG_MAP[lang] || LANGS[0]
      cur.innerHTML = l.flag + ' ' + l.name
    }
    ribbon.querySelectorAll('.ggf-lang-opt').forEach(function (el) {
      el.classList.toggle('active', el.dataset.lang === lang)
    })
  }

  function injectRibbon() {
    if (document.getElementById('ggf-lang-ribbon')) return

    var curLang = getCurrentLang()
    if (!LANG_MAP[curLang]) curLang = 'fr'

    var getT = function (l) { return LANG_MAP[l] || LANGS[0] }

    var short = ['en','es','de','it','pt']

    var html = '<div id="ggf-lang-ribbon" class="ggf-lang-ribbon"><div class="inner">'
    html += '<span class="ggf-lang-current current-lang" onclick="var o=document.getElementById(\'ggf-lang-options\');if(o)o.style.display=o.style.display===\'flex\'?\'none\':\'flex\'">'
    html += getT(curLang).flag + ' ' + getT(curLang).name
    html += ' <i class="fas fa-chevron-down" style="font-size:9px;margin-left:2px"></i>'
    html += '</span>'
    html += '<span class="lang-divider">|</span>'
    html += '<span id="ggf-lang-options" style="display:flex;align-items:center;gap:2px;flex-wrap:wrap">'

    short.forEach(function (c) {
      if (c === curLang) return
      var l = LANG_MAP[c]
      if (!l) return
      html += '<a href="#" class="lang-option ggf-lang-opt" data-lang="' + c + '" onclick="window.ggfSetLang(\'' + c + '\');return false">'
      html += l.flag + ' ' + l.name
      html += '</a>'
    })

    html += '<a href="#" class="lang-option" id="ggf-lang-more" onclick="window.ggfShowAllLangs && window.ggfShowAllLangs();return false" style="color:var(--ggf-gold-light);font-weight:600">'
    html += '🌐 ' + (curLang === 'fr' ? 'Toutes les langues' : 'All languages')
    html += '</a>'
    html += '</span></div></div>'

    var container = document.createElement('div')
    container.innerHTML = html
    var firstChild = container.firstElementChild

    var body = document.body
    if (body.firstChild) {
      body.insertBefore(firstChild, body.firstChild)
    } else {
      body.appendChild(firstChild)
    }

    updateRibbon(curLang)
  }

  window.ggfSetLang = setLang

  window.ggfToggleLangDropdown = function () {
    var opts = document.getElementById('ggf-lang-options')
    if (!opts) return
    opts.style.display = opts.style.display === 'flex' ? 'none' : 'flex'
  }

  window.ggfShowAllLangs = function () {
    if (typeof showLanguageSelector === 'function') {
      showLanguageSelector(function () {
        if (typeof applyLandingTranslations === 'function') applyLandingTranslations()
        if (typeof applyI18nToDOM === 'function') applyI18nToDOM()
        updateRibbon(getCurrentLang())
      })
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectRibbon)
  } else {
    injectRibbon()
  }

  window.addEventListener('langChanged', function (e) {
    var l = e.detail && e.detail.lang
    if (l) updateRibbon(l)
  })

  window.addEventListener('storage', function (e) {
    if (e.key === LS_KEY || e.key === LS_FB) {
      updateRibbon(getCurrentLang())
    }
  })
})()
