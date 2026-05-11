/**
 * WORKFLOW DE DEMANDE DE CRÉDIT GGF BANKING
 * Gestion des 5 étapes : Demande → Frais dossier → Assurance → Frais virement → Crédit accordé
 */

// Configuration des frais
const FEES_CONFIG = {
    dossier: {
        name: 'Frais de dossier',
        percentage: 2, // 2% du montant
        min: 50,
        max: 500,
        description: 'Frais administratifs pour l\'étude et la validation de votre dossier de crédit',
        document: 'Contrat de prêt signé'
    },
    assurance: {
        name: 'Assurance crédit',
        percentage: 0.5, // 0.5% par mois
        description: 'Assurance emprunteur obligatoire couvrant décès, invalidité et perte d\'emploi',
        document: 'Certificat d\'assurance'
    },
    virement: {
        name: 'Frais de virement initial',
        fixed: 25,
        description: 'Frais bancaires pour le virement du montant du crédit vers votre compte',
        document: 'Reçu de virement'
    }
};

// État global de la demande
let creditApplication = {
    currentStep: 1,
    data: {},
    fees: {},
    documents: {},
    signatures: {},
    proofs: {}
};

// Initialisation
document.addEventListener('DOMContentLoaded', () => {
    initializeForm();
    loadSavedApplication();
    updateStepIndicator();
});

// ===================================
// GESTION DU FORMULAIRE
// ===================================

function initializeForm() {
    const form = document.getElementById('credit-form');
    if (!form) return;

    // Calcul automatique des mensualités
    ['loanAmount', 'loanDuration'].forEach(id => {
        const input = document.getElementById(id);
        if (input) {
            input.addEventListener('input', calculateLoanSummary);
        }
    });

    // Soumission du formulaire
    form.addEventListener('submit', handleFormSubmit);
}

function calculateLoanSummary() {
    const amount = parseFloat(document.getElementById('loanAmount')?.value) || 0;
    const duration = parseInt(document.getElementById('loanDuration')?.value) || 12;
    const rate = 0.035; // 3,5% TAEG fixe GGF Banking

    document.getElementById('summary-amount').textContent = amount.toLocaleString('fr-FR') + ' €';
    
    if (amount > 0 && duration > 0) {
        const monthlyRate = rate / 12;
        const monthly = amount * (monthlyRate * Math.pow(1 + monthlyRate, duration)) / (Math.pow(1 + monthlyRate, duration) - 1);
        document.getElementById('summary-monthly').textContent = Math.round(monthly).toLocaleString('fr-FR') + ' €/mois';
    }
}

function handleFormSubmit(e) {
    e.preventDefault();
    
    // Collecte des données
    creditApplication.data = {
        fullName: document.getElementById('fullName').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value,
        birthdate: document.getElementById('birthdate').value,
        address: document.getElementById('address').value,
        loanAmount: parseFloat(document.getElementById('loanAmount').value),
        loanDuration: parseInt(document.getElementById('loanDuration').value),
        loanPurpose: document.getElementById('loanPurpose').value,
        profession: document.getElementById('profession').value,
        monthlyIncome: parseFloat(document.getElementById('monthlyIncome').value),
        contractType: document.getElementById('contractType').value,
        employer: document.getElementById('employer').value,
        applicationDate: new Date().toISOString()
    };

    // Calcul des frais
    calculateAllFees();

    // Sauvegarde
    saveApplication();

    // Passage à l'étape 2
    window.ggfToast.show('Demande enregistrée avec succès !', 'success');
    setTimeout(() => goToStep(2), 1500);
}

// ===================================
// CALCUL DES FRAIS
// ===================================

function calculateAllFees() {
    const { loanAmount, loanDuration } = creditApplication.data;

    // Frais de dossier (2% du montant, min 50€, max 500€)
    let dossierFee = loanAmount * (FEES_CONFIG.dossier.percentage / 100);
    dossierFee = Math.max(FEES_CONFIG.dossier.min, Math.min(dossierFee, FEES_CONFIG.dossier.max));

    // Assurance (0.5% par mois)
    const assuranceFee = loanAmount * (FEES_CONFIG.assurance.percentage / 100) * loanDuration;

    // Frais de virement
    const virementFee = FEES_CONFIG.virement.fixed;

    creditApplication.fees = {
        dossier: Math.round(dossierFee),
        assurance: Math.round(assuranceFee),
        virement: virementFee,
        total: Math.round(dossierFee + assuranceFee + virementFee)
    };
}

