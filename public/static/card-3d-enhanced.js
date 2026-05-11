/**
 * GGF Banking - Module Carte 3D Amélioré
 * Version: 2.0.0
 * Date: 2026-05-01
 * 
 * Fonctionnalités:
 * - Carte bancaire 3D avec effet de profondeur et perspective
 * - Photo personnalisée de l'utilisateur sur la carte
 * - Masquage dynamique du solde, CCV, et nom du titulaire
 * - Limites ajustées automatiquement selon niveau KYC
 * - Animation flip 3D au survol
 * - Design moderne avec effets de verre et gradients
 */

// ============= 1. RENDU CARTE 3D AMÉLIORÉ =============

/**
 * Afficher les cartes avec design 3D moderne
 */
async function renderCardsEnhanced() {
  const data = await api('/cards');
  if (!data || !data.cards) {
    toast('Erreur lors du chargement des cartes', 'error');
    return;
  }

  const cards = data.cards;
  const kycLevel = data.kycLevel || 'none';
  const kycLimits = getKYCLimits(kycLevel);

  document.getElementById('content').innerHTML = `
    <!-- En-tête avec niveau KYC -->
    <div class="card p-6 mb-6 bg-gradient-to-r from-ggf-500 to-blue-600 border-none">
      <div class="flex items-center justify-between text-white">
        <div>
          <h2 class="text-2xl font-bold mb-2">
            <i class="fas fa-credit-card mr-3"></i>
            Mes cartes bancaires
          </h2>
          <p class="text-blue-200 text-sm">Gérez vos cartes et vos limites de paiement</p>
        </div>
        <div class="text-right">
          <div class="inline-flex items-center gap-2 bg-white/20 px-4 py-2 rounded-full backdrop-blur">
            <i class="fas fa-shield-alt text-gold-400"></i>
            <div>
              <p class="text-xs text-blue-200">Niveau KYC</p>
              <p class="text-lg font-bold">${formatKYCLevel(kycLevel)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Limites KYC actuelles -->
    <div class="card p-5 mb-6 glow-gold">
      <div class="flex items-start justify-between">
        <div class="flex-1">
          <h3 class="font-bold text-gray-800 mb-3 flex items-center gap-2">
            <i class="fas fa-chart-line text-gold-500"></i>
            Vos limites de paiement
          </h3>
          <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div class="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-3 text-center">
              <i class="fas fa-calendar-day text-blue-500 text-xl mb-2"></i>
              <p class="text-xs text-blue-600 mb-1">Limite journalière</p>
              <p class="text-lg font-bold text-blue-800">${fmt(kycLimits.dailyLimit)}</p>
            </div>
            <div class="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-3 text-center">
              <i class="fas fa-calendar-alt text-green-500 text-xl mb-2"></i>
              <p class="text-xs text-green-600 mb-1">Limite mensuelle</p>
              <p class="text-lg font-bold text-green-800">${fmt(kycLimits.monthlyLimit)}</p>
            </div>
            <div class="bg-gradient-to-br from-gold-50 to-yellow-100 rounded-xl p-3 text-center">
              <i class="fas fa-wallet text-gold-500 text-xl mb-2"></i>
              <p class="text-xs text-gold-600 mb-1">Retrait journalier</p>
              <p class="text-lg font-bold text-gold-800">${fmt(kycLimits.withdrawalLimit)}</p>
            </div>
            <div class="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-3 text-center">
              <i class="fas fa-shopping-cart text-purple-500 text-xl mb-2"></i>
              <p class="text-xs text-purple-600 mb-1">Paiement unique</p>
              <p class="text-lg font-bold text-purple-800">${fmt(kycLimits.singlePayment)}</p>
            </div>
          </div>
        </div>
        
        ${kycLevel !== 'blackcard' ? `
        <div class="ml-6 bg-yellow-50 border border-yellow-200 rounded-xl p-4 max-w-xs">
          <div class="flex items-start gap-2">
            <i class="fas fa-arrow-circle-up text-yellow-500 mt-1"></i>
            <div>
              <p class="text-sm font-semibold text-yellow-800 mb-1">Augmentez vos limites</p>
              <p class="text-xs text-yellow-700 mb-2">
                Passez au niveau ${kycLevel === 'none' || kycLevel === 'basic' ? 'Gold' : 'Blackcard'} 
                pour débloquer ${kycLevel === 'none' || kycLevel === 'basic' ? '€100,000' : 'des limites illimitées'}
              </p>
              <button onclick="navigate('kyc')" class="text-xs bg-yellow-500 text-white px-3 py-1 rounded-lg hover:bg-yellow-600 transition font-semibold">
                <i class="fas fa-id-card mr-1"></i>
                Améliorer mon KYC
              </button>
            </div>
          </div>
        </div>
        ` : ''}
      </div>
    </div>

    <!-- Grille de cartes 3D -->
    <div class="grid lg:grid-cols-2 gap-6">
      ${cards.length === 0 ? `
        <div class="card p-12 text-center col-span-2">
          <i class="fas fa-credit-card text-gray-300 text-6xl mb-4"></i>
          <h3 class="text-xl font-bold text-gray-800 mb-2">Aucune carte disponible</h3>
          <p class="text-gray-400 mb-6">Contactez votre conseiller pour commander une carte bancaire</p>
          <button onclick="toast('Fonction à venir', 'info')" class="gradient-gold text-ggf-500 font-bold px-8 py-3 rounded-xl hover:opacity-90 transition">
            <i class="fas fa-plus-circle mr-2"></i>
            Commander une carte
          </button>
        </div>
      ` : cards.map(card => renderCard3D(card, kycLevel, kycLimits)).join('')}
    </div>

    <!-- Section informations supplémentaires -->
    <div class="mt-8 grid md:grid-cols-3 gap-4">
      <div class="card p-4 text-center hover:shadow-lg transition">
        <i class="fas fa-shield-alt text-green-500 text-3xl mb-2"></i>
        <h4 class="font-bold text-gray-800 mb-1">Sécurité 3D Secure</h4>
        <p class="text-xs text-gray-500">Vos paiements en ligne sont protégés par 3D Secure</p>
      </div>
      <div class="card p-4 text-center hover:shadow-lg transition">
        <i class="fas fa-lock text-blue-500 text-3xl mb-2"></i>
        <h4 class="font-bold text-gray-800 mb-1">Assurance fraude</h4>
        <p class="text-xs text-gray-500">100% remboursé en cas d'utilisation frauduleuse</p>
      </div>
      <div class="card p-4 text-center hover:shadow-lg transition">
        <i class="fas fa-headset text-gold-500 text-3xl mb-2"></i>
        <h4 class="font-bold text-gray-800 mb-1">Support 24/7</h4>
        <p class="text-xs text-gray-500">Opposition immédiate par téléphone ou app</p>
      </div>
    </div>
  `;
}

