(() => {
  const translations = {
    en: {
      documentTitle: "CraftWr.app — Custom wrapping paper",
      homeLink: "CraftWr.app home",
      languageLabel: "Language",
      languageEnglish: "English",
      languageCzech: "Czech",
      myDesigns: "My designs",
      savedDesigns: "Saved designs",
      designName: "Design name",
      designNamePlaceholder: "e.g. Birthday wrapping paper",
      saveDesign: "Save design",
      saveAsNew: "Save as new",
      closeDialog: "Close dialog",
      savedDesignsDescription: "Designs are stored only in this browser on this website. They are not uploaded or shared.",
      yourSavedDesigns: "Your saved designs",
      noSavedDesigns: "No saved designs yet.",
      loadDesign: "Load",
      deleteDesign: "Delete",
      loadNamedDesign: "Load {name}",
      deleteNamedDesign: "Delete {name}",
      newDesignNotSaved: "Current design is not saved yet.",
      editingSavedDesign: "Editing saved design: {name}",
      designNameRequired: "Enter a name for this design.",
      designSaved: "Design “{name}” saved in this browser.",
      designUpdated: "Design “{name}” updated.",
      designDeleted: "Design deleted.",
      designLoaded: "Design “{name}” loaded.",
      loadDesignConfirm: "Load “{name}”? This will replace the current design.",
      deleteDesignConfirm: "Delete “{name}”? This cannot be undone.",
      storageQuotaExceeded: "Browser storage is full. Delete some saved designs or use smaller images.",
      designStorageFailed: "Could not access saved designs: {error}",
      invalidSavedDesign: "This saved design is invalid or from an unsupported version.",
      heading: "Make it a wrap.",
      intro: "Design a one-of-a-kind print for your next celebration. Choose a pattern, add your own pictures, and make it yours.",
      paperSize: "Paper size",
      customLengthPreset: "60 × custom length",
      customLength: "Custom length (20–500 cm)",
      paperStock: "Paper stock",
      brownKraftPaper: "Brown kraft paper",
      whitePaper: "White paper",
      white: "White",
      chooseMood: "Choose a little mood",
      backgroundMotif: "Background motif",
      plain: "Plain",
      winter: "Winter",
      birthday: "Birthday",
      hearts: "Hearts",
      botanical: "Botanical",
      colorStory: "Color story",
      pineCranberry: "Pine and cranberry",
      blueGold: "Blue and gold",
      rosePlum: "Rose and plum",
      sageTerracotta: "Sage and terracotta",
      backgroundLayout: "Background layout",
      independentOfPictures: "Independent of pictures",
      uniformRepeat: "Uniform repeat",
      evenlySpacedMotifs: "Evenly spaced, consistent motifs",
      playfulScatter: "Playful scatter",
      variedPositionsSizes: "Varied positions and sizes",
      backgroundDensity: "Background density",
      yourPictures: "Your pictures",
      addPictures: "Add your own pictures",
      imagesStayLocal: "PNG, JPG, or WebP · images stay on your device",
      picturePattern: "Picture pattern",
      squarePattern: "Square pattern",
      square: "Square",
      honeycombPattern: "Honeycomb pattern",
      honeycomb: "Honeycomb",
      skewedPattern: "Skewed pattern",
      skewed: "Skewed",
      randomPlacement: "Random placement",
      random: "Random",
      skewAmount: "Skew amount",
      imageOrder: "Image order",
      keepImageOrder: "Keep image order",
      randomizeImages: "Randomize images",
      customShareAll: "Custom share for all images",
      customScaleAll: "Custom scaling for all images",
      equalizeSharesScales: "Equalize shares & scales",
      imageScale: "Image scale",
      pictureSpacing: "Picture spacing",
      pictureHelper: "Use “Split apart” on a sheet of images separated by whitespace. “Remove BG” works best on pictures with a simple, solid background.",
      paperPreview: "Your paper preview",
      previewZoom: "Preview zoom",
      svgOptions: "SVG options",
      outputResolution: "Output resolution",
      resolution150: "150 DPI · smaller file",
      resolution300: "300 DPI · recommended",
      resolution600: "600 DPI · fine detail",
      previewResolutionNote: "Browser preview always uses 300 DPI.",
      imageResolutionPreparing: "Preparing image resolutions. Please try again in a moment.",
      imageResolutionFailed: "Could not prepare {name} for print resolution: {error}",
      printPreparationFailed: "Could not prepare the print artwork: {error}",
      zoomOut: "Zoom out",
      zoomIn: "Zoom in",
      fitWholeSheet: "Fit whole sheet",
      fit: "Fit",
      shuffle: "Shuffle",
      downloadSvg: "Download SVG",
      shareSvgButton: "Share SVG",
      shareSvgTitle: "CraftWr.app wrapping paper",
      shareSvgText: "A custom wrapping paper design",
      shareUnavailableDownload: "System sharing is not available for SVG files here. The file was downloaded instead.",
      shareFailedDownload: "Could not open system sharing ({error}). The SVG was downloaded instead.",
      shareCancelled: "Sharing was cancelled or no compatible app was available.",
      print: "Print",
      previewInstructions: "Paper preview. Scroll to zoom, drag to move around.",
      customPrint: "Your custom print",
      previewNote: "Preview zoom is for viewing only · artwork exports at your exact dimensions",
      madeWithCare: "Made with care ✳",
      dismissMessage: "Dismiss message",
      paperWidth: "{width} cm wide",
      dimensions: "{width} × {height} cm · scaled preview",
      exactValue: "{label} exact value",
      slider: "Slider",
      assetsOptional: "Optional",
      "assetsAdded.one": "{count} added",
      "assetsAdded.other": "{count} added",
      splitAnalyzing: "Analyzing…",
      splitNoParts: "No parts detected. Adjust sensitivity or grouping distance.",
      splitOneGroup: "1 group detected. Lower grouping distance to separate more images.",
      "splitParts.one": "{count} part detected",
      "splitParts.other": "{count} parts detected",
      "splitIntoImages.one": "Split into {count} images",
      "splitIntoImages.other": "Split into {count} images",
      splitPreviewFailed: "Preview failed.",
      splitPreviewError: "Couldn't preview split for {name}: {error}",
      sensitivity: "Sensitivity",
      groupingDistance: "Grouping distance",
      cancel: "Cancel",
      splitHelp: "Increase sensitivity to detect lighter details; lower grouping distance to separate nearby images.",
      kraftWarningTitle: "Kraft-paper processing failed: {error}. The original image is being used, so white areas may print white instead of showing the kraft paper.",
      imageProcessingWarning: "Image processing warning",
      kraftPrintWarning: "Kraft processing failed · may print white",
      splitPartTransparent: "Split part · transparent",
      backgroundRemoved: "Background removed",
      originalImage: "Original image",
      assetSetting: "{name} {setting}",
      share: "Share",
      onlyOnce: "Only once",
      scale: "Scale",
      allowRotation: "Allow rotation",
      shareNotUsedOnce: "Share is not used for an image placed only once",
      restore: "Restore",
      restoreOriginal: "Restore original image",
      removeBg: "Remove BG",
      removeSolidBackground: "Remove a solid background",
      closeSplitPreview: "Close split preview",
      splitApart: "Split apart",
      detectSeparateImages: "Detect and separate foreground images",
      removeAsset: "Remove {name}",
      previewOfAsset: "Preview of {name} with detected image regions",
      unsupportedImage: "{name} is not a supported image.",
      readImageFailed: "Couldn't read {name}.",
      openImageFailed: "Couldn't open {name}.",
      prepareKraftFailed: "Couldn't prepare {name} for kraft paper: {error}",
      splitPartsNotFound: "Couldn't find separate parts in {name}.",
      "splitSuccess.one": "Split {name} into {count} images.",
      "splitSuccess.other": "Split {name} into {count} images.",
      splitFailed: "Couldn't split {name}: {error}",
      processImageFailed: "Couldn't process {name}.",
      backgroundRemovedNotice: "Solid background removed. Choose Restore to undo.",
      svgDownloaded: "Print-sized SVG downloaded.",
      invalidLength: "Enter a value between {min} and {max} cm.",
      languagePreferenceNotSaved: "Language changed, but your preference couldn't be saved in this browser."
    },
    cs: {
      documentTitle: "CraftWr.app — Vlastní balicí papír",
      homeLink: "CraftWr.app – domů",
      languageLabel: "Jazyk",
      languageEnglish: "Angličtina",
      languageCzech: "Čeština",
      myDesigns: "Moje návrhy",
      savedDesigns: "Uložené návrhy",
      designName: "Název návrhu",
      designNamePlaceholder: "např. narozeninový balicí papír",
      saveDesign: "Uložit návrh",
      saveAsNew: "Uložit jako nový",
      closeDialog: "Zavřít dialog",
      savedDesignsDescription: "Návrhy se ukládají pouze v tomto prohlížeči na tomto webu. Nikam se neodesílají ani nesdílejí.",
      yourSavedDesigns: "Vaše uložené návrhy",
      noSavedDesigns: "Zatím nemáte žádné uložené návrhy.",
      loadDesign: "Načíst",
      deleteDesign: "Smazat",
      loadNamedDesign: "Načíst návrh {name}",
      deleteNamedDesign: "Smazat návrh {name}",
      newDesignNotSaved: "Aktuální návrh ještě není uložený.",
      editingSavedDesign: "Upravujete uložený návrh: {name}",
      designNameRequired: "Zadejte název návrhu.",
      designSaved: "Návrh „{name}“ byl uložen v tomto prohlížeči.",
      designUpdated: "Návrh „{name}“ byl aktualizován.",
      designDeleted: "Návrh byl smazán.",
      designLoaded: "Návrh „{name}“ byl načten.",
      loadDesignConfirm: "Načíst návrh „{name}“? Tím nahradíte aktuální návrh.",
      deleteDesignConfirm: "Smazat návrh „{name}“? Tuto akci nelze vrátit zpět.",
      storageQuotaExceeded: "Úložiště prohlížeče je plné. Smažte některé návrhy nebo použijte menší obrázky.",
      designStorageFailed: "K uloženým návrhům se nepodařilo získat přístup: {error}",
      invalidSavedDesign: "Tento uložený návrh je neplatný nebo pochází z nepodporované verze.",
      heading: "Zabalte to po svém.",
      intro: "Navrhněte jedinečný vzor pro příští oslavu. Vyberte motiv, přidejte vlastní obrázky a upravte si ho podle sebe.",
      paperSize: "Velikost papíru",
      customLengthPreset: "60 × vlastní délka",
      customLength: "Vlastní délka (20–500 cm)",
      paperStock: "Typ papíru",
      brownKraftPaper: "Hnědý kraftový papír",
      whitePaper: "Bílý papír",
      white: "Bílý",
      chooseMood: "Vyberte náladu",
      backgroundMotif: "Motiv pozadí",
      plain: "Bez vzoru",
      winter: "Zima",
      birthday: "Narozeniny",
      hearts: "Srdíčka",
      botanical: "Botanický",
      colorStory: "Barevná paleta",
      pineCranberry: "Borovicová a brusinková",
      blueGold: "Modrá a zlatá",
      rosePlum: "Růžová a švestková",
      sageTerracotta: "Šalvějová a terakotová",
      backgroundLayout: "Rozmístění motivů",
      independentOfPictures: "Nezávislé na obrázcích",
      uniformRepeat: "Pravidelné opakování",
      evenlySpacedMotifs: "Rovnoměrně rozmístěné stejné motivy",
      playfulScatter: "Hravé rozmístění",
      variedPositionsSizes: "Různé pozice a velikosti",
      backgroundDensity: "Hustota pozadí",
      yourPictures: "Vaše obrázky",
      addPictures: "Přidat vlastní obrázky",
      imagesStayLocal: "PNG, JPG nebo WebP · obrázky zůstávají ve vašem zařízení",
      picturePattern: "Rozmístění obrázků",
      squarePattern: "Mřížkové rozmístění",
      square: "Mřížka",
      honeycombPattern: "Voštinové rozmístění",
      honeycomb: "Voština",
      skewedPattern: "Posunuté řady",
      skewed: "Posunuté",
      randomPlacement: "Náhodné rozmístění",
      random: "Náhodně",
      skewAmount: "Míra posunu",
      imageOrder: "Pořadí obrázků",
      keepImageOrder: "Zachovat pořadí obrázků",
      randomizeImages: "Náhodné pořadí obrázků",
      customShareAll: "Vlastní podíl pro všechny obrázky",
      customScaleAll: "Vlastní velikost všech obrázků",
      equalizeSharesScales: "Sjednotit podíly a velikosti",
      imageScale: "Velikost obrázku",
      pictureSpacing: "Rozestupy mezi obrázky",
      pictureHelper: "Pomocí „Rozdělit“ můžete rozdělit arch obrázků oddělených bílým místem. „Odstranit pozadí“ funguje nejlépe u obrázků s jednoduchým jednolitým pozadím.",
      paperPreview: "Náhled papíru",
      previewZoom: "Přiblížení náhledu",
      svgOptions: "Možnosti SVG",
      outputResolution: "Rozlišení výstupu",
      resolution150: "150 DPI · menší soubor",
      resolution300: "300 DPI · doporučeno",
      resolution600: "600 DPI · jemné detaily",
      previewResolutionNote: "Náhled v prohlížeči zůstává na 300 DPI.",
      imageResolutionPreparing: "Připravuje se rozlišení obrázků. Zkuste to prosím za chvíli.",
      imageResolutionFailed: "Obrázek {name} se nepodařilo připravit pro tiskové rozlišení: {error}",
      printPreparationFailed: "Grafiku se nepodařilo připravit k tisku: {error}",
      zoomOut: "Oddálit",
      zoomIn: "Přiblížit",
      fitWholeSheet: "Zobrazit celý arch",
      fit: "Přizpůsobit",
      shuffle: "Promíchat",
      downloadSvg: "Stáhnout SVG",
      shareSvgButton: "Sdílet SVG",
      shareSvgTitle: "Balicí papír z CraftWr.app",
      shareSvgText: "Návrh balicího papíru.",
      shareUnavailableDownload: "Sdílení souborů SVG tu není dostupné. Soubor se místo toho stáhl.",
      shareFailedDownload: "Systémové sdílení se nepodařilo otevřít ({error}). Soubor SVG se místo toho stáhl.",
      shareCancelled: "Sdílení bylo zrušeno nebo není dostupná kompatibilní aplikace.",
      print: "Tisk",
      previewInstructions: "Náhled papíru. Kolečkem přibližujte, tažením posouvejte.",
      customPrint: "Váš vlastní potisk",
      previewNote: "Přiblížení slouží jen k náhledu · grafika se exportuje v přesných rozměrech",
      madeWithCare: "Vyrobeno s péčí ✳",
      dismissMessage: "Zavřít oznámení",
      paperWidth: "Šířka: {width} cm",
      dimensions: "{width} × {height} cm · náhled v měřítku",
      exactValue: "Přesná hodnota: {label}",
      slider: "Posuvník",
      assetsOptional: "Volitelné",
      "assetsAdded.one": "{count} obrázek přidán",
      "assetsAdded.few": "{count} obrázky přidány",
      "assetsAdded.other": "{count} obrázků přidáno",
      splitAnalyzing: "Analyzuji…",
      splitNoParts: "Nebyly nalezeny žádné části. Upravte citlivost nebo vzdálenost slučování.",
      splitOneGroup: "Byla nalezena 1 skupina. Pro oddělení dalších obrázků snižte vzdálenost slučování.",
      "splitParts.one": "Nalezena {count} část",
      "splitParts.few": "Nalezeny {count} části",
      "splitParts.other": "Nalezeno {count} částí",
      "splitIntoImages.one": "Rozdělit na {count} část",
      "splitIntoImages.few": "Rozdělit na {count} části",
      "splitIntoImages.other": "Rozdělit na {count} částí",
      splitPreviewFailed: "Náhled se nepodařilo zobrazit.",
      splitPreviewError: "Náhled rozdělení obrázku {name} se nepodařilo zobrazit: {error}",
      sensitivity: "Citlivost",
      groupingDistance: "Vzdálenost slučování",
      cancel: "Zrušit",
      splitHelp: "Vyšší citlivost zachytí i světlejší detaily; menší vzdálenost slučování oddělí blízké obrázky.",
      kraftWarningTitle: "Zpracování pro kraftový papír selhalo: {error}. Používá se původní obrázek, takže bílé plochy se mohou vytisknout bíle místo barvy kraftového papíru.",
      imageProcessingWarning: "Upozornění při zpracování obrázku",
      kraftPrintWarning: "Zpracování pro kraftový papír selhalo · může se tisknout bíle",
      splitPartTransparent: "Oddělená část · průhledná",
      backgroundRemoved: "Pozadí odstraněno",
      originalImage: "Původní obrázek",
      assetSetting: "{name} – {setting}",
      share: "Podíl",
      onlyOnce: "Pouze jednou",
      scale: "Velikost",
      allowRotation: "Povolit otočení",
      shareNotUsedOnce: "Podíl se nepoužívá u obrázku umístěného pouze jednou",
      restore: "Obnovit",
      restoreOriginal: "Obnovit původní obrázek",
      removeBg: "Odstranit pozadí",
      removeSolidBackground: "Odstranit jednolité pozadí",
      closeSplitPreview: "Zavřít náhled rozdělení",
      splitApart: "Rozdělit",
      detectSeparateImages: "Najít a oddělit objekty v popředí",
      removeAsset: "Odebrat {name}",
      previewOfAsset: "Náhled obrázku {name} s nalezenými oblastmi",
      unsupportedImage: "{name} není podporovaný typ obrázku.",
      readImageFailed: "Obrázek {name} se nepodařilo načíst.",
      openImageFailed: "Obrázek {name} se nepodařilo otevřít.",
      prepareKraftFailed: "Obrázek {name} se nepodařilo připravit pro kraftový papír: {error}",
      splitPartsNotFound: "V obrázku {name} se nepodařilo najít oddělené části.",
      "splitSuccess.one": "Obrázek {name} byl rozdělen na {count} část",
      "splitSuccess.few": "Obrázek {name} byl rozdělen na {count} části",
      "splitSuccess.other": "Obrázek {name} byl rozdělen na {count} částí",
      splitFailed: "Obrázek {name} se nepodařilo rozdělit: {error}",
      processImageFailed: "Obrázek {name} se nepodařilo zpracovat.",
      backgroundRemovedNotice: "Jednolité pozadí bylo odstraněno. Kliknutím na „Obnovit“ vrátíte původní obrázek.",
      svgDownloaded: "SVG v tiskových rozměrech bylo staženo.",
      invalidLength: "Zadejte hodnotu od {min} do {max} cm.",
      languagePreferenceNotSaved: "Jazyk byl změněn, ale v tomto prohlížeči se nepodařilo uložit vaše nastavení."
    }
  };

  const storageKey = "craftwr-app-language";
  const supportedLanguages = Object.keys(translations);
  const languageSelect = document.querySelector("#languageSelect");
  const testMode = new URLSearchParams(window.location.search).has("browser-tests");

  function readSavedLanguage() {
    try {
      const savedLanguage = window.localStorage.getItem(storageKey);
      return supportedLanguages.includes(savedLanguage) ? savedLanguage : "en";
    } catch (error) {
      console.warn("Could not read the saved language preference.", error);
      return "en";
    }
  }

  let language = testMode ? "en" : readSavedLanguage();

  function t(key, values = {}) {
    const message = translations[language][key] ?? translations.en[key] ?? key;
    return message.replace(/\{(\w+)\}/g, (match, name) =>
      Object.hasOwn(values, name) ? String(values[name]) : match
    );
  }

  function plural(key, count, values = {}) {
    const category = new Intl.PluralRules(language).select(count);
    return t(`${key}.${category}`, { ...values, count });
  }

  function formatNumber(value, fractionDigits = 1) {
    return new Intl.NumberFormat(language, {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits
    }).format(value);
  }

  function formatDateTime(timestamp) {
    return new Intl.DateTimeFormat(language, {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(timestamp);
  }

  function applyTranslations() {
    document.querySelectorAll("[data-i18n]").forEach(element => {
      element.textContent = t(element.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-aria-label]").forEach(element => {
      element.setAttribute("aria-label", t(element.dataset.i18nAriaLabel));
    });
    document.querySelectorAll("[data-i18n-title]").forEach(element => {
      element.title = t(element.dataset.i18nTitle);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(element => {
      element.setAttribute("placeholder", t(element.dataset.i18nPlaceholder));
    });
    document.documentElement.lang = language;
    if (languageSelect) languageSelect.value = language;
  }

  function setLanguage(nextLanguage) {
    if (!supportedLanguages.includes(nextLanguage)) {
      throw new RangeError(`Unsupported language: ${nextLanguage}`);
    }
    if (nextLanguage === language) return;
    language = nextLanguage;
    applyTranslations();
    if (!testMode) {
      try {
        window.localStorage.setItem(storageKey, language);
      } catch (error) {
        console.warn("Could not save the language preference.", error);
        document.dispatchEvent(new Event("craftwr:language-storage-error"));
      }
    }
    document.dispatchEvent(new Event("craftwr:languagechange"));
  }

  applyTranslations();
  languageSelect?.addEventListener("change", () => setLanguage(languageSelect.value));

  window.CraftWrI18n = Object.freeze({
    formatDateTime,
    formatNumber,
    get language() { return language; },
    plural,
    setLanguage,
    t
  });
})();
