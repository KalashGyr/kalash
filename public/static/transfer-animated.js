/**
 * GGF Banking - Module Virement Animé
 * Version: 2.0.0
 * Date: 2026-05-01
 * 
 * Fonctionnalités:
 * - Animation 3 étapes pour les virements (Validation → Traitement → Confirmation)
 * - Catégorisation automatique des transactions
 * - Affichage des frais GGF
 * - Applicable aux virements internes et externes
 * - Sélecteur de catégorie avec icônes
 */

// ============= 1. CATÉGORIES DE TRANSACTION =============

const transactionCategories = [
  { id: 'salary', name: 'Salaire', icon: 'fa-briefcase', color: '#10b981' },
  { id: 'rent', name: 'Loyer', icon: 'fa-home', color: '#ef4444' },
  { id: 'utilities', name: 'Factures', icon: 'fa-file-invoice', color: '#f59e0b' },
  { id: 'groceries', name: 'Courses', icon: 'fa-shopping-cart', color: '#8b5cf6' },
  { id: 'transport', name: 'Transport', icon: 'fa-car', color: '#3b82f6' },
  { id: 'health', name: 'Santé', icon: 'fa-heartbeat', color: '#ec4899' },
  { id: 'entertainment', name: 'Loisirs', icon: 'fa-film', color: '#14b8a6' },
  { id: 'restaurant', name: 'Restaurant', icon: 'fa-utensils', color: '#f97316' },
  { id: 'shopping', name: 'Shopping', icon: 'fa-shopping-bag', color: '#a855f7' },
  { id: 'education', name: 'Éducation', icon: 'fa-graduation-cap', color: '#0ea5e9' },
  { id: 'insurance', name: 'Assurance', icon: 'fa-shield-alt', color: '#6366f1' },
  { id: 'subscription', name: 'Abonnement', icon: 'fa-sync', color: '#84cc16' },
  { id: 'investment', name: 'Investissement', icon: 'fa-chart-line', color: '#22c55e' },
  { id: 'savings', name: 'Épargne', icon: 'fa-piggy-bank', color: '#eab308' },
  { id: 'other', name: 'Autre', icon: 'fa-ellipsis-h', color: '#64748b' }
];

/**
 * Obtenir une catégorie par son ID
 */
function getCategoryById(id) {
  return transactionCategories.find(cat => cat.id === id) || transactionCategories[transactionCategories.length - 1];
}

/**
 * Détecter automatiquement une catégorie basée sur la description
 */
function detectCategory(description) {
  if (!description) return 'other';
  
  const desc = description.toLowerCase();
  
  // Mapping de mots-clés
  const keywords = {
    'salary': ['salaire', 'paie', 'rémunération', 'traitement'],
    'rent': ['loyer', 'location', 'appartement', 'résidence'],
    'utilities': ['electricité', 'eau', 'gaz', 'internet', 'téléphone', 'edf', 'orange', 'free'],
    'groceries': ['courses', 'supermarché', 'carrefour', 'auchan', 'leclerc', 'intermarché'],
    'transport': ['essence', 'carburant', 'péage', 'parking', 'train', 'métro', 'uber', 'taxi'],
    'health': ['pharmacie', 'médecin', 'hôpital', 'mutuelle', 'santé'],
    'entertainment': ['cinéma', 'concert', 'spectacle', 'netflix', 'spotify', 'disney'],
    'restaurant': ['restaurant', 'mcdonald', 'burger', 'pizza', 'café', 'bar'],
    'shopping': ['vêtements', 'amazon', 'zara', 'h&m', 'fnac', 'shopping'],
    'education': ['école', 'université', 'formation', 'cours', 'livre'],
    'insurance': ['assurance', 'axa', 'allianz', 'maif'],
    'subscription': ['abonnement', 'subscription'],
    'investment': ['investissement', 'bourse', 'action', 'crypto'],
    'savings': ['épargne', 'livret', 'pea']
  };

  // Chercher la première correspondance
  for (const [category, words] of Object.entries(keywords)) {
    if (words.some(word => desc.includes(word))) {
      return category;
    }
  }

  return 'other';
}