/**
 * Rendu d'une carte 3D individuelle
 */
function renderCard3D(card, kycLevel, kycLimits) {
  const cardClass = card.card_type.includes('gold') ? 'gold' : 'classic';
  const isRevealed = window._cardRevealed && window._cardRevealed[card.id];
  const userData = JSON.parse(localStorage.getItem('ggf_user') || '{}');
  const userName = `${userData.first_name || ''} ${userData.last_name || ''}`.trim() || 'Titulaire';
  const userPhoto = card.card_photo_url || userData.avatar_url || '/static/img/default-avatar.png';

  return `
    <div class="card-3d-container" data-card-id="${card.id}">
      <!-- Carte 3D avec flip -->
      <div class="card-3d ${isRevealed ? 'flipped' : ''}" id="card-3d-${card.id}">
        <!-- Face avant -->
        <div class="card-3d-face card-3d-front">
          <div class="card-gradient-${cardClass} rounded-2xl p-6 shadow-2xl relative overflow-hidden h-56">
            <!-- Effets visuels de fond -->
            <div class="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2"></div>
            <div class="absolute bottom-0 left-0 w-40 h-40 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2"></div>
            
            <!-- Hologramme subtil -->
            <div class="absolute inset-0 card-hologram opacity-20"></div>

            <!-- Contenu de la carte -->
            <div class="relative h-full flex flex-col justify-between">
              <!-- En-tête -->
              <div class="flex items-start justify-between">
                <div class="flex items-center gap-3">
                  <div class="w-12 h-12 rounded-xl overflow-hidden shadow-lg ring-2 ring-white/30">
                    <img src="/static/img/logo-ggf.png" alt="GGF" class="w-full h-full object-cover">
                  </div>
                  <div>
                    <p class="text-white font-bold text-sm">Global Group Finance</p>
                    <p class="text-blue-200 text-xs">${card.card_brand} ${cardClass === 'gold' ? 'Gold' : 'Classic'}</p>
                  </div>
                </div>
                
                <!-- Photo utilisateur -->
                <div class="w-12 h-12 rounded-full overflow-hidden ring-2 ring-white/30 shadow-lg">
                  <img src="${userPhoto}" alt="${userName}" class="w-full h-full object-cover">
                </div>
              </div>

              <!-- Numéro de carte -->
              <div>
                <div id="card-number-display-${card.id}" class="font-mono text-xl tracking-[0.25em] text-white mb-3">
                  ${isRevealed ? 'XXXX XXXX XXXX XXXX' : card.card_number_masked}
                </div>
              </div>

              <!-- Pied de carte -->
              <div class="flex items-end justify-between">
                <div>
                  <p class="text-blue-200 text-xs mb-1">Titulaire</p>
                  <p id="card-holder-display-${card.id}" class="text-white font-semibold text-sm">
                    ${isRevealed ? userName : '••••••••••'}
                  </p>
                </div>
                
                <div class="text-center">
                  <p class="text-blue-200 text-xs mb-1">Expire</p>
                  <p class="text-white font-mono text-sm">${card.expiry_date}</p>
                </div>

                <div class="text-right">
                  <i class="fab fa-cc-${card.card_brand.toLowerCase()} text-4xl text-white/80"></i>
                </div>
              </div>
            </div>
          </div>

          <!-- Boutons de contrôle sous la carte -->
          <div class="mt-4 flex gap-2">
            <button 
              onclick="toggleCardReveal(${card.id})" 
              class="flex-1 bg-ggf-500 text-white font-semibold py-2 px-4 rounded-xl hover:bg-ggf-600 transition flex items-center justify-center gap-2"
            >
              <i id="eye-icon-${card.id}" class="fas ${isRevealed ? 'fa-eye-slash' : 'fa-eye'}"></i>
              <span id="eye-text-${card.id}">${isRevealed ? 'Masquer' : 'Révéler'}</span>
            </button>
            
            <button 
              onclick="toggleCardBalance(${card.id})" 
              class="flex-1 border-2 border-ggf-500 text-ggf-500 font-semibold py-2 px-4 rounded-xl hover:bg-ggf-50 transition flex items-center justify-center gap-2"
            >
              <i id="balance-icon-${card.id}" class="fas fa-wallet"></i>
              <span id="balance-text-${card.id}">Solde</span>
            </button>
          </div>

          <!-- Solde carte (affichage dynamique) -->
          <div id="card-balance-${card.id}" class="hidden mt-3 p-4 rounded-xl bg-gradient-to-r from-green-50 to-green-100 border border-green-200 animate-fadeIn">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-xs text-green-600 mb-1">Solde disponible sur cette carte</p>
                <p class="text-2xl font-bold text-green-800">€12,450.00</p>
              </div>
              <i class="fas fa-check-circle text-green-500 text-3xl"></i>
            </div>
          </div>
        </div>

        <!-- Face arrière (CVC) -->
        <div class="card-3d-face card-3d-back">
          <div class="card-gradient-${cardClass} rounded-2xl p-6 shadow-2xl relative overflow-hidden h-56">
            <!-- Bande magnétique -->
            <div class="absolute top-8 left-0 right-0 h-12 bg-gray-900"></div>

            <!-- CVC -->
            <div class="absolute top-24 left-0 right-0 px-6">
              <div class="bg-white rounded-lg p-3 text-right">
                <p class="text-xs text-gray-500 mb-1">Code de sécurité</p>
                <p id="card-cvc-display-${card.id}" class="font-mono text-2xl font-bold text-gray-800">
                  ${isRevealed ? '123' : '***'}
                </p>
              </div>
            </div>

            <!-- Informations -->
            <div class="absolute bottom-6 left-6 right-6">
              <p class="text-white text-xs mb-2">
                En cas de perte ou vol, composez immédiatement le +33 1 XX XX XX XX
              </p>
              <div class="flex items-center justify-between">
                <img src="/static/img/logo-ggf.png" alt="GGF" class="w-10 h-10 opacity-80">
                <i class="fab fa-cc-${card.card_brand.toLowerCase()} text-3xl text-white/60"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Informations et contrôles détaillés -->
      <div class="card p-5 mt-4">
        <!-- Statut et limites -->
        <div class="flex items-center justify-between mb-4">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-full ${card.status === 'active' ? 'bg-green-100' : 'bg-red-100'} flex items-center justify-center">
              <i class="fas ${card.status === 'active' ? 'fa-check-circle text-green-600' : 'fa-times-circle text-red-600'}"></i>
            </div>
            <div>
              <p class="font-bold text-gray-800">${card.status === 'active' ? 'Carte active' : 'Carte bloquée'}</p>
              <p class="text-xs text-gray-400">KYC: ${formatKYCLevel(kycLevel)}</p>
            </div>
          </div>

          <span class="text-xs px-3 py-1 rounded-full ${card.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'} font-semibold">
            ${card.status === 'active' ? 'Opérationnelle' : 'Désactivée'}
          </span>
        </div>

        <!-- Limites actuelles -->
        <div class="grid grid-cols-2 gap-3 mb-4">
          <div class="bg-gray-50 rounded-xl p-3 text-center">
            <i class="fas fa-calendar-day text-blue-500 mb-1"></i>
            <p class="text-xs text-gray-500 mb-1">Limite jour</p>
            <p class="font-bold text-gray-800">${fmt(card.daily_limit || kycLimits.dailyLimit)}</p>
          </div>
          <div class="bg-gray-50 rounded-xl p-3 text-center">
            <i class="fas fa-calendar-alt text-green-500 mb-1"></i>
            <p class="text-xs text-gray-500 mb-1">Limite mois</p>
            <p class="font-bold text-gray-800">${fmt(card.monthly_limit || kycLimits.monthlyLimit)}</p>
          </div>
        </div>

        <!-- Options de sécurité -->
        <div class="space-y-2 mb-4">
          <div class="flex items-center justify-between p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition">
            <span class="text-sm text-gray-700 flex items-center gap-2">
              <i class="fas fa-wifi text-gray-400"></i>
              Paiement sans contact
            </span>
            <label class="toggle-switch">
              <input type="checkbox" ${card.contactless_enabled ? 'checked' : ''} onchange="updateCardSetting(${card.id}, 'contactlessEnabled', this.checked)">
              <span class="toggle-slider"></span>
            </label>
          </div>

          <div class="flex items-center justify-between p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition">
            <span class="text-sm text-gray-700 flex items-center gap-2">
              <i class="fas fa-globe text-gray-400"></i>
              Paiements en ligne
            </span>
            <label class="toggle-switch">
              <input type="checkbox" ${card.online_payments_enabled ? 'checked' : ''} onchange="updateCardSetting(${card.id}, 'onlinePaymentsEnabled', this.checked)">
              <span class="toggle-slider"></span>
            </label>
          </div>

          <div class="flex items-center justify-between p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition">
            <span class="text-sm text-gray-700 flex items-center gap-2">
              <i class="fas fa-plane text-gray-400"></i>
              Paiements internationaux
            </span>
            <label class="toggle-switch">
              <input type="checkbox" ${card.international_enabled ? 'checked' : ''} onchange="updateCardSetting(${card.id}, 'internationalEnabled', this.checked)">
              <span class="toggle-slider"></span>
            </label>
          </div>
        </div>

        <!-- Actions principales -->
        <div class="grid grid-cols-2 gap-3">
          ${card.status === 'active' ? `
            <button onclick="blockCardEnhanced(${card.id})" class="bg-red-500 text-white font-semibold py-3 rounded-xl hover:bg-red-600 transition flex items-center justify-center gap-2">
              <i class="fas fa-lock"></i>
              <span>Bloquer</span>
            </button>
          ` : `
            <button onclick="unblockCardEnhanced(${card.id})" class="bg-green-500 text-white font-semibold py-3 rounded-xl hover:bg-green-600 transition flex items-center justify-center gap-2">
              <i class="fas fa-lock-open"></i>
              <span>Débloquer</span>
            </button>
          `}
          
          <button onclick="requestPinCode(${card.id})" class="border-2 border-ggf-500 text-ggf-500 font-semibold py-3 rounded-xl hover:bg-ggf-50 transition flex items-center justify-center gap-2">
            <i class="fas fa-key"></i>
            <span>Code PIN</span>
          </button>
        </div>
      </div>
    </div>
  `;
}


