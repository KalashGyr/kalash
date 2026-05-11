/**
 * GGF BANKING - ANIMATION SYSTEM
 * Système d'animations au scroll et interactions
 */

// Animation au scroll
class ScrollReveal {
    constructor() {
        this.elements = [];
        this.observerOptions = {
            root: null,
            rootMargin: '0px',
            threshold: 0.1
        };
        
        this.init();
    }
    
    init() {
        // Observer pour les éléments scroll-reveal
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    // Ne plus observer une fois visible
                    observer.unobserve(entry.target);
                }
            });
        }, this.observerOptions);
        
        // Observer tous les éléments avec la classe scroll-reveal
        document.querySelectorAll('.scroll-reveal').forEach(el => {
            observer.observe(el);
        });
        
        // Ajouter des classes pour les animations différées
        document.querySelectorAll('[class*="delay-"]').forEach(el => {
            el.style.animationFillMode = 'backwards';
        });
    }
}

// Compteurs animés
class AnimatedCounter {
    constructor(element, target, duration = 2000) {
        this.element = element;
        this.target = target;
        this.duration = duration;
        this.current = 0;
        this.increment = this.target / (this.duration / 16);
        this.hasAnimated = false;
    }
    
    animate() {
        if (this.hasAnimated) return;
        this.hasAnimated = true;
        
        const updateCounter = () => {
            this.current += this.increment;
            if (this.current < this.target) {
                this.element.textContent = Math.floor(this.current).toLocaleString('fr-FR');
                requestAnimationFrame(updateCounter);
            } else {
                this.element.textContent = this.target.toLocaleString('fr-FR');
            }
        };
        
        requestAnimationFrame(updateCounter);
    }
}

// Initialiser les compteurs
function initCounters() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const element = entry.target;
                const target = parseInt(element.getAttribute('data-count'));
                const counter = new AnimatedCounter(element, target);
                counter.animate();
                observer.unobserve(element);
            }
        });
    }, { threshold: 0.5 });
    
    document.querySelectorAll('[data-count]').forEach(el => {
        observer.observe(el);
    });
}

// Effets de parallaxe légers
function initParallax() {
    const parallaxElements = document.querySelectorAll('[data-parallax]');
    
    window.addEventListener('scroll', () => {
        const scrolled = window.pageYOffset;
        
        parallaxElements.forEach(el => {
            const speed = el.getAttribute('data-parallax') || 0.5;
            const yPos = -(scrolled * speed);
            el.style.transform = `translateY(${yPos}px)`;
        });
    });
}

// Smooth scroll pour les ancres
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href === '#') return;
            
            e.preventDefault();
            const target = document.querySelector(href);
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// Animations de boutons
function initButtonEffects() {
    document.querySelectorAll('.btn').forEach(btn => {
        // Effet ripple
        btn.addEventListener('click', function(e) {
            const ripple = document.createElement('span');
            const rect = this.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const x = e.clientX - rect.left - size / 2;
            const y = e.clientY - rect.top - size / 2;
            
            ripple.style.width = ripple.style.height = size + 'px';
            ripple.style.left = x + 'px';
            ripple.style.top = y + 'px';
            ripple.classList.add('ripple');
            
            this.appendChild(ripple);
            
            setTimeout(() => ripple.remove(), 600);
        });
    });
}

// Ajouter le style pour l'effet ripple
const rippleStyle = document.createElement('style');
rippleStyle.textContent = `
    .btn {
        position: relative;
        overflow: hidden;
    }
    
    .ripple {
        position: absolute;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.5);
        transform: scale(0);
        animation: ripple-animation 0.6s ease-out;
        pointer-events: none;
    }
    
    @keyframes ripple-animation {
        to {
            transform: scale(4);
            opacity: 0;
        }
    }
`;
document.head.appendChild(rippleStyle);

// Tooltips
class Tooltip {
    constructor() {
        this.createTooltipElement();
        this.init();
    }
    
    createTooltipElement() {
        this.tooltip = document.createElement('div');
        this.tooltip.className = 'ggf-tooltip';
        this.tooltip.style.cssText = `
            position: fixed;
            background: rgba(10, 47, 92, 0.95);
            color: white;
            padding: 0.5rem 1rem;
            border-radius: 0.5rem;
            font-size: 0.875rem;
            pointer-events: none;
            opacity: 0;
            transition: opacity 0.2s;
            z-index: 9999;
            backdrop-filter: blur(10px);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        `;
        document.body.appendChild(this.tooltip);
    }
    
