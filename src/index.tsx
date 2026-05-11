import { Hono } from 'hono'

const app = new Hono()

// Health check
app.get('/health', (c) => c.json({ status: 'ok', app: 'GGF Banking' }))

// Redirections propres (sans .html) vers les fichiers statiques servis par CF Pages
const redirects: Record<string, string> = {
  '/':                          '/landing.html',
  '/app':                       '/app.html',
  '/auth':                      '/auth.html',
  '/client-auth':               '/client-auth.html',
  '/client-dashboard':          '/client-dashboard.html',
  '/accounts':                  '/accounts.html',
  '/transfers':                 '/transfers.html',
  '/cards':                     '/cards.html',
  '/security':                  '/security.html',
  '/kyc-verification':          '/kyc-verification.html',
  '/pending-approval':          '/pending-approval.html',
  '/reset-password':            '/reset-password.html',
  '/referral':                  '/referral.html',
  '/admin':                     '/admin.html',
  '/admin-login':               '/admin-login.html',
  '/admin-panel-full':          '/admin-panel-full.html',
  '/credit-choice':             '/credit-choice.html',
  '/credit-form':               '/credit-form.html',
  '/credit-application':        '/credit-application.html',
  '/credit-external':           '/credit-external.html',
  '/demande-credit':            '/demande-credit.html',
  '/landing':                   '/landing.html',
  '/demo':                      '/demo.html',
  '/support-aide':              '/support-aide.html',
  '/support-contact':           '/support-contact.html',
  '/support-faq':               '/support-faq.html',
  '/support-reclamations':      '/support-reclamations.html',
  '/legal-cgu':                 '/legal-cgu.html',
  '/legal-mentions':            '/legal-mentions.html',
  '/legal-confidentialite':     '/legal-confidentialite.html',
  '/legal-tarifs':              '/legal-tarifs.html',
  '/produits-cartes':           '/produits-cartes.html',
  '/produits-epargne':          '/produits-epargne.html',
  '/produits-compte-courant':   '/produits-compte-courant.html',
}

for (const [from, to] of Object.entries(redirects)) {
  app.get(from, (c) => c.redirect(to, 301))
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
<body class="bg-gray-100 flex items-center justify-center min-h-screen">
  <div class="text-center">
    <h1 class="text-6xl font-bold text-blue-900 mb-4">404</h1>
    <p class="text-xl text-gray-600 mb-8">Page introuvable</p>
    <a href="/landing.html" class="bg-blue-900 text-white px-6 py-3 rounded-lg hover:bg-blue-800">
      Retour à l'accueil
    </a>
  </div>
</body>
</html>`, 404)
})

export default app