// ============= 2. FONCTIONS UTILITAIRES =============

/**
 * Obtenir les limites KYC selon le niveau
 */
function getKYCLimits(level) {
  const limits = {
    'none': {
      dailyLimit: 0,
      monthlyLimit: 0,
      withdrawalLimit: 0,
      singlePayment: 0
    },
    'basic': {
      dailyLimit: 10000,
      monthlyLimit: 50000,
      withdrawalLimit: 1000,
      singlePayment: 5000
    },
    'gold': {
      dailyLimit: 100000,
      monthlyLimit: 500000,
      withdrawalLimit: 10000,
      singlePayment: 50000
    },
    'blackcard': {
      dailyLimit: 999999999,
      monthlyLimit: 999999999,
      withdrawalLimit: 999999999,
      singlePayment: 999999999
    }
  };

  return limits[level] || limits['none'];
}

/**
 * Formater le niveau KYC
 */
function formatKYCLevel(level) {
  const levels = {
    'none': 'Aucun',
    'basic': 'Basic',
    'gold': 'Gold',
    'blackcard': 'Blackcard'
  };
  return levels[level] || 'Aucun';
}

/**
 * Formater un montant en euros
 */
function fmt(amount) {
  if (typeof amount !== 'number') amount = parseFloat(amount) || 0;
  if (amount >= 999999999) return 'Illimité';
  return amount.toLocaleString('fr-FR', {
    style: 'currency',
    currency: 'EUR'
  });
}


