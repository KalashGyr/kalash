/**
 * GGF Banking - Canvas Animations
 * Professional animated backgrounds replacing synthetic ffmpeg videos
 */

// Polyfill pour CanvasRenderingContext2D.roundRect (navigateurs anciens)
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r) {
    if (typeof r === 'number') r = [r, r, r, r];
    else if (!Array.isArray(r)) r = [0, 0, 0, 0];
    while (r.length < 4) r.push(r[r.length - 1] || 0);
    const [tl, tr, br, bl] = r.map(v => Math.min(v, Math.min(w/2, h/2)));
    this.beginPath();
    this.moveTo(x + tl, y);
    this.lineTo(x + w - tr, y);
    this.quadraticCurveTo(x + w, y, x + w, y + tr);
    this.lineTo(x + w, y + h - br);
    this.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
    this.lineTo(x + bl, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - bl);
    this.lineTo(x, y + tl);
    this.quadraticCurveTo(x, y, x + tl, y);
    this.closePath();
  };
}

const GGFCanvas = {
  animations: {},
  
  // ─── HERO : Réseau financier mondial animé ───────────────────────────────
  initHero(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    let W, H, nodes = [], lines = [], particles = [], raf;
    
    function resize() {
      W = canvas.width = canvas.offsetWidth;
      H = canvas.height = canvas.offsetHeight;
    }
    
    function init() {
      resize();
      nodes = [];
      const count = Math.floor((W * H) / 22000);
      for (let i = 0; i < Math.max(count, 20); i++) {
        nodes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4,
          r: Math.random() * 3 + 1.5,
          alpha: Math.random() * 0.6 + 0.3
        });
      }
      particles = [];
      for (let i = 0; i < 60; i++) {
        particles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          size: Math.random() * 1.5 + 0.3,
          speed: Math.random() * 0.8 + 0.2,
          alpha: Math.random() * 0.4 + 0.1
        });
      }
    }
    
    function draw() {
      // Fond dégradé bleu nuit bancaire
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#051d40');
      grad.addColorStop(0.5, '#0a2f5c');
      grad.addColorStop(1, '#0e1f3c');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      
      // Lueur bleue subtile en haut à droite
      const glow = ctx.createRadialGradient(W * 0.8, H * 0.2, 0, W * 0.8, H * 0.2, W * 0.5);
      glow.addColorStop(0, 'rgba(30,100,200,0.12)');
      glow.addColorStop(1, 'rgba(30,100,200,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
      
      // Lueur dorée en bas à gauche
      const glow2 = ctx.createRadialGradient(W * 0.1, H * 0.8, 0, W * 0.1, H * 0.8, W * 0.4);
      glow2.addColorStop(0, 'rgba(212,160,23,0.07)');
      glow2.addColorStop(1, 'rgba(212,160,23,0)');
      ctx.fillStyle = glow2;
      ctx.fillRect(0, 0, W, H);
      
      // Particules flottantes
      particles.forEach(p => {
        p.y -= p.speed;
        p.x += Math.sin(Date.now() * 0.001 + p.y) * 0.3;
        if (p.y < -5) { p.y = H + 5; p.x = Math.random() * W; }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(180,210,255,${p.alpha})`;
        ctx.fill();
      });
      
      // Lignes de connexion entre nœuds proches
      ctx.lineWidth = 0.6;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 150) {
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.strokeStyle = `rgba(100,160,255,${0.12 * (1 - dist / 150)})`;
            ctx.stroke();
          }
        }
      }
      
      // Nœuds animés
      nodes.forEach(n => {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > W) n.vx *= -1;
        if (n.y < 0 || n.y > H) n.vy *= -1;
        
        // Halo
        const halo = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * 4);
        halo.addColorStop(0, `rgba(100,160,255,${n.alpha * 0.3})`);
        halo.addColorStop(1, 'rgba(100,160,255,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 4, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(140,200,255,${n.alpha})`;
        ctx.fill();
      });
      
      raf = requestAnimationFrame(draw);
    }
    
    init();
    draw();
    window.addEventListener('resize', () => { init(); });
    this.animations[canvasId] = { stop: () => cancelAnimationFrame(raf) };
  },
  
  // ─── BRAND : Globe financier mondial ────────────────────────────────────
  initBrand(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let W, H, raf, t = 0;
    
    // Points des pays/villes du monde (coordonnées normalisées)
    const cities = [
      [0.5, 0.38], [0.52, 0.44], [0.48, 0.42],  // Europe
      [0.55, 0.48], [0.57, 0.52],                 // Afrique du Nord
      [0.62, 0.45], [0.65, 0.5],                  // Moyen-Orient
      [0.7, 0.4], [0.73, 0.45], [0.78, 0.5],     // Asie
      [0.82, 0.42], [0.85, 0.5],                   // Asie-Est
      [0.2, 0.38], [0.25, 0.42], [0.3, 0.5],     // Amérique du Nord
      [0.28, 0.58], [0.32, 0.65],                  // Amérique Centrale/Sud
      [0.35, 0.52],                                 // Brésil
    ];
    
    let transactions = [];
    
    function initTx() {
      // Créer des transactions visuelles entre villes
      for (let i = 0; i < 8; i++) {
        const from = cities[Math.floor(Math.random() * cities.length)];
        const to = cities[Math.floor(Math.random() * cities.length)];
        transactions.push({
          from, to,
          progress: Math.random(),
          speed: 0.003 + Math.random() * 0.005,
          color: Math.random() > 0.5 ? [212, 160, 23] : [100, 160, 255],
          active: true
        });
      }
    }
    
    function resize() {
      W = canvas.width = canvas.offsetWidth;
      H = canvas.height = canvas.offsetHeight;
    }
    
    function draw() {
      t += 0.008;
      ctx.clearRect(0, 0, W, H);
      
      // Fond sombre premium
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#060d1a');
      bg.addColorStop(0.5, '#0a1628');
      bg.addColorStop(1, '#060d1a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      
      // Grille subtile style carte du monde
      ctx.strokeStyle = 'rgba(100,140,200,0.06)';
      ctx.lineWidth = 0.5;
      for (let x = 0; x < W; x += W / 12) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      for (let y = 0; y < H; y += H / 6) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
      
      // Lueur centrale bleue
      const center = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, W * 0.6);
      center.addColorStop(0, 'rgba(20,60,140,0.25)');
      center.addColorStop(1, 'rgba(20,60,140,0)');
      ctx.fillStyle = center;
      ctx.fillRect(0, 0, W, H);
      
      // Points des villes
      cities.forEach(([nx, ny], idx) => {
        const x = nx * W;
        const y = ny * H;
        const pulse = Math.sin(t * 2 + idx * 0.8) * 0.5 + 0.5;
        
        // Halo pulsant
        const halo = ctx.createRadialGradient(x, y, 0, x, y, 12 + pulse * 6);
        halo.addColorStop(0, `rgba(100,180,255,${0.15 + pulse * 0.1})`);
        halo.addColorStop(1, 'rgba(100,180,255,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(x, y, 18, 0, Math.PI * 2);
        ctx.fill();
        
        // Point
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(140,210,255,${0.7 + pulse * 0.3})`;
        ctx.fill();
      });
      
      // Transactions animées (arcs)
      transactions.forEach(tx => {
        tx.progress += tx.speed;
        if (tx.progress > 1) { tx.progress = 0; }
        
        const x1 = tx.from[0] * W, y1 = tx.from[1] * H;
        const x2 = tx.to[0] * W, y2 = tx.to[1] * H;
        const mx = (x1 + x2) / 2;
        const my = Math.min(y1, y2) - Math.abs(x2 - x1) * 0.25;
        
        // Tracer l'arc en pointillé
        const steps = 60;
        ctx.lineWidth = 0.8;
        for (let i = 0; i < steps; i++) {
          const p1 = i / steps;
          const p2 = (i + 1) / steps;
          const bx1 = (1-p1)*(1-p1)*x1 + 2*(1-p1)*p1*mx + p1*p1*x2;
          const by1 = (1-p1)*(1-p1)*y1 + 2*(1-p1)*p1*my + p1*p1*y2;
          const bx2 = (1-p2)*(1-p2)*x1 + 2*(1-p2)*p2*mx + p2*p2*x2;
          const by2 = (1-p2)*(1-p2)*y1 + 2*(1-p2)*p2*my + p2*p2*y2;
          
          const alpha = Math.max(0, 0.2 - Math.abs(tx.progress - p1) * 2);
          ctx.beginPath();
          ctx.moveTo(bx1, by1);
          ctx.lineTo(bx2, by2);
          ctx.strokeStyle = `rgba(${tx.color[0]},${tx.color[1]},${tx.color[2]},${alpha})`;
          ctx.stroke();
        }
        
        // Particule de transaction
        const bt = tx.progress;
        const px = (1-bt)*(1-bt)*x1 + 2*(1-bt)*bt*mx + bt*bt*x2;
        const py = (1-bt)*(1-bt)*y1 + 2*(1-bt)*bt*my + bt*bt*y2;
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${tx.color[0]},${tx.color[1]},${tx.color[2]},0.9)`;
        ctx.fill();
      });
      
      // Texte GGF au centre (watermark subtil)
      ctx.font = `bold ${Math.max(24, W * 0.04)}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fillText('GGF', W/2, H * 0.55);
      
      raf = requestAnimationFrame(draw);
    }
    
    resize();
    initTx();
    draw();
    window.addEventListener('resize', resize);
    this.animations[canvasId] = { stop: () => cancelAnimationFrame(raf) };
  },
  
  // ─── CREDIT : Graphique d'approbation de crédit ──────────────────────────
  initCredit(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let W, H, raf, t = 0;
    
    function resize() {
      W = canvas.width = canvas.offsetWidth;
      H = canvas.height = canvas.offsetHeight;
    }
    
    // Courbe simulant une montée de crédit approuvé
    const dataPoints = [0.2, 0.28, 0.25, 0.32, 0.38, 0.35, 0.45, 0.52, 0.5, 0.6, 0.65, 0.7, 0.68, 0.78, 0.82, 0.88, 0.85, 0.92];
    
    function draw() {
      t += 0.01;
      ctx.clearRect(0, 0, W, H);
      
      // Fond bleu foncé professionnel
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#041226');
      bg.addColorStop(1, '#081a35');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      
      // Lignes de grille horizontales
      ctx.strokeStyle = 'rgba(100,140,200,0.08)';
      ctx.lineWidth = 0.8;
      for (let i = 0; i <= 4; i++) {
        const y = H * 0.15 + (H * 0.7 * i / 4);
        ctx.beginPath(); ctx.moveTo(W * 0.08, y); ctx.lineTo(W * 0.92, y); ctx.stroke();
      }
      
      // Montée progressive (en fonction de t)
      const progress = Math.min(1, (Math.sin(t * 0.3) * 0.5 + 0.5) * 1.2);
      const visiblePoints = Math.floor(progress * dataPoints.length);
      
      if (visiblePoints > 1) {
        const pw = (W * 0.84) / (dataPoints.length - 1);
        const ph = H * 0.65;
        const startX = W * 0.08;
        const baseY = H * 0.85;
        
        // Aire sous la courbe
        ctx.beginPath();
        ctx.moveTo(startX, baseY);
        for (let i = 0; i < visiblePoints; i++) {
          const x = startX + i * pw;
          const y = baseY - dataPoints[i] * ph;
          i === 0 ? ctx.lineTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.lineTo(startX + (visiblePoints - 1) * pw, baseY);
        ctx.closePath();
        const areaGrad = ctx.createLinearGradient(0, H * 0.2, 0, baseY);
        areaGrad.addColorStop(0, 'rgba(30,120,255,0.2)');
        areaGrad.addColorStop(1, 'rgba(30,120,255,0)');
        ctx.fillStyle = areaGrad;
        ctx.fill();
        
        // Ligne principale
        ctx.beginPath();
        for (let i = 0; i < visiblePoints; i++) {
          const x = startX + i * pw;
          const y = baseY - dataPoints[i] * ph;
          i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.strokeStyle = '#4da6ff';
        ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round';
        ctx.stroke();
        
        // Point en tête de courbe
        const lastX = startX + (visiblePoints - 1) * pw;
        const lastY = baseY - dataPoints[visiblePoints - 1] * ph;
        const pulse = Math.sin(t * 6) * 0.5 + 0.5;
        
        const dotGlow = ctx.createRadialGradient(lastX, lastY, 0, lastX, lastY, 18);
        dotGlow.addColorStop(0, `rgba(77,166,255,${0.4 * pulse})`);
        dotGlow.addColorStop(1, 'rgba(77,166,255,0)');
        ctx.fillStyle = dotGlow;
        ctx.beginPath(); ctx.arc(lastX, lastY, 18, 0, Math.PI * 2); ctx.fill();
        
        ctx.beginPath(); ctx.arc(lastX, lastY, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#fff'; ctx.fill();
        ctx.beginPath(); ctx.arc(lastX, lastY, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#4da6ff'; ctx.fill();
      }
      
      // Badge "APPROUVÉ" animé
      const badgeAlpha = Math.min(1, progress * 2);
      const badgeX = W * 0.65, badgeY = H * 0.25;
      const badgeW = Math.min(180, W * 0.28), badgeH = 60;
      
      ctx.save();
      ctx.globalAlpha = badgeAlpha;
      ctx.beginPath();
      ctx.roundRect(badgeX - badgeW/2, badgeY - badgeH/2, badgeW, badgeH, 12);
      ctx.fillStyle = 'rgba(16,185,129,0.9)';
      ctx.fill();
      ctx.font = `bold ${Math.max(14, W * 0.022)}px Inter, sans-serif`;
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✓ APPROUVÉ', badgeX, badgeY);
      ctx.restore();
      
      // Montant en bas
      ctx.font = `bold ${Math.max(18, W * 0.035)}px Inter, sans-serif`;
      ctx.fillStyle = 'rgba(212,160,23,0.9)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('200 000 €', W * 0.5, H * 0.95);
      ctx.font = `${Math.max(11, W * 0.018)}px Inter, sans-serif`;
      ctx.fillStyle = 'rgba(180,200,220,0.7)';
      ctx.fillText('Taux fixe 3,50 %  •  Réponse immédiate', W * 0.5, H * 0.99);
      
      raf = requestAnimationFrame(draw);
    }
    
    resize();
    draw();
    window.addEventListener('resize', resize);
    this.animations[canvasId] = { stop: () => cancelAnimationFrame(raf) };
  },
  
  // ─── SECURITY : Bouclier de sécurité animé ──────────────────────────────
  initSecurity(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let W, H, raf, t = 0;
    const rings = [];
    
    function resize() {
      W = canvas.width = canvas.offsetWidth;
      H = canvas.height = canvas.offsetHeight;
    }
    
    function draw() {
      t += 0.015;
      ctx.clearRect(0, 0, W, H);
      
      // Fond nuit profonde
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#020a15');
      bg.addColorStop(1, '#040f20');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      
      const cx = W / 2, cy = H / 2;
      const r = Math.min(W, H) * 0.32;
      
      // Anneaux de scan concentriques
      for (let i = 0; i < 4; i++) {
        const phase = (t * 0.5 + i * 0.25) % 1;
        const radius = r * 0.5 + r * 1.2 * phase;
        const alpha = (1 - phase) * 0.15;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(100,200,255,${alpha})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      
      // Lignes de scan radar
      for (let i = 0; i < 6; i++) {
        const angle = t * 0.8 + (i * Math.PI / 3);
        const innerR = r * 0.15;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
        ctx.lineTo(cx + Math.cos(angle) * r * 1.1, cy + Math.sin(angle) * r * 1.1);
        ctx.strokeStyle = `rgba(80,160,255,0.04)`;
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
      
      // Bouclier principal
      function drawShield(x, y, size, alpha) {
        ctx.save();
        ctx.translate(x, y);
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(0, -size);
        ctx.bezierCurveTo(size * 0.8, -size, size, -size * 0.5, size, -size * 0.1);
        ctx.bezierCurveTo(size, size * 0.5, size * 0.5, size * 0.85, 0, size);
        ctx.bezierCurveTo(-size * 0.5, size * 0.85, -size, size * 0.5, -size, -size * 0.1);
        ctx.bezierCurveTo(-size, -size * 0.5, -size * 0.8, -size, 0, -size);
        ctx.closePath();
        
        // Remplissage dégradé
        const shGrad = ctx.createLinearGradient(0, -size, 0, size);
        shGrad.addColorStop(0, 'rgba(20,80,180,0.85)');
        shGrad.addColorStop(0.5, 'rgba(10,50,130,0.75)');
        shGrad.addColorStop(1, 'rgba(5,30,90,0.65)');
        ctx.fillStyle = shGrad;
        ctx.fill();
        
        // Contour lumineux
        ctx.strokeStyle = 'rgba(100,180,255,0.6)';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Verrou au centre
        ctx.fillStyle = 'rgba(212,160,23,0.9)';
        ctx.font = `bold ${size * 0.7}px FontAwesome, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🔒', 0, size * 0.05);
        
        ctx.restore();
      }
      
      const shieldSize = r * 0.6;
      const pulse = Math.sin(t * 2) * 0.03 + 1;
      drawShield(cx, cy, shieldSize * pulse, 1);
      
      // Badges de sécurité orbitaux
      const badges = ['256-BIT', 'SSL', '2FA', 'BIOM.'];
      badges.forEach((label, i) => {
        const angle = t * 0.3 + (i * Math.PI / 2);
        const bx = cx + Math.cos(angle) * r;
        const by = cy + Math.sin(angle) * r;
        const bw = 65, bh = 24;
        
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(bx - bw/2, by - bh/2, bw, bh, 6);
        ctx.fillStyle = 'rgba(20,50,120,0.85)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(100,180,255,0.4)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.font = `bold ${Math.max(9, W * 0.013)}px Inter, monospace`;
        ctx.fillStyle = '#8ac8ff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, bx, by);
        ctx.restore();
      });
      
      raf = requestAnimationFrame(draw);
    }
    
    resize();
    draw();
    window.addEventListener('resize', resize);
    this.animations[canvasId] = { stop: () => cancelAnimationFrame(raf) };
  },
  
  // ─── PRICING : Comparaison d'offres animée ───────────────────────────────
  initPricing(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let W, H, raf, t = 0;
    
    const plans = [
      { label: 'Essentiel', price: '0€/mois', color: [80, 140, 220], features: 4 },
      { label: 'Premium', price: '9€/mois', color: [212, 160, 23], features: 7 },
      { label: 'Business', price: '29€/mois', color: [160, 80, 220], features: 10 }
    ];
    
    function resize() {
      W = canvas.width = canvas.offsetWidth;
      H = canvas.height = canvas.offsetHeight;
    }
    
    function draw() {
      t += 0.008;
      ctx.clearRect(0, 0, W, H);
      
      // Fond gradient bleu marine
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#071830');
      bg.addColorStop(1, '#0a2040');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      
      // Étoiles de fond
      for (let i = 0; i < 40; i++) {
        const sx = ((i * 137.5) % W);
        const sy = ((i * 89.3) % H);
        const sa = Math.sin(t * 0.5 + i) * 0.3 + 0.5;
        ctx.beginPath();
        ctx.arc(sx, sy, 0.8, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(200,220,255,${sa * 0.4})`;
        ctx.fill();
      }
      
      const cardW = Math.min(W * 0.28, 220);
      const cardH = H * 0.7;
      const gap = (W - 3 * cardW) / 4;
      
      plans.forEach((plan, i) => {
        const x = gap + i * (cardW + gap);
        const y = H * 0.15;
        const isMiddle = i === 1;
        const hoverOffset = isMiddle ? Math.sin(t * 1.5) * 4 - 6 : 0;
        const cardY = y + hoverOffset;
        const scale = isMiddle ? 1.04 : 1;
        
        ctx.save();
        ctx.translate(x + cardW/2, cardY + cardH/2);
        ctx.scale(scale, scale);
        ctx.translate(-(cardW/2), -(cardH/2));
        
        // Carte de fond
        ctx.beginPath();
        ctx.roundRect(0, 0, cardW, cardH, 14);
        if (isMiddle) {
          const cGrad = ctx.createLinearGradient(0, 0, 0, cardH);
          cGrad.addColorStop(0, 'rgba(40,35,10,0.95)');
          cGrad.addColorStop(1, 'rgba(30,25,5,0.9)');
          ctx.fillStyle = cGrad;
        } else {
          ctx.fillStyle = 'rgba(15,35,70,0.9)';
        }
        ctx.fill();
        
        // Bordure colorée
        ctx.strokeStyle = `rgba(${plan.color.join(',')},${isMiddle ? 0.8 : 0.3})`;
        ctx.lineWidth = isMiddle ? 2 : 1;
        ctx.stroke();
        
        // En-tête coloré
        ctx.beginPath();
        ctx.roundRect(0, 0, cardW, cardH * 0.28, [14, 14, 0, 0]);
        const hGrad = ctx.createLinearGradient(0, 0, cardW, 0);
        hGrad.addColorStop(0, `rgba(${plan.color.join(',')},0.3)`);
        hGrad.addColorStop(1, `rgba(${plan.color.join(',')},0.15)`);
        ctx.fillStyle = hGrad;
        ctx.fill();
        
        // Label plan
        ctx.font = `bold ${Math.max(13, cardW * 0.1)}px Inter, sans-serif`;
        ctx.fillStyle = `rgba(${plan.color.join(',')},1)`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(plan.label, cardW/2, cardH * 0.04);
        
        // Prix
        ctx.font = `bold ${Math.max(16, cardW * 0.12)}px Inter, sans-serif`;
        ctx.fillStyle = '#fff';
        ctx.fillText(plan.price, cardW/2, cardH * 0.14);
        
        // Barres de fonctionnalités animées
        const barH = 7, barGap = cardH * 0.065;
        for (let j = 0; j < Math.min(plan.features, 8); j++) {
          const bY = cardH * 0.32 + j * barGap;
          const maxW = cardW * 0.8;
          const progress = Math.min(1, (j + 1) / plan.features);
          const animW = maxW * progress * (Math.min(1, t * 0.5 + 0.2));
          
          // Fond barre
          ctx.beginPath();
          ctx.roundRect(cardW * 0.1, bY, maxW, barH, 4);
          ctx.fillStyle = 'rgba(255,255,255,0.08)';
          ctx.fill();
          
          // Barre active
          ctx.beginPath();
          ctx.roundRect(cardW * 0.1, bY, animW, barH, 4);
          const barGrad = ctx.createLinearGradient(cardW * 0.1, 0, cardW * 0.9, 0);
          barGrad.addColorStop(0, `rgba(${plan.color.join(',')},0.8)`);
          barGrad.addColorStop(1, `rgba(${plan.color.join(',')},0.4)`);
          ctx.fillStyle = barGrad;
          ctx.fill();
        }
        
        // Badge "POPULAIRE" pour le plan Premium
        if (isMiddle) {
          const bW = 80, bH = 22;
          ctx.beginPath();
          ctx.roundRect(cardW/2 - bW/2, -bH/2 - 4, bW, bH, 11);
          ctx.fillStyle = `rgba(${plan.color.join(',')},0.95)`;
          ctx.fill();
          ctx.font = `bold ${Math.max(9, cardW * 0.07)}px Inter, sans-serif`;
          ctx.fillStyle = '#111';
          ctx.fillText('★ POPULAIRE', cardW/2, bH * 0.05);
        }
        
        ctx.restore();
      });
      
      raf = requestAnimationFrame(draw);
    }
    
    resize();
    draw();
    window.addEventListener('resize', resize);
    this.animations[canvasId] = { stop: () => cancelAnimationFrame(raf) };
  },
  
  // ─── Remplacer un <video> par un <canvas> ────────────────────────────────
  replaceVideoWithCanvas(videoId, type, aspectRatio = '16/9') {
    const video = document.getElementById(videoId);
    if (!video) return null;
    
    const parent = video.parentElement;
    const canvasId = 'canvas-' + videoId;
    
    const canvas = document.createElement('canvas');
    canvas.id = canvasId;
    canvas.style.cssText = `width:100%;display:block;aspect-ratio:${aspectRatio};background:#0a1628;border-radius:0`;
    
    // Remplacer la vidéo par le canvas
    parent.insertBefore(canvas, video);
    video.style.display = 'none';
    
    // Lancer l'animation appropriée
    requestAnimationFrame(() => {
      switch (type) {
        case 'hero':   GGFCanvas.initHero(canvasId); break;
        case 'brand':  GGFCanvas.initBrand(canvasId); break;
        case 'credit': GGFCanvas.initCredit(canvasId); break;
        case 'security': GGFCanvas.initSecurity(canvasId); break;
        case 'pricing': GGFCanvas.initPricing(canvasId); break;
      }
    });
    
    return canvasId;
  },
  
  // ─── Initialisation principale ───────────────────────────────────────────
  init() {
    // Hero : utiliser canvas comme fond
    const heroVideo = document.getElementById('hero-video');
    if (heroVideo) {
      const heroCanvas = document.createElement('canvas');
      heroCanvas.id = 'canvas-hero-bg';
      heroCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover';
      heroVideo.parentElement.insertBefore(heroCanvas, heroVideo);
      heroVideo.style.display = 'none';
      GGFCanvas.initHero('canvas-hero-bg');
    }
    
    // Sections vidéo
    this.replaceVideoWithCanvas('vid-brand', 'brand', '16/7');
    this.replaceVideoWithCanvas('vid-credit', 'credit', '16/7');
    this.replaceVideoWithCanvas('vid-security', 'security', '16/7');
    this.replaceVideoWithCanvas('vid-pricing', 'pricing', '16/7');
  }
};

// Lancer après chargement du DOM
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => GGFCanvas.init());
} else {
  GGFCanvas.init();
}
