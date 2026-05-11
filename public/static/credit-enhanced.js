/**
 * GGF Banking - Module Crédit Amélioré
 * Version: 2.0.0
 * Date: 2026-05-01
 * 
 * Fonctionnalités:
 * - Détection automatique enrichie avec confirmation visuelle
 * - Ajout manuel avec calcul automatique de mensualité
 * - Échéancier détaillé avec graphique Chart.js
 * - Affichage des frais GGF (intérêts + coûts totaux)
 * - Export PDF de l'échéancier
 */

// ============= 1. AMÉLIORATION DÉTECTION AUTOMATIQUE =============

/**
 * Détection automatique améliorée avec affichage des résultats avant import
 */
async function autoDetectExternalCreditsEnhanced() {
  // Afficher modal de chargement
  showModal('Détection automatique', `
    <div class="text-center py-8">
      <div class="animate-spin rounded-full h-16 w-16 border-b-4 border-gold-500 mx-auto mb-4"></div>
      <p class="text-gray-600">Analyse de vos transactions en cours...</p>
      <p class="text-sm text-gray-400 mt-2">Recherche de crédits externes dans votre historique</p>
    </div>
  `);

  try {
    const res = await api('/credits/auto-detect', { method: 'POST' });
    
    if (!res || !res.detected || res.detected.length === 0) {
      showModal('Aucun crédit détecté', `
        <div class="text-center py-8">
          <i class="fas fa-search text-gray-300 text-6xl mb-4"></i>
          <h3 class="text-xl font-bold text-gray-800 mb-2">Aucun crédit externe trouvé</h3>
          <p class="text-gray-500 mb-6">Aucun prélèvement régulier n'a été identifié comme un crédit.</p>
          <button onclick="closeModal()" class="gradient-gold text-ggf-500 font-bold px-8 py-3 rounded-xl hover:opacity-90 transition">
            <i class="fas fa-check mr-2"></i>Compris
          </button>
        </div>
      `);
      return;
    }

    // Afficher les crédits détectés avec option de confirmation
    const detectedCredits = res.detected;
    showModal(`${detectedCredits.length} crédit(s) détecté(s)`, `
      <div class="space-y-4">
        <div class="bg-green-50 border border-green-200 rounded-xl p-4">
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 rounded-full bg-green-500 flex items-center justify-center">
              <i class="fas fa-check-circle text-white text-2xl"></i>
            </div>
            <div>
              <h4 class="font-bold text-green-800">Détection réussie!</h4>
              <p class="text-sm text-green-600">${detectedCredits.length} crédit(s) externe(s) identifié(s)</p>
            </div>
          </div>
        </div>

        <div class="space-y-3 max-h-96 overflow-y-auto">
          ${detectedCredits.map((credit, idx) => `
            <div class="card p-4 border-2 border-blue-100 hover:border-blue-300 transition">
              <div class="flex items-start justify-between mb-3">
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold">
                    ${idx + 1}
                  </div>
                  <div>
                    <h5 class="font-bold text-gray-800">${credit.lender || 'Organisme inconnu'}</h5>
                    <p class="text-xs text-gray-400">Réf: ${credit.reference || 'N/A'}</p>
                  </div>
                </div>
                <span class="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-600">Auto-détecté</span>
              </div>

              <div class="grid grid-cols-2 gap-3 text-sm">
                <div class="bg-gray-50 rounded-lg p-2">
                  <p class="text-xs text-gray-500 mb-1">Montant emprunté</p>
                  <p class="font-bold text-gray-800">${fmt(credit.amount)}</p>
                </div>
                <div class="bg-gray-50 rounded-lg p-2">
                  <p class="text-xs text-gray-500 mb-1">Mensualité</p>
                  <p class="font-bold text-gold-600">${fmt(credit.monthlyPayment)}</p>
                </div>
                <div class="bg-gray-50 rounded-lg p-2">
                  <p class="text-xs text-gray-500 mb-1">Durée</p>
                  <p class="font-bold text-gray-800">${credit.durationMonths} mois</p>
                </div>
                <div class="bg-gray-50 rounded-lg p-2">
                  <p class="text-xs text-gray-500 mb-1">Taux</p>
                  <p class="font-bold text-gray-800">${credit.interestRate}%</p>
                </div>
              </div>

              <div class="mt-3 flex items-center justify-between text-xs">
                <span class="text-gray-500">
                  <i class="fas fa-calendar mr-1"></i>
                  Prochaine échéance: ${credit.nextPaymentDate ? fmtDate(credit.nextPaymentDate) : 'Non définie'}
                </span>
                <span class="text-blue-600 font-semibold">
                  <i class="fas fa-sync-alt mr-1"></i>
                  ${credit.paymentsDetected || 1} prélèvement(s) détecté(s)
                </span>
              </div>
            </div>
          `).join('')}
        </div>

        <div class="bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-sm">
          <div class="flex items-start gap-2">
            <i class="fas fa-exclamation-triangle text-yellow-500 mt-1"></i>
            <div>
              <p class="font-semibold text-yellow-800">Vérification recommandée</p>
              <p class="text-yellow-600 text-xs mt-1">Veuillez vérifier les informations détectées avant de confirmer l'import.</p>
            </div>
          </div>
        </div>

        <div class="flex gap-3">
          <button onclick="confirmAutoDetectedCredits(${JSON.stringify(detectedCredits).replace(/"/g, '&quot;')})" class="flex-1 gradient-gold text-ggf-500 font-bold py-3 rounded-xl hover:opacity-90 transition">
            <i class="fas fa-check-double mr-2"></i>Confirmer l'import
          </button>
          <button onclick="closeModal()" class="flex-1 border-2 border-gray-300 text-gray-600 font-semibold py-3 rounded-xl hover:bg-gray-50 transition">
            <i class="fas fa-times mr-2"></i>Annuler
          </button>
        </div>
      </div>
    `, 'large');

  } catch (error) {
    console.error('Erreur détection:', error);
    toast('Erreur lors de la détection automatique', 'error');
    closeModal();
  }
}

