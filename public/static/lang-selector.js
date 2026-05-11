// =====================================================
// GGF Language Selector Overlay
// Shows on first visit to let user choose their language
// Pre-selects browser language automatically
// =====================================================

function showLanguageSelector(onComplete, force) {
  // If already selected by user (explicit choice), skip — unless forced
  if (!force && ggfGetLang()) {
    if (onComplete) onComplete();
    return;
  }

  // Detect browser language
  const browserLang = ggfDetectBrowserLang();

  const overlay = document.createElement('div');
  overlay.id = 'lang-selector-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:linear-gradient(135deg,#0A2F5C 0%,#1a4a8a 50%,#0A2F5C 100%);display:flex;align-items:center;justify-content:center;padding:1rem;animation:langFadeIn .5s ease';

  const style = document.createElement('style');
  style.textContent = `
    @keyframes langFadeIn{from{opacity:0}to{opacity:1}}
    @keyframes langFadeOut{from{opacity:1}to{opacity:0}}
    @keyframes langPulse{0%,100%{box-shadow:0 0 0 0 rgba(212,160,23,.4)}50%{box-shadow:0 0 0 8px rgba(212,160,23,0)}}
    .lang-card{
      cursor:pointer;
      transition:all .3s cubic-bezier(.4,0,.2,1);
      border:2px solid rgba(255,255,255,.15);
      padding:16px 8px;
      border-radius:16px;
      display:flex;
      flex-direction:column;
      align-items:center;
      justify-content:center;
      gap:8px;
      background:rgba(255,255,255,.08);
      backdrop-filter:blur(10px);
      position:relative;
      overflow:hidden;
    }
    .lang-card::before{
      content:'';
      position:absolute;
      inset:0;
      background:linear-gradient(135deg,rgba(212,160,23,.1),rgba(250,204,21,.1));
      opacity:0;
      transition:opacity .3s;
    }
    .lang-card:hover::before{opacity:1}
    .lang-card:hover{
      background:rgba(255,255,255,.12);
      border-color:rgba(212,160,23,.5);
      transform:translateY(-4px) scale(1.05);
      box-shadow:0 8px 24px rgba(10,47,92,.4);
    }
    .lang-card.selected{
      background:linear-gradient(135deg,rgba(212,160,23,.2),rgba(250,204,21,.15));
      border-color:#D4A017;
      animation:langPulse 2s infinite;
      box-shadow:0 8px 32px rgba(212,160,23,.3);
    }
    .lang-card.selected::after{
      content:'✓';
      position:absolute;
      top:4px;
      right:4px;
      background:#D4A017;
      color:#0A2F5C;
      width:20px;
      height:20px;
      border-radius:50%;
      display:flex;
      align-items:center;
      justify-content:center;
      font-size:12px;
      font-weight:900;
    }
    .lang-flag{font-size:2.5rem;filter:drop-shadow(0 4px 8px rgba(0,0,0,.2));transition:transform .3s}
    .lang-card:hover .lang-flag{transform:scale(1.15)}
    .lang-name{color:white;font-weight:600;font-size:.85rem;text-align:center;line-height:1.2}
    .lang-continue{
      background:linear-gradient(135deg,#D4A017,#FACC15,#D4A017);
      color:#0A2F5C;
      font-weight:700;
      padding:16px 48px;
      border-radius:16px;
      font-size:18px;
      border:none;
      cursor:pointer;
      transition:all .3s cubic-bezier(.4,0,.2,1);
      opacity:.5;
      pointer-events:none;
      box-shadow:0 4px 20px rgba(212,160,23,.3);
      position:relative;
      overflow:hidden;
    }
    .lang-continue::before{
      content:'';
      position:absolute;
      inset:0;
      background:linear-gradient(135deg,transparent,rgba(255,255,255,.3),transparent);
      transform:translateX(-100%);
      transition:transform .6s;
    }
    .lang-continue.active{opacity:1;pointer-events:auto}
    .lang-continue.active:hover{
      transform:scale(1.05);
      box-shadow:0 12px 40px rgba(212,160,23,.6);
    }
    .lang-continue.active:hover::before{transform:translateX(100%)}
    .lang-browser-hint{
      color:#93c5fd;
      font-size:.8rem;
      text-align:center;
      margin-bottom:1rem;
      opacity:.8;
    }
    @media (max-width:768px){
      .lang-card{padding:12px 6px}
      .lang-flag{font-size:2rem}
      .lang-name{font-size:.75rem}
      .lang-continue{padding:14px 36px;font-size:16px}
    }
  `;
  document.head.appendChild(style);

  // Langue active : si déjà choisie (localStorage), on la pré-sélectionne
  // sinon on détecte la langue du navigateur
  const currentLang  = (typeof ggfGetLang === 'function' ? ggfGetLang() : null) || browserLang;
  let selectedLang = currentLang;

  const continueTexts = { fr:'Continuer', en:'Continue', es:'Continuar', pt:'Continuar', de:'Weiter', it:'Continua', nl:'Doorgaan', pl:'Kontynuuj', ro:'Continuati', el:'Synecheia', sv:'Fortsatt', da:'Fortsaet', no:'Fortsett', fi:'Jatka', hu:'Tovabb', cs:'Pokracovat', bg:'Produlzhavane', hr:'Nastavi' };
  const hintTexts = { fr:'Langue détectée automatiquement', en:'Language auto-detected', es:'Idioma detectado automáticamente', pt:'Idioma detectado automaticamente', de:'Sprache automatisch erkannt', it:'Lingua rilevata automaticamente', nl:'Taal automatisch gedetecteerd', pl:'Język wykryty automatycznie', ro:'Limbă detectată automat', el:'Γλώσσα ανιχνεύτηκε αυτόματα', sv:'Språk identifierades automatiskt', da:'Sprog registreret automatisk', no:'Språk oppdaget automatisk', fi:'Kieli havaittu automaattisesti', hu:'Nyelv automatikusan érzékelve', cs:'Jazyk automaticky detekován', bg:'Езикът е открит автоматично', hr:'Jezik automatski otkriven' };

  overlay.innerHTML = `
    <div style="max-width:600px;width:100%;max-height:90vh;overflow-y:auto">
      <div style="text-align:center;margin-bottom:2rem">
        <div style="width:60px;height:60px;border-radius:16px;background:linear-gradient(135deg,#D4A017,#FACC15,#D4A017);display:inline-flex;align-items:center;justify-content:center;margin-bottom:16px">
          <span style="color:#0A2F5C;font-weight:900;font-size:28px">G</span>
        </div>
        <h1 style="color:white;font-size:2rem;font-weight:800;margin:0 0 8px 0;letter-spacing:-0.5px">Global Group Finance</h1>
        <p style="color:#93c5fd;font-size:1rem;margin:0;font-weight:500">🌍 Choisissez votre langue / Choose your language</p>
      </div>
      <p class="lang-browser-hint" id="lang-hint">✨ ${hintTexts[currentLang] || hintTexts['en']}</p>
      <div id="lang-grid" style="display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-bottom:2.5rem;padding:0 1rem">
        ${GGF_LANG_LIST.map(l => `
          <div class="lang-card${l.code === currentLang ? ' selected' : ''}" data-lang="${l.code}" onclick="selectLangCard('${l.code}')" style="flex:0 0 auto;width:90px">
            <span class="lang-flag">${l.flag}</span>
            <span class="lang-name">${l.name}</span>
          </div>
        `).join('')}
      </div>
      <div style="text-align:center">
        <button class="lang-continue active" id="lang-continue-btn" onclick="confirmLanguage()">
          <span id="lang-continue-text">${continueTexts[currentLang] || 'Continue'}</span>
          <i class="fas fa-arrow-right" style="margin-left:10px"></i>
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  window.selectLangCard = function(code) {
    selectedLang = code;
    document.querySelectorAll('.lang-card').forEach(c => c.classList.remove('selected'));
    const card = document.querySelector(`.lang-card[data-lang="${code}"]`);
    if (card) card.classList.add('selected');
    const btn = document.getElementById('lang-continue-btn');
    btn.classList.add('active');
    document.getElementById('lang-continue-text').textContent = continueTexts[code] || 'Continue';
    const hint = document.getElementById('lang-hint');
    if (hint) hint.textContent = '✨ ' + (hintTexts[code] || hintTexts['en']);
  };

  window.confirmLanguage = function() {
    if (!selectedLang) return;
    // Synchroniser les deux systèmes de langue
    ggfSetLang(selectedLang); // écrit dans ggf_lang ET ggf_client_lang
    overlay.style.animation = 'langFadeOut .4s ease forwards';
    setTimeout(() => {
      overlay.remove();
      if (onComplete) onComplete();
    }, 400);
  };
}
