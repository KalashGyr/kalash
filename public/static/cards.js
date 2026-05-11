// ====================================
// GGF Banking - Cards Client UI
// Module 8: Virtual Cards, Disposable Cards, Card Controls
// ====================================

const API_BASE = '/api/client/cards';
let currentUser = null;
let virtualCards = [];
let disposableCards = [];
let cardTransactions = [];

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
        loadQuickStats(),
        loadVirtualCards(),
        loadDisposableCards(),
        loadTransactions()
    ]);
}

async function loadQuickStats() {
    try {
        const [virtualResponse, disposableResponse, transactionsResponse] = await Promise.all([
            apiCall('/virtual-cards'),
            apiCall('/disposable-cards'),
            apiCall('/transactions')
        ]);

        const virtualCards = virtualResponse.cards || [];
        const disposableCards = disposableResponse.cards || [];
        const transactions = transactionsResponse.transactions || [];

        document.getElementById('virtualCardsCount').textContent = virtualCards.length;
        document.getElementById('disposableCardsCount').textContent = disposableCards.length;

        const currentMonth = new Date().getMonth();
        const monthlySpending = transactions
            .filter(t => t.status === 'approved' && new Date(t.created_at).getMonth() === currentMonth)
            .reduce((sum, t) => sum + parseFloat(t.amount), 0);
        document.getElementById('monthlySpending').textContent = formatCurrency(monthlySpending);

        const blockedCount = transactions.filter(t => t.status === 'declined').length;
        document.getElementById('blockedTransactions').textContent = blockedCount;
    } catch (error) {
        console.error('Failed to load stats:', error);
    }
}

async function loadVirtualCards() {
    try {
        const response = await apiCall('/virtual-cards');
        virtualCards = response.cards || [];
        displayVirtualCards();
    } catch (error) {
        console.error('Failed to load virtual cards:', error);
        document.getElementById('virtualCardsList').innerHTML = `
            <div class="col-span-full text-center py-8 text-red-500">
                <i class="fas fa-exclamation-triangle text-3xl mb-2"></i>
                <p>Erreur de chargement des cartes virtuelles</p>
            </div>
        `;
    }
}

async function loadDisposableCards() {
    try {
        const response = await apiCall('/disposable-cards');
        disposableCards = response.cards || [];
        displayDisposableCards();
    } catch (error) {
        console.error('Failed to load disposable cards:', error);
        document.getElementById('disposableCardsList').innerHTML = `
            <div class="text-center py-8 text-red-500">
                <i class="fas fa-exclamation-triangle text-3xl mb-2"></i>
                <p>Erreur de chargement des cartes jetables</p>
            </div>
        `;
    }
}

async function loadTransactions() {
    try {
        const response = await apiCall('/transactions');
        cardTransactions = response.transactions || [];
        displayTransactions();
    } catch (error) {
        console.error('Failed to load transactions:', error);
    }
}