/**
 * Confirmer l'import des crédits auto-détectés
 */
async function confirmAutoDetectedCredits(credits) {
  closeModal();
  
  showModal('Import en cours', `
    <div class="text-center py-8">
      <div class="animate-spin rounded-full h-16 w-16 border-b-4 border-green-500 mx-auto mb-4"></div>
      <p class="text-gray-600">Import de ${credits.length} crédit(s) en cours...</p>
    </div>
  `);

  try {
    // Import de chaque crédit
    let imported = 0;
    for (const credit of credits) {
      const res = await api('/credits/external', { 
        method: 'POST', 
        body: JSON.stringify(credit) 
      });
      if (res && res.success) imported++;
    }

    closeModal();
    toast(`✅ ${imported}/${credits.length} crédit(s) importé(s) avec succès!`, 'success');
    
    // Recharger la liste des crédits
    if (typeof renderCredits === 'function') {
      renderCredits();
    }
  } catch (error) {
    console.error('Erreur import:', error);
    closeModal();
    toast('Erreur lors de l\'import des crédits', 'error');
  }
}


// ============= 2. AMÉLIORATION AJOUT MANUEL =============

/**
 * Ajout manuel amélioré avec calcul automatique de mensualité
 */
function showAddExternalCreditEnhanced() {
  showModal('Ajouter un crédit externe', `
    <form onsubmit="addExternalCreditEnhanced(event)" class="space-y-4">
      <!-- Source du crédit -->
      <div>
        <label class="text-sm font-semibold text-gray-700 block mb-1">
          Organisme prêteur <span class="text-red-500">*</span>
        </label>
        <input 
          type="text" 
          id="credit-source" 
          required 
          placeholder="Ex: Banque Populaire, Cofidis..." 
          class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-gold-500 focus:ring-2 focus:ring-gold-200 transition"
        >
      </div>

      <!-- Référence -->
      <div>
        <label class="text-sm font-semibold text-gray-700 block mb-1">
          Numéro de contrat <span class="text-red-500">*</span>
        </label>
        <input 
          type="text" 
          id="credit-ref" 
          required 
          placeholder="Ex: CR-2024-001234" 
          class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-gold-500 focus:ring-2 focus:ring-gold-200 transition"
        >
      </div>

      <!-- Montant et Taux -->
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="text-sm font-semibold text-gray-700 block mb-1">
            Montant emprunté (€) <span class="text-red-500">*</span>
          </label>
          <input 
            type="number" 
            id="credit-amount" 
            required 
            min="100" 
            step="0.01" 
            placeholder="15000"
            oninput="calculateMonthlyPayment()"
            class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-gold-500 focus:ring-2 focus:ring-gold-200 transition"
          >
        </div>
        <div>
          <label class="text-sm font-semibold text-gray-700 block mb-1">
            Taux d'intérêt (%) <span class="text-red-500">*</span>
          </label>
          <input 
            type="number" 
            id="credit-rate" 
            required 
            min="0" 
            max="20" 
            step="0.01" 
            value="3.50"
            oninput="calculateMonthlyPayment()"
            class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-gold-500 focus:ring-2 focus:ring-gold-200 transition"
          >
        </div>
      </div>

      <!-- Durée -->
      <div>
        <label class="text-sm font-semibold text-gray-700 block mb-1">
          Durée du crédit (mois) <span class="text-red-500">*</span>
        </label>
        <div class="flex items-center gap-3">
          <input 
            type="range" 
            id="credit-duration-slider" 
            min="3" 
            max="120" 
            value="36"
            oninput="updateDurationValue();calculateMonthlyPayment()"
            class="flex-1 accent-gold-500"
          >
          <input 
            type="number" 
            id="credit-duration" 
            required 
            min="3" 
            max="120" 
            value="36"
            oninput="updateDurationSlider();calculateMonthlyPayment()"
            class="w-20 px-3 py-2 rounded-lg border border-gray-200 text-center font-bold"
          >
        </div>
        <div class="flex justify-between text-xs text-gray-400 mt-1">
          <span>3 mois</span>
          <span id="credit-duration-years" class="text-gold-600 font-semibold">3 ans</span>
          <span>10 ans</span>
        </div>
      </div>

      <!-- Calcul automatique mensualité -->
      <div id="monthly-calculation" class="bg-gradient-to-r from-ggf-500 to-blue-600 text-white rounded-xl p-4">
        <div class="flex items-center justify-between mb-2">
          <span class="text-blue-200 text-sm">Mensualité calculée</span>
          <i class="fas fa-calculator text-gold-400"></i>
        </div>
        <p id="calculated-monthly" class="text-3xl font-bold text-gold-400">-</p>
        <div class="grid grid-cols-2 gap-3 mt-3 text-sm">
          <div>
            <span class="text-blue-200">Coût total</span>
            <p id="calculated-total" class="font-bold">-</p>
          </div>
          <div>
            <span class="text-blue-200">Intérêts totaux</span>
            <p id="calculated-interest" class="font-bold">-</p>
          </div>
        </div>
      </div>

      <!-- Date de première échéance -->
      <div>
        <label class="text-sm font-semibold text-gray-700 block mb-1">
          Date de prochaine échéance <span class="text-red-500">*</span>
        </label>
        <input 
          type="date" 
          id="credit-next-date" 
          required 
          class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-gold-500 focus:ring-2 focus:ring-gold-200 transition"
        >
      </div>

      <!-- Boutons -->
      <div class="flex gap-3 pt-2">
        <button type="submit" class="flex-1 gradient-gold text-ggf-500 font-bold py-3 rounded-xl hover:opacity-90 transition">
          <i class="fas fa-plus-circle mr-2"></i>Ajouter le crédit
        </button>
        <button type="button" onclick="closeModal()" class="flex-1 border-2 border-gray-300 text-gray-600 font-semibold py-3 rounded-xl hover:bg-gray-50 transition">
          <i class="fas fa-times mr-2"></i>Annuler
        </button>
      </div>

      <!-- Note informative -->
      <div class="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs">
        <div class="flex items-start gap-2">
          <i class="fas fa-info-circle text-blue-500 mt-0.5"></i>
          <div class="text-blue-700">
            <p class="font-semibold mb-1">Information importante</p>
            <p>La mensualité est calculée automatiquement selon la formule standard de crédit amortissable. Vérifiez que ce montant correspond à votre contrat.</p>
          </div>
        </div>
      </div>
    </form>

    <script>
      // Initialiser le calcul au chargement
      setTimeout(() => calculateMonthlyPayment(), 100);
      
      // Définir la date par défaut (dans 1 mois)
      const nextMonth = new Date();
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      document.getElementById('credit-next-date').valueAsDate = nextMonth;
    </script>
  `, 'large');
}