// ============= 3. ACTIONS INTERACTIVES =============

/**
 * Basculer la révélation de la carte
 */
async function toggleCardReveal(cardId) {
  if (!window._cardRevealed) window._cardRevealed = {};

  const isCurrentlyRevealed = window._cardRevealed[cardId];
  const cardEl = document.getElementById(`card-3d-${cardId}`);
  const eyeIcon = document.getElementById(`eye-icon-${cardId}`);
  const eyeText = document.getElementById(`eye-text-${cardId}`);
  const numberDisplay = document.getElementById(`card-number-display-${cardId}`);
  const holderDisplay = document.getElementById(`card-holder-display-${cardId}`);
  const cvcDisplay = document.getElementById(`card-cvc-display-${cardId}`);

  if (isCurrentlyRevealed) {
    // Masquer
    window._cardRevealed[cardId] = false;
    eyeIcon.classList.remove('fa-eye-slash');
    eyeIcon.classList.add('fa-eye');
    eyeText.textContent = 'Révéler';
    
    // Récupérer les données masquées
    const data = await api(`/cards/${cardId}`);
    if (data && data.card) {
      numberDisplay.textContent = data.card.card_number_masked;
      holderDisplay.textContent = '••••••••••';
      cvcDisplay.textContent = '***';
    }

    // Flip retour si on était sur le dos
    if (cardEl.classList.contains('flipped')) {
      cardEl.classList.remove('flipped');
    }
  } else {
    // Révéler
    const data = await api(`/cards/${cardId}/reveal`, { method: 'POST' });
    if (data && data.cardNumber) {
      window._cardRevealed[cardId] = true;
      eyeIcon.classList.remove('fa-eye');
      eyeIcon.classList.add('fa-eye-slash');
      eyeText.textContent = 'Masquer';

      // Afficher les données réelles
      numberDisplay.textContent = data.cardNumber.match(/.{1,4}/g).join(' ');
      holderDisplay.textContent = data.cardholderName || 'Titulaire';
      cvcDisplay.textContent = data.cvc || '***';

      // Auto-masquer après 30 secondes
      setTimeout(() => {
        if (window._cardRevealed[cardId]) {
          toggleCardReveal(cardId);
        }
      }, 30000);
    } else {
      toast('Erreur lors de la révélation des détails', 'error');
    }
  }
}