// ============= 2. ANIMATION 3 ÉTAPES =============

/**
 * Afficher l'animation de traitement du virement (3 étapes)
 */
function showTransferAnimation(transferData) {
  const { amount, beneficiaryName, category, fee } = transferData;
  const cat = getCategoryById(category);

  // Modal avec animation 3 étapes
  showModal('Traitement en cours', `
    <div class="py-6">
      <!-- Étapes de progression -->
      <div class="mb-8">
        <div class="flex items-center justify-center gap-4 mb-6">
          <!-- Étape 1: Validation -->
          <div id="step-1" class="flex flex-col items-center step-active">
            <div class="w-16 h-16 rounded-full bg-blue-500 flex items-center justify-center text-white shadow-lg step-circle">
              <i class="fas fa-check text-2xl step-icon"></i>
            </div>
            <p class="text-xs font-semibold text-blue-600 mt-2">Validation</p>
          </div>

          <!-- Ligne de connexion 1 -->
          <div class="flex-1 h-1 bg-gray-200 relative step-line" id="line-1">
            <div class="h-full bg-blue-500 transition-all duration-1000 step-line-progress" style="width: 0%"></div>
          </div>

          <!-- Étape 2: Traitement -->
          <div id="step-2" class="flex flex-col items-center">
            <div class="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center text-gray-400 shadow step-circle">
              <i class="fas fa-cog text-2xl step-icon"></i>
            </div>
            <p class="text-xs font-semibold text-gray-400 mt-2">Traitement</p>
          </div>

          <!-- Ligne de connexion 2 -->
          <div class="flex-1 h-1 bg-gray-200 relative step-line" id="line-2">
            <div class="h-full bg-blue-500 transition-all duration-1000 step-line-progress" style="width: 0%"></div>
          </div>

          <!-- Étape 3: Confirmation -->
          <div id="step-3" class="flex flex-col items-center">
            <div class="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center text-gray-400 shadow step-circle">
              <i class="fas fa-check-double text-2xl step-icon"></i>
            </div>
            <p class="text-xs font-semibold text-gray-400 mt-2">Confirmation</p>
          </div>
        </div>
      </div>

      <!-- Informations du virement -->
      <div class="bg-gray-50 rounded-xl p-5 mb-6">
        <div class="flex items-center gap-3 mb-4">
          <div class="w-12 h-12 rounded-full flex items-center justify-center" style="background-color: ${cat.color}20;">
            <i class="fas ${cat.icon} text-2xl" style="color: ${cat.color};"></i>
          </div>
          <div>
            <p class="font-bold text-gray-800">${beneficiaryName}</p>
            <p class="text-xs text-gray-500">
              <span class="px-2 py-0.5 rounded-full text-xs font-semibold" style="background-color: ${cat.color}20; color: ${cat.color};">
                <i class="fas ${cat.icon} mr-1"></i>${cat.name}
              </span>
            </p>
          </div>
        </div>

        <div class="space-y-2 text-sm">
          <div class="flex items-center justify-between py-2 border-b border-gray-200">
            <span class="text-gray-600">Montant</span>
            <span class="font-bold text-gray-800">${fmt(amount)}</span>
          </div>
          ${fee > 0 ? `
          <div class="flex items-center justify-between py-2 border-b border-gray-200">
            <span class="text-gray-600">
              <i class="fas fa-info-circle text-amber-500 mr-1"></i>
              Frais GGF
            </span>
            <span class="font-semibold text-amber-600">${fmt(fee)}</span>
          </div>
          <div class="flex items-center justify-between py-2">
            <span class="text-gray-600 font-semibold">Total à débiter</span>
            <span class="font-bold text-ggf-500 text-lg">${fmt(amount + fee)}</span>
          </div>
          ` : `
          <div class="flex items-center justify-between py-2">
            <span class="text-gray-600 font-semibold">Total</span>
            <span class="font-bold text-ggf-500 text-lg">${fmt(amount)}</span>
          </div>
          `}
        </div>
      </div>

      <!-- Message de statut -->
      <div id="status-message" class="text-center">
        <div class="inline-flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-2 rounded-lg">
          <div class="animate-spin">
            <i class="fas fa-circle-notch"></i>
          </div>
          <span class="font-semibold">Vérification en cours...</span>
        </div>
      </div>
    </div>
  `, 'large');

  // Lancer l'animation des étapes
  animateTransferSteps();
}

