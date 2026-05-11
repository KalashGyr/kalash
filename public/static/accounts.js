// ====================================
// GGF Banking - Accounts & Savings Client UI
// Module 7: Sub-accounts, Savings Goals, Interest Calculator
// ====================================

const API_BASE = '/api/client/accounts';
let currentUser = null;
let subAccounts = [];
let savingsGoals = [];
let interestRates = [];
let interestChart = null;

// ====================================
// Initialization
// ====================================
document.addEventListener('DOMContentLoaded', async () => {
    await checkAuth();
    await loadInitialData();
    setupEventListeners();
});

// ====================================
// Authentication
// ====================================
async function checkAuth() {
    const token = localStorage.getItem('client_token');
    if (!token) {
        window.location.href = '/login';
        return;
    }

    try {
        const response = await fetch('/api/auth/profile', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) throw new Error('Auth failed');

        currentUser = await response.json();
        updateUserDisplay();
    } catch (error) {
        console.error('Auth error:', error);
        localStorage.removeItem('client_token');
        window.location.href = '/login';
    }
}

function updateUserDisplay() {
    if (currentUser) {
        document.getElementById('userName').textContent = currentUser.name || currentUser.email;
        const initial = (currentUser.name || currentUser.email).charAt(0).toUpperCase();
        document.getElementById('userInitial').textContent = initial;
    }
}

function toggleUserMenu() {
    const menu = document.getElementById('userMenu');
    menu.classList.toggle('hidden');
}

function logout() {
    if (confirm('Êtes-vous sûr de vouloir vous déconnecter ?')) {
        localStorage.removeItem('client_token');
        window.location.href = '/login';
    }
}

// ====================================
// Data Loading
// ====================================
async function loadInitialData() {
    await Promise.all([
        loadMainAccountSummary(),
        loadInterestRates(),
        loadSubAccounts(),
        loadSavingsGoals()
    ]);
}

