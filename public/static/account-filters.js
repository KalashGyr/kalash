// =============================================
// GGF Banking - Account Filtering Module
// =============================================
// Smart filtering for account history & transactions
// Version: 2.0 | Date: 2026-05-01

const AccountFilters = {
  // State
  currentAccount: 'all',        // Current selected account filter
  currentCategory: 'all',       // Current category filter
  currentDateRange: 'all',      // Current date range filter
  allTransactions: [],          // Original unfiltered transactions
  accounts: [],                 // List of user accounts

  /**
   * Initialize the filtering module
   */
  init(accounts, transactions) {
    this.accounts = accounts || [];
    this.allTransactions = transactions || [];
    console.log(`🔍 Account Filters initialized: ${accounts.length} accounts, ${transactions.length} transactions`);
  },

  /**
   * Render filter controls UI
   */
  renderFilterControls() {
    return `
      <div class="bg-white rounded-xl shadow-sm p-4 mb-6">
        <div class="flex items-center justify-between flex-wrap gap-4">
          <!-- Account Filter -->
          <div class="flex items-center space-x-2">
            <label class="text-sm font-medium text-gray-700">
              <i class="fas fa-wallet mr-1"></i>
              Compte:
            </label>
            <select id="filter-account" onchange="AccountFilters.applyFilters()" 
                    class="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent">
              <option value="all">Tous les comptes</option>
              ${this.accounts.map(acc => `
                <option value="${acc.id}">
                  ${this.getAccountLabel(acc)} - ${this.formatCurrency(acc.balance)}
                </option>
              `).join('')}
            </select>
          </div>

          <!-- Category Filter -->
          <div class="flex items-center space-x-2">
            <label class="text-sm font-medium text-gray-700">
              <i class="fas fa-tag mr-1"></i>
              Catégorie:
            </label>
            <select id="filter-category" onchange="AccountFilters.applyFilters()" 
                    class="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent">
              <option value="all">Toutes</option>
              ${this.getUniqueCategories().map(cat => `
                <option value="${cat}">${this.formatCategory(cat)}</option>
              `).join('')}
            </select>
          </div>

          <!-- Date Range Filter -->
          <div class="flex items-center space-x-2">
            <label class="text-sm font-medium text-gray-700">
              <i class="fas fa-calendar mr-1"></i>
              Période:
            </label>
            <select id="filter-date" onchange="AccountFilters.applyFilters()" 
                    class="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent">
              <option value="all">Toutes</option>
              <option value="today">Aujourd'hui</option>
              <option value="week">Cette semaine</option>
              <option value="month">Ce mois</option>
              <option value="quarter">Ce trimestre</option>
              <option value="year">Cette année</option>
            </select>
          </div>

          <!-- Reset Button -->
          <button onclick="AccountFilters.resetFilters()" 
                  class="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg text-sm font-medium transition flex items-center space-x-2">
            <i class="fas fa-redo"></i>
            <span>Réinitialiser</span>
          </button>

          <!-- Results Count -->
          <div class="text-sm text-gray-600">
            <span id="filter-results-count">0</span> résultat(s)
          </div>
        </div>
      </div>
    `;
  },

  /**
   * Apply current filters and update display
   */
  applyFilters() {
    // Get filter values
    this.currentAccount = document.getElementById('filter-account')?.value || 'all';
    this.currentCategory = document.getElementById('filter-category')?.value || 'all';
    this.currentDateRange = document.getElementById('filter-date')?.value || 'all';

    // Filter transactions
    let filtered = [...this.allTransactions];

    // Apply account filter
    if (this.currentAccount !== 'all') {
      filtered = filtered.filter(tx => tx.account_id == this.currentAccount);
    }

    // Apply category filter
    if (this.currentCategory !== 'all') {
      filtered = filtered.filter(tx => tx.category === this.currentCategory);
    }

    // Apply date range filter
    if (this.currentDateRange !== 'all') {
      filtered = this.filterByDateRange(filtered, this.currentDateRange);
    }

    // Update results count
    document.getElementById('filter-results-count').textContent = filtered.length;

    // Re-render transaction table
    this.renderTransactionTable(filtered);

    // Update summary stats
    this.updateSummaryStats(filtered);

    console.log(`🔍 Filters applied: ${filtered.length}/${this.allTransactions.length} transactions`);
  },

  /**
   * Filter transactions by date range
   */
  filterByDateRange(transactions, range) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    return transactions.filter(tx => {
      const txDate = new Date(tx.execution_date);
      
      switch(range) {
        case 'today':
          return txDate >= today;
        
        case 'week':
          const weekAgo = new Date(today);
          weekAgo.setDate(weekAgo.getDate() - 7);
          return txDate >= weekAgo;
        
        case 'month':
          const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
          return txDate >= monthStart;
        
        case 'quarter':
          const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
          return txDate >= quarterStart;
        
        case 'year':
          const yearStart = new Date(now.getFullYear(), 0, 1);
          return txDate >= yearStart;
        
        default:
          return true;
      }
    });
  },

  /**
   * Reset all filters to default
   */
  resetFilters() {
    this.currentAccount = 'all';
    this.currentCategory = 'all';
    this.currentDateRange = 'all';

    // Reset UI
    if (document.getElementById('filter-account')) {
      document.getElementById('filter-account').value = 'all';
    }
    if (document.getElementById('filter-category')) {
      document.getElementById('filter-category').value = 'all';
    }
    if (document.getElementById('filter-date')) {
      document.getElementById('filter-date').value = 'all';
    }

    // Re-apply filters (will show all)
    this.applyFilters();

    console.log('🔍 Filters reset');
  },

  /**
   * Render filtered transaction table
   */
  renderTransactionTable(transactions) {
    const tbody = document.getElementById('transactions-table-body');
    if (!tbody) return;

    if (transactions.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" class="py-8 text-center">
            <i class="fas fa-filter text-4xl text-gray-300 mb-2"></i>
            <p class="text-gray-500">Aucune transaction trouvée avec ces filtres</p>
            <button onclick="AccountFilters.resetFilters()" 
                    class="mt-3 text-blue-600 hover:text-blue-700 text-sm font-medium">
              Réinitialiser les filtres
            </button>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = transactions.map(tx => `
      <tr class="border-b border-gray-50 hover:bg-gray-50 transition">
        <td class="py-3 pr-4">
          <span class="text-sm text-gray-700">${this.formatDate(tx.execution_date)}</span><br>
          <span class="text-xs text-gray-400">${this.formatTime(tx.execution_date)}</span>
        </td>
        <td class="py-3 pr-4">
          <div class="flex items-center gap-3">
            ${this.getCategoryIcon(tx.category)}
            <div>
              <p class="text-sm font-semibold text-gray-800">${tx.counterpart_name || tx.description}</p>
              <p class="text-xs text-gray-400">${tx.reference}</p>
            </div>
          </div>
        </td>
        <td class="py-3 pr-4">
          <span class="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-600 capitalize">
            ${this.formatCategory(tx.category)}
          </span>
        </td>
        <td class="py-3 pr-4">
          <span class="text-xs px-2 py-1 rounded-full ${tx.status === 'completed' ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'}">
            ${tx.status === 'completed' ? 'Complété' : 'En attente'}
          </span>
        </td>
        <td class="py-3 text-right font-bold text-sm ${tx.amount >= 0 ? 'text-green-600' : 'text-gray-800'}">
          ${tx.amount >= 0 ? '+' : ''}${this.formatCurrency(tx.amount)}
        </td>
      </tr>
    `).join('');
  },

  /**
   * Update summary statistics based on filtered transactions
   */
  updateSummaryStats(transactions) {
    const income = transactions.filter(tx => tx.amount > 0).reduce((sum, tx) => sum + tx.amount, 0);
    const expenses = transactions.filter(tx => tx.amount < 0).reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
    const net = income - expenses;

    const statsHtml = `
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div class="bg-green-50 rounded-xl p-4 border border-green-200">
          <p class="text-xs text-green-600 font-medium mb-1">Revenus</p>
          <p class="text-2xl font-bold text-green-700">+${this.formatCurrency(income)}</p>
        </div>
        <div class="bg-red-50 rounded-xl p-4 border border-red-200">
          <p class="text-xs text-red-600 font-medium mb-1">Dépenses</p>
          <p class="text-2xl font-bold text-red-700">-${this.formatCurrency(expenses)}</p>
        </div>
        <div class="bg-blue-50 rounded-xl p-4 border border-blue-200">
          <p class="text-xs text-blue-600 font-medium mb-1">Solde Net</p>
          <p class="text-2xl font-bold ${net >= 0 ? 'text-blue-700' : 'text-red-700'}">
            ${net >= 0 ? '+' : ''}${this.formatCurrency(net)}
          </p>
        </div>
      </div>
    `;

    const statsContainer = document.getElementById('filter-stats');
    if (statsContainer) {
      statsContainer.innerHTML = statsHtml;
    }
  },

  /**
   * Get unique categories from all transactions
   */
  getUniqueCategories() {
    const categories = new Set();
    this.allTransactions.forEach(tx => {
      if (tx.category) categories.add(tx.category);
    });
    return Array.from(categories).sort();
  },

  /**
   * Get account label (type + number)
   */
  getAccountLabel(account) {
    const typeLabel = account.account_type === 'checking' ? 'Compte Courant' : 'Compte Épargne';
    return `${typeLabel} (***${account.account_number.slice(-4)})`;
  },

  /**
   * Format category for display
   */
  formatCategory(category) {
    if (!category) return 'Autre';
    return category.charAt(0).toUpperCase() + category.slice(1).replace('_', ' ');
  },

  /**
   * Get category icon
   */
  getCategoryIcon(category) {
    const icons = {
      salary: 'fa-briefcase text-green-600',
      transfer: 'fa-exchange-alt text-blue-600',
      shopping: 'fa-shopping-cart text-purple-600',
      food: 'fa-utensils text-orange-600',
      transport: 'fa-car text-indigo-600',
      housing: 'fa-home text-teal-600',
      health: 'fa-heartbeat text-red-600',
      entertainment: 'fa-film text-pink-600',
      other: 'fa-circle text-gray-600'
    };
    const iconClass = icons[category] || icons.other;
    return `<i class="fas ${iconClass} text-lg"></i>`;
  },

  /**
   * Format currency
   */
  formatCurrency(amount) {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount);
  },

  /**
   * Format date
   */
  formatDate(dateStr) {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }).format(new Date(dateStr));
  },

  /**
   * Format time
   */
  formatTime(dateStr) {
    return new Intl.DateTimeFormat('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(dateStr));
  }
};

// Export for global use
if (typeof window !== 'undefined') {
  window.AccountFilters = AccountFilters;
}