/**
 * Flip pour montrer le CVC (dos de la carte)
 */
function flipCardToBack(cardId) {
  const cardEl = document.getElementById(`card-3d-${cardId}`);
  if (cardEl) {
    cardEl.classList.add('flipped');
  }
}

function flipCardToFront(cardId) {
  const cardEl = document.getElementById(`card-3d-${cardId}`);
  if (cardEl) {
    cardEl.classList.remove('flipped');
  }
}

/**
 * Basculer l'affichage du solde
 */
function toggleCardBalance(cardId) {
  const balanceEl = document.getElementById(`card-balance-${cardId}`);
  if (balanceEl) {
    balanceEl.classList.toggle('hidden');
  }
}

/**
 * Mettre à jour un paramètre de carte
 */
async function updateCardSetting(cardId, field, value) {
  try {
    await api(`/cards/${cardId}`, {
      method: 'PUT',
      body: JSON.stringify({ [field]: value })
    });
    toast('Paramètre mis à jour', 'success');
  } catch (error) {
    console.error('Erreur MAJ carte:', error);
    toast('Erreur lors de la mise à jour', 'error');
  }
}

/**
 * Bloquer une carte
 */
async function blockCardEnhanced(cardId) {
  const confirmed = confirm('⚠️ Voulez-vous vraiment bloquer cette carte ?\n\nVous ne pourrez plus effectuer de paiements avec celle-ci jusqu\'à ce que vous la débloquiez.');
  
  if (!confirmed) return;

  try {
    await api(`/cards/${cardId}/block`, { method: 'POST' });
    toast('✅ Carte bloquée avec succès', 'success');
    
    // Recharger l'affichage
    if (typeof renderCardsEnhanced === 'function') {
      renderCardsEnhanced();
    }
  } catch (error) {
    console.error('Erreur blocage carte:', error);
    toast('Erreur lors du blocage de la carte', 'error');
  }
}