// ====================================
// Display Functions
// ====================================
function displayVirtualCards() {
    const container = document.getElementById('virtualCardsList');

    if (virtualCards.length === 0) {
        container.innerHTML = `
            <div class="col-span-full text-center py-12 text-gray-500">
                <i class="fas fa-credit-card text-4xl mb-3"></i>
                <p class="text-lg">Aucune carte virtuelle</p>
                <p class="text-sm mt-2">Créez votre première carte virtuelle pour vos achats en ligne sécurisés</p>
            </div>
        `;
        return;
    }

    container.innerHTML = virtualCards.map(card => {
        const gradients = [
            'from-blue-600 to-blue-800',
            'from-purple-600 to-purple-800',
            'from-green-600 to-green-800',
            'from-red-600 to-red-800'
        ];
        const gradient = gradients[card.id % gradients.length];

        return `
            <div class="card-3d">
                <div class="card-inner bg-gradient-to-br ${gradient} rounded-xl shadow-2xl p-6 text-white relative overflow-hidden">
                    <div class="card-shine absolute inset-0"></div>
                    
                    <!-- Card Header -->
                    <div class="relative z-10 flex justify-between items-start mb-8">
                        <div>
                            <p class="text-sm opacity-80">Carte Virtuelle</p>
                            <h3 class="text-lg font-bold mt-1">${escapeHtml(card.card_name)}</h3>
                        </div>
                        <div class="flex items-center space-x-2">
                            ${card.is_frozen 
                                ? '<span class="px-2 py-1 bg-white/20 text-xs rounded-full"><i class="fas fa-snowflake mr-1"></i>Gelée</span>'
                                : '<span class="px-2 py-1 bg-white/20 text-xs rounded-full"><i class="fas fa-check mr-1"></i>Active</span>'
                            }
                        </div>
                    </div>

                    <!-- Chip -->
                    <div class="chip mb-6"></div>

                    <!-- Card Number -->
                    <div class="relative z-10 mb-4">
                        <p class="text-xl font-mono tracking-wider" id="card-${card.id}-number">
                            ${card.show_full ? formatCardNumber(card.card_number) : '•••• •••• •••• ' + card.last_four}
                        </p>
                    </div>

                    <!-- Card Details -->
                    <div class="relative z-10 flex justify-between items-end">
                        <div>
                            <p class="text-xs opacity-70">Expire le</p>
                            <p class="font-mono text-sm">${card.expiry_date || '12/29'}</p>
                        </div>
                        <div class="text-right">
                            <p class="text-xs opacity-70">CVV</p>
                            <p class="font-mono text-sm" id="card-${card.id}-cvv">
                                ${card.show_full ? card.cvv : '•••'}
                            </p>
                        </div>
                        <div>
                            <i class="fab fa-cc-visa text-4xl opacity-90"></i>
                        </div>
                    </div>

                    <!-- Card Controls Overlay -->
                    <div class="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity z-20">
                        <div class="flex space-x-3">
                            <button onclick="toggleCardVisibility(${card.id})" 
                                    class="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-white text-sm">
                                <i class="fas ${card.show_full ? 'fa-eye-slash' : 'fa-eye'} mr-2"></i>
                                ${card.show_full ? 'Masquer' : 'Voir'}
                            </button>
                            <button onclick="freezeCard(${card.id}, ${!card.is_frozen})" 
                                    class="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-white text-sm">
                                <i class="fas ${card.is_frozen ? 'fa-unlock' : 'fa-lock'} mr-2"></i>
                                ${card.is_frozen ? 'Débloquer' : 'Bloquer'}
                            </button>
                            <button onclick="openCardControlsModal(${card.id})" 
                                    class="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-white text-sm">
                                <i class="fas fa-sliders-h"></i>
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Card Info Below -->
                <div class="mt-4 p-4 bg-white rounded-lg shadow">
                    <div class="grid grid-cols-2 gap-4 text-sm">
                        <div>
                            <p class="text-gray-500">Plafond mensuel</p>
                            <p class="font-semibold text-gray-800">${card.monthly_limit ? formatCurrency(card.monthly_limit) : 'Illimité'}</p>
                        </div>
                        <div>
                            <p class="text-gray-500">Par transaction</p>
                            <p class="font-semibold text-gray-800">${card.per_transaction_limit ? formatCurrency(card.per_transaction_limit) : 'Illimité'}</p>
                        </div>
                    </div>
                    ${card.monthly_spent ? `
                        <div class="mt-3">
                            <div class="flex justify-between text-xs text-gray-600 mb-1">
                                <span>Dépensé ce mois</span>
                                <span>${formatCurrency(card.monthly_spent)}${card.monthly_limit ? ' / ' + formatCurrency(card.monthly_limit) : ''}</span>
                            </div>
                            ${card.monthly_limit ? `
                                <div class="w-full bg-gray-200 rounded-full h-2">
                                    <div class="bg-ggf h-2 rounded-full" style="width: ${Math.min(100, (card.monthly_spent / card.monthly_limit) * 100)}%"></div>
                                </div>
                            ` : ''}
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

function displayDisposableCards() {
    const container = document.getElementById('disposableCardsList');

    if (disposableCards.length === 0) {
        container.innerHTML = `
            <div class="text-center py-12 text-gray-500">
                <i class="fas fa-ticket-alt text-4xl mb-3"></i>
                <p class="text-lg">Aucune carte jetable</p>
                <p class="text-sm mt-2">Créez une carte jetable pour un achat unique et sécurisé</p>
            </div>
        `;
        return;
    }

    container.innerHTML = disposableCards.map(card => {
        const isExpired = card.expires_at && new Date(card.expires_at) < new Date();
        const isUsed = card.is_used;

        return `
            <div class="bg-white rounded-lg shadow-md p-6 ${isUsed || isExpired ? 'opacity-60' : ''}">
                <div class="flex justify-between items-start mb-4">
                    <div class="flex-1">
                        <h3 class="text-lg font-bold text-gray-800">${escapeHtml(card.card_name)}</h3>
                        <p class="text-sm text-gray-500 font-mono mt-1">
                            ${card.show_full ? formatCardNumber(card.card_number) : '•••• •••• •••• ' + card.last_four}
                        </p>
                    </div>
                    <div>
                        ${isUsed 
                            ? '<span class="px-3 py-1 bg-gray-200 text-gray-700 text-xs rounded-full"><i class="fas fa-check mr-1"></i>Utilisée</span>'
                            : isExpired
                            ? '<span class="px-3 py-1 bg-red-100 text-red-700 text-xs rounded-full"><i class="fas fa-times mr-1"></i>Expirée</span>'
                            : '<span class="px-3 py-1 bg-green-100 text-green-700 text-xs rounded-full"><i class="fas fa-clock mr-1"></i>Disponible</span>'
                        }
                    </div>
                </div>

                <div class="grid grid-cols-3 gap-4 mb-4 text-sm">
                    <div>
                        <p class="text-gray-500">Montant max</p>
                        <p class="font-semibold text-gold">${formatCurrency(card.max_amount)}</p>
                    </div>
                    <div>
                        <p class="text-gray-500">Expire le</p>
                        <p class="font-semibold text-gray-800">${formatDateTime(card.expires_at)}</p>
                    </div>
                    <div>
                        <p class="text-gray-500">CVV</p>
                        <p class="font-semibold font-mono text-gray-800" id="disp-card-${card.id}-cvv">
                            ${card.show_full ? card.cvv : '•••'}
                        </p>
                    </div>
                </div>

                ${!isUsed && !isExpired ? `
                    <div class="flex space-x-2">
                        <button onclick="toggleDisposableCardVisibility(${card.id})" 
                                class="flex-1 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm">
                            <i class="fas ${card.show_full ? 'fa-eye-slash' : 'fa-eye'} mr-2"></i>
                            ${card.show_full ? 'Masquer' : 'Voir les détails'}
                        </button>
                        <button onclick="deleteDisposableCard(${card.id})" 
                                class="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-sm">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                ` : ''}
            </div>
        `;
    }).join('');
}

function displayTransactions() {
    const container = document.getElementById('transactionsList');

    if (cardTransactions.length === 0) {
        container.innerHTML = `
            <div class="p-8 text-center text-gray-500">
                <i class="fas fa-receipt text-3xl mb-2"></i>
                <p>Aucune transaction</p>
            </div>
        `;
        return;
    }

    container.innerHTML = cardTransactions.map(tx => `
        <div class="p-4 hover:bg-gray-50 flex items-center justify-between">
            <div class="flex items-center space-x-4">
                <div class="w-12 h-12 rounded-full ${tx.status === 'approved' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'} flex items-center justify-center">
                    <i class="fas ${tx.status === 'approved' ? 'fa-check' : 'fa-times'}"></i>
                </div>
                <div>
                    <p class="font-semibold text-gray-800">${escapeHtml(tx.merchant_name || 'Transaction')}</p>
                    <p class="text-sm text-gray-500">
                        ${tx.card_name} • ${formatDateTime(tx.created_at)}
                    </p>
                </div>
            </div>
            <div class="text-right">
                <p class="font-bold text-gray-800">${formatCurrency(tx.amount)}</p>
                <p class="text-xs ${tx.status === 'approved' ? 'text-green-600' : 'text-red-600'}">
                    ${tx.status === 'approved' ? 'Approuvée' : 'Refusée'}
                </p>
            </div>
        </div>
    `).join('');
}

// ====================================
// Tab Management
// ====================================
function switchTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.add('hidden');
    });

    document.querySelectorAll('.tab-button').forEach(button => {
        button.classList.remove('active', 'border-ggf', 'text-ggf');
        button.classList.add('border-transparent', 'text-gray-600');
    });

    document.getElementById(`content-${tabName}`).classList.remove('hidden');

    const activeButton = document.getElementById(`tab-${tabName}`);
    activeButton.classList.add('active', 'border-ggf', 'text-ggf');
    activeButton.classList.remove('border-transparent', 'text-gray-600');
}

