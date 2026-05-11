/**
 * Social Authentication Client-Side Integration
 * Google, Facebook, Apple Sign-In
 */

// ============================================
// GOOGLE SIGN-IN
// ============================================

// Configuration Google OAuth
const GOOGLE_CLIENT_ID = window.__GOOGLE_CLIENT_ID || 'YOUR_GOOGLE_CLIENT_ID'; // À configurer

// Vérifier si OAuth est configuré
function isOAuthConfigured() {
    return GOOGLE_CLIENT_ID !== 'YOUR_GOOGLE_CLIENT_ID' && 
           GOOGLE_CLIENT_ID !== '' && 
           GOOGLE_CLIENT_ID !== null;
}

function initGoogleSignIn() {
    if (!isOAuthConfigured()) {
        console.warn('[OAuth] Google Client ID not configured');
        return;
    }
    
    // Charger le script Google Identity Services
    if (!document.getElementById('google-identity-script')) {
        const script = document.createElement('script');
        script.id = 'google-identity-script';
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);

        script.onload = () => {
            google.accounts.id.initialize({
                client_id: GOOGLE_CLIENT_ID,
                callback: handleGoogleResponse,
                auto_select: false,
                cancel_on_tap_outside: true
            });
        };
    }
}

async function signInWithGoogle() {
    if (!isOAuthConfigured()) {
        if (typeof showAlert === 'function') {
            showAlert('⚠️ Authentification Google non configurée. Veuillez utiliser le formulaire classique ou contacter le support.', 'info');
        } else {
            alert('Authentification Google non configurée. Veuillez utiliser le formulaire classique.');
        }
        return;
    }
    
    try {
        google.accounts.id.prompt();
    } catch (error) {
        console.error('Google Sign-In error:', error);
        if (typeof showAlert === 'function') {
            showAlert('Erreur de connexion avec Google', 'error');
        }
    }
}

async function handleGoogleResponse(response) {
    try {
        // Décoder le JWT token de Google
        const userInfo = parseJwt(response.credential);

        // Envoyer les données au backend
        const res = await fetch('/api/auth/social/google', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                credential: response.credential,
                email: userInfo.email,
                given_name: userInfo.given_name,
                family_name: userInfo.family_name,
                picture: userInfo.picture,
                sub: userInfo.sub
            })
        });

        const data = await res.json();

        if (data.success) {
            showAlert('Connexion réussie avec Google !', 'success');
            setTimeout(() => {
                window.location.href = data.redirect;
            }, 1000);
        } else {
            showAlert(data.message || 'Erreur de connexion', 'error');
        }
    } catch (error) {
        console.error('Error handling Google response:', error);
        showAlert('Erreur lors de la connexion', 'error');
    }
}

// ============================================
// FACEBOOK LOGIN
// ============================================

const FACEBOOK_APP_ID = window.__FACEBOOK_APP_ID || 'YOUR_FACEBOOK_APP_ID'; // À configurer

function initFacebookSDK() {
    if (FACEBOOK_APP_ID === 'YOUR_FACEBOOK_APP_ID' || !FACEBOOK_APP_ID) {
        console.warn('[OAuth] Facebook App ID not configured');
        return;
    }
    
    // Charger le SDK Facebook
    if (!document.getElementById('facebook-jssdk')) {
        window.fbAsyncInit = function() {
            FB.init({
                appId: FACEBOOK_APP_ID,
                cookie: true,
                xfbml: true,
                version: 'v18.0'
            });
        };

        (function(d, s, id) {
            var js, fjs = d.getElementsByTagName(s)[0];
            if (d.getElementById(id)) return;
            js = d.createElement(s); js.id = id;
            js.src = "https://connect.facebook.net/fr_FR/sdk.js";
            fjs.parentNode.insertBefore(js, fjs);
        }(document, 'script', 'facebook-jssdk'));
    }
}

async function signInWithFacebook() {
    if (FACEBOOK_APP_ID === 'YOUR_FACEBOOK_APP_ID' || !FACEBOOK_APP_ID) {
        if (typeof showAlert === 'function') {
            showAlert('⚠️ Authentification Facebook non configurée. Veuillez utiliser le formulaire classique ou contacter le support.', 'info');
        } else {
            alert('Authentification Facebook non configurée. Veuillez utiliser le formulaire classique.');
        }
        return;
    }
    
    try {
        FB.login(async function(response) {
            if (response.authResponse) {
                // Utilisateur connecté, récupérer les infos
                FB.api('/me', {
                    fields: 'id,name,email,first_name,last_name,picture.type(large),birthday,gender'
                }, async function(userInfo) {
                    await handleFacebookResponse(userInfo);
                });
            } else {
                if (typeof showAlert === 'function') {
                    showAlert('Connexion avec Facebook annulée', 'error');
                }
            }
        }, {
            scope: 'public_profile,email,user_birthday,user_gender',
            return_scopes: true
        });
    } catch (error) {
        console.error('Facebook Sign-In error:', error);
        showAlert('Erreur de connexion avec Facebook', 'error');
    }
}