/**
 * Calculer la mensualité automatiquement
 */
function calculateMonthlyPayment() {
  const amount = parseFloat(document.getElementById('credit-amount')?.value) || 0;
  const rate = parseFloat(document.getElementById('credit-rate')?.value) || 0;
  const duration = parseInt(document.getElementById('credit-duration')?.value) || 0;

  if (amount <= 0 || rate < 0 || duration <= 0) {
    document.getElementById('calculated-monthly').textContent = '-';
    document.getElementById('calculated-total').textContent = '-';
    document.getElementById('calculated-interest').textContent = '-';
    return;
  }

  // Formule de calcul de mensualité (amortissement constant)
  const monthlyRate = rate / 100 / 12;
  let monthly;

  if (monthlyRate === 0) {
    monthly = amount / duration;
  } else {
    monthly = amount * monthlyRate / (1 - Math.pow(1 + monthlyRate, -duration));
  }

  const totalAmount = monthly * duration;
  const totalInterest = totalAmount - amount;

  // Afficher les résultats
  document.getElementById('calculated-monthly').textContent = fmt(monthly);
  document.getElementById('calculated-total').textContent = fmt(totalAmount);
  document.getElementById('calculated-interest').textContent = fmt(totalInterest);

  // Stocker pour utilisation lors de la soumission
  window._calculatedMonthly = monthly;
}