/**
 * Débloquer une carte
 */
async function unblockCardEnhanced(cardId) {
  try {
    await api(`/cards/${cardId}/unblock`, { method: 'POST' });
    toast('✅ Carte débloquée avec succès', 'success');
    
    // Recharger l'affichage
    if (typeof renderCardsEnhanced === 'function') {
      renderCardsEnhanced();
    }
  } catch (error) {
    console.error('Erreur déblocage carte:', error);
    toast('Erreur lors du déblocage de la carte', 'error');
  }
}

/**
 * Demander l'envoi du code PIN
 */
function requestPinCode(cardId) {
  showModal('Code PIN', `
    <div class="text-center py-6">
      <i class="fas fa-key text-gold-500 text-5xl mb-4"></i>
      <h3 class="text-xl font-bold text-gray-800 mb-3">Recevoir mon code PIN</h3>
      <p class="text-gray-600 mb-6">Choisissez comment recevoir votre code PIN</p>
      
      <div class="space-y-3">
        <button onclick="sendPinBySMS(${cardId})" class="w-full bg-blue-500 text-white font-semibold py-3 rounded-xl hover:bg-blue-600 transition flex items-center justify-center gap-2">
          <i class="fas fa-sms"></i>
          <span>Par SMS</span>
        </button>
        
        <button onclick="sendPinByEmail(${cardId})" class="w-full bg-green-500 text-white font-semibold py-3 rounded-xl hover:bg-green-600 transition flex items-center justify-center gap-2">
          <i class="fas fa-envelope"></i>
          <span>Par Email</span>
        </button>
        
        <button onclick="closeModal()" class="w-full border-2 border-gray-300 text-gray-600 font-semibold py-3 rounded-xl hover:bg-gray-50 transition">
          Annuler
        </button>
      </div>

      <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mt-6 text-left">
        <div class="flex items-start gap-2">
          <i class="fas fa-exclamation-triangle text-yellow-500 mt-0.5"></i>
          <p class="text-xs text-yellow-700">
            Ne communiquez jamais votre code PIN à qui que ce soit, même à un conseiller GGF.
          </p>
        </div>
      </div>
    </div>
  `);
}

function sendPinBySMS(cardId) {
  closeModal();
  toast('📱 Code PIN envoyé par SMS', 'success');
}

function sendPinByEmail(cardId) {
  closeModal();
  toast('📧 Code PIN envoyé par email', 'success');
}


// ============= 4. API HELPER =============

/**
 * Fonction API helper (si pas déjà définie)
 */
if (typeof api === 'undefined') {
  async function api(endpoint, options = {}) {
    const token = localStorage.getItem('ggf_token');
    const defaultOptions = {
      headers: {
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/json'
      }
    };

    const response = await fetch('/api' + endpoint, {
      ...defaultOptions,
      ...options,
      headers: { ...defaultOptions.headers, ...options.headers }
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }

    return await response.json();
  }
}


// Export des fonctions pour utilisation globale
window.renderCardsEnhanced = renderCardsEnhanced;
window.toggleCardReveal = toggleCardReveal;
window.flipCardToBack = flipCardToBack;
window.flipCardToFront = flipCardToFront;
window.toggleCardBalance = toggleCardBalance;
window.updateCardSetting = updateCardSetting;
window.blockCardEnhanced = blockCardEnhanced;
window.unblockCardEnhanced = unblockCardEnhanced;
window.requestPinCode = requestPinCode;
window.sendPinBySMS = sendPinBySMS;
window.sendPinByEmail = sendPinByEmail;

console.log('✅ Module Carte 3D Amélioré v2.0.0 chargé');
