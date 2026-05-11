import { createServer } from 'http'
import { readFile, stat } from 'fs/promises'
import { join, extname } from 'path'
import { fileURLToPath } from 'url'
import { dirname } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PUBLIC_DIR = join(__dirname, 'public')
const PORT = process.env.PORT || 3000

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css':  'text/css',
  '.js':   'application/javascript',
  '.json': 'application/json',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
  '.mp4':  'video/mp4',
  '.pdf':  'application/pdf',
  '.txt':  'text/plain',
  '.woff': 'font/woff',
  '.woff2':'font/woff2',
}

// Route map : URL propres → fichiers HTML
const ROUTES = {
  '/':                        'landing.html',
  '/app':                     'app.html',
  '/auth':                    'auth.html',
  '/client-auth':             'client-auth.html',
  '/client-dashboard':        'client-dashboard.html',
  '/accounts':                'accounts.html',
  '/transfers':               'transfers.html',
  '/cards':                   'cards.html',
  '/security':                'security.html',
  '/kyc-verification':        'kyc-verification.html',
  '/pending-approval':        'pending-approval.html',
  '/reset-password':          'reset-password.html',
  '/referral':                'referral.html',
  '/admin':                   'admin.html',
  '/admin-login':             'admin-login.html',
  '/admin-panel-full':        'admin-panel-full.html',
  '/credit-choice':           'credit-choice.html',
  '/credit-form':             'credit-form.html',
  '/credit-application':      'credit-application.html',
  '/credit-external':         'credit-external.html',
  '/demande-credit':          'demande-credit.html',
  '/landing':                 'landing.html',
  '/demo':                    'demo.html',
  '/support-aide':            'support-aide.html',
  '/support-contact':         'support-contact.html',
  '/support-faq':             'support-faq.html',
  '/support-reclamations':    'support-reclamations.html',
  '/legal-cgu':               'legal-cgu.html',
  '/legal-mentions':          'legal-mentions.html',
  '/legal-confidentialite':   'legal-confidentialite.html',
  '/legal-tarifs':            'legal-tarifs.html',
  '/produits-cartes':         'produits-cartes.html',
  '/produits-epargne':        'produits-epargne.html',
  '/produits-compte-courant': 'produits-compte-courant.html',
}

// Map vidéos API → fichiers locaux
const VIDEO_MAP = {
  'hero':     'static/videos/hero.mp4',
  'brand':    'static/videos/brand.mp4',
  'security': 'static/videos/security.mp4',
  'credit':   'static/videos/credit.mp4',
  'pricing':  'static/videos/pricing.mp4',
}

// Map posters API → images locales (on utilise og-banner comme fallback)
const POSTER_MAP = {
  'hero':     'static/img/dashboard-hero.png',
  'brand':    'static/img/banking-card.png',
  'security': 'static/og-banner.png',
  'credit':   'static/img/crypto-coins.png',
  'pricing':  'static/img/fee-alert.png',
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`)
  const pathname = url.pathname

  // Health check
  if (pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ status: 'ok', app: 'GGF Banking' }))
    return
  }

  // API media - vidéos
  const videoMatch = pathname.match(/^\/api\/media\/video\/(.+)$/)
  if (videoMatch) {
    const name = videoMatch[1]
    const file = VIDEO_MAP[name]
    if (file) {
      try {
        const filePath = join(PUBLIC_DIR, file)
        const fileStats = await stat(filePath)
        const content = await readFile(filePath)
        res.writeHead(200, {
          'Content-Type': 'video/mp4',
          'Content-Length': fileStats.size,
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'public, max-age=86400',
        })
        res.end(content)
        console.log(`200 /api/media/video/${name}`)
        return
      } catch {}
    }
    res.writeHead(404)
    res.end('Video not found')
    return
  }

  // API media - posters
  const posterMatch = pathname.match(/^\/api\/media\/poster\/(.+)$/)
  if (posterMatch) {
    const name = posterMatch[1]
    const file = POSTER_MAP[name]
    if (file) {
      try {
        const filePath = join(PUBLIC_DIR, file)
        const content = await readFile(filePath)
        res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' })
        res.end(content)
        console.log(`200 /api/media/poster/${name}`)
        return
      } catch {}
    }
    res.writeHead(404)
    res.end('Poster not found')
    return
  }

  // Route mapping (URLs propres)
  const mappedFile = ROUTES[pathname]
  if (mappedFile) {
    try {
      const filePath = join(PUBLIC_DIR, mappedFile)
      const content = await readFile(filePath)
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(content)
      console.log(`200 ${pathname} → ${mappedFile}`)
      return
    } catch {
      // fall through to 404
    }
  }

  // Fichiers statiques directs (avec extension)
  const filePath = join(PUBLIC_DIR, pathname)
  try {
    const s = await stat(filePath)
    if (s.isFile()) {
      const ext = extname(pathname).toLowerCase()
      const mime = MIME_TYPES[ext] || 'application/octet-stream'
      const content = await readFile(filePath)
      res.writeHead(200, { 'Content-Type': mime })
      res.end(content)
      console.log(`200 ${pathname}`)
      return
    }
  } catch {
    // not found
  }

  // 404
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
  res.end(`<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><title>404 - GGF Banking</title>
<script src="https://cdn.tailwindcss.com"></script></head>
<body class="bg-slate-100 flex items-center justify-center min-h-screen">
  <div class="text-center">
    <h1 class="text-6xl font-bold text-blue-900 mb-4">404</h1>
    <p class="text-xl text-gray-600 mb-8">Page introuvable</p>
    <a href="/" class="bg-blue-900 text-white px-6 py-3 rounded-lg hover:bg-blue-800 transition">
      Retour à l'accueil
    </a>
  </div>
</body></html>`)
  console.log(`404 ${pathname}`)
})

server.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ GGF Banking démarré sur http://0.0.0.0:${PORT}`)
})