// ===================================
// NAVIGATION ENTRE ÉTAPES
// ===================================

function goToStep(stepNumber) {
    creditApplication.currentStep = stepNumber;
    updateStepIndicator();
    renderStepContent(stepNumber);
    saveApplication();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateStepIndicator() {
    const steps = document.querySelectorAll('.step');
    steps.forEach((step, index) => {
        const stepNum = index + 1;
        step.classList.remove('active', 'completed');
        
        if (stepNum < creditApplication.currentStep) {
            step.classList.add('completed');
        } else if (stepNum === creditApplication.currentStep) {
            step.classList.add('active');
        }
    });
}

function renderStepContent(stepNumber) {
    const step1 = document.getElementById('step-1-content');
    const dynamicContent = document.getElementById('dynamic-step-content');

    if (stepNumber === 1) {
        step1.style.display = 'block';
        dynamicContent.style.display = 'none';
    } else {
        step1.style.display = 'none';
        dynamicContent.style.display = 'block';
        
        switch(stepNumber) {
            case 2:
                renderFeeStep('dossier', 2);
                break;
            case 3:
                renderFeeStep('assurance', 3);
                break;
            case 4:
                renderFeeStep('virement', 4);
                break;
            case 5:
                renderFinalStep();
                break;
        }
    }
}

// ===================================
// RENDU DES ÉTAPES DE FRAIS
// ===================================

function renderFeeStep(feeType, stepNumber) {
    const config = FEES_CONFIG[feeType];
    const fee = creditApplication.fees[feeType];
    const { fullName, loanAmount, loanDuration } = creditApplication.data;

    const nextStep = stepNumber + 1;
    const documentName = config.document;

    const html = `
        <h2 class="text-2xl font-bold mb-6 flex items-center">
            <i class="fas fa-euro-sign text-yellow-300 mr-3"></i>
            Étape ${stepNumber}/5 : ${config.name}
        </h2>

        <!-- Explication des frais -->
        <div class="bg-blue-900/30 rounded-xl p-6 mb-6 border-l-4 border-blue-400">
            <div class="flex items-start gap-4">
                <i class="fas fa-info-circle text-blue-400 text-2xl mt-1"></i>
                <div>
                    <h3 class="font-bold text-lg mb-2">Pourquoi ces frais ?</h3>
                    <p class="text-blue-200 leading-relaxed">${config.description}</p>
                </div>
            </div>
        </div>

        <!-- Montant des frais -->
        <div class="fee-card">
            <div class="flex justify-between items-center mb-4">
                <div>
                    <div class="text-sm text-blue-200 mb-1">Montant à payer</div>
                    <div class="text-4xl font-bold text-yellow-300">${fee.toLocaleString('fr-FR')} €</div>
                </div>
                <div class="text-right">
                    <div class="text-sm text-blue-200 mb-1">Crédit demandé</div>
                    <div class="text-2xl font-semibold text-white">${loanAmount.toLocaleString('fr-FR')} €</div>
                </div>
            </div>
            <div class="text-sm text-blue-200">
                <i class="fas fa-calculator mr-2"></i>
                ${feeType === 'dossier' ? `${FEES_CONFIG.dossier.percentage}% du montant du crédit` : 
                  feeType === 'assurance' ? `${FEES_CONFIG.assurance.percentage}% par mois sur ${loanDuration} mois` :
                  'Frais fixes bancaires'}
            </div>
        </div>

        <!-- Instructions de paiement -->
        <div class="bg-gradient-to-br from-yellow-400/10 to-gold/10 rounded-xl p-6 mb-6 border-2 border-yellow-400/30">
            <h3 class="font-bold text-lg mb-4 flex items-center">
                <i class="fas fa-credit-card text-yellow-300 mr-2"></i>
                Informations de paiement
            </h3>
            <div class="space-y-3 text-sm">
                <div class="flex justify-between">
                    <span class="text-blue-200">Bénéficiaire :</span>
                    <span class="font-semibold">GGF Banking Services</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-blue-200">IBAN :</span>
                    <span class="font-mono font-semibold">FR76 1234 5678 9012 3456 7890 123</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-blue-200">BIC :</span>
                    <span class="font-mono font-semibold">GGFBFRPP</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-blue-200">Référence :</span>
                    <span class="font-mono font-semibold">${feeType.toUpperCase()}-${fullName.replace(/\s/g, '')}-${Date.now()}</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-blue-200">Montant exact :</span>
                    <span class="font-bold text-yellow-300 text-lg">${fee.toLocaleString('fr-FR')} €</span>
                </div>
            </div>
        </div>

        <!-- Upload de la preuve -->
        <div class="mb-6">
            <h3 class="font-bold text-lg mb-4 flex items-center">
                <i class="fas fa-file-upload text-yellow-300 mr-2"></i>
                Téléverser la preuve de paiement
            </h3>
            <div class="upload-zone" id="upload-zone-${feeType}" 
                 ondrop="handleFileDrop(event, '${feeType}')" 
                 ondragover="handleDragOver(event)" 
                 ondragleave="handleDragLeave(event)"
                 onclick="document.getElementById('file-input-${feeType}').click()">
                <i class="fas fa-cloud-upload-alt text-5xl text-blue-400 mb-4"></i>
                <p class="text-lg font-semibold mb-2">Glissez votre fichier ici</p>
                <p class="text-sm text-blue-200 mb-4">ou cliquez pour parcourir</p>
                <p class="text-xs text-blue-300">Formats acceptés : JPEG, PNG, PDF (Max 5 Mo)</p>
                <input type="file" id="file-input-${feeType}" class="hidden" 
                       accept=".jpg,.jpeg,.png,.pdf" 
                       onchange="handleFileSelect(event, '${feeType}')">
            </div>
            <div id="file-preview-${feeType}" class="mt-4" style="display: none;"></div>
        </div>

        <!-- Boutons d'action -->
        <div class="flex gap-4">
            <button onclick="goToStep(${stepNumber - 1})" class="btn btn-secondary flex-1">
                <i class="fas fa-arrow-left mr-2"></i>
                Retour
            </button>
            <button id="btn-validate-${feeType}" onclick="validateFeeStep('${feeType}', ${nextStep})" class="btn btn-primary flex-1" disabled>
                <i class="fas fa-check mr-2"></i>
                Valider et continuer
            </button>
        </div>
    `;

    document.getElementById('dynamic-step-content').innerHTML = html;
}

// ===================================
// GESTION DES FICHIERS
// ===================================

function handleDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add('dragover');
}