/**
 * Synchroniser slider et input de durée
 */
function updateDurationValue() {
  const slider = document.getElementById('credit-duration-slider');
  const input = document.getElementById('credit-duration');
  input.value = slider.value;
  updateDurationYears();
}

function updateDurationSlider() {
  const slider = document.getElementById('credit-duration-slider');
  const input = document.getElementById('credit-duration');
  slider.value = input.value;
  updateDurationYears();
}

function updateDurationYears() {
  const months = parseInt(document.getElementById('credit-duration').value);
  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;
  
  let text = '';
  if (years > 0) {
    text += years + ' an' + (years > 1 ? 's' : '');
    if (remainingMonths > 0) {
      text += ' ' + remainingMonths + ' mois';
    }
  } else {
    text = months + ' mois';
  }
  
  document.getElementById('credit-duration-years').textContent = text;
}

/**
 * Soumettre le formulaire d'ajout de crédit
 */
async function addExternalCreditEnhanced(e) {
  e.preventDefault();

  const data = {
    source: document.getElementById('credit-source').value,
    sourceReference: document.getElementById('credit-ref').value,
    amount: parseFloat(document.getElementById('credit-amount').value),
    interestRate: parseFloat(document.getElementById('credit-rate').value),
    durationMonths: parseInt(document.getElementById('credit-duration').value),
    monthlyPayment: window._calculatedMonthly || parseFloat(document.getElementById('credit-monthly')?.value),
    nextPaymentDate: document.getElementById('credit-next-date').value,
    creditType: 'external'
  };

  // Validation
  if (!data.source || !data.sourceReference || !data.amount || !data.interestRate || 
      !data.durationMonths || !data.monthlyPayment || !data.nextPaymentDate) {
    toast('Veuillez remplir tous les champs obligatoires', 'error');
    return;
  }

  try {
    const res = await api('/credits/external', { method: 'POST', body: JSON.stringify(data) });
    
    if (res && res.success) {
      closeModal();
      toast('✅ Crédit ajouté avec succès!', 'success');
      
      // Recharger la liste
      if (typeof renderCredits === 'function') {
        renderCredits();
      }
    } else {
      toast(res?.message || 'Erreur lors de l\'ajout du crédit', 'error');
    }
  } catch (error) {
    console.error('Erreur ajout crédit:', error);
    toast('Erreur lors de l\'ajout du crédit', 'error');
  }
}