/**
 * Animation des 3 étapes avec délais progressifs
 */
async function animateTransferSteps() {
  // Étape 1: Validation (déjà active au départ)
  await sleep(500);
  
  // Animer ligne 1
  document.querySelector('#line-1 .step-line-progress').style.width = '100%';
  await sleep(1000);

  // Activer étape 2
  activateStep(2, 'Vérification des informations...');
  await sleep(1500);

  // Animer ligne 2
  document.querySelector('#line-2 .step-line-progress').style.width = '100%';
  await sleep(1000);

  // Activer étape 3
  activateStep(3, 'Finalisation de la transaction...');
  await sleep(1500);

  // Succès final
  showSuccessConfirmation();
}

/**
 * Activer une étape spécifique
 */
function activateStep(stepNumber, message) {
  const step = document.getElementById(`step-${stepNumber}`);
  const circle = step.querySelector('.step-circle');
  const icon = step.querySelector('.step-icon');
  const text = step.querySelector('p');

  // Animation du cercle
  circle.classList.remove('bg-gray-200');
  circle.classList.add('bg-blue-500', 'shadow-lg', 'animate-pulse');
  
  // Animation de l'icône
  icon.classList.remove('text-gray-400');
  icon.classList.add('text-white');
  
  // Animation du texte
  text.classList.remove('text-gray-400');
  text.classList.add('text-blue-600', 'font-bold');

  // Si c'est l'étape 2, ajouter rotation à l'icône
  if (stepNumber === 2) {
    icon.classList.add('fa-spin');
  }

  // Mettre à jour le message de statut
  const statusEl = document.getElementById('status-message');
  if (statusEl && message) {
    statusEl.innerHTML = `
      <div class="inline-flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-2 rounded-lg">
        <div class="animate-spin">
          <i class="fas fa-circle-notch"></i>
        </div>
        <span class="font-semibold">${message}</span>
      </div>
    `;
  }
}

/**
 * Afficher la confirmation finale avec succès
 */
function showSuccessConfirmation() {
  // Remplacer le contenu de la modal par le succès
  const modalContent = document.querySelector('#modal-container .card');
  if (!modalContent) return;

  modalContent.innerHTML = `
    <div class="p-8 text-center">
      <!-- Animation de succès -->
      <div class="mb-6">
        <div class="w-24 h-24 rounded-full bg-green-100 flex items-center justify-center mx-auto animate-bounce">
          <i class="fas fa-check text-green-500 text-5xl"></i>
        </div>
      </div>

      <!-- Message de succès -->
      <h3 class="text-2xl font-bold text-gray-800 mb-2">Virement envoyé!</h3>
      <p class="text-gray-600 mb-6">
        Votre virement a été traité avec succès.<br>
        Vous recevrez une confirmation par email.
      </p>

      <!-- Détails -->
      <div class="bg-green-50 border border-green-200 rounded-xl p-4 mb-6 text-left">
        <div class="flex items-center gap-2 mb-3">
          <i class="fas fa-info-circle text-green-600"></i>
          <p class="text-sm font-semibold text-green-800">Détails de la transaction</p>
        </div>
        <div class="space-y-1 text-sm text-green-700">
          <p><i class="fas fa-hashtag mr-2 text-green-500"></i>Référence: <span class="font-mono font-semibold">TRF-${Date.now()}</span></p>
          <p><i class="fas fa-clock mr-2 text-green-500"></i>Date: ${new Date().toLocaleString('fr-FR')}</p>
          <p><i class="fas fa-check-circle mr-2 text-green-500"></i>Statut: En cours de traitement</p>
        </div>
      </div>

      <!-- Boutons d'action -->
      <div class="flex gap-3">
        <button onclick="closeModal();if(typeof renderTransfers==='function')renderTransfers();" class="flex-1 gradient-gold text-ggf-500 font-bold py-3 rounded-xl hover:opacity-90 transition">
          <i class="fas fa-check mr-2"></i>
          Terminer
        </button>
        <button onclick="closeModal();navigate('dashboard');" class="flex-1 border-2 border-ggf-500 text-ggf-500 font-semibold py-3 rounded-xl hover:bg-ggf-50 transition">
          <i class="fas fa-home mr-2"></i>
          Tableau de bord
        </button>
      </div>
    </div>
  `;
}