function handleDragLeave(e) {
    e.currentTarget.classList.remove('dragover');
}

function handleFileDrop(e, feeType) {
    e.preventDefault();
    e.currentTarget.classList.remove('dragover');
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        processFile(files[0], feeType);
    }
}

function handleFileSelect(e, feeType) {
    const files = e.target.files;
    if (files.length > 0) {
        processFile(files[0], feeType);
    }
}

function processFile(file, feeType) {
    // Vérification du type
    const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
        window.ggfToast.show('Format de fichier non accepté', 'error');
        return;
    }

    // Vérification de la taille (5 Mo max)
    if (file.size > 5 * 1024 * 1024) {
        window.ggfToast.show('Fichier trop volumineux (max 5 Mo)', 'error');
        return;
    }

    // Lecture du fichier
    const reader = new FileReader();
    reader.onload = (e) => {
        creditApplication.proofs[feeType] = {
            name: file.name,
            type: file.type,
            size: file.size,
            data: e.target.result,
            uploadDate: new Date().toISOString()
        };

        displayFilePreview(file, feeType);
        document.getElementById(`btn-validate-${feeType}`).disabled = false;
        window.ggfToast.show('Fichier téléversé avec succès !', 'success');
        saveApplication();
    };

    reader.readAsDataURL(file);
}

function displayFilePreview(file, feeType) {
    const preview = document.getElementById(`file-preview-${feeType}`);
    const icon = file.type.includes('pdf') ? 'fa-file-pdf' : 'fa-file-image';
    const color = file.type.includes('pdf') ? 'text-red-400' : 'text-blue-400';

    preview.innerHTML = `
        <div class="flex items-center gap-4 p-4 bg-green-900/20 rounded-lg border border-green-500/30">
            <i class="fas ${icon} text-3xl ${color}"></i>
            <div class="flex-1">
                <div class="font-semibold">${file.name}</div>
                <div class="text-sm text-blue-200">${(file.size / 1024).toFixed(2)} Ko</div>
            </div>
            <i class="fas fa-check-circle text-2xl text-green-400"></i>
        </div>
    `;
    preview.style.display = 'block';
}

// ===================================
// VALIDATION DES ÉTAPES
// ===================================