// ============= 3. AMÉLIORATION ÉCHÉANCIER AVEC GRAPHIQUE =============

/**
 * Afficher l'échéancier détaillé avec graphique Chart.js
 */
async function showCreditDetailEnhanced(creditId) {
  // Afficher loader
  showModal('Chargement...', `
    <div class="text-center py-8">
      <div class="skeleton w-full h-64 mb-4"></div>
      <div class="skeleton w-full h-12"></div>
    </div>
  `);

  try {
    const data = await api(`/credits/${creditId}/schedule`);
    if (!data || !data.credit || !data.schedule) {
      toast('Erreur lors du chargement de l\'échéancier', 'error');
      closeModal();
      return;
    }

    const schedule = data.schedule;
    const credit = data.credit;

    // Calculer totaux
    const totalPaid = credit.amount - credit.remaining_amount;
    const totalInterest = credit.total_interest || (credit.monthly_payment * credit.duration_months - credit.amount);
    const totalCost = credit.amount + totalInterest;
    const progressPercent = Math.round((totalPaid / credit.amount) * 100);

    showModal(`Échéancier - ${credit.source}`, `
      <div class="space-y-5">
        <!-- Résumé en-tête -->
        <div class="bg-gradient-to-r from-ggf-500 to-blue-600 text-white rounded-xl p-5">
          <div class="flex items-center justify-between mb-4">
            <div>
              <span class="text-xs px-2 py-1 rounded-full bg-white/20">${credit.source}</span>
              <h4 class="text-lg font-bold mt-2">Crédit ${credit.credit_type}</h4>
              <p class="text-xs text-blue-200">Réf: ${credit.source_reference || 'N/A'}</p>
            </div>
            <div class="text-right">
              <p class="text-xs text-blue-200">Progression</p>
              <p class="text-3xl font-bold text-gold-400">${progressPercent}%</p>
            </div>
          </div>

          <div class="grid grid-cols-4 gap-3 text-sm">
            <div>
              <span class="text-blue-200 text-xs">Emprunté</span>
              <p class="font-bold text-lg">${fmt(credit.amount)}</p>
            </div>
            <div>
              <span class="text-blue-200 text-xs">Remboursé</span>
              <p class="font-bold text-lg text-green-300">${fmt(totalPaid)}</p>
            </div>
            <div>
              <span class="text-blue-200 text-xs">Restant</span>
              <p class="font-bold text-lg text-yellow-300">${fmt(credit.remaining_amount)}</p>
            </div>
            <div>
              <span class="text-blue-200 text-xs">Mensualité</span>
              <p class="font-bold text-lg">${fmt(credit.monthly_payment)}</p>
            </div>
          </div>

          <!-- Barre de progression -->
          <div class="mt-4">
            <div class="w-full bg-white/20 rounded-full h-2">
              <div class="gradient-gold h-2 rounded-full transition-all" style="width:${progressPercent}%"></div>
            </div>
          </div>
        </div>

        <!-- Statistiques détaillées -->
        <div class="grid grid-cols-3 gap-3">
          <div class="card p-4 text-center glow-blue">
            <i class="fas fa-percentage text-blue-500 text-2xl mb-2"></i>
            <p class="text-xs text-gray-500 mb-1">Taux d'intérêt</p>
            <p class="text-xl font-bold text-gray-800">${credit.interest_rate}%</p>
          </div>
          <div class="card p-4 text-center glow-gold">
            <i class="fas fa-coins text-gold-500 text-2xl mb-2"></i>
            <p class="text-xs text-gray-500 mb-1">Intérêts totaux</p>
            <p class="text-xl font-bold text-gold-600">${fmt(totalInterest)}</p>
          </div>
          <div class="card p-4 text-center glow-green">
            <i class="fas fa-calculator text-green-500 text-2xl mb-2"></i>
            <p class="text-xs text-gray-500 mb-1">Coût total</p>
            <p class="text-xl font-bold text-green-600">${fmt(totalCost)}</p>
          </div>
        </div>

        <!-- Graphique Chart.js -->
        <div class="card p-4">
          <h5 class="font-bold text-gray-800 mb-3 flex items-center gap-2">
            <i class="fas fa-chart-area text-gold-500"></i>
            Répartition Capital / Intérêts
          </h5>
          <canvas id="credit-chart-${creditId}" height="100"></canvas>
        </div>

        <!-- Timeline des paiements -->
        <div class="card p-4">
          <h5 class="font-bold text-gray-800 mb-3 flex items-center gap-2">
            <i class="fas fa-list-ol text-ggf-500"></i>
            Calendrier de remboursement
            <span class="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-600 ml-auto">${schedule.length} échéances</span>
          </h5>
          
          <div class="max-h-96 overflow-y-auto space-y-2">
            ${schedule.map((payment, idx) => {
              const isPaid = payment.paid || payment.status === 'paid';
              const principal = payment.principal_amount || (credit.monthly_payment - (payment.interest_amount || 0));
              const interest = payment.interest_amount || 0;
              
              return `
              <div class="flex items-center gap-3 p-3 rounded-xl ${isPaid ? 'bg-green-50 border border-green-200' : 'bg-gray-50 border border-gray-200'} hover:shadow-md transition">
                <!-- Numéro -->
                <div class="w-10 h-10 rounded-full ${isPaid ? 'bg-green-500' : 'bg-gray-300'} flex items-center justify-center text-white font-bold flex-shrink-0">
                  ${isPaid ? '<i class="fas fa-check"></i>' : idx + 1}
                </div>

                <!-- Date et détails -->
                <div class="flex-1 min-w-0">
                  <div class="flex items-center justify-between mb-1">
                    <p class="font-semibold text-gray-800">${fmtDate(payment.date || payment.due_date)}</p>
                    <p class="font-bold text-gray-800">${fmt(payment.amount)}</p>
                  </div>
                  <div class="flex items-center gap-3 text-xs text-gray-500">
                    <span><i class="fas fa-money-bill-wave mr-1"></i>Capital: ${fmt(principal)}</span>
                    <span><i class="fas fa-percentage mr-1"></i>Intérêts: ${fmt(interest)}</span>
                    ${payment.fees_amount ? `<span><i class="fas fa-tag mr-1"></i>Frais: ${fmt(payment.fees_amount)}</span>` : ''}
                  </div>
                </div>

                <!-- Statut -->
                <div class="flex-shrink-0">
                  <span class="text-xs px-2 py-1 rounded-full ${isPaid ? 'bg-green-100 text-green-600 font-semibold' : 'bg-yellow-100 text-yellow-600'}">
                    ${isPaid ? '✓ Payé' : 'En attente'}
                  </span>
                </div>
              </div>
            `}).join('')}
          </div>
        </div>

        <!-- Actions -->
        <div class="flex gap-3">
          <button onclick="downloadCreditSchedulePDF(${creditId})" class="flex-1 border-2 border-ggf-500 text-ggf-500 font-bold py-3 rounded-xl hover:bg-ggf-50 transition">
            <i class="fas fa-file-pdf mr-2"></i>Télécharger le PDF
          </button>
          <button onclick="closeModal()" class="flex-1 gradient-gold text-ggf-500 font-bold py-3 rounded-xl hover:opacity-90 transition">
            <i class="fas fa-check mr-2"></i>Fermer
          </button>
        </div>
      </div>
    `, 'xlarge');

    // Créer le graphique Chart.js après un court délai
    setTimeout(() => {
      createCreditChart(creditId, schedule, credit);
    }, 200);

  } catch (error) {
    console.error('Erreur affichage échéancier:', error);
    toast('Erreur lors de l\'affichage de l\'échéancier', 'error');
    closeModal();
  }
}

