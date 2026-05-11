// ====================================
// GGF Banking - Client Accounts Frontend
// Module 7: Sub-Accounts & Savings
// ====================================

const ClientAccounts = {
    state: {
        subAccounts: [],
        savingsGoals: [],
        interestRates: []
    },

    init() {
        this.renderUI();
        this.loadData();
    },

    async loadData() {
        try {
            await Promise.all([
                this.loadSubAccounts(),
                this.loadSavingsGoals(),
                this.loadInterestRates()
            ]);
        } catch (error) {
            console.error('Error loading data:', error);
        }
    },

    async loadSubAccounts() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/client/accounts/sub-accounts', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const result = await response.json();
                this.state.subAccounts = result.data || [];
                this.renderSubAccounts();
            }
        } catch (error) {
            console.error('Error:', error);
        }
    },

    async loadSavingsGoals() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/client/accounts/savings-goals', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const result = await response.json();
                this.state.savingsGoals = result.data || [];
                this.renderSavingsGoals();
            }
        } catch (error) {
            console.error('Error:', error);
        }
    },

    async loadInterestRates() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/client/accounts/interest-rates', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const result = await response.json();
                this.state.interestRates = result.data || [];
                this.renderInterestRates();
            }
        } catch (error) {
            console.error('Error:', error);
        }
    },

    renderUI() {
        const container = document.getElementById('accounts-container');
        container.innerHTML = `
            <!-- Tabs -->
            <div class="bg-white rounded-lg shadow-sm mb-6">
                <div class="border-b border-gray-200">
                    <nav class="flex space-x-8 px-6">
                        <button onclick="ClientAccounts.switchTab('sub-accounts')" class="acc-tab active" data-tab="sub-accounts">
                            <i class="fas fa-wallet mr-2"></i> Sous-Comptes
                        </button>
                        <button onclick="ClientAccounts.switchTab('savings')" class="acc-tab" data-tab="savings">
                            <i class="fas fa-bullseye mr-2"></i> Objectifs Épargne
                        </button>
                        <button onclick="ClientAccounts.switchTab('calculator')" class="acc-tab" data-tab="calculator">
                            <i class="fas fa-calculator mr-2"></i> Calculateurs
                        </button>
                    </nav>
                </div>
            </div>

            <!-- Tab: Sub-Accounts -->
            <div id="tab-sub-accounts" class="tab-content">
                <div class="bg-white rounded-lg shadow-sm p-6 mb-6">
                    <div class="flex justify-between items-center mb-4">
                        <h3 class="text-lg font-semibold">Mes Sous-Comptes</h3>
                        <button onclick="ClientAccounts.showCreateSubAccount()" class="bg-ggf-600 text-white px-4 py-2 rounded-lg hover:bg-ggf-700">
                            <i class="fas fa-plus mr-2"></i> Nouveau Sous-Compte
                        </button>
                    </div>
                    <div id="sub-accounts-list"></div>
                </div>

                <!-- Create Form (hidden) -->
                <div id="create-sub-account-form" class="hidden bg-white rounded-lg shadow-sm p-6 mb-6">
                    <h3 class="text-lg font-semibold mb-4">Créer un Sous-Compte</h3>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                            <label class="block text-sm font-medium mb-2">Nom</label>
                            <input type="text" id="sub-name" class="w-full px-3 py-2 border rounded-lg" placeholder="Ex: Vacances 2026">
                        </div>
                        <div>
                            <label class="block text-sm font-medium mb-2">Type</label>
                            <select id="sub-type" class="w-full px-3 py-2 border rounded-lg">
                                <option value="savings_goal">Objectif d'épargne</option>
                                <option value="project">Projet</option>
                                <option value="emergency">Fonds d'urgence</option>
                                <option value="custom">Personnalisé</option>
                            </select>
                        </div>
                    </div>
                    <div class="mb-4">
                        <label class="block text-sm font-medium mb-2">Montant cible (optionnel)</label>
                        <input type="number" id="sub-target" class="w-full px-3 py-2 border rounded-lg" placeholder="0.00">
                    </div>
                    <div class="flex space-x-3">
                        <button onclick="ClientAccounts.createSubAccount()" class="bg-ggf-600 text-white px-6 py-2 rounded-lg hover:bg-ggf-700">
                            <i class="fas fa-save mr-2"></i> Créer
                        </button>
                        <button onclick="ClientAccounts.hideCreateSubAccount()" class="bg-gray-500 text-white px-6 py-2 rounded-lg hover:bg-gray-600">
                            Annuler
                        </button>
                    </div>
                </div>
            </div>

            <!-- Tab: Savings Goals -->
            <div id="tab-savings" class="tab-content hidden">
                <div class="bg-white rounded-lg shadow-sm p-6 mb-6">
                    <div class="flex justify-between items-center mb-4">
                        <h3 class="text-lg font-semibold">Objectifs d'Épargne</h3>
                        <button onclick="ClientAccounts.showCreateGoal()" class="bg-ggf-600 text-white px-4 py-2 rounded-lg hover:bg-ggf-700">
                            <i class="fas fa-plus mr-2"></i> Nouvel Objectif
                        </button>
                    </div>
                    <div id="savings-goals-list"></div>
                </div>

                <!-- Create Goal Form -->
                <div id="create-goal-form" class="hidden bg-white rounded-lg shadow-sm p-6">
                    <h3 class="text-lg font-semibold mb-4">Créer un Objectif</h3>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                            <label class="block text-sm font-medium mb-2">Nom</label>
                            <input type="text" id="goal-name" class="w-full px-3 py-2 border rounded-lg">
                        </div>
                        <div>
                            <label class="block text-sm font-medium mb-2">Montant Cible</label>
                            <input type="number" id="goal-target" class="w-full px-3 py-2 border rounded-lg">
                        </div>
                    </div>
                    <div class="mb-4">
                        <label class="block text-sm font-medium mb-2">Description</label>
                        <textarea id="goal-desc" rows="2" class="w-full px-3 py-2 border rounded-lg"></textarea>
                    </div>
                    <div class="flex space-x-3">
                        <button onclick="ClientAccounts.createGoal()" class="bg-ggf-600 text-white px-6 py-2 rounded-lg">
                            Créer
                        </button>
                        <button onclick="ClientAccounts.hideCreateGoal()" class="bg-gray-500 text-white px-6 py-2 rounded-lg">
                            Annuler
                        </button>
                    </div>
                </div>
            </div>

            <!-- Tab: Calculator -->
            <div id="tab-calculator" class="tab-content hidden">
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <!-- Interest Calculator -->
                    <div class="bg-white rounded-lg shadow-sm p-6">
                        <h3 class="text-lg font-semibold mb-4">
                            <i class="fas fa-percentage text-ggf-600 mr-2"></i>
                            Calculateur d'Intérêts
                        </h3>
                        <div class="mb-4">
                            <label class="block text-sm font-medium mb-2">Montant</label>
                            <input type="number" id="calc-balance" class="w-full px-3 py-2 border rounded-lg" value="10000">
                        </div>
                        <div class="mb-4">
                            <label class="block text-sm font-medium mb-2">Période (mois)</label>
                            <input type="number" id="calc-months" class="w-full px-3 py-2 border rounded-lg" value="12">
                        </div>
                        <button onclick="ClientAccounts.calculateInterest()" class="w-full bg-ggf-600 text-white px-4 py-2 rounded-lg hover:bg-ggf-700">
                            Calculer
                        </button>
                        <div id="interest-result" class="mt-4 p-4 bg-gray-50 rounded-lg hidden"></div>
                    </div>

                    <!-- Interest Rates Info -->
                    <div class="bg-white rounded-lg shadow-sm p-6">
                        <h3 class="text-lg font-semibold mb-4">
                            <i class="fas fa-chart-line text-ggf-600 mr-2"></i>
                            Taux d'Intérêts
                        </h3>
                        <div id="interest-rates-list"></div>
                    </div>
                </div>
            </div>
        `;
        this.addTabStyles();
    },

    renderSubAccounts() {
        const container = document.getElementById('sub-accounts-list');
        if (this.state.subAccounts.length === 0) {
            container.innerHTML = '<p class="text-center text-gray-400 py-8">Aucun sous-compte</p>';
            return;
        }

        container.innerHTML = this.state.subAccounts.map(acc => `
            <div class="border rounded-lg p-4 mb-4 hover:shadow-md transition">
                <div class="flex justify-between items-start">
                    <div class="flex-1">
                        <div class="flex items-center space-x-3 mb-2">
                            <i class="fas fa-${acc.icon || 'piggy-bank'} text-2xl" style="color: ${acc.color}"></i>
                            <div>
                                <h4 class="font-semibold text-lg">${acc.sub_account_name}</h4>
                                <span class="text-xs text-gray-500">${acc.sub_account_type}</span>
                            </div>
                        </div>
                        <div class="flex items-center space-x-4 mt-3">
                            <div>
                                <p class="text-2xl font-bold text-ggf-600">${this.formatCurrency(acc.current_balance)}</p>
                                ${acc.target_amount > 0 ? `<p class="text-xs text-gray-500">Objectif: ${this.formatCurrency(acc.target_amount)}</p>` : ''}
                            </div>
                        </div>
                        ${acc.target_amount > 0 ? `
                            <div class="mt-3">
                                <div class="w-full bg-gray-200 rounded-full h-2">
                                    <div class="bg-ggf-600 h-2 rounded-full" style="width: ${Math.min((acc.current_balance / acc.target_amount) * 100, 100)}%"></div>
                                </div>
                                <p class="text-xs text-gray-500 mt-1">${Math.round((acc.current_balance / acc.target_amount) * 100)}% atteint</p>
                            </div>
                        ` : ''}
                    </div>
                    <div class="flex flex-col space-y-2">
                        <button onclick="ClientAccounts.showTransferModal(${acc.id}, 'to')" class="text-sm bg-green-100 text-green-700 px-3 py-1 rounded hover:bg-green-200">
                            <i class="fas fa-arrow-down mr-1"></i> Ajouter
                        </button>
                        <button onclick="ClientAccounts.showTransferModal(${acc.id}, 'from')" class="text-sm bg-blue-100 text-blue-700 px-3 py-1 rounded hover:bg-blue-200">
                            <i class="fas fa-arrow-up mr-1"></i> Retirer
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    },

    renderSavingsGoals() {
        const container = document.getElementById('savings-goals-list');
        if (this.state.savingsGoals.length === 0) {
            container.innerHTML = '<p class="text-center text-gray-400 py-8">Aucun objectif</p>';
            return;
        }

        container.innerHTML = this.state.savingsGoals.map(goal => {
            const progress = (goal.current_amount / goal.target_amount) * 100;
            return `
                <div class="border rounded-lg p-4 mb-4">
                    <div class="flex justify-between items-start mb-3">
                        <div>
                            <h4 class="font-semibold text-lg">${goal.goal_name}</h4>
                            ${goal.goal_description ? `<p class="text-sm text-gray-600">${goal.goal_description}</p>` : ''}
                        </div>
                        <span class="px-3 py-1 text-xs rounded-full ${goal.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}">
                            ${goal.status}
                        </span>
                    </div>
                    <div class="mb-3">
                        <div class="flex justify-between text-sm mb-1">
                            <span>${this.formatCurrency(goal.current_amount)}</span>
                            <span>${this.formatCurrency(goal.target_amount)}</span>
                        </div>
                        <div class="w-full bg-gray-200 rounded-full h-3">
                            <div class="bg-gradient-to-r from-ggf-500 to-ggf-600 h-3 rounded-full transition-all" style="width: ${Math.min(progress, 100)}%"></div>
                        </div>
                        <p class="text-xs text-gray-500 mt-1">${Math.round(progress)}% complété</p>
                    </div>
                </div>
            `;
        }).join('');
    },

    renderInterestRates() {
        const container = document.getElementById('interest-rates-list');
        const rates = this.state.interestRates.filter(r => r.account_type === 'savings');
        
        if (rates.length === 0) {
            container.innerHTML = '<p class="text-center text-gray-400 py-4">Aucun taux</p>';
            return;
        }

        container.innerHTML = rates.map(rate => `
            <div class="flex justify-between items-center p-3 border-b last:border-b-0">
                <div>
                    <p class="font-medium">${rate.tier_name}</p>
                    <p class="text-xs text-gray-500">Min: ${this.formatCurrency(rate.min_balance)}</p>
                </div>
                <div class="text-right">
                    <p class="text-2xl font-bold text-ggf-600">${rate.rate_percentage}%</p>
                    <p class="text-xs text-gray-500">annuel</p>
                </div>
            </div>
        `).join('');
    },

    async createSubAccount() {
        const name = document.getElementById('sub-name').value;
        const type = document.getElementById('sub-type').value;
        const target = parseFloat(document.getElementById('sub-target').value) || 0;

        if (!name) {
            alert('Nom requis');
            return;
        }

        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/client/accounts/sub-accounts', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    parent_account_id: 1, // TODO: Get from user's main account
                    sub_account_name: name,
                    sub_account_type: type,
                    target_amount: target
                })
            });

            if (response.ok) {
                alert('✅ Sous-compte créé');
                this.hideCreateSubAccount();
                this.loadSubAccounts();
            } else {
                alert('❌ Erreur');
            }
        } catch (error) {
            console.error('Error:', error);
            alert('❌ Erreur réseau');
        }
    },

    async createGoal() {
        const name = document.getElementById('goal-name').value;
        const target = parseFloat(document.getElementById('goal-target').value);
        const desc = document.getElementById('goal-desc').value;

        if (!name || !target || target <= 0) {
            alert('Nom et montant requis');
            return;
        }

        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/client/accounts/savings-goals', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    goal_name: name,
                    target_amount: target,
                    goal_description: desc
                })
            });

            if (response.ok) {
                alert('✅ Objectif créé');
                this.hideCreateGoal();
                this.loadSavingsGoals();
            } else {
                alert('❌ Erreur');
            }
        } catch (error) {
            console.error('Error:', error);
        }
    },

    async calculateInterest() {
        const balance = parseFloat(document.getElementById('calc-balance').value);
        const months = parseInt(document.getElementById('calc-months').value);

        if (!balance || !months) {
            alert('Montant et période requis');
            return;
        }

        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/client/accounts/interest-calculator', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    account_type: 'savings',
                    balance: balance,
                    period_months: months
                })
            });

            if (response.ok) {
                const result = await response.json();
                const data = result.data;
                
                document.getElementById('interest-result').classList.remove('hidden');
                document.getElementById('interest-result').innerHTML = `
                    <div class="text-center">
                        <p class="text-sm text-gray-600 mb-2">Taux appliqué: <strong>${data.interest_rate}%</strong> (${data.tier_name})</p>
                        <p class="text-sm text-gray-600 mb-2">Intérêts estimés: <strong class="text-green-600">${this.formatCurrency(data.estimated_interest)}</strong></p>
                        <p class="text-lg font-bold text-ggf-600">Solde final: ${this.formatCurrency(data.final_balance)}</p>
                    </div>
                `;
            }
        } catch (error) {
            console.error('Error:', error);
        }
    },

    showTransferModal(subAccountId, direction) {
        const amount = prompt(direction === 'to' ? 'Montant à ajouter:' : 'Montant à retirer:');
        if (!amount || parseFloat(amount) <= 0) return;

        this.transferSubAccount(subAccountId, parseFloat(amount), direction);
    },

    async transferSubAccount(subAccountId, amount, direction) {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`/api/client/accounts/sub-accounts/${subAccountId}/transfer`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    amount: amount,
                    direction: direction === 'to' ? 'to_sub' : 'from_sub'
                })
            });

            if (response.ok) {
                alert('✅ Transfert effectué');
                this.loadSubAccounts();
            } else {
                const result = await response.json();
                alert('❌ ' + (result.message || 'Erreur'));
            }
        } catch (error) {
            console.error('Error:', error);
            alert('❌ Erreur réseau');
        }
    },

    switchTab(tab) {
        document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
        document.querySelectorAll('.acc-tab').forEach(el => el.classList.remove('active'));
        
        document.getElementById(`tab-${tab}`).classList.remove('hidden');
        document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
    },

    showCreateSubAccount() {
        document.getElementById('create-sub-account-form').classList.remove('hidden');
    },

    hideCreateSubAccount() {
        document.getElementById('create-sub-account-form').classList.add('hidden');
        document.getElementById('sub-name').value = '';
        document.getElementById('sub-target').value = '';
    },

    showCreateGoal() {
        document.getElementById('create-goal-form').classList.remove('hidden');
    },

    hideCreateGoal() {
        document.getElementById('create-goal-form').classList.add('hidden');
        document.getElementById('goal-name').value = '';
        document.getElementById('goal-target').value = '';
        document.getElementById('goal-desc').value = '';
    },

    formatCurrency(amount) {
        return new Intl.NumberFormat('fr-FR', {
            style: 'currency',
            currency: 'EUR'
        }).format(amount || 0);
    },

    addTabStyles() {
        const style = document.createElement('style');
        style.textContent = `
            .acc-tab {
                padding: 1rem; font-size: 0.875rem; font-weight: 500;
                color: #6b7280; border-bottom: 2px solid transparent; transition: all 0.2s;
            }
            .acc-tab:hover { color: #374151; border-color: #d1d5db; }
            .acc-tab.active { color: #0284c7; border-color: #0284c7; }
        `;
        document.head.appendChild(style);
    }
};

// Auto-init
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => ClientAccounts.init());
} else {
    ClientAccounts.init();
}
