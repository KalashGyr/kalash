// ====================================
// GGF Banking - Transfers Client UI
// Module 9: Instant, Split, Scheduled Transfers
// ====================================

const API_BASE = '/api/client/transfers';
let currentUser = null;
let beneficiaries = [];
let templates = [];
let scheduledTransfers = [];
let transferHistory = [];
let recipientCount = 0;

// ====================================
// Initialization
// ====================================
document.addEventListener('DOMContentLoaded', async () => {
    await checkAuth();
    await loadInitialData();
    setupEventListeners();
});

async function checkAuth() {
    const token = localStorage.getItem('client_token');
    if (!token) {
        window.location.href = '/login';
        return;
    }

    try {
        const response = await fetch('/api/auth/profile', {
            headers: { 'Authorization': `Bearer ${token}` }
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
        document.getElementById('userInitial').textContent = (currentUser.name || currentUser.email).charAt(0).toUpperCase();
    }
}

function toggleUserMenu() {
    document.getElementById('userMenu').classList.toggle('hidden');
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
        loadBeneficiaries(),
        loadTemplates(),
        loadScheduledTransfers(),
        loadTransferHistory()
    ]);
}

async function loadBeneficiaries() {
    try {
        const response = await apiCall('/beneficiaries');
        beneficiaries = response.beneficiaries || [];
        displayBeneficiaries();
        populateBeneficiarySelects();
    } catch (error) {
        console.error('Failed to load beneficiaries:', error);
        document.getElementById('beneficiariesList').innerHTML = `
            <div class="col-span-full text-center py-8 text-red-500">
                <i class="fas fa-exclamation-triangle text-3xl mb-2"></i>
                <p>Erreur de chargement</p>
            </div>
        `;
    }
}

async function loadTemplates() {
    try {
        const response = await apiCall('/templates');
        templates = response.templates || [];
        displayTemplates();
    } catch (error) {
        console.error('Failed to load templates:', error);
    }
}

async function loadScheduledTransfers() {
    try {
        const response = await apiCall('/scheduled');
        scheduledTransfers = response.transfers || [];
        displayScheduledTransfers();
    } catch (error) {
        console.error('Failed to load scheduled transfers:', error);
    }
}

async function loadTransferHistory() {
    try {
        const response = await apiCall('/history');
        transferHistory = response.history || [];
        displayTransferHistory();
    } catch (error) {
        console.error('Failed to load history:', error);
    }
}