/**
 * Créer le graphique Chart.js pour l'échéancier
 */
function createCreditChart(creditId, schedule, credit) {
  const canvas = document.getElementById(`credit-chart-${creditId}`);
  if (!canvas) {
    console.error('Canvas not found for chart');
    return;
  }

  const ctx = canvas.getContext('2d');

  // Préparer les données
  const labels = schedule.map((p, idx) => `Mois ${idx + 1}`);
  const principalData = schedule.map(p => p.principal_amount || 0);
  const interestData = schedule.map(p => p.interest_amount || 0);
  const feesData = schedule.map(p => p.fees_amount || 0);

  // Créer le graphique
  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Capital',
          data: principalData,
          backgroundColor: 'rgba(10, 47, 92, 0.7)',
          borderColor: 'rgba(10, 47, 92, 1)',
          borderWidth: 1
        },
        {
          label: 'Intérêts',
          data: interestData,
          backgroundColor: 'rgba(212, 160, 23, 0.7)',
          borderColor: 'rgba(212, 160, 23, 1)',
          borderWidth: 1
        },
        {
          label: 'Frais',
          data: feesData,
          backgroundColor: 'rgba(239, 68, 68, 0.5)',
          borderColor: 'rgba(239, 68, 68, 1)',
          borderWidth: 1,
          hidden: feesData.every(f => f === 0) // Cacher si aucun frais
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      scales: {
        x: {
          stacked: true,
          grid: { display: false }
        },
        y: {
          stacked: true,
          beginAtZero: true,
          ticks: {
            callback: function(value) {
              return value.toLocaleString('fr-FR') + ' €';
            }
          }
        }
      },
      plugins: {
        legend: {
          display: true,
          position: 'bottom'
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const label = context.dataset.label || '';
              const value = context.parsed.y || 0;
              return label + ': ' + value.toLocaleString('fr-FR', {
                style: 'currency',
                currency: 'EUR'
              });
            }
          }
        }
      }
    }
  });
}


// ============= 4. UTILITAIRES =============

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
 * Formater une date
 */
function fmtDate(dateString) {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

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
window.autoDetectExternalCreditsEnhanced = autoDetectExternalCreditsEnhanced;
window.showAddExternalCreditEnhanced = showAddExternalCreditEnhanced;
window.showCreditDetailEnhanced = showCreditDetailEnhanced;
window.confirmAutoDetectedCredits = confirmAutoDetectedCredits;
window.addExternalCreditEnhanced = addExternalCreditEnhanced;
window.calculateMonthlyPayment = calculateMonthlyPayment;
window.updateDurationValue = updateDurationValue;
window.updateDurationSlider = updateDurationSlider;
window.updateDurationYears = updateDurationYears;
window.createCreditChart = createCreditChart;

console.log('✅ Module Crédit Amélioré v2.0.0 chargé');
