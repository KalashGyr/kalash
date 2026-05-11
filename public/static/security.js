// ====================================
// GGF Banking - Security Client UI
// Module 10: 2FA, PIN, Biometric, Alerts, Sessions
// ====================================

const API_BASE = '/api/client/security';
let currentUser = null;
let securitySettings = null;
let trustedDevices = [];
let securityAlerts = [];
let activeSessions = [];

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
        loadSecuritySettings(),
        loadTrustedDevices(),
        loadSecurityAlerts(),
        loadActiveSessions()
    ]);
    calculateSecurityScore();
}

async function loadSecuritySettings() {
    try {
        const response = await apiCall('/settings');
        securitySettings = response.settings || {};
        update2FAStatus();
        updatePINStatus();
    } catch (error) {
        console.error('Failed to load security settings:', error);
    }
}

async function loadTrustedDevices() {
    try {
        const response = await apiCall('/trusted-devices');
        trustedDevices = response.devices || [];
        displayTrustedDevices();
    } catch (error) {
        console.error('Failed to load devices:', error);
    }
}

async function loadSecurityAlerts() {
    try {
        const response = await apiCall('/alerts');
        securityAlerts = response.alerts || [];
        displaySecurityAlerts();
    } catch (error) {
        console.error('Failed to load alerts:', error);
    }
}

async function loadActiveSessions() {
    try {
        const response = await apiCall('/sessions');
        activeSessions = response.sessions || [];
        displayActiveSessions();
    } catch (error) {
        console.error('Failed to load sessions:', error);
    }
}

// ====================================
// Security Score
// ====================================
function calculateSecurityScore() {
    let score = 0;
    
    // Base score: 20 points
    score += 20;
    
    // 2FA enabled: +30 points
    if (securitySettings?.twofa_enabled) score += 30;
    
    // PIN configured: +20 points
    if (securitySettings?.pin_enabled) score += 20;
    
    // Biometric enabled: +15 points
    if (securitySettings?.biometric_enabled) score += 15;
    
    // Trusted devices: +5 points per device (max 15)
    score += Math.min(trustedDevices.length * 5, 15);
    
    document.getElementById('securityScore').textContent = `${score}/100`;
    
    // Update security level
    let level = 'Faible';
    let color = 'text-red-300';
    if (score >= 80) {
        level = 'Excellent';
        color = 'text-green-300';
    } else if (score >= 60) {
        level = 'Bon';
        color = 'text-blue-300';
    } else if (score >= 40) {
        level = 'Moyen';
        color = 'text-yellow-300';
    }
    
    document.getElementById('securityLevel').textContent = `Niveau: ${level}`;
    document.getElementById('securityLevel').className = `text-sm mt-2 ${color}`;
    
    // Update circular progress
    const circumference = 2 * Math.PI * 56; // radius = 56
    const offset = circumference - (score / 100) * circumference;
    document.getElementById('securityCircle').style.strokeDashoffset = offset;
}

// ====================================
// 2FA Management
// ====================================
function update2FAStatus() {
    const isEnabled = securitySettings?.twofa_enabled;
    const toggle = document.getElementById('2faToggle');
    const status = document.getElementById('2faStatus');
    const setupArea = document.getElementById('2faSetupArea');
    const activeArea = document.getElementById('2faActiveArea');
    
    toggle.checked = isEnabled;
    
    if (isEnabled) {
        status.className = 'px-3 py-1 bg-green-100 text-green-700 text-sm rounded-full';
        status.innerHTML = '<i class="fas fa-check-circle mr-1"></i>Activé';
        setupArea.classList.add('hidden');
        activeArea.classList.remove('hidden');
        
        if (securitySettings.twofa_enabled_at) {
            document.getElementById('2faActiveSince').textContent = formatDate(securitySettings.twofa_enabled_at);
        }
        
        // Display backup codes
        if (securitySettings.backup_codes) {
            displayBackupCodes(securitySettings.backup_codes);
        }
    } else {
        status.className = 'px-3 py-1 bg-red-100 text-red-700 text-sm rounded-full';
        status.innerHTML = '<i class="fas fa-times-circle mr-1"></i>Désactivé';
        setupArea.classList.add('hidden');
        activeArea.classList.add('hidden');
    }
}