function validateFeeStep(feeType, nextStep) {
    if (!creditApplication.proofs[feeType]) {
        window.ggfToast.show('Veuillez téléverser la preuve de paiement', 'error');
        return;
    }

    // Génération du document PDF
    generateDocument(feeType).then(() => {
        window.ggfToast.show('Document généré ! Passage à l\'étape suivante...', 'success');
        setTimeout(() => goToStep(nextStep), 2000);
    });
}

// ===================================
// GÉNÉRATION DE PDF
// ===================================

async function generateDocument(docType) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const { fullName, email, phone, address, loanAmount, loanDuration, applicationDate } = creditApplication.data;
    const date = new Date().toLocaleDateString('fr-FR');

    // Configuration communes
    doc.setFont('helvetica');

    if (docType === 'dossier') {
        // CONTRAT DE PRÊT
        generateLoanContract(doc, fullName, email, phone, address, loanAmount, loanDuration, date);
    } else if (docType === 'assurance') {
        // CERTIFICAT D'ASSURANCE
        generateInsuranceCertificate(doc, fullName, email, loanAmount, loanDuration, date);
    } else if (docType === 'virement') {
        // REÇU DE VIREMENT
        generateTransferReceipt(doc, fullName, loanAmount, date);
    }

    // Sauvegarde du PDF
    const pdfData = doc.output('datauristring');
    creditApplication.documents[docType] = {
        type: docType,
        generatedDate: new Date().toISOString(),
        pdfData: pdfData
    };

    saveApplication();

    // Proposition de téléchargement
    const fileName = `GGF_${docType}_${fullName.replace(/\s/g, '_')}_${Date.now()}.pdf`;
    doc.save(fileName);
}