async function loadMainAccountSummary() {
    try {
        // Utiliser /api/dashboard qui retourne les comptes enrichis (currency, balance_eur)
        const token = localStorage.getItem('ggf_token') || localStorage.getItem('client_token');
        const resp = await fetch('/api/dashboard', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        if (!resp.ok) throw new Error('API dashboard non disponible');
        const data = await resp.json();

        const accounts = data.accounts || [];
        const primary  = accounts.find(a => a.is_primary) || accounts[0];
        const subCount = accounts.filter(a => !a.is_primary).length;

        if (primary) {
            const currency = primary.currency || 'EUR';
            const balance  = primary.balance  || 0;
            // Affichage solde en devise locale
            const balanceEl = document.getElementById('mainBalance');
            if (balanceEl) {
                balanceEl.textContent = formatCurrency(balance, currency);
                // Équivalent EUR si la devise n'est pas déjà l'euro
                const eurEl = document.getElementById('mainBalanceEur');
                if (eurEl) {
                    if (currency !== 'EUR' && primary.balance_eur !== null && primary.balance_eur !== undefined) {
                        eurEl.textContent = formatEurEquiv(primary.balance_eur);
                        eurEl.style.display = 'block';
                    } else {
                        eurEl.style.display = 'none';
                    }
                }
            }
            const ibanEl = document.getElementById('mainIban');
            if (ibanEl) ibanEl.textContent = formatIBAN(primary.iban || '');
        }

        const subCountEl = document.getElementById('subAccountsCount');
        if (subCountEl) subCountEl.textContent = subCount;

        // Objectifs et intérêts restent à 0 si non disponibles via cette route
        const goalsEl = document.getElementById('savingsGoalsCount');
        if (goalsEl && goalsEl.textContent === '0') goalsEl.textContent = data.savingsGoalsCount || 0;

        // Mettre à jour le store local pour d'autres composants
        window._ggfDashboardData = data;

    } catch (error) {
        console.error('Failed to load main summary:', error);
        // Fallback silencieux — ne pas afficher d'erreur bloquante
    }
}

async function loadInterestRates() {
    try {
        const response = await apiCall('/interest-rates');
        interestRates = response.rates || [];
        displayInterestTiers();
    } catch (error) {
        console.error('Failed to load interest rates:', error);
    }
}

async function loadSubAccounts() {
    try {
        const response = await apiCall('/sub-accounts');
        subAccounts = response.subAccounts || [];
        displaySubAccounts();
        populateSubAccountSelects();
    } catch (error) {
        console.error('Failed to load sub-accounts:', error);
        document.getElementById('subAccountsList').innerHTML = `
            <div class="col-span-full text-center py-8 text-red-500">
                <i class="fas fa-exclamation-triangle text-3xl mb-2"></i>
                <p>Erreur de chargement des sous-comptes</p>
            </div>
        `;
    }
}

async function loadSavingsGoals() {
    try {
        const response = await apiCall('/savings-goals');
        savingsGoals = response.goals || [];
        displaySavingsGoals();
    } catch (error) {
        console.error('Failed to load savings goals:', error);
        document.getElementById('savingsGoalsList').innerHTML = `
            <div class="text-center py-8 text-red-500">
                <i class="fas fa-exclamation-triangle text-3xl mb-2"></i>
                <p>Erreur de chargement des objectifs d'épargne</p>
            </div>
        `;
    }
}

// ====================================
// Display Functions
// ====================================
function displaySubAccounts() {
    const container = document.getElementById('subAccountsList');

    if (subAccounts.length === 0) {
        container.innerHTML = `
            <div class="col-span-full text-center py-12 text-gray-500">
                <i class="fas fa-inbox text-4xl mb-3"></i>
                <p class="text-lg">Aucun sous-compte créé</p>
                <p class="text-sm mt-2">Créez votre premier sous-compte pour mieux organiser votre argent</p>
            </div>
        `;
        return;
    }

    container.innerHTML = subAccounts.map(account => {
      const currency   = account.currency || 'EUR';
      const balanceFmt = formatCurrency(account.balance || 0, currency);
      const eurLine    = (currency !== 'EUR' && account.balance_eur != null)
        ? `<p style="font-size:.72rem;color:#94a3b8;margin-top:.15rem;font-weight:600;">${formatEurEquiv(account.balance_eur)}</p>`
        : '';
      return `
        <div class="bg-white rounded-lg shadow-md p-6 card-hover">
            <div class="flex justify-between items-start mb-4">
                <div>
                    <h3 class="text-lg font-bold text-gray-800">${escapeHtml(account.name)}</h3>
                    <p class="text-sm text-gray-500 capitalize">
                        <i class="fas fa-tag mr-1"></i>
                        ${escapeHtml(account.account_type)}
                        <span class="ml-1 text-xs bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-semibold">${currency}</span>
                    </p>
                </div>
                <div class="flex items-center space-x-2">
                    ${account.status === 'active' 
                        ? '<span class="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">Actif</span>'
                        : '<span class="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full">Inactif</span>'
                    }
                </div>
            </div>

            <div class="mb-4">
                <p class="text-2xl font-bold text-ggf">${balanceFmt}</p>
                ${eurLine}
                <p class="text-xs text-gray-500 mt-1">IBAN: ${formatIBAN(account.iban || 'N/A')}</p>
            </div>

            ${account.description ? `
                <p class="text-sm text-gray-600 mb-4 line-clamp-2">${escapeHtml(account.description)}</p>
            ` : ''}

            <div class="grid grid-cols-2 gap-2 text-xs text-gray-500 mb-4">
                <div>
                    <i class="far fa-calendar mr-1"></i>
                    Créé le ${formatDate(account.created_at)}
                </div>
                <div class="text-right">
                    <i class="fas fa-history mr-1"></i>
                    ${account.transaction_count || 0} transactions
                </div>
            </div>

            <div class="flex space-x-2">
                <button onclick="openTransferModal(${account.id}, '${escapeHtml(account.name)}')" 
                        class="flex-1 bg-ggf hover:bg-blue-800 text-white px-4 py-2 rounded-lg text-sm">
                    <i class="fas fa-exchange-alt mr-1"></i>
                    Transférer
                </button>
                <button onclick="viewSubAccountDetails(${account.id})" 
                        class="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg text-sm">
                    <i class="fas fa-eye mr-1"></i>
                    Détails
                </button>
            </div>
        </div>
    `;
    }).join('');
}

function displaySavingsGoals() {
    const container = document.getElementById('savingsGoalsList');

    if (savingsGoals.length === 0) {
        container.innerHTML = `
            <div class="text-center py-12 text-gray-500">
                <i class="fas fa-bullseye text-4xl mb-3"></i>
                <p class="text-lg">Aucun objectif d'épargne</p>
                <p class="text-sm mt-2">Définissez vos objectifs et suivez vos progrès</p>
            </div>
        `;
        return;
    }

    container.innerHTML = savingsGoals.map(goal => {
        const progress = Math.min(100, (goal.current_amount / goal.target_amount) * 100);
        const daysLeft = goal.target_date ? Math.ceil((new Date(goal.target_date) - new Date()) / (1000 * 60 * 60 * 24)) : null;

        return `
            <div class="bg-white rounded-lg shadow-md p-6 card-hover">
                <div class="flex justify-between items-start mb-4">
                    <div class="flex-1">
                        <h3 class="text-lg font-bold text-gray-800 mb-1">${escapeHtml(goal.goal_name)}</h3>
                        ${goal.sub_account_name ? `
                            <p class="text-sm text-gray-500">
                                <i class="fas fa-link mr-1"></i>
                                ${escapeHtml(goal.sub_account_name)}
                            </p>
                        ` : ''}
                    </div>
                    <div class="text-right">
                        ${goal.status === 'active' 
                            ? '<span class="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">En cours</span>'
                            : goal.status === 'completed'
                            ? '<span class="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">Atteint</span>'
                            : '<span class="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full">Inactif</span>'
                        }
                    </div>
                </div>

                <div class="mb-4">
                    <div class="flex justify-between text-sm mb-2">
                        <span class="text-gray-600">Progression</span>
                        <span class="font-bold text-ggf">${progress.toFixed(1)}%</span>
                    </div>
                    <div class="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                        <div class="progress-bar bg-gradient-to-r from-ggf to-blue-500 h-full rounded-full" 
                             style="width: ${progress}%"></div>
                    </div>
                    <div class="flex justify-between text-xs text-gray-500 mt-1">
                        <span>${formatCurrency(goal.current_amount)}</span>
                        <span>${formatCurrency(goal.target_amount)}</span>
                    </div>
                </div>

                ${daysLeft !== null ? `
                    <div class="mb-4 text-sm">
                        <i class="far fa-calendar-alt text-gray-400 mr-2"></i>
                        ${daysLeft > 0 
                            ? `<span class="text-gray-600">${daysLeft} jours restants</span>`
                            : `<span class="text-red-600">Échéance dépassée</span>`
                        }
                    </div>
                ` : ''}

                ${goal.auto_transfer_amount > 0 ? `
                    <div class="p-3 bg-green-50 rounded-lg mb-4">
                        <p class="text-sm text-green-700">
                            <i class="fas fa-sync-alt mr-2"></i>
                            Virement automatique: <strong>${formatCurrency(goal.auto_transfer_amount)}/mois</strong>
                        </p>
                    </div>
                ` : ''}

                <div class="flex space-x-2">
                    <button onclick="contributeToGoal(${goal.id})" 
                            class="flex-1 bg-gold hover:bg-yellow-600 text-white px-4 py-2 rounded-lg text-sm"
                            ${goal.status !== 'active' ? 'disabled' : ''}>
                        <i class="fas fa-plus-circle mr-1"></i>
                        Alimenter
                    </button>
                    <button onclick="editSavingsGoal(${goal.id})" 
                            class="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="deleteSavingsGoal(${goal.id})" 
                            class="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-sm">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function displayInterestTiers() {
    const container = document.getElementById('interestTiers');
    if (!interestRates || interestRates.length === 0) {
        container.innerHTML = '<p class="text-sm text-gray-500">Chargement des taux...</p>';
        return;
    }

    container.innerHTML = interestRates
        .sort((a, b) => a.min_balance - b.min_balance)
        .map(rate => `
            <div class="flex justify-between items-center">
                <span class="text-gray-700">
                    ${rate.max_balance 
                        ? `${formatCurrency(rate.min_balance)} - ${formatCurrency(rate.max_balance)}`
                        : `≥ ${formatCurrency(rate.min_balance)}`
                    }
                </span>
                <span class="font-bold text-ggf">${rate.rate.toFixed(2)}%</span>
            </div>
        `).join('');
}

// ====================================
// Tab Management
// ====================================
function switchTab(tabName) {
    // Hide all content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.add('hidden');
    });

    // Remove active from all buttons
    document.querySelectorAll('.tab-button').forEach(button => {
        button.classList.remove('active', 'border-ggf', 'text-ggf');
        button.classList.add('border-transparent', 'text-gray-600');
    });

    // Show selected content
    document.getElementById(`content-${tabName}`).classList.remove('hidden');

    // Activate selected button
    const activeButton = document.getElementById(`tab-${tabName}`);
    activeButton.classList.add('active', 'border-ggf', 'text-ggf');
    activeButton.classList.remove('border-transparent', 'text-gray-600');
}

// ====================================
// Modal Management
// ====================================
function openCreateSubAccountModal() {
    document.getElementById('createSubAccountForm').reset();
    openModal('createSubAccountModal');
}

function openCreateSavingsGoalModal() {
    document.getElementById('createSavingsGoalForm').reset();
    populateSubAccountSelects();
    openModal('createSavingsGoalModal');
}

function openTransferModal(subAccountId, subAccountName) {
    document.getElementById('transferForm').reset();
    document.getElementById('transfer_from').value = subAccountId;
    document.getElementById('transfer_from_name').value = subAccountName;
    
    // Populate destination select
    const toSelect = document.getElementById('transfer_to');
    toSelect.innerHTML = '<option value="">-- Sélectionner --</option>';
    toSelect.innerHTML += '<option value="MAIN">Compte Principal</option>';
    
    subAccounts
        .filter(acc => acc.id !== subAccountId && acc.status === 'active')
        .forEach(acc => {
            toSelect.innerHTML += `<option value="${acc.id}">${escapeHtml(acc.name)} (${formatCurrency(acc.balance)})</option>`;
        });

    openModal('transferModal');
}

function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// ====================================
// Form Handlers
// ====================================
function setupEventListeners() {
    // Create Sub-account Form
    document.getElementById('createSubAccountForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());

        try {
            await apiCall('/sub-accounts', 'POST', data);
            showNotification('Sous-compte créé avec succès', 'success');
            closeModal('createSubAccountModal');
            await loadSubAccounts();
            await loadMainAccountSummary();
        } catch (error) {
            showNotification(error.message || 'Erreur lors de la création', 'error');
        }
    });

    // Create Savings Goal Form
    document.getElementById('createSavingsGoalForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());

        // Convert empty string to null for optional fields
        if (!data.sub_account_id) data.sub_account_id = null;
        if (!data.target_date) data.target_date = null;
        if (!data.auto_transfer_amount) data.auto_transfer_amount = 0;

        try {
            await apiCall('/savings-goals', 'POST', data);
            showNotification('Objectif d\'épargne créé avec succès', 'success');
            closeModal('createSavingsGoalModal');
            await loadSavingsGoals();
            await loadMainAccountSummary();
        } catch (error) {
            showNotification(error.message || 'Erreur lors de la création', 'error');
        }
    });

    // Transfer Form
    document.getElementById('transferForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = {
            from_sub_account_id: parseInt(formData.get('from_sub_account_id')),
            to_sub_account_id: formData.get('to_sub_account_id') === 'MAIN' ? null : parseInt(formData.get('to_sub_account_id')),
            amount: parseFloat(formData.get('amount')),
            note: formData.get('note') || null
        };

        try {
            await apiCall('/sub-accounts/transfer', 'POST', data);
            showNotification('Transfert effectué avec succès', 'success');
            closeModal('transferModal');
            await loadSubAccounts();
            await loadMainAccountSummary();
        } catch (error) {
            showNotification(error.message || 'Erreur lors du transfert', 'error');
        }
    });

    // Interest Calculator Form
    document.getElementById('interestCalculatorForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const amount = parseFloat(document.getElementById('calc_amount').value);
        const months = parseInt(document.getElementById('calc_months').value);
        const monthlyDeposit = parseFloat(document.getElementById('calc_monthly_deposit').value) || 0;

        try {
            const response = await apiCall('/interest/calculate', 'POST', {
                amount,
                months,
                monthly_deposit: monthlyDeposit
            });

            displayCalculatorResults(response);
        } catch (error) {
            showNotification('Erreur lors du calcul', 'error');
        }
    });

    // Close modals on background click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeModal(modal.id);
            }
        });
    });
}

// ====================================
// Interest Calculator Results
// ====================================
function displayCalculatorResults(data) {
    document.getElementById('result_final_amount').textContent = formatCurrency(data.final_amount);
    document.getElementById('result_interest_earned').textContent = formatCurrency(data.interest_earned);
    document.getElementById('result_rate').textContent = `${data.rate.toFixed(2)}%`;

    document.getElementById('calculatorResults').style.display = 'block';

    // Render chart
    renderInterestChart(data.monthly_breakdown || []);
}

function renderInterestChart(monthlyData) {
    const ctx = document.getElementById('interestChart');
    
    if (interestChart) {
        interestChart.destroy();
    }

    interestChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: monthlyData.map((_, i) => `M${i + 1}`),
            datasets: [{
                label: 'Capital',
                data: monthlyData.map(d => d.balance),
                borderColor: '#1E3A8A',
                backgroundColor: 'rgba(30, 58, 138, 0.1)',
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: (context) => `${formatCurrency(context.parsed.y)}`
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    ticks: {
                        callback: (value) => `€${value.toLocaleString()}`
                    }
                }
            }
        }
    });
}

// ====================================
// Action Functions
// ====================================
async function viewSubAccountDetails(subAccountId) {
    // TODO: Open detail modal with transaction history
    showNotification('Fonctionnalité en développement', 'info');
}

async function contributeToGoal(goalId) {
    const amount = prompt('Montant à ajouter (€):');
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
        return;
    }

    try {
        await apiCall(`/savings-goals/${goalId}/contribute`, 'POST', {
            amount: parseFloat(amount)
        });
        showNotification('Contribution ajoutée avec succès', 'success');
        await loadSavingsGoals();
        await loadMainAccountSummary();
    } catch (error) {
        showNotification(error.message || 'Erreur lors de la contribution', 'error');
    }
}

async function editSavingsGoal(goalId) {
    showNotification('Fonctionnalité en développement', 'info');
}

async function deleteSavingsGoal(goalId) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet objectif d\'épargne ?')) {
        return;
    }

    try {
        await apiCall(`/savings-goals/${goalId}`, 'DELETE');
        showNotification('Objectif supprimé', 'success');
        await loadSavingsGoals();
        await loadMainAccountSummary();
    } catch (error) {
        showNotification(error.message || 'Erreur lors de la suppression', 'error');
    }
}

async function refreshData() {
    showNotification('Actualisation...', 'info');
    await loadInitialData();
    showNotification('Données actualisées', 'success');
}

// ====================================
// Helper Functions
// ====================================
function populateSubAccountSelects() {
    const select = document.getElementById('goalSubAccountSelect');
    if (!select) return;

    select.innerHTML = '<option value="">-- Sélectionner --</option>';
    subAccounts
        .filter(acc => acc.status === 'active')
        .forEach(acc => {
            select.innerHTML += `<option value="${acc.id}">${escapeHtml(acc.name)} (${formatCurrency(acc.balance)})</option>`;
        });
}

async function apiCall(endpoint, method = 'GET', body = null) {
    const token = localStorage.getItem('client_token');
    const options = {
        method,
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    };

    if (body) {
        options.body = JSON.stringify(body);
    }

    const url = endpoint.startsWith('/') ? endpoint : `${API_BASE}${endpoint}`;
    const response = await fetch(url, options);

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Request failed');
    }

    return response.json();
}

function showNotification(message, type = 'info') {
    const colors = {
        success: 'bg-green-500',
        error: 'bg-red-500',
        info: 'bg-blue-500'
    };

    const notification = document.createElement('div');
    notification.className = `fixed bottom-4 right-4 ${colors[type]} text-white px-6 py-3 rounded-lg shadow-lg z-50 slide-in`;
    notification.textContent = message;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.remove();
    }, 3000);
}

/**
 * Formate un montant dans la devise donnée.
 * @param {number} amount
 * @param {string} [currency='EUR']
 */
function formatCurrency(amount, currency = 'EUR') {
    try {
        return new Intl.NumberFormat('fr-FR', {
            style: 'currency',
            currency: currency,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(amount);
    } catch (e) {
        // Devise inconnue d'Intl → fallback manuel
        return amount.toFixed(2) + '\u00A0' + currency;
    }
}

/**
 * Formate un montant en EUR avec le préfixe ≈
 * @param {number|null} amountEur
 */
function formatEurEquiv(amountEur) {
    if (amountEur === null || amountEur === undefined) return '';
    return '\u2248\u00A0' + new Intl.NumberFormat('fr-FR', {
        style: 'currency', currency: 'EUR',
        minimumFractionDigits: 2, maximumFractionDigits: 2,
    }).format(amountEur);
}

function formatIBAN(iban) {
    if (!iban || iban === 'N/A') return iban;
    return iban.match(/.{1,4}/g)?.join(' ') || iban;
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ====================================
// RIB DÉDIÉ PAR PAYS — GGF_RIB MODULE
// Règle persistante : chaque compte a un RIB conforme au pays d'inscription
// ====================================

/**
 * Charge le RIB d'un compte spécifique et l'affiche dans la carte RIB
 */
async function loadRIBForAccount(accountId) {
  const container = document.getElementById('rib-card-accounts');
  if (!container) return;

  if (!accountId) {
    container.innerHTML = '<p class="text-gray-400 text-sm text-center py-4">Sélectionnez un compte</p>';
    return;
  }

  container.innerHTML = '<div class="text-center py-4"><i class="fas fa-spinner fa-spin text-blue-500 text-xl"></i></div>';

  try {
    const token = localStorage.getItem('ggf_token');
    const user  = JSON.parse(localStorage.getItem('ggf_user') || '{}');
    const countryCode = user.countryCode || 'FR';

    let ribData;

    // Essayer d'abord la route dédiée par ID
    if (accountId === 'primary') {
      const r = await fetch('/api/accounts/rib', { headers: { 'Authorization': 'Bearer ' + token } });
      ribData = await r.json();
    } else {
      const r = await fetch('/api/accounts/' + accountId + '/rib', { headers: { 'Authorization': 'Bearer ' + token } });
      const d = await r.json();
      ribData = d.rib || d;
    }

    if (!ribData || !ribData.iban) throw new Error('RIB non disponible');

    // Construire l'objet RIB enrichi
    const cc = ribData.countryCode || countryCode;
    const rib = (typeof GGF_RIB !== 'undefined')
      ? GGF_RIB.generate(cc)
      : { iban: ribData.iban, bic: ribData.bic, currency: ribData.currency || 'EUR', countryName: cc, flag: '' };

    // Écraser avec les vraies données du serveur
    rib.iban          = ribData.iban.replace(/\s/g, '');
    rib.formatted     = (typeof GGF_RIB !== 'undefined') ? GGF_RIB.formatIBAN(rib.iban) : rib.iban.match(/.{1,4}/g).join(' ');
    rib.bic           = ribData.bic           || rib.bic;
    rib.currency      = ribData.currency      || rib.currency;
    rib.accountNumber = ribData.accountNumber || ribData.account_number || rib.accountNumber;
    rib.bankCode      = ribData.bankCode      || ribData.bank_code      || rib.bankCode;
    rib.branchCode    = ribData.branchCode    || ribData.branch_code    || rib.branchCode;
    rib.accountKey    = ribData.accountKey    || ribData.account_key    || rib.accountKey;

    if (typeof GGF_RIB !== 'undefined') {
      GGF_RIB.renderCard(rib, container, { theme: 'dark', showRIBRows: (cc === 'FR') });
    } else {
      container.innerHTML = `
        <div class="bg-ggf rounded-xl p-4 text-white font-mono text-sm">
          <div class="text-xs text-blue-200 mb-1">IBAN</div>
          <div class="font-bold">${rib.formatted}</div>
          <div class="flex gap-6 mt-3">
            <div><div class="text-xs text-blue-200">BIC</div><div>${rib.bic}</div></div>
            <div><div class="text-xs text-blue-200">Devise</div><div>${rib.currency}</div></div>
          </div>
        </div>`;
    }

  } catch (err) {
    container.innerHTML = `<div class="text-center py-4 text-red-500 text-sm"><i class="fas fa-exclamation-circle mr-2"></i>${err.message || 'Erreur chargement RIB'}</div>`;
  }
}

/**
 * Initialise l'onglet RIB : charge tous les comptes et affiche le compte principal
 */
async function initRIBTab() {
  const selector = document.getElementById('rib-account-selector');
  if (!selector) return;

  try {
    const token = localStorage.getItem('ggf_token');
    const r = await fetch('/api/dashboard', { headers: { 'Authorization': 'Bearer ' + token } });
    const data = await r.json();

    const accounts = data.accounts || [];
    if (accounts.length === 0) {
      selector.innerHTML = '<option value="primary">Compte principal</option>';
      loadRIBForAccount('primary');
      return;
    }

    selector.innerHTML = accounts.map(acc => {
      const label = acc.is_primary ? `Compte Principal (${acc.currency || 'EUR'})` : `${acc.account_label || acc.account_type} — ${acc.iban ? acc.iban.substring(0,12)+'...' : ''}`;
      return `<option value="${acc.id}">${label}</option>`;
    }).join('');

    // Charger le premier (compte principal)
    const firstId = accounts.find(a => a.is_primary)?.id || accounts[0]?.id || 'primary';
    selector.value = firstId;
    loadRIBForAccount(firstId);

  } catch (err) {
    selector.innerHTML = '<option value="primary">Compte principal</option>';
    loadRIBForAccount('primary');
  }
}

// Hook dans switchTab : initialiser l'onglet RIB à la première ouverture
// On étend le comportement en wrappant via DOMContentLoaded
document.addEventListener('DOMContentLoaded', function() {
  const origSwitchTab = window.switchTab;
  if (typeof origSwitchTab === 'function') {
    window.switchTab = function(tabName) {
      origSwitchTab(tabName);
      if (tabName === 'rib') {
        const selector = document.getElementById('rib-account-selector');
        if (selector && selector.options.length <= 1 && (selector.options[0]?.text === 'Chargement...' || !selector.options[0])) {
          initRIBTab();
        }
      }
    };
  }
});