// ====================================
// Modal Management
// ====================================
function openCreateVirtualCardModal() {
    document.getElementById('createVirtualCardForm').reset();
    openModal('createVirtualCardModal');
}

function openCreateDisposableCardModal() {
    document.getElementById('createDisposableCardForm').reset();
    openModal('createDisposableCardModal');
}

function openCardControlsModal(cardId) {
    const card = virtualCards.find(c => c.id === cardId);
    if (!card) return;

    document.getElementById('controls_card_id').value = cardId;
    document.getElementById('controls_monthly_limit').value = card.monthly_limit || '';
    document.getElementById('controls_per_transaction_limit').value = card.per_transaction_limit || '';

    openModal('cardControlsModal');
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
    // Create Virtual Card
    document.getElementById('createVirtualCardForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = {
            card_name: formData.get('card_name'),
            monthly_limit: formData.get('monthly_limit') || null,
            per_transaction_limit: formData.get('per_transaction_limit') || null,
            geographic_restrictions: formData.getAll('geographic_restrictions')
        };

        try {
            await apiCall('/virtual-cards', 'POST', data);
            showNotification('Carte virtuelle créée avec succès', 'success');
            closeModal('createVirtualCardModal');
            await loadVirtualCards();
            await loadQuickStats();
        } catch (error) {
            showNotification(error.message || 'Erreur lors de la création', 'error');
        }
    });

    // Create Disposable Card
    document.getElementById('createDisposableCardForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = {
            card_name: formData.get('card_name'),
            max_amount: parseFloat(formData.get('max_amount')),
            expires_at: formData.get('expires_at') || null
        };

        try {
            await apiCall('/disposable-cards', 'POST', data);
            showNotification('Carte jetable créée avec succès', 'success');
            closeModal('createDisposableCardModal');
            await loadDisposableCards();
            await loadQuickStats();
        } catch (error) {
            showNotification(error.message || 'Erreur lors de la création', 'error');
        }
    });

    // Update Card Controls
    document.getElementById('cardControlsForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const cardId = formData.get('card_id');
        const data = {
            monthly_limit: formData.get('monthly_limit') || null,
            per_transaction_limit: formData.get('per_transaction_limit') || null,
            allowed_merchants: formData.getAll('allowed_merchants')
        };

        try {
            await apiCall(`/virtual-cards/${cardId}/controls`, 'PUT', data);
            showNotification('Contrôles mis à jour', 'success');
            closeModal('cardControlsModal');
            await loadVirtualCards();
        } catch (error) {
            showNotification(error.message || 'Erreur lors de la mise à jour', 'error');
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
// Card Actions
// ====================================
function toggleCardVisibility(cardId) {
    const card = virtualCards.find(c => c.id === cardId);
    if (card) {
        card.show_full = !card.show_full;
        displayVirtualCards();
    }
}

function toggleDisposableCardVisibility(cardId) {
    const card = disposableCards.find(c => c.id === cardId);
    if (card) {
        card.show_full = !card.show_full;
        displayDisposableCards();
    }
}

async function freezeCard(cardId, freeze) {
    try {
        await apiCall(`/virtual-cards/${cardId}/freeze`, 'POST', { freeze });
        showNotification(freeze ? 'Carte gelée' : 'Carte dégelée', 'success');
        await loadVirtualCards();
    } catch (error) {
        showNotification(error.message || 'Erreur', 'error');
    }
}

async function deleteDisposableCard(cardId) {
    if (!confirm('Supprimer cette carte jetable ?')) return;

    try {
        await apiCall(`/disposable-cards/${cardId}`, 'DELETE');
        showNotification('Carte supprimée', 'success');
        await loadDisposableCards();
        await loadQuickStats();
    } catch (error) {
        showNotification(error.message || 'Erreur', 'error');
    }
}

function filterTransactions() {
    const filter = document.getElementById('transactionFilter').value;
    // TODO: Implement filtering
    showNotification('Filtrage en cours...', 'info');
}

async function refreshData() {
    showNotification('Actualisation...', 'info');
    await loadInitialData();
    showNotification('Données actualisées', 'success');
}

// ====================================
// Helper Functions
// ====================================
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

function formatCurrency(amount) {
    return new Intl.NumberFormat('fr-FR', {
        style: 'currency',
        currency: 'EUR'
    }).format(amount);
}

function formatCardNumber(number) {
    return number.match(/.{1,4}/g)?.join(' ') || number;
}

function formatDateTime(dateString) {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