function generateLoanContract(doc, name, email, phone, address, amount, duration, date) {
    // En-tête
    doc.setFontSize(20);
    doc.setTextColor(10, 47, 92);
    doc.text('CONTRAT DE PRÊT PERSONNEL', 105, 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text('GGF Banking - Global Group Finance', 105, 30, { align: 'center' });
    
    // Ligne de séparation
    doc.setDrawColor(212, 160, 23);
    doc.setLineWidth(0.5);
    doc.line(20, 35, 190, 35);

    // Informations emprunteur
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('EMPRUNTEUR', 20, 50);
    
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text(`Nom : ${name}`, 20, 60);
    doc.text(`Email : ${email}`, 20, 67);
    doc.text(`Téléphone : ${phone}`, 20, 74);
    doc.text(`Adresse : ${address}`, 20, 81);

    // Informations prêteur
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('PRÊTEUR', 20, 95);
    
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text('GGF Banking SARL', 20, 105);
    doc.text('123 Avenue des Champs-Élysées, 75008 Paris', 20, 112);
    doc.text('SIRET : 123 456 789 00012', 20, 119);

    // Conditions du prêt
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('CONDITIONS DU PRÊT', 20, 133);
    
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text(`Montant du prêt : ${amount.toLocaleString('fr-FR')} €`, 20, 143);
    doc.text(`Durée : ${duration} mois`, 20, 150);
    doc.text('Taux annuel nominal : 3,50%', 20, 157);
    
    const monthlyRate = 0.035 / 12;
    const monthly = amount * (monthlyRate * Math.pow(1 + monthlyRate, duration)) / (Math.pow(1 + monthlyRate, duration) - 1);
    doc.text(`Mensualité : ${Math.round(monthly).toLocaleString('fr-FR')} €`, 20, 164);
    doc.text(`Montant total dû : ${Math.round(monthly * duration).toLocaleString('fr-FR')} €`, 20, 171);

    // Clauses
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('CLAUSES PARTICULIÈRES', 20, 185);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    const clauses = [
        '1. Le prêt est soumis aux conditions générales de GGF Banking.',
        '2. L\'emprunteur s\'engage à rembourser le prêt selon l\'échéancier convenu.',
        '3. Une assurance emprunteur est obligatoire pour la durée du prêt.',
        '4. En cas de retard de paiement, des frais supplémentaires seront appliqués.',
        '5. L\'emprunteur peut effectuer un remboursement anticipé sans pénalités.'
    ];
    
    clauses.forEach((clause, i) => {
        doc.text(clause, 20, 195 + (i * 7));
    });

    // Signature
    doc.setFontSize(11);
    doc.text(`Fait à Paris, le ${date}`, 20, 240);
    doc.text('Signature de l\'emprunteur :', 20, 250);
    doc.rect(20, 255, 60, 20);
    
    doc.text('Signature du prêteur :', 120, 250);
    doc.rect(120, 255, 60, 20);
}

function generateInsuranceCertificate(doc, name, email, amount, duration, date) {
    // En-tête
    doc.setFontSize(20);
    doc.setTextColor(10, 47, 92);
    doc.text('CERTIFICAT D\'ASSURANCE EMPRUNTEUR', 105, 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text('GGF Assurances - Protection totale', 105, 30, { align: 'center' });
    
    // Ligne
    doc.setDrawColor(212, 160, 23);
    doc.setLineWidth(0.5);
    doc.line(20, 35, 190, 35);

    // Informations assuré
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('ASSURÉ', 20, 50);
    
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text(`Nom : ${name}`, 20, 60);
    doc.text(`Email : ${email}`, 20, 67);
    doc.text(`N° de contrat : ASS-${Date.now()}`, 20, 74);

    // Garanties
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('GARANTIES SOUSCRITES', 20, 90);
    
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    const garanties = [
        '✓ Décès toutes causes',
        '✓ Invalidité permanente totale (IPT)',
        '✓ Invalidité permanente partielle (IPP)',
        '✓ Incapacité temporaire de travail (ITT)',
        '✓ Perte d\'emploi'
    ];
    
    garanties.forEach((garantie, i) => {
        doc.text(garantie, 20, 100 + (i * 7));
    });

    // Montant assuré
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('MONTANT ASSURÉ', 20, 145);
    
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text(`Capital assuré : ${amount.toLocaleString('fr-FR')} €`, 20, 155);
    doc.text(`Durée de couverture : ${duration} mois`, 20, 162);
    doc.text(`Prime mensuelle : ${(amount * 0.005).toLocaleString('fr-FR')} €`, 20, 169);

    // Conditions
    doc.setFontSize(10);
    doc.text('Le présent certificat atteste de la souscription d\'une assurance emprunteur', 20, 185);
    doc.text('conforme aux exigences de GGF Banking. Les garanties prennent effet', 20, 192);
    doc.text('immédiatement après validation du dossier et paiement de la prime.', 20, 199);

    // Signature
    doc.setFontSize(11);
    doc.text(`Délivré le ${date}`, 20, 240);
    doc.text('Pour GGF Assurances', 20, 250);
    doc.setFont('helvetica', 'italic');
    doc.text('Service Assurance Crédit', 20, 257);
}

function generateTransferReceipt(doc, name, amount, date) {
    // En-tête
    doc.setFontSize(20);
    doc.setTextColor(10, 47, 92);
    doc.text('REÇU DE VIREMENT', 105, 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text('GGF Banking - Service des Opérations', 105, 30, { align: 'center' });
    
    // Ligne
    doc.setDrawColor(212, 160, 23);
    doc.setLineWidth(0.5);
    doc.line(20, 35, 190, 35);

    // Informations
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('BÉNÉFICIAIRE', 20, 50);
    
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text(`Nom : ${name}`, 20, 60);
    doc.text(`N° de virement : VIR-${Date.now()}`, 20, 67);

    // Détails
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('DÉTAILS DU VIREMENT', 20, 85);
    
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text(`Montant : ${amount.toLocaleString('fr-FR')} €`, 20, 95);
    doc.text(`Date d'exécution : ${date}`, 20, 102);
    doc.text('Motif : Déblocage de crédit personnel', 20, 109);
    doc.text('Délai de traitement : 2-3 jours ouvrés', 20, 116);

    // Confirmation
    doc.setFontSize(10);
    doc.text('Le présent reçu confirme que le virement du montant du crédit vers votre', 20, 135);
    doc.text('compte bancaire a été initié avec succès. Les fonds seront disponibles sous', 20, 142);
    doc.text('2 à 3 jours ouvrés. Vous recevrez une notification par email dès réception.', 20, 149);

    // Tampon
    doc.setDrawColor(212, 160, 23);
    doc.setLineWidth(2);
    doc.circle(150, 180, 20);
    doc.setFontSize(8);
    doc.setTextColor(212, 160, 23);
    doc.text('GGF BANKING', 150, 177, { align: 'center' });
    doc.text('VALIDÉ', 150, 183, { align: 'center' });
    doc.text(date, 150, 189, { align: 'center' });
}

// ===================================
// ÉTAPE FINALE
// ===================================

function renderFinalStep() {
    const { fullName, loanAmount } = creditApplication.data;
    const { total } = creditApplication.fees;

    const html = `
        <div class="text-center">
            <div class="inline-block p-6 bg-gradient-to-br from-green-500 to-green-400 rounded-full mb-6 animate-scale-in">
                <i class="fas fa-check-circle text-6xl text-white"></i>
            </div>
            
            <h2 class="text-3xl font-bold mb-4 animate-fade-in-up">
                🎉 Félicitations ${fullName} !
            </h2>
            
            <p class="text-xl text-blue-200 mb-8 animate-fade-in-up delay-100">
                Votre crédit de <span class="text-yellow-300 font-bold">${loanAmount.toLocaleString('fr-FR')} €</span> a été validé !
            </p>

            <div class="bg-gradient-to-br from-green-900/20 to-green-800/20 rounded-xl p-6 mb-8 border-2 border-green-500/30 animate-fade-in-up delay-200">
                <div class="grid md:grid-cols-3 gap-6 text-center">
                    <div>
                        <div class="text-3xl font-bold text-green-400 mb-2">${loanAmount.toLocaleString('fr-FR')} €</div>
                        <div class="text-sm text-blue-200">Crédit accordé</div>
                    </div>
                    <div>
                        <div class="text-3xl font-bold text-yellow-300 mb-2">${total.toLocaleString('fr-FR')} €</div>
                        <div class="text-sm text-blue-200">Frais payés</div>
                    </div>
                    <div>
                        <div class="text-3xl font-bold text-blue-300 mb-2">2-3 jours</div>
                        <div class="text-sm text-blue-200">Délai de virement</div>
                    </div>
                </div>
            </div>

            <div class="text-left space-y-4 mb-8 animate-fade-in-up delay-300">
                <div class="flex items-start gap-3">
                    <i class="fas fa-check-circle text-green-400 text-xl mt-1"></i>
                    <div>
                        <div class="font-semibold">Documents générés</div>
                        <div class="text-sm text-blue-200">Tous vos documents sont disponibles au téléchargement</div>
                    </div>
                </div>
                <div class="flex items-start gap-3">
                    <i class="fas fa-envelope text-blue-400 text-xl mt-1"></i>
                    <div>
                        <div class="font-semibold">Email de confirmation envoyé</div>
                        <div class="text-sm text-blue-200">Vérifiez votre boîte mail pour le récapitulatif</div>
                    </div>
                </div>
                <div class="flex items-start gap-3">
                    <i class="fas fa-university text-yellow-300 text-xl mt-1"></i>
                    <div>
                        <div class="font-semibold">Virement en cours</div>
                        <div class="text-sm text-blue-200">Les fonds seront disponibles sous 2-3 jours ouvrés</div>
                    </div>
                </div>
            </div>

            <div class="flex gap-4 animate-fade-in-up delay-400">
                <a href="/client-dashboard" class="btn btn-primary flex-1">
                    <i class="fas fa-home mr-2"></i>
                    Retour au Dashboard
                </a>
                <button onclick="downloadAllDocuments()" class="btn btn-secondary flex-1">
                    <i class="fas fa-download mr-2"></i>
                    Télécharger les documents
                </button>
            </div>
        </div>
    `;

    document.getElementById('dynamic-step-content').innerHTML = html;
}

function downloadAllDocuments() {
    ['dossier', 'assurance', 'virement'].forEach(docType => {
        if (creditApplication.documents[docType]) {
            const link = document.createElement('a');
            link.href = creditApplication.documents[docType].pdfData;
            link.download = `GGF_${docType}_${Date.now()}.pdf`;
            link.click();
        }
    });
    window.ggfToast.show('Tous les documents ont été téléchargés !', 'success');
}

// ===================================
// SAUVEGARDE ET CHARGEMENT
// ===================================

function saveApplication() {
    localStorage.setItem('ggf_credit_application', JSON.stringify(creditApplication));
}

function loadSavedApplication() {
    const saved = localStorage.getItem('ggf_credit_application');
    if (saved) {
        try {
            creditApplication = JSON.parse(saved);
            if (creditApplication.currentStep > 1) {
                goToStep(creditApplication.currentStep);
            }
        } catch (e) {
            console.error('Erreur de chargement:', e);
        }
    }
}

// Exposer les fonctions globalement
window.goToStep = goToStep;
window.handleFileDrop = handleFileDrop;
window.handleDragOver = handleDragOver;
window.handleDragLeave = handleDragLeave;
window.handleFileSelect = handleFileSelect;
window.validateFeeStep = validateFeeStep;
window.downloadAllDocuments = downloadAllDocuments;