// ============= 3. FORMULAIRE AMÉLIORÉ AVEC CATÉGORIE =============

/**
 * Afficher le sélecteur de catégorie dans le formulaire
 */
function renderCategorySelector(formType = 'external') {
  return `
    <div>
      <label class="text-sm font-semibold text-gray-700 block mb-2">
        <i class="fas fa-tag mr-1"></i>
        Catégorie de la transaction
      </label>
      <div class="grid grid-cols-3 gap-2" id="category-grid-${formType}">
        ${transactionCategories.map(cat => `
          <div 
            class="category-option p-3 rounded-xl border-2 border-gray-200 cursor-pointer hover:border-${cat.color} transition text-center"
            data-category="${cat.id}"
            onclick="selectCategory('${cat.id}', '${formType}')"
          >
            <i class="fas ${cat.icon} text-2xl mb-1" style="color: ${cat.color};"></i>
            <p class="text-xs font-semibold text-gray-700">${cat.name}</p>
          </div>
        `).join('')}
      </div>
      <input type="hidden" id="tf-category-${formType}" value="other">
    </div>
  `;
}

/**
 * Sélectionner une catégorie
 */
function selectCategory(categoryId, formType) {
  // Retirer la sélection précédente
  document.querySelectorAll(`#category-grid-${formType} .category-option`).forEach(el => {
    el.classList.remove('ring-2', 'ring-offset-2');
    el.style.removeProperty('--tw-ring-color');
  });

  // Ajouter la sélection à la nouvelle catégorie
  const selected = document.querySelector(`#category-grid-${formType} [data-category="${categoryId}"]`);
  if (selected) {
    const cat = getCategoryById(categoryId);
    selected.classList.add('ring-2', 'ring-offset-2');
    selected.style.setProperty('--tw-ring-color', cat.color);
    selected.style.borderColor = cat.color;
  }

  // Mettre à jour l'input hidden
  const input = document.getElementById(`tf-category-${formType}`);
  if (input) {
    input.value = categoryId;
  }
}

/**
 * Détection automatique de la catégorie basée sur la description
 */
function autoDetectCategoryFromDescription(formType) {
  const descInput = document.getElementById('tf-desc');
  if (!descInput) return;

  descInput.addEventListener('blur', () => {
    const description = descInput.value;
    const detectedCategory = detectCategory(description);
    
    // Sélectionner automatiquement la catégorie détectée
    selectCategory(detectedCategory, formType);
    
    // Afficher une notification subtile
    if (detectedCategory !== 'other') {
      const cat = getCategoryById(detectedCategory);
      showCategoryToast(cat);
    }
  });
}

/**
 * Toast subtile pour la catégorie détectée
 */
function showCategoryToast(category) {
  const toastEl = document.createElement('div');
  toastEl.className = 'fixed bottom-4 right-4 z-50 animate-fadeIn';
  toastEl.innerHTML = `
    <div class="bg-white rounded-xl shadow-lg border border-gray-200 p-3 flex items-center gap-3">
      <div class="w-8 h-8 rounded-full flex items-center justify-center" style="background-color: ${category.color}20;">
        <i class="fas ${category.icon}" style="color: ${category.color};"></i>
      </div>
      <div>
        <p class="text-sm font-semibold text-gray-800">Catégorie détectée</p>
        <p class="text-xs text-gray-500">${category.name}</p>
      </div>
    </div>
  `;

  document.body.appendChild(toastEl);

  // Retirer après 3 secondes
  setTimeout(() => {
    toastEl.style.opacity = '0';
    toastEl.style.transition = 'opacity 0.3s';
    setTimeout(() => toastEl.remove(), 300);
  }, 3000);
}