async function handleFacebookResponse(userInfo) {
    try {
        const res = await fetch('/api/auth/social/facebook', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userInfo)
        });

        const data = await res.json();

        if (data.success) {
            showAlert('Connexion réussie avec Facebook !', 'success');
            setTimeout(() => {
                window.location.href = data.redirect;
            }, 1000);
        } else {
            showAlert(data.message || 'Erreur de connexion', 'error');
        }
    } catch (error) {
        console.error('Error handling Facebook response:', error);
        showAlert('Erreur lors de la connexion', 'error');
    }
}

// ============================================
// APPLE SIGN-IN (iCloud)
// ============================================

const APPLE_CLIENT_ID = window.__APPLE_CLIENT_ID || 'YOUR_APPLE_CLIENT_ID'; // À configurer
const APPLE_REDIRECT_URI = window.location.origin + '/api/auth/social/apple/callback';

function initAppleSignIn() {
    if (APPLE_CLIENT_ID === 'YOUR_APPLE_CLIENT_ID' || !APPLE_CLIENT_ID) {
        console.warn('[OAuth] Apple Client ID not configured');
        return;
    }
    
    // Charger le script Apple ID
    if (!document.getElementById('apple-signin-script')) {
        const script = document.createElement('script');
        script.id = 'apple-signin-script';
        script.src = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js';
        script.async = true;
        document.head.appendChild(script);

        script.onload = () => {
            AppleID.auth.init({
                clientId: APPLE_CLIENT_ID,
                scope: 'name email',
                redirectURI: APPLE_REDIRECT_URI,
                state: generateState(),
                usePopup: true
            });
        };
    }
}

async function signInWithApple() {
    if (APPLE_CLIENT_ID === 'YOUR_APPLE_CLIENT_ID' || !APPLE_CLIENT_ID) {
        if (typeof showAlert === 'function') {
            showAlert('⚠️ Authentification Apple non configurée. Veuillez utiliser le formulaire classique ou contacter le support.', 'info');
        } else {
            alert('Authentification Apple non configurée. Veuillez utiliser le formulaire classique.');
        }
        return;
    }
    
    try {
        const data = await AppleID.auth.signIn();
        await handleAppleResponse(data);
    } catch (error) {
        console.error('Apple Sign-In error:', error);
        if (error.error !== 'popup_closed_by_user') {
            if (typeof showAlert === 'function') {
                showAlert('Erreur de connexion avec Apple', 'error');
            }
        }
    }
}

async function handleAppleResponse(data) {
    try {
        const res = await fetch('/api/auth/social/apple', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                authorization: data.authorization,
                user: data.user // Contient name (firstName, lastName) si première connexion
            })
        });

        const result = await res.json();

        if (result.success) {
            showAlert('Connexion réussie avec Apple !', 'success');
            setTimeout(() => {
                window.location.href = result.redirect;
            }, 1000);
        } else {
            showAlert(result.message || 'Erreur de connexion', 'error');
        }
    } catch (error) {
        console.error('Error handling Apple response:', error);
        showAlert('Erreur lors de la connexion', 'error');
    }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

function parseJwt(token) {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    return JSON.parse(jsonPayload);
}

function generateState() {
    return Math.random().toString(36).substring(2, 15) + 
           Math.random().toString(36).substring(2, 15);
}

function showAlert(message, type = 'error') {
    const alert = document.getElementById('alert');
    if (alert) {
        alert.className = `alert ${type}`;
        alert.textContent = message;
        alert.style.display = 'block';

        setTimeout(() => {
            alert.style.display = 'none';
        }, 5000);
    }
}

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', function() {
    // Initialiser tous les SDKs au chargement de la page
    initGoogleSignIn();
    initFacebookSDK();
    initAppleSignIn();

    // Attacher les événements aux boutons
    const googleBtn = document.querySelector('[onclick*="socialLogin(\'google\')"]');
    if (googleBtn) {
        googleBtn.onclick = (e) => {
            e.preventDefault();
            signInWithGoogle();
        };
    }

    const facebookBtn = document.querySelector('[onclick*="socialLogin(\'facebook\')"]');
    if (facebookBtn) {
        facebookBtn.onclick = (e) => {
            e.preventDefault();
            signInWithFacebook();
        };
    }

    const appleBtn = document.querySelector('[onclick*="socialLogin(\'apple\')"]');
    if (appleBtn) {
        appleBtn.onclick = (e) => {
            e.preventDefault();
            signInWithApple();
        };
    }
});

// Exporter les fonctions pour utilisation globale
window.signInWithGoogle = signInWithGoogle;
window.signInWithFacebook = signInWithFacebook;
window.signInWithApple = signInWithApple;
