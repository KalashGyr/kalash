import { Hono } from 'hono'

const app = new Hono()

// Health check
app.get('/health', (c) => c.json({ status: 'ok', app: 'GGF Banking' }))

// Map des routes propres → fichiers HTML
const pageMap: Record<string, string> = {
  '/':                          'landing',
  '/app':                       'app',
  '/auth':                      'auth',
  '/client-auth':               'client-auth',
  '/client-dashboard':          'client-dashboard',
  '/accounts':                  'accounts',
  '/transfers':                 'transfers',
  '/cards':                     'cards',
  '/security':                  'security',
  '/kyc-verification':          'kyc-verification',
  '/pending-approval':          'pending-approval',
  '/reset-password':            'reset-password',
  '/referral':                  'referral',
  '/admin':                     'admin',
  '/admin-login':               'admin-login',
  '/admin-panel-full':          'admin-panel-full',
  '/credit-choice':             'credit-choice',
  '/credit-form':               'credit-form',
  '/credit-application':        'credit-application',
  '/credit-external':           'credit-external',
  '/demande-credit':            'demande-credit',
  '/landing':                   'landing',
  '/demo':                      'demo',
  '/support-aide':              'support-aide',
  '/support-contact':           'support-contact',
  '/support-faq':               'support-faq',
  '/support-reclamations':      'support-reclamations',
  '/legal-cgu':                 'legal-cgu',
  '/legal-mentions':            'legal-mentions',
  '/legal-confidentialite':     'legal-confidentialite',
  '/legal-tarifs':              'legal-tarifs',
  '/produits-cartes':           'produits-cartes',
  '/produits-epargne':          'produits-epargne',
  '/produits-compte-courant':   'produits-compte-courant',
}

// Générer les routes — le Worker fetch le fichier HTML depuis lui-même
for (const [route, file] of Object.entries(pageMap)) {
  app.get(route, async (c) => {
    // Sur Cloudflare Pages, les fichiers statiques sont servis par l'asset server
    // On fait un fetch interne vers l'asset pour servir le bon HTML
    const url = new URL(c.req.url)
    url.pathname = `/${file}.html`
    const resp = await fetch(url.toString())
    const html = await resp.text()
    return c.html(html, resp.status as 200)
  })
}

// 404 fallback
app.notFound((c) => {
  return c.html(`<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>Page introuvable - GGF Banking</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-100 flex items-center justify-center min-h-screen">
  <div class="text-center">
    <h1 class="text-6xl font-bold text-blue-900 mb-4">404</h1>
    <p class="text-xl text-gray-600 mb-8">Page introuvable</p>
    <a href="/" class="bg-blue-900 text-white px-6 py-3 rounded-lg hover:bg-blue-800 transition">
      Retour à l'accueil
    </a>
  </div>
</body>
</html>`, 404)
})

export default app