// ============= 4. GESTION DES VIREMENTS AMÉLIORÉE =============

/**
 * Traiter un virement externe avec animation
 */
async function handleTransferEnhanced(event) {
  event.preventDefault();

  // Récupérer les données du formulaire
  const accountId = document.getElementById('tf-from').value;
  const beneficiaryName = document.getElementById('tf-name').value;
  const beneficiaryIban = document.getElementById('tf-iban').value;
  const amount = parseFloat(document.getElementById('tf-amount').value);
  const description = document.getElementById('tf-desc').value || '';
  const category = document.getElementById('tf-category-external')?.value || 'other';

  // Validation basique
  if (!accountId || !beneficiaryName || !beneficiaryIban || !amount || amount <= 0) {
    toast('Veuillez remplir tous les champs obligatoires', 'error');
    return;
  }

  // Calculer les frais (exemple: 1% avec minimum 1€)
  const fee = Math.max(1, amount * 0.01);

  // Afficher l'animation
  showTransferAnimation({
    amount,
    beneficiaryName,
    category,
    fee
  });

  // Faire l'appel API en arrière-plan
  try {
    const res = await api('/transfers', {
      method: 'POST',
      body: JSON.stringify({
        accountId: parseInt(accountId),
        counterpartName: beneficiaryName,
        counterpartIban: beneficiaryIban,
        amount,
        description,
        category
      })
    });

    if (!res || !res.success) {
      throw new Error(res?.message || 'Erreur lors du virement');
    }

    // L'animation se termine automatiquement après les 3 étapes
  } catch (error) {
    console.error('Erreur virement:', error);
    closeModal();
    toast('Erreur lors du virement: ' + error.message, 'error');
  }
}

/**
 * Traiter un virement interne avec animation
 */
async function handleInternalTransferEnhanced(event) {
  event.preventDefault();

  const fromAccountId = document.getElementById('int-from').value;
  const toAccountId = document.getElementById('int-to').value;
  const amount = parseFloat(document.getElementById('int-amount').value);
  const category = document.getElementById('tf-category-internal')?.value || 'other';

  if (!fromAccountId || !toAccountId || !amount || amount <= 0) {
    toast('Veuillez remplir tous les champs obligatoires', 'error');
    return;
  }

  if (fromAccountId === toAccountId) {
    toast('Les comptes source et destination doivent être différents', 'error');
    return;
  }

  // Pas de frais pour virement interne
  showTransferAnimation({
    amount,
    beneficiaryName: 'Virement interne',
    category,
    fee: 0
  });

  try {
    const res = await api('/transfers/internal', {
      method: 'POST',
      body: JSON.stringify({
        fromAccountId: parseInt(fromAccountId),
        toAccountId: parseInt(toAccountId),
        amount,
        category
      })
    });

    if (!res || !res.success) {
      throw new Error(res?.message || 'Erreur lors du virement interne');
    }
  } catch (error) {
    console.error('Erreur virement interne:', error);
    closeModal();
    toast('Erreur: ' + error.message, 'error');
  }
}


// ============= 5. UTILITAIRES =============

/**
 * Sleep function pour animations
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Formater un montant en euros
 */
function fmt(amount) {
  if (typeof amount !== 'number') amount = parseFloat(amount) || 0;
  return amount.toLocaleString('fr-FR', {
    style: 'currency',
    currency: 'EUR'
  });
}

/**
 * API helper (si pas déjà définie)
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
window.transactionCategories = transactionCategories;
window.getCategoryById = getCategoryById;
window.detectCategory = detectCategory;
window.showTransferAnimation = showTransferAnimation;
window.animateTransferSteps = animateTransferSteps;
window.renderCategorySelector = renderCategorySelector;
window.selectCategory = selectCategory;
window.autoDetectCategoryFromDescription = autoDetectCategoryFromDescription;
window.handleTransferEnhanced = handleTransferEnhanced;
window.handleInternalTransferEnhanced = handleInternalTransferEnhanced;

console.log('✅ Module Virement Animé v2.0.0 chargé');