    init() {
        document.querySelectorAll('[data-tooltip]').forEach(el => {
            el.addEventListener('mouseenter', (e) => {
                const text = el.getAttribute('data-tooltip');
                this.show(text, e);
            });
            
            el.addEventListener('mousemove', (e) => {
                this.updatePosition(e);
            });
            
            el.addEventListener('mouseleave', () => {
                this.hide();
            });
        });
    }
    
    show(text, event) {
        this.tooltip.textContent = text;
        this.tooltip.style.opacity = '1';
        this.updatePosition(event);
    }
    
    updatePosition(event) {
        const x = event.clientX;
        const y = event.clientY;
        this.tooltip.style.left = (x + 15) + 'px';
        this.tooltip.style.top = (y + 15) + 'px';
    }
    
    hide() {
        this.tooltip.style.opacity = '0';
    }
}

// Notifications toast
class ToastNotification {
    constructor() {
        this.container = null;
        this.init();
    }
    
    init() {
        this.container = document.createElement('div');
        this.container.className = 'toast-container';
        this.container.style.cssText = `
            position: fixed;
            top: 2rem;
            right: 2rem;
            z-index: 10000;
            display: flex;
            flex-direction: column;
            gap: 1rem;
            pointer-events: none;
        `;
        document.body.appendChild(this.container);
    }
    
    show(message, type = 'info', duration = 3000) {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        const icons = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            warning: 'fa-exclamation-triangle',
            info: 'fa-info-circle'
        };
        
        const colors = {
            success: 'linear-gradient(135deg, #10B981, #34D399)',
            error: 'linear-gradient(135deg, #EF4444, #F87171)',
            warning: 'linear-gradient(135deg, #F59E0B, #FBBF24)',
            info: 'linear-gradient(135deg, #3B82F6, #60A5FA)'
        };
        
        toast.innerHTML = `
            <i class="fas ${icons[type]} mr-2"></i>
            <span>${message}</span>
        `;
        
        toast.style.cssText = `
            background: ${colors[type]};
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 0.75rem;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
            display: flex;
            align-items: center;
            font-weight: 500;
            font-size: 0.9375rem;
            pointer-events: auto;
            animation: slideInRight 0.3s ease-out;
            max-width: 400px;
        `;
        
        this.container.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideOutRight 0.3s ease-in';
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }
}

// Ajouter les animations pour les toasts
const toastStyle = document.createElement('style');
toastStyle.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(toastStyle);

// Loader personnalisé
class PageLoader {
    constructor() {
        this.loader = document.getElementById('page-loader');
        if (!this.loader) {
            this.createLoader();
        }
    }
    
    createLoader() {
        this.loader = document.createElement('div');
        this.loader.id = 'page-loader';
        this.loader.style.cssText = `
            position: fixed;
            inset: 0;
            background: linear-gradient(135deg, #0A2F5C 0%, #1a4a8a 100%);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            z-index: 99999;
            transition: opacity 0.5s;
        `;
        
        this.loader.innerHTML = `
            <div class="loader-logo" style="width: 80px; height: 80px; margin-bottom: 2rem; border-radius: 1rem; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.3); animation: float 3s ease-in-out infinite;">
                <img src="/static/img/logo-ggf.png" alt="GGF" style="width: 100%; height: 100%; object-fit: cover;">
            </div>
            <div class="loader-spinner" style="width: 48px; height: 48px; border: 4px solid rgba(212, 160, 23, 0.2); border-top-color: #D4A017; border-radius: 50%; animation: spin 0.8s linear infinite;"></div>
            <p style="margin-top: 1.5rem; color: rgba(255,255,255,0.8); font-size: 0.9375rem; font-weight: 500;">Chargement...</p>
        `;
        
        document.body.appendChild(this.loader);
    }
    
    hide() {
        if (this.loader) {
            this.loader.style.opacity = '0';
            setTimeout(() => {
                this.loader.style.display = 'none';
            }, 500);
        }
    }
}

// Initialisation globale
document.addEventListener('DOMContentLoaded', () => {
    // Init scroll reveal
    new ScrollReveal();
    
    // Init compteurs
    initCounters();
    
    // Init parallax
    initParallax();
    
    // Init smooth scroll
    initSmoothScroll();
    
    // Init button effects
    initButtonEffects();
    
    // Init tooltips
    new Tooltip();
    
    // Hide loader
    const loader = new PageLoader();
    window.addEventListener('load', () => {
        setTimeout(() => loader.hide(), 500);
    });
    
    // Exposer les utilitaires globalement
    window.ggfToast = new ToastNotification();
    window.ggfLoader = loader;
});

// Export pour utilisation dans d'autres scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        ScrollReveal,
        AnimatedCounter,
        Tooltip,
        ToastNotification,
        PageLoader
    };
}
