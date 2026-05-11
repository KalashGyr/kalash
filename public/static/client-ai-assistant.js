/**
 * GGF Banking - Client AI Assistant
 * Smart suggestions and personalized assistance for clients
 */

// Global Client AI State
const clientAIState = {
    suggestions: [],
    isLoading: false,
    lastUpdate: null
};

/**
 * Initialize Client AI Assistant
 */
window.initClientAI = function() {
    console.log('[CLIENT AI] Initializing AI Assistant...');
    
    // Load suggestions on page load
    loadClientSuggestions();
    
    // Auto-refresh every 5 minutes
    setInterval(loadClientSuggestions, 5 * 60 * 1000);
    
    // Add floating AI button
    addFloatingAIButton();
};

/**
 * Load Client AI Suggestions
 */
async function loadClientSuggestions() {
    if (clientAIState.isLoading) return;
    
    clientAIState.isLoading = true;
    
    try {
        const response = await fetch('/api/client/ai/suggestions', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        if (!response.ok) throw new Error('Failed to load suggestions');
        
        const data = await response.json();
        clientAIState.suggestions = data.suggestions || [];
        clientAIState.lastUpdate = new Date();
        
        // Display suggestions if any
        if (clientAIState.suggestions.length > 0) {
            displayClientSuggestions();
        }
        
    } catch (error) {
        console.error('[CLIENT AI] Error loading suggestions:', error);
    } finally {
        clientAIState.isLoading = false;
    }
}

/**
 * Display Client Suggestions
 */
function displayClientSuggestions() {
    // Find or create suggestion container
    let container = document.getElementById('clientAISuggestions');
    
    if (!container) {
        // Create container if it doesn't exist
        container = document.createElement('div');
        container.id = 'clientAISuggestions';
        container.className = 'fixed top-20 right-4 z-40 space-y-3 max-w-sm';
        document.body.appendChild(container);
    }
    
    // Filter urgent and high priority suggestions
    const urgentSuggestions = clientAIState.suggestions
        .filter(s => !s.is_dismissed && (s.priority === 'urgent' || s.priority === 'high'))
        .slice(0, 3);
    
    container.innerHTML = urgentSuggestions.map(suggestion => `
        <div class="client-suggestion-card bg-white rounded-xl shadow-2xl p-4 animate-slide-in-right" data-id="${suggestion.id}">
            <div class="flex items-start">
                <div class="flex-shrink-0 mr-3">
                    <div class="w-10 h-10 rounded-lg ${getSuggestionBgColor(suggestion.color)} flex items-center justify-center">
                        <i class="${suggestion.icon} ${getSuggestionTextColor(suggestion.color)}"></i>
                    </div>
                </div>
                <div class="flex-1">
                    <div class="flex items-start justify-between mb-2">
                        <h4 class="font-bold text-gray-800 text-sm">${suggestion.title}</h4>
                        <button onclick="dismissClientSuggestion(${suggestion.id})" class="text-gray-400 hover:text-gray-600 transition">
                            <i class="fas fa-times text-xs"></i>
                        </button>
                    </div>
                    <p class="text-gray-600 text-xs mb-3">${suggestion.description}</p>
                    ${suggestion.is_actionable ? `
                        <button onclick="executeClientSuggestion(${suggestion.id})" class="w-full text-center py-2 px-3 rounded-lg ${getSuggestionButtonColor(suggestion.color)} text-white text-xs font-semibold hover:shadow-lg transition">
                            ${suggestion.action_label}
                        </button>
                    ` : ''}
                </div>
            </div>
        </div>
    `).join('');
}

/**
 * Add Floating AI Button
 */
function addFloatingAIButton() {
    const button = document.createElement('button');
    button.id = 'floatingAIButton';
    button.className = 'fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-2xl hover:shadow-purple-500/50 transition-all duration-300 hover:scale-110';
    button.innerHTML = `
        <i class="fas fa-robot text-xl"></i>
        <span id="aiNotificationBadge" class="hidden absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
            0
        </span>
    `;
    button.onclick = openClientAIModal;
    
    document.body.appendChild(button);
    
    // Update badge count
    updateAIBadge();
}

/**
 * Update AI Notification Badge
 */
function updateAIBadge() {
    const badge = document.getElementById('aiNotificationBadge');
    if (!badge) return;
    
    const urgentCount = clientAIState.suggestions.filter(s => 
        !s.is_dismissed && (s.priority === 'urgent' || s.priority === 'high')
    ).length;
    
    if (urgentCount > 0) {
        badge.textContent = urgentCount;
        badge.classList.remove('hidden');
    } else {
        badge.classList.add('hidden');
    }
}

/**
 * Open Client AI Modal
 */
function openClientAIModal() {
    const modal = document.createElement('div');
    modal.id = 'clientAIModal';
    modal.className = 'fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in';
    
    modal.innerHTML = `
        <div class="bg-white rounded-3xl p-6 w-full max-w-4xl max-h-[80vh] flex flex-col animate-scale-up" onclick="event.stopPropagation()">
            <!-- Header -->
            <div class="flex items-center justify-between mb-6">
                <div>
                    <h3 class="text-2xl font-bold text-gray-800 flex items-center">
                        <span class="w-10 h-10 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center mr-3 text-white">
                            <i class="fas fa-robot"></i>
                        </span>
                        Assistant Personnel
                    </h3>
                    <p class="text-sm text-gray-500 ml-13">Votre assistant intelligent GGF Banking</p>
                </div>
                <button onclick="closeClientAIModal()" class="text-gray-400 hover:text-gray-600 transition">
                    <i class="fas fa-times text-2xl"></i>
                </button>
            </div>
            
            <!-- Tabs -->
            <div class="flex space-x-4 mb-6 border-b border-gray-200">
                <button onclick="switchClientAITab('suggestions')" class="client-ai-tab active pb-3 px-4 font-semibold text-purple-600 border-b-2 border-purple-600" data-tab="suggestions">
                    Suggestions
                    <span class="ml-2 px-2 py-1 rounded-full bg-purple-100 text-purple-600 text-xs">${clientAIState.suggestions.length}</span>
                </button>
                <button onclick="switchClientAITab('chat')" class="client-ai-tab pb-3 px-4 font-semibold text-gray-500 hover:text-gray-700" data-tab="chat">
                    Chat IA
                </button>
                <button onclick="switchClientAITab('insights')" class="client-ai-tab pb-3 px-4 font-semibold text-gray-500 hover:text-gray-700" data-tab="insights">
                    Analyses
                </button>
            </div>
            
            <!-- Tab Content -->
            <div class="flex-1 overflow-y-auto">
                <!-- Suggestions Tab -->
                <div id="clientAITabSuggestions" class="client-ai-tab-content">
                    <div class="space-y-4" id="clientAISuggestionsFullList">
                        ${renderClientSuggestionsList()}
                    </div>
                </div>
                
                <!-- Chat Tab -->
                <div id="clientAITabChat" class="client-ai-tab-content hidden">
                    <div id="clientChatMessages" class="space-y-4 mb-4 h-96 overflow-y-auto">
                        <div class="flex items-start">
                            <div class="w-8 h-8 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center mr-3 flex-shrink-0 text-white">
                                <i class="fas fa-robot text-sm"></i>
                            </div>
                            <div class="flex-1 bg-gray-100 rounded-xl p-3">
                                <p class="text-sm text-gray-700">Bonjour ! Comment puis-je vous aider aujourd'hui ?</p>
                                <div class="mt-3 flex flex-wrap gap-2">
                                    <button onclick="sendClientQuickMessage('Quel est mon solde ?')" class="text-xs px-3 py-1.5 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-700 transition">
                                        Mon solde
                                    </button>
                                    <button onclick="sendClientQuickMessage('Mes dernières transactions')" class="text-xs px-3 py-1.5 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-700 transition">
                                        Transactions récentes
                                    </button>
                                    <button onclick="sendClientQuickMessage('Comment activer 2FA ?')" class="text-xs px-3 py-1.5 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-700 transition">
                                        Activer 2FA
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="flex space-x-3">
                        <input 
                            type="text" 
                            id="clientChatInput" 
                            placeholder="Posez votre question..."
                            class="flex-1 border border-gray-300 rounded-xl px-4 py-3 text-gray-700 focus:outline-none focus:border-purple-500 transition"
                            onkeypress="if(event.key === 'Enter') sendClientAIMessage()"
                        />
                        <button 
                            onclick="sendClientAIMessage()" 
                            class="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold hover:shadow-xl transition-all duration-300">
                            <i class="fas fa-paper-plane"></i>
                        </button>
                    </div>
                </div>
                
                <!-- Insights Tab -->
                <div id="clientAITabInsights" class="client-ai-tab-content hidden">
                    <div class="text-center py-12 text-gray-500">
                        <i class="fas fa-chart-line text-5xl mb-4 text-gray-300"></i>
                        <p class="text-lg font-semibold mb-2">Analyses en cours de développement</p>
                        <p class="text-sm">Bientôt disponible : analyses personnalisées de vos finances</p>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    modal.addEventListener('click', () => closeClientAIModal());
}

function closeClientAIModal() {
    const modal = document.getElementById('clientAIModal');
    if (modal) modal.remove();
}

function switchClientAITab(tabName) {
    // Update tabs
    document.querySelectorAll('.client-ai-tab').forEach(tab => {
        if (tab.dataset.tab === tabName) {
            tab.classList.add('active', 'text-purple-600', 'border-b-2', 'border-purple-600');
            tab.classList.remove('text-gray-500');
        } else {
            tab.classList.remove('active', 'text-purple-600', 'border-b-2', 'border-purple-600');
            tab.classList.add('text-gray-500');
        }
    });
    
    // Update content
    document.querySelectorAll('.client-ai-tab-content').forEach(content => {
        content.classList.add('hidden');
    });
    document.getElementById(`clientAITab${tabName.charAt(0).toUpperCase() + tabName.slice(1)}`).classList.remove('hidden');
}

/**
 * Render Client Suggestions List
 */
function renderClientSuggestionsList() {
    if (clientAIState.suggestions.length === 0) {
        return `
            <div class="text-center py-12 text-gray-500">
                <i class="fas fa-check-circle text-5xl mb-4 text-green-400"></i>
                <p class="text-lg font-semibold mb-2">Tout va bien !</p>
                <p class="text-sm">Aucune suggestion pour le moment.</p>
            </div>
        `;
    }
    
    return clientAIState.suggestions.map(suggestion => `
        <div class="bg-gray-50 rounded-xl p-4 hover:bg-gray-100 transition" data-id="${suggestion.id}">
            <div class="flex items-start">
                <div class="flex-shrink-0 mr-3">
                    <div class="w-10 h-10 rounded-lg ${getSuggestionBgColor(suggestion.color)} flex items-center justify-center">
                        <i class="${suggestion.icon} ${getSuggestionTextColor(suggestion.color)}"></i>
                    </div>
                </div>
                <div class="flex-1">
                    <div class="flex items-start justify-between mb-2">
                        <div>
                            <h4 class="font-bold text-gray-800">${suggestion.title}</h4>
                            <span class="text-xs px-2 py-1 rounded-full ${getPriorityBadgeColor(suggestion.priority)}">${getPriorityLabel(suggestion.priority)}</span>
                        </div>
                        <button onclick="dismissClientSuggestion(${suggestion.id})" class="text-gray-400 hover:text-gray-600 transition">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    <p class="text-gray-600 text-sm mb-3">${suggestion.description}</p>
                    <div class="flex items-center justify-between">
                        <span class="text-xs text-gray-500">
                            <i class="fas fa-brain mr-1"></i>
                            Confiance: ${Math.round(suggestion.confidence_score * 100)}%
                        </span>
                        ${suggestion.is_actionable ? `
                            <button onclick="executeClientSuggestion(${suggestion.id})" class="py-2 px-4 rounded-lg ${getSuggestionButtonColor(suggestion.color)} text-white text-sm font-semibold hover:shadow-lg transition">
                                ${suggestion.action_label}
                            </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

/**
 * Dismiss Client Suggestion
 */
async function dismissClientSuggestion(id) {
    try {
        await fetch(`/api/client/ai/suggestions/${id}/dismiss`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        clientAIState.suggestions = clientAIState.suggestions.filter(s => s.id !== id);
        displayClientSuggestions();
        updateAIBadge();
        
        // Update modal if open
        const fullList = document.getElementById('clientAISuggestionsFullList');
        if (fullList) {
            fullList.innerHTML = renderClientSuggestionsList();
        }
        
    } catch (error) {
        console.error('[CLIENT AI] Error dismissing suggestion:', error);
    }
}

/**
 * Execute Client Suggestion Action
 */
function executeClientSuggestion(id) {
    const suggestion = clientAIState.suggestions.find(s => s.id === id);
    if (!suggestion || !suggestion.action_params) return;
    
    const params = JSON.parse(suggestion.action_params || '{}');
    
    if (suggestion.action_type === 'navigate') {
        if (params.page) {
            closeClientAIModal();
            // Navigate to page (depends on your routing system)
            window.location.href = `/${params.page}`;
        }
    }
}

/**
 * Client AI Chat Functions
 */
async function sendClientAIMessage() {
    const input = document.getElementById('clientChatInput');
    const message = input.value.trim();
    
    if (!message) return;
    
    input.value = '';
    
    // Add user message
    addClientChatMessage(message, 'user');
    
    try {
        const response = await fetch('/api/client/ai/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ message })
        });
        
        const data = await response.json();
        
        addClientChatMessage(data.response, 'ai', data.confidence);
        
    } catch (error) {
        console.error('[CLIENT AI] Chat error:', error);
        addClientChatMessage('Désolé, une erreur est survenue.', 'ai');
    }
}

function sendClientQuickMessage(message) {
    document.getElementById('clientChatInput').value = message;
    sendClientAIMessage();
}

function addClientChatMessage(message, sender, confidence = null) {
    const container = document.getElementById('clientChatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = 'flex items-start animate-slide-up';
    
    if (sender === 'user') {
        messageDiv.classList.add('justify-end');
        messageDiv.innerHTML = `
            <div class="bg-purple-500 text-white rounded-xl p-3 max-w-md">
                <p class="text-sm">${escapeHtml(message)}</p>
            </div>
            <div class="w-8 h-8 rounded-lg bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center ml-3 flex-shrink-0 text-white">
                <i class="fas fa-user text-sm"></i>
            </div>
        `;
    } else {
        messageDiv.innerHTML = `
            <div class="w-8 h-8 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center mr-3 flex-shrink-0 text-white">
                <i class="fas fa-robot text-sm"></i>
            </div>
            <div class="bg-gray-100 rounded-xl p-3 max-w-md">
                <p class="text-sm text-gray-700">${escapeHtml(message)}</p>
                ${confidence !== null ? `<p class="text-xs text-gray-500 mt-2">Confiance: ${Math.round(confidence * 100)}%</p>` : ''}
            </div>
        `;
    }
    
    container.appendChild(messageDiv);
    container.scrollTop = container.scrollHeight;
}

/**
 * Helper Functions
 */
function getSuggestionBgColor(color) {
    const colors = {
        'blue': 'bg-blue-100',
        'green': 'bg-green-100',
        'yellow': 'bg-yellow-100',
        'red': 'bg-red-100',
        'purple': 'bg-purple-100',
        'orange': 'bg-orange-100'
    };
    return colors[color] || 'bg-gray-100';
}

function getSuggestionTextColor(color) {
    const colors = {
        'blue': 'text-blue-600',
        'green': 'text-green-600',
        'yellow': 'text-yellow-600',
        'red': 'text-red-600',
        'purple': 'text-purple-600',
        'orange': 'text-orange-600'
    };
    return colors[color] || 'text-gray-600';
}

function getSuggestionButtonColor(color) {
    const colors = {
        'blue': 'bg-blue-500 hover:bg-blue-600',
        'green': 'bg-green-500 hover:bg-green-600',
        'yellow': 'bg-yellow-500 hover:bg-yellow-600',
        'red': 'bg-red-500 hover:bg-red-600',
        'purple': 'bg-purple-500 hover:bg-purple-600',
        'orange': 'bg-orange-500 hover:bg-orange-600'
    };
    return colors[color] || 'bg-gray-500 hover:bg-gray-600';
}

function getPriorityLabel(priority) {
    const labels = {
        'low': 'Faible',
        'medium': 'Moyenne',
        'high': 'Haute',
        'urgent': 'Urgent'
    };
    return labels[priority] || priority;
}

function getPriorityBadgeColor(priority) {
    const colors = {
        'low': 'bg-gray-200 text-gray-700',
        'medium': 'bg-blue-100 text-blue-700',
        'high': 'bg-yellow-100 text-yellow-700',
        'urgent': 'bg-red-100 text-red-700'
    };
    return colors[priority] || 'bg-gray-200 text-gray-700';
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Auto-initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initClientAI);
} else {
    initClientAI();
}