async function toggle2FA() {
    const toggle = document.getElementById('2faToggle');
    
    if (toggle.checked) {
        // Enable 2FA - show setup
        try {
            const response = await apiCall('/2fa/setup', 'POST');
            
            // Display QR code (mock for now)
            document.getElementById('2faSetupArea').classList.remove('hidden');
            document.getElementById('qrCodeArea').innerHTML = `
                <img src="${response.qr_code_url || 'data:image/png;base64,iVBORw0KG...'}" 
                     alt="QR Code" class="w-full h-full object-contain">
            `;
            
            showNotification('Scannez le QR code avec votre app d\'authentification', 'info');
        } catch (error) {
            toggle.checked = false;
            showNotification(error.message || 'Erreur lors de la configuration', 'error');
        }
    } else {
        // Disable 2FA
        if (!confirm('Êtes-vous sûr de vouloir désactiver 2FA ? Cela réduira la sécurité de votre compte.')) {
            toggle.checked = true;
            return;
        }
        
        try {
            await apiCall('/2fa/disable', 'POST');
            securitySettings.twofa_enabled = false;
            update2FAStatus();
            calculateSecurityScore();
            showNotification('2FA désactivé', 'success');
        } catch (error) {
            toggle.checked = true;
            showNotification(error.message || 'Erreur', 'error');
        }
    }
}

async function verify2FA() {
    const code = document.getElementById('2faVerifyCode').value;
    
    if (!/^\d{6}$/.test(code)) {
        showNotification('Code invalide (6 chiffres requis)', 'error');
        return;
    }
    
    try {
        const response = await apiCall('/2fa/verify', 'POST', { code });
        
        securitySettings.twofa_enabled = true;
        securitySettings.twofa_enabled_at = new Date().toISOString();
        securitySettings.backup_codes = response.backup_codes;
        
        update2FAStatus();
        calculateSecurityScore();
        showNotification('2FA activé avec succès !', 'success');
    } catch (error) {
        showNotification(error.message || 'Code incorrect', 'error');
    }
}

function displayBackupCodes(codes) {
    const container = document.getElementById('backupCodesList');
    container.innerHTML = codes.map(code => `
        <div class="p-2 bg-gray-50 rounded text-center">${code}</div>
    `).join('');
}

async function regenerateBackupCodes() {
    if (!confirm('Régénérer les codes de secours ? Les anciens codes ne fonctionneront plus.')) return;
    
    try {
        const response = await apiCall('/2fa/regenerate-backup', 'POST');
        securitySettings.backup_codes = response.backup_codes;
        displayBackupCodes(response.backup_codes);
        showNotification('Codes régénérés', 'success');
    } catch (error) {
        showNotification(error.message || 'Erreur', 'error');
    }
}

// ====================================
// PIN Management
// ====================================
function updatePINStatus() {
    const isEnabled = securitySettings?.pin_enabled;
    const status = document.getElementById('pinStatus');
    const setupArea = document.getElementById('pinSetupArea');
    const activeArea = document.getElementById('pinActiveArea');
    
    if (isEnabled) {
        status.className = 'px-3 py-1 bg-green-100 text-green-700 text-sm rounded-full';
        status.innerHTML = '<i class="fas fa-check-circle mr-1"></i>Configuré';
        setupArea.classList.add('hidden');
        activeArea.classList.remove('hidden');
    } else {
        status.className = 'px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full';
        status.innerHTML = 'Non configuré';
        setupArea.classList.remove('hidden');
        activeArea.classList.add('hidden');
    }
}

async function setupPin() {
    const newPin = document.getElementById('newPin').value;
    const confirmPin = document.getElementById('confirmPin').value;
    
    if (!/^\d{4}$/.test(newPin)) {
        showNotification('Le PIN doit contenir 4 chiffres', 'error');
        return;
    }
    
    if (newPin !== confirmPin) {
        showNotification('Les codes PIN ne correspondent pas', 'error');
        return;
    }
    
    try {
        await apiCall('/pin/setup', 'POST', { pin: newPin });
        
        securitySettings.pin_enabled = true;
        updatePINStatus();
        calculateSecurityScore();
        
        document.getElementById('newPin').value = '';
        document.getElementById('confirmPin').value = '';
        
        showNotification('Code PIN configuré avec succès', 'success');
    } catch (error) {
        showNotification(error.message || 'Erreur lors de la configuration', 'error');
    }
}

