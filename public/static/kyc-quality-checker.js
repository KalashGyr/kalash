// =====================================================
// GGF KYC Photo Quality Checker (Client-side Bot)
// Checks image clarity/sharpness before upload
// =====================================================

const KycQualityChecker = {
  MIN_WIDTH: 400,
  MIN_HEIGHT: 300,
  MIN_FILE_SIZE: 30000, // 30KB minimum
  MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB max
  LAPLACIAN_THRESHOLD: 15, // sharpness threshold
  BRIGHTNESS_MIN: 40,
  BRIGHTNESS_MAX: 240,

  /**
   * Check image quality for a KYC document
   * @param {File} file - The image file
   * @returns {Promise<{ok:boolean, errors:string[], score:number}>}
   */
  async checkQuality(file) {
    const lang = ggfGetLang() || 'fr';
    const errors = [];
    let score = 100;

    // 1. File type check
    const validTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (!validTypes.includes(file.type) && file.type !== 'application/pdf') {
      errors.push(this._t('format_error', lang));
      return { ok: false, errors, score: 0 };
    }

    // PDF files can't be image-analyzed, accept them directly
    if (file.type === 'application/pdf') {
      if (file.size < this.MIN_FILE_SIZE) {
        errors.push(this._t('file_too_small', lang));
        return { ok: false, errors, score: 30 };
      }
      return { ok: true, errors: [], score: 80 };
    }

    // 2. File size check
    if (file.size < this.MIN_FILE_SIZE) {
      errors.push(this._t('file_too_small', lang));
      score -= 40;
    }
    if (file.size > this.MAX_FILE_SIZE) {
      errors.push(this._t('file_too_large', lang));
      return { ok: false, errors, score: 0 };
    }

    // 3. Load image and analyze
    try {
      const img = await this._loadImage(file);

      // Resolution check
      if (img.width < this.MIN_WIDTH || img.height < this.MIN_HEIGHT) {
        errors.push(this._t('resolution_low', lang));
        score -= 30;
      }

      // Create canvas for analysis
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const analyzeWidth = Math.min(img.width, 800);
      const analyzeHeight = Math.min(img.height, 600);
      canvas.width = analyzeWidth;
      canvas.height = analyzeHeight;
      ctx.drawImage(img, 0, 0, analyzeWidth, analyzeHeight);

      const imageData = ctx.getImageData(0, 0, analyzeWidth, analyzeHeight);
      const pixels = imageData.data;

      // 4. Brightness check
      let totalBrightness = 0;
      const pixelCount = analyzeWidth * analyzeHeight;
      for (let i = 0; i < pixels.length; i += 4) {
        totalBrightness += (pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114);
      }
      const avgBrightness = totalBrightness / pixelCount;

      if (avgBrightness < this.BRIGHTNESS_MIN) {
        errors.push(this._t('too_dark', lang));
        score -= 25;
      } else if (avgBrightness > this.BRIGHTNESS_MAX) {
        errors.push(this._t('too_bright', lang));
        score -= 20;
      }

      // 5. Sharpness check (Laplacian variance)
      const sharpness = this._calculateSharpness(pixels, analyzeWidth, analyzeHeight);
      if (sharpness < this.LAPLACIAN_THRESHOLD) {
        errors.push(this._t('too_blurry', lang));
        score -= 35;
      }

      // 6. Contrast check
      let minPx = 255, maxPx = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        const gray = Math.round(pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114);
        if (gray < minPx) minPx = gray;
        if (gray > maxPx) maxPx = gray;
      }
      const contrast = maxPx - minPx;
      if (contrast < 60) {
        errors.push(this._t('low_contrast', lang));
        score -= 20;
      }

    } catch (e) {
      errors.push(this._t('analysis_error', lang));
      score -= 30;
    }

    score = Math.max(0, Math.min(100, score));
    return { ok: score >= 50 && errors.length === 0, errors, score };
  },

  _loadImage(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = URL.createObjectURL(file);
    });
  },

  _calculateSharpness(pixels, width, height) {
    // Laplacian operator for edge detection
    let sum = 0;
    let count = 0;
    for (let y = 1; y < height - 1; y += 2) {
      for (let x = 1; x < width - 1; x += 2) {
        const idx = (y * width + x) * 4;
        const center = pixels[idx] * 0.299 + pixels[idx + 1] * 0.587 + pixels[idx + 2] * 0.114;
        
        const idxTop = ((y - 1) * width + x) * 4;
        const idxBot = ((y + 1) * width + x) * 4;
        const idxLeft = (y * width + (x - 1)) * 4;
        const idxRight = (y * width + (x + 1)) * 4;
        
        const top = pixels[idxTop] * 0.299 + pixels[idxTop + 1] * 0.587 + pixels[idxTop + 2] * 0.114;
        const bot = pixels[idxBot] * 0.299 + pixels[idxBot + 1] * 0.587 + pixels[idxBot + 2] * 0.114;
        const left = pixels[idxLeft] * 0.299 + pixels[idxLeft + 1] * 0.587 + pixels[idxLeft + 2] * 0.114;
        const right = pixels[idxRight] * 0.299 + pixels[idxRight + 1] * 0.587 + pixels[idxRight + 2] * 0.114;
        
        const laplacian = Math.abs(top + bot + left + right - 4 * center);
        sum += laplacian;
        count++;
      }
    }
    return count > 0 ? sum / count : 0;
  },

  _t(key, lang) {
    const msgs = {
      format_error: { fr: 'Format non supporte. Utilisez JPG, PNG ou PDF.', en: 'Unsupported format. Use JPG, PNG or PDF.', es: 'Formato no compatible. Use JPG, PNG o PDF.', pt: 'Formato nao suportado. Use JPG, PNG ou PDF.', de: 'Format nicht unterstutzt. Verwenden Sie JPG, PNG oder PDF.' },
      file_too_small: { fr: 'Le fichier est trop petit. La photo doit etre suffisamment detaillee.', en: 'File is too small. The photo must be detailed enough.', es: 'El archivo es demasiado pequeno. La foto debe ser suficientemente detallada.', pt: 'O arquivo e muito pequeno. A foto deve ser detalhada o suficiente.', de: 'Die Datei ist zu klein. Das Foto muss ausreichend detailliert sein.' },
      file_too_large: { fr: 'Le fichier depasse 5 Mo. Veuillez reduire la taille.', en: 'File exceeds 5 MB. Please reduce the size.', es: 'El archivo supera los 5 MB. Reduzca el tamano.', pt: 'O arquivo excede 5 MB. Reduza o tamanho.', de: 'Die Datei uberschreitet 5 MB. Bitte reduzieren Sie die Grosse.' },
      resolution_low: { fr: 'Resolution trop faible. Minimum 400x300 pixels.', en: 'Resolution too low. Minimum 400x300 pixels.', es: 'Resolucion demasiado baja. Minimo 400x300 pixeles.', pt: 'Resolucao muito baixa. Minimo 400x300 pixels.', de: 'Auflosung zu niedrig. Mindestens 400x300 Pixel.' },
      too_dark: { fr: 'La photo est trop sombre. Prenez la photo dans un endroit mieux eclaire.', en: 'The photo is too dark. Take the photo in a better-lit area.', es: 'La foto es demasiado oscura. Tome la foto en un lugar mejor iluminado.', pt: 'A foto esta muito escura. Tire a foto em um local mais iluminado.', de: 'Das Foto ist zu dunkel. Machen Sie das Foto an einem besser beleuchteten Ort.' },
      too_bright: { fr: 'La photo est trop claire/surexposee. Evitez la lumiere directe.', en: 'The photo is too bright/overexposed. Avoid direct light.', es: 'La foto es demasiado clara/sobreexpuesta. Evite la luz directa.', pt: 'A foto esta muito clara/superexposta. Evite luz direta.', de: 'Das Foto ist zu hell/uberbelichtet. Vermeiden Sie direktes Licht.' },
      too_blurry: { fr: 'La photo est floue. Assurez-vous que la photo est nette et stable.', en: 'The photo is blurry. Make sure the photo is sharp and steady.', es: 'La foto esta borrosa. Asegurese de que la foto sea nitida y estable.', pt: 'A foto esta borrada. Certifique-se de que a foto esteja nitida e estavel.', de: 'Das Foto ist unscharf. Stellen Sie sicher, dass das Foto scharf und ruhig ist.' },
      low_contrast: { fr: 'Le contraste est insuffisant. La photo semble terne.', en: 'Contrast is insufficient. The photo looks dull.', es: 'El contraste es insuficiente. La foto se ve opaca.', pt: 'O contraste e insuficiente. A foto parece opaca.', de: 'Der Kontrast ist unzureichend. Das Foto wirkt fahl.' },
      analysis_error: { fr: "Impossible d'analyser l'image. Veuillez reessayer.", en: 'Unable to analyze the image. Please try again.', es: 'No se puede analizar la imagen. Intente de nuevo.', pt: 'Nao foi possivel analisar a imagem. Tente novamente.', de: 'Das Bild kann nicht analysiert werden. Bitte versuchen Sie es erneut.' },
    };
    const entry = msgs[key];
    if (!entry) return key;
    return entry[lang] || entry['en'] || entry['fr'] || key;
  }
};