// ====================================
// Display Functions
// ====================================
function displayBeneficiaries() {
    const container = document.getElementById('beneficiariesList');
    if (beneficiaries.length === 0) {
        container.innerHTML = `
            <div class="col-span-full text-center py-12 text-gray-500">
                <i class="fas fa-address-book text-4xl mb-3"></i>
                <p class="text-lg">Aucun bénéficiaire</p>
                <p class="text-sm mt-2">Ajoutez vos bénéficiaires favoris</p>
            </div>
        `;
        return;
    }

    container.innerHTML = beneficiaries.map(ben => `
        <div class="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
            <div class="flex items-center justify-between mb-4">
                <div class="flex items-center space-x-3">
                    <div class="w-12 h-12 bg-ggf rounded-full flex items-center justify-center text-white font-bold text-xl">
                        ${ben.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <h3 class="font-bold text-gray-800">${escapeHtml(ben.name)}</h3>
                        <p class="text-sm text-gray-500">${ben.is_favorite ? '<i class="fas fa-star text-gold mr-1"></i>Favori' : ''}</p>
                    </div>
                </div>
            </div>
            <div class="space-y-2 text-sm mb-4">
                <p class="text-gray-600 font-mono">${formatIBAN(ben.iban)}</p>
                ${ben.bic ? `<p class="text-gray-500">BIC: ${escapeHtml(ben.bic)}</p>` : ''}
            </div>
            <div class="flex space-x-2">
                <button onclick="quickTransferToBeneficiary(${ben.id})" 
                        class="flex-1 bg-ggf hover:bg-blue-800 text-white px-4 py-2 rounded-lg text-sm">
                    <i class="fas fa-paper-plane mr-1"></i>
                    Virer
                </button>
                <button onclick="toggleFavorite(${ben.id}, ${!ben.is_favorite})" 
                        class="px-4 py-2 ${ben.is_favorite ? 'bg-gold text-white' : 'bg-gray-100 text-gray-700'} hover:bg-gold hover:text-white rounded-lg text-sm">
                    <i class="fas fa-star"></i>
                </button>
                <button onclick="deleteBeneficiary(${ben.id})" 
                        class="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-sm">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

function displayTemplates() {
    const container = document.getElementById('templatesList');
    if (templates.length === 0) {
        container.innerHTML = `
            <div class="text-center py-12 text-gray-500">
                <i class="fas fa-bookmark text-4xl mb-3"></i>
                <p class="text-lg">Aucun modèle</p>
                <p class="text-sm mt-2">Créez des modèles pour vos virements récurrents</p>
            </div>
        `;
        return;
    }

    container.innerHTML = templates.map(tpl => `
        <div class="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
            <div class="flex items-center justify-between">
                <div class="flex-1">
                    <h3 class="font-bold text-gray-800 mb-1">${escapeHtml(tpl.template_name)}</h3>
                    <p class="text-sm text-gray-600 mb-2">${escapeHtml(tpl.beneficiary_name)}</p>
                    <p class="text-2xl font-bold text-ggf">${formatCurrency(tpl.amount)}</p>
                </div>
                <div class="flex space-x-2">
                    <button onclick="useTemplate(${tpl.id})" 
                            class="px-6 py-3 bg-ggf hover:bg-blue-800 text-white rounded-lg">
                        <i class="fas fa-play mr-2"></i>
                        Utiliser
                    </button>
                    <button onclick="deleteTemplate(${tpl.id})" 
                            class="px-4 py-3 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function displayScheduledTransfers() {
    const container = document.getElementById('scheduledList');
    if (scheduledTransfers.length === 0) {
        container.innerHTML = `
            <div class="text-center py-12 text-gray-500">
                <i class="fas fa-calendar-alt text-4xl mb-3"></i>
                <p class="text-lg">Aucun virement programmé</p>
            </div>
        `;
        return;
    }

    container.innerHTML = scheduledTransfers.map(transfer => {
        const statusColors = {
            active: 'bg-green-100 text-green-700',
            completed: 'bg-gray-100 text-gray-700',
            cancelled: 'bg-red-100 text-red-700'
        };

        return `
            <div class="bg-white rounded-lg shadow-md p-6">
                <div class="flex items-center justify-between mb-4">
                    <div class="flex-1">
                        <h3 class="font-bold text-gray-800">${escapeHtml(transfer.beneficiary_name)}</h3>
                        <p class="text-sm text-gray-500 capitalize">${escapeHtml(transfer.frequency)}</p>
                    </div>
                    <span class="px-3 py-1 ${statusColors[transfer.status] || 'bg-gray-100 text-gray-700'} text-xs rounded-full capitalize">
                        ${escapeHtml(transfer.status)}
                    </span>
                </div>
                <div class="grid grid-cols-3 gap-4 mb-4 text-sm">
                    <div>
                        <p class="text-gray-500">Montant</p>
                        <p class="font-bold text-ggf">${formatCurrency(transfer.amount)}</p>
                    </div>
                    <div>
                        <p class="text-gray-500">Début</p>
                        <p class="font-semibold text-gray-800">${formatDate(transfer.start_date)}</p>
                    </div>
                    <div>
                        <p class="text-gray-500">Fin</p>
                        <p class="font-semibold text-gray-800">${transfer.end_date ? formatDate(transfer.end_date) : 'Indéfini'}</p>
                    </div>
                </div>
                ${transfer.status === 'active' ? `
                    <button onclick="cancelScheduledTransfer(${transfer.id})" 
                            class="w-full px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-sm">
                        <i class="fas fa-times mr-2"></i>
                        Annuler
                    </button>
                ` : ''}
            </div>
        `;
    }).join('');
}

function displayTransferHistory() {
    const container = document.getElementById('historyList');
    if (transferHistory.length === 0) {
        container.innerHTML = `
            <div class="p-8 text-center text-gray-500">
                <i class="fas fa-inbox text-3xl mb-2"></i>
                <p>Aucun historique</p>
            </div>
        `;
        return;
    }

    container.innerHTML = transferHistory.map(tx => `
        <div class="p-4 hover:bg-gray-50 flex items-center justify-between">
            <div class="flex items-center space-x-4">
                <div class="w-12 h-12 rounded-full ${tx.status === 'completed' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'} flex items-center justify-center">
                    <i class="fas ${tx.status === 'completed' ? 'fa-check' : 'fa-clock'}"></i>
                </div>
                <div>
                    <p class="font-semibold text-gray-800">${escapeHtml(tx.beneficiary_name || 'Virement')}</p>
                    <p class="text-sm text-gray-500">
                        ${tx.transfer_type === 'instant' ? '<i class="fas fa-bolt text-blue-500 mr-1"></i>' : ''}
                        ${formatDateTime(tx.created_at)}
                    </p>
                </div>
            </div>
            <div class="text-right">
                <p class="font-bold text-gray-800">${formatCurrency(tx.amount)}</p>
                <p class="text-xs ${tx.status === 'completed' ? 'text-green-600' : 'text-gray-600'} capitalize">
                    ${escapeHtml(tx.status)}
                </p>
            </div>
        </div>
    `).join('');
}

// ====================================
// Tab Management
// ====================================
function switchTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(content => content.classList.add('hidden'));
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
function openInstantTransferModal() {
    document.getElementById('instantTransferForm').reset();
    populateBeneficiarySelects();
    openModal('instantTransferModal');
}

function openSplitPaymentModal() {
    document.getElementById('splitPaymentForm').reset();
    recipientCount = 0;
    document.getElementById('recipientsList').innerHTML = '';
    addRecipient();
    addRecipient();
    openModal('splitPaymentModal');
}

function openScheduledTransferModal() {
    document.getElementById('scheduledTransferForm').reset();
    populateBeneficiarySelects();
    openModal('scheduledTransferModal');
}

function openAddBeneficiaryModal() {
    document.getElementById('addBeneficiaryForm').reset();
    openModal('addBeneficiaryModal');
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
    // Instant Transfer
    document.getElementById('instantTransferForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = {
            beneficiary_id: parseInt(formData.get('beneficiary_id')),
            amount: parseFloat(formData.get('amount')),
            reference: formData.get('reference') || null
        };

        try {
            await apiCall('/instant', 'POST', data);
            showNotification('Virement instantané effectué avec succès', 'success');
            closeModal('instantTransferModal');
            await loadTransferHistory();
        } catch (error) {
            showNotification(error.message || 'Erreur lors du virement', 'error');
        }
    });

    // Split Payment
    document.getElementById('splitPaymentForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const recipients = [];
        
        document.querySelectorAll('#recipientsList .recipient-row').forEach(row => {
            const benId = row.querySelector('[name="recipient_beneficiary_id"]').value;
            const amount = row.querySelector('[name="recipient_amount"]').value;
            if (benId && amount) {
                recipients.push({
                    beneficiary_id: parseInt(benId),
                    amount: parseFloat(amount)
                });
            }
        });

        const data = {
            total_amount: parseFloat(formData.get('total_amount')),
            description: formData.get('description'),
            recipients
        };

        try {
            await apiCall('/split', 'POST', data);
            showNotification('Paiement partagé créé avec succès', 'success');
            closeModal('splitPaymentModal');
            await loadTransferHistory();
        } catch (error) {
            showNotification(error.message || 'Erreur lors de la création', 'error');
        }
    });

    // Scheduled Transfer
    document.getElementById('scheduledTransferForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = {
            beneficiary_id: parseInt(formData.get('beneficiary_id')),
            amount: parseFloat(formData.get('amount')),
            frequency: formData.get('frequency'),
            start_date: formData.get('start_date'),
            end_date: formData.get('end_date') || null
        };

        try {
            await apiCall('/scheduled', 'POST', data);
            showNotification('Virement programmé créé avec succès', 'success');
            closeModal('scheduledTransferModal');
            await loadScheduledTransfers();
        } catch (error) {
            showNotification(error.message || 'Erreur lors de la programmation', 'error');
        }
    });

    // Add Beneficiary
    document.getElementById('addBeneficiaryForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());

        try {
            await apiCall('/beneficiaries', 'POST', data);
            showNotification('Bénéficiaire ajouté avec succès', 'success');
            closeModal('addBeneficiaryModal');
            await loadBeneficiaries();
        } catch (error) {
            showNotification(error.message || 'Erreur lors de l\'ajout', 'error');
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
// Split Payment Recipients
// ====================================
function addRecipient() {
    recipientCount++;
    const recipientsList = document.getElementById('recipientsList');
    const recipientHTML = `
        <div class="recipient-row flex space-x-2">
            <select name="recipient_beneficiary_id" class="flex-1 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-600" required>
                <option value="">-- Bénéficiaire --</option>
                ${beneficiaries.map(b => `<option value="${b.id}">${escapeHtml(b.name)}</option>`).join('')}
            </select>
            <input type="number" name="recipient_amount" step="0.01" min="0.01" placeholder="Montant" class="w-32 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-600" required>
            <button type="button" onclick="this.parentElement.remove()" class="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    recipientsList.insertAdjacentHTML('beforeend', recipientHTML);
}

// ====================================
// Action Functions
// ====================================
function populateBeneficiarySelects() {
    ['instant_beneficiary', 'scheduled_beneficiary'].forEach(selectId => {
        const select = document.getElementById(selectId);
        if (select) {
            select.innerHTML = '<option value="">-- Sélectionner --</option>' +
                beneficiaries.map(b => `<option value="${b.id}">${escapeHtml(b.name)}</option>`).join('');
        }
    });
}

async function quickTransferToBeneficiary(beneficiaryId) {
    const amount = prompt('Montant du virement (€):');
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) return;

    try {
        await apiCall('/instant', 'POST', {
            beneficiary_id: beneficiaryId,
            amount: parseFloat(amount)
        });
        showNotification('Virement effectué avec succès', 'success');
        await loadTransferHistory();
    } catch (error) {
        showNotification(error.message || 'Erreur', 'error');
    }
}

async function toggleFavorite(beneficiaryId, isFavorite) {
    try {
        await apiCall(`/beneficiaries/${beneficiaryId}/favorite`, 'PUT', { is_favorite: isFavorite });
        showNotification(isFavorite ? 'Ajouté aux favoris' : 'Retiré des favoris', 'success');
        await loadBeneficiaries();
    } catch (error) {
        showNotification(error.message || 'Erreur', 'error');
    }
}

async function deleteBeneficiary(beneficiaryId) {
    if (!confirm('Supprimer ce bénéficiaire ?')) return;

    try {
        await apiCall(`/beneficiaries/${beneficiaryId}`, 'DELETE');
        showNotification('Bénéficiaire supprimé', 'success');
        await loadBeneficiaries();
    } catch (error) {
        showNotification(error.message || 'Erreur', 'error');
    }
}

async function useTemplate(templateId) {
    const template = templates.find(t => t.id === templateId);
    if (!template) return;

    if (confirm(`Effectuer un virement de ${formatCurrency(template.amount)} vers ${template.beneficiary_name} ?`)) {
        try {
            await apiCall(`/templates/${templateId}/execute`, 'POST');
            showNotification('Virement effectué depuis le modèle', 'success');
            await loadTransferHistory();
        } catch (error) {
            showNotification(error.message || 'Erreur', 'error');
        }
    }
}

async function deleteTemplate(templateId) {
    if (!confirm('Supprimer ce modèle ?')) return;

    try {
        await apiCall(`/templates/${templateId}`, 'DELETE');
        showNotification('Modèle supprimé', 'success');
        await loadTemplates();
    } catch (error) {
        showNotification(error.message || 'Erreur', 'error');
    }
}

async function cancelScheduledTransfer(transferId) {
    if (!confirm('Annuler ce virement programmé ?')) return;

    try {
        await apiCall(`/scheduled/${transferId}`, 'DELETE');
        showNotification('Virement annulé', 'success');
        await loadScheduledTransfers();
    } catch (error) {
        showNotification(error.message || 'Erreur', 'error');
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

function formatIBAN(iban) {
    return iban.match(/.{1,4}/g)?.join(' ') || iban;
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function formatDateTime(dateString) {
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