async function changePin() {
    const currentPin = prompt('Code PIN actuel:');
    if (!currentPin) return;
    
    const newPin = prompt('Nouveau code PIN (4 chiffres):');
    if (!newPin || !/^\d{4}$/.test(newPin)) {
        showNotification('Code PIN invalide', 'error');
        return;
    }
    
    try {
        await apiCall('/pin/change', 'POST', { current_pin: currentPin, new_pin: newPin });
        showNotification('Code PIN modifié', 'success');
    } catch (error) {
        showNotification(error.message || 'Erreur', 'error');
    }
}

// ====================================
// Trusted Devices
// ====================================
function displayTrustedDevices() {
    const container = document.getElementById('devicesList');
    
    if (trustedDevices.length === 0) {
        container.innerHTML = `
            <div class="text-center py-12 text-gray-500">
                <i class="fas fa-laptop text-4xl mb-3"></i>
                <p class="text-lg">Aucun appareil de confiance</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = trustedDevices.map(device => {
        const isCurrent = device.is_current;
        
        return `
            <div class="bg-white rounded-lg shadow-md p-6 ${isCurrent ? 'border-2 border-green-500' : ''}">
                <div class="flex items-center justify-between">
                    <div class="flex items-center space-x-4">
                        <div class="w-12 h-12 bg-ggf rounded-full flex items-center justify-center text-white">
                            <i class="fas ${getDeviceIcon(device.device_type)} text-xl"></i>
                        </div>
                        <div>
                            <h4 class="font-bold text-gray-800">${escapeHtml(device.device_name || 'Appareil inconnu')}</h4>
                            <p class="text-sm text-gray-600">${escapeHtml(device.browser || '')} • ${escapeHtml(device.os || '')}</p>
                            <p class="text-xs text-gray-500 mt-1">
                                ${device.location ? `<i class="fas fa-map-marker-alt mr-1"></i>${escapeHtml(device.location)}` : ''}
                                ${isCurrent ? '<span class="ml-2 text-green-600"><i class="fas fa-check-circle mr-1"></i>Actuel</span>' : ''}
                            </p>
                        </div>
                    </div>
                    <div class="text-right">
                        <p class="text-sm text-gray-600">Ajouté le</p>
                        <p class="text-sm font-semibold text-gray-800">${formatDate(device.added_at)}</p>
                        ${!isCurrent ? `
                            <button onclick="revokeTrustedDevice(${device.id})" 
                                    class="mt-2 text-sm text-red-600 hover:text-red-800">
                                <i class="fas fa-ban mr-1"></i>
                                Révoquer
                            </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function getDeviceIcon(type) {
    const icons = {
        mobile: 'fa-mobile-alt',
        tablet: 'fa-tablet-alt',
        desktop: 'fa-desktop',
        laptop: 'fa-laptop'
    };
    return icons[type] || 'fa-laptop';
}

async function addTrustedDevice() {
    showNotification('Cet appareil sera ajouté automatiquement à la prochaine connexion réussie', 'info');
}

async function revokeTrustedDevice(deviceId) {
    if (!confirm('Révoquer cet appareil de confiance ?')) return;
    
    try {
        await apiCall(`/trusted-devices/${deviceId}`, 'DELETE');
        showNotification('Appareil révoqué', 'success');
        await loadTrustedDevices();
        calculateSecurityScore();
    } catch (error) {
        showNotification(error.message || 'Erreur', 'error');
    }
}

// ====================================
// Security Alerts
// ====================================
function displaySecurityAlerts() {
    const container = document.getElementById('alertsList');
    
    if (securityAlerts.length === 0) {
        container.innerHTML = `
            <div class="p-8 text-center text-gray-500">
                <i class="fas fa-shield-alt text-3xl mb-2"></i>
                <p>Aucune alerte</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = securityAlerts.map(alert => {
        const levelColors = {
            high: 'security-level-low text-red-600',
            medium: 'security-level-medium text-yellow-600',
            low: 'security-level-high text-green-600',
            info: 'security-level-high text-blue-600'
        };
        
        return `
            <div class="p-4 hover:bg-gray-50 ${levelColors[alert.severity] || ''}">
                <div class="flex items-start justify-between">
                    <div class="flex-1">
                        <h4 class="font-semibold text-gray-800 mb-1">${escapeHtml(alert.title)}</h4>
                        <p class="text-sm text-gray-600 mb-2">${escapeHtml(alert.message)}</p>
                        <p class="text-xs text-gray-500">
                            <i class="far fa-clock mr-1"></i>
                            ${formatDateTime(alert.created_at)}
                        </p>
                    </div>
                    <span class="px-2 py-1 ${levelColors[alert.severity] || ''} bg-opacity-10 text-xs rounded-full capitalize ml-4">
                        ${alert.severity}
                    </span>
                </div>
            </div>
        `;
    }).join('');
}

// ====================================
// Active Sessions
// ====================================
function displayActiveSessions() {
    const container = document.getElementById('sessionsList');
    
    if (activeSessions.length === 0) {
        container.innerHTML = `
            <div class="p-8 text-center text-gray-500">
                <i class="fas fa-clock text-3xl mb-2"></i>
                <p>Aucune session active</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = activeSessions.map(session => {
        const isCurrent = session.is_current;
        
        return `
            <div class="p-4 hover:bg-gray-50 ${isCurrent ? 'bg-blue-50' : ''}">
                <div class="flex items-center justify-between">
                    <div class="flex items-center space-x-4">
                        <div class="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                            <i class="fas ${getDeviceIcon(session.device_type)} text-gray-600"></i>
                        </div>
                        <div>
                            <p class="font-medium text-gray-800">
                                ${escapeHtml(session.device_name || 'Appareil inconnu')}
                                ${isCurrent ? '<span class="ml-2 text-green-600 text-sm"><i class="fas fa-check-circle mr-1"></i>Session actuelle</span>' : ''}
                            </p>
                            <p class="text-sm text-gray-600">${escapeHtml(session.browser || '')} • ${escapeHtml(session.os || '')}</p>
                            <p class="text-xs text-gray-500">
                                ${session.location ? `<i class="fas fa-map-marker-alt mr-1"></i>${escapeHtml(session.location)}` : ''}
                                • ${formatDateTime(session.last_activity)}
                            </p>
                        </div>
                    </div>
                    ${!isCurrent ? `
                        <button onclick="revokeSession(${session.id})" 
                                class="text-sm text-red-600 hover:text-red-800">
                            <i class="fas fa-times mr-1"></i>
                            Fermer
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

async function revokeSession(sessionId) {
    if (!confirm('Fermer cette session ?')) return;
    
    try {
        await apiCall(`/sessions/${sessionId}`, 'DELETE');
        showNotification('Session fermée', 'success');
        await loadActiveSessions();
    } catch (error) {
        showNotification(error.message || 'Erreur', 'error');
    }
}

async function revokeAllSessions() {
    if (!confirm('Fermer toutes les autres sessions ? Vous devrez vous reconnecter sur ces appareils.')) return;
    
    try {
        await apiCall('/sessions/revoke-all', 'POST');
        showNotification('Toutes les sessions fermées', 'success');
        await loadActiveSessions();
    } catch (error) {
        showNotification(error.message || 'Erreur', 'error');
    }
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
// Event Listeners
// ====================================
function setupEventListeners() {
    // OTP toggles
    ['emailOtpToggle', 'smsOtpToggle'].forEach(id => {
        document.getElementById(id)?.addEventListener('change', async (e) => {
            const method = id.replace('OtpToggle', '').toLowerCase();
            try {
                await apiCall('/otp/toggle', 'POST', { method, enabled: e.target.checked });
                showNotification(`OTP ${method.toUpperCase()} ${e.target.checked ? 'activé' : 'désactivé'}`, 'success');
            } catch (error) {
                e.target.checked = !e.target.checked;
                showNotification(error.message || 'Erreur', 'error');
            }
        });
    });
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

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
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
