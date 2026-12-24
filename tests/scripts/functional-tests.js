describe("Functional | CraftWr.app web app", () => {
  const frame = document.querySelector("#appFrame");
  let app;

  const q = selector => app.querySelector(selector);
  const dimensions = () => q("#dimensions").textContent;
  const artwork = () => q("#artwork");
  const placements = () => [...artwork().querySelectorAll("use")];
  const sourceForPlacement = placement => artwork()
    .querySelector(`${placement.getAttribute("href")} image`)
    .getAttribute("href");

  async function waitFor(predicate, message, timeout = 5000) {
    const started = Date.now();
    while (Date.now() - started < timeout) {
      if (predicate()) return;
      await new Promise(resolve => setTimeout(resolve, 30));
    }
    throw new Error(`Timed out waiting for ${message}`);
  }

  beforeAll(async () => {
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("The app did not load within 10 seconds.")), 10000);
      frame.onload = () => { clearTimeout(timeout); resolve(); };
      frame.onerror = () => { clearTimeout(timeout); reject(new Error("Could not load index.html.")); };
      frame.src = `../index.html?browser-tests=${Date.now()}`;
    });
    app = frame.contentDocument;
    expect(app.querySelector("#artwork")).not.toBeNull();
  });

  it("starts with the plain mood and a full-sized paper preview", () => {
    const logo = q(".brand-logo");
    expect(q(".brand-link").getAttribute("href")).toBe("index.html");
    expect(q(".topnote")).toBeNull();
    expect(q(".eyebrow")).toBeNull();
    expect(logo.getAttribute("alt")).toBe("CraftWr.app");
    expect(logo.getAttribute("src")).toBe("assets/craftwr-app-logo.png");
    expect(logo.complete).toBeTrue();
    expect(logo.naturalWidth).toBeGreaterThan(0);
    expect(dimensions()).toContain("60.0 × 100.0 cm");
    expect(q("#paperWidthLabel").textContent).toBe("60 cm wide");
    expect(q("#paperWidth")).toBeNull();
    expect(q("#paperLength").max).toBe("500");
    expect(q("#customLengthField").hidden).toBeTrue();
    expect(artwork().querySelectorAll("path, circle").length).toBe(0);
    expect(q(".motif-option.selected").dataset.motif).toBe("plain");
    expect(q('[data-motif="plain"] .icon')).toBeNull();
    expect(q("#imageOrder").value).toBe("random");
    expect(q("#exportDpi").value).toBe("300");
    expect(q("#exportDpi").options.length).toBe(3);
    expect(q(".export-quality small").textContent).toBe("Browser preview always uses 300 DPI.");
    expect(q("#palette").hidden).toBeTrue();
    expect(q("#backgroundControls").hidden).toBeTrue();
    expect(app.defaultView.getComputedStyle(q("#paper")).backgroundColor).toBe("rgb(216, 185, 143)");
    expect(q('[data-stock="kraft"]').getAttribute("aria-pressed")).toBe("true");
  });

  it("switches the interface and dynamic messages between English and Czech", () => {
    const language = q("#languageSelect");
    expect(app.documentElement.lang).toBe("en");

    language.value = "cs";
    language.dispatchEvent(new Event("change", { bubbles: true }));
    expect(app.documentElement.lang).toBe("cs");
    expect(q("[data-i18n='heading']").textContent).toBe("Zabalte to po svém.");
    expect(q("#dimensions").textContent).toBe("60,0 × 100,0 cm · náhled v měřítku");
    expect(q("#zoomOutButton").getAttribute("aria-label")).toBe("Oddálit");
    expect(q("#exportDpi").options[1].textContent).toBe("300 DPI · doporučeno");
    expect(q(".export-quality small").textContent).toBe("Náhled v prohlížeči zůstává na 300 DPI.");

    q("#paperLength").value = "10";
    q("#paperLength").dispatchEvent(new Event("change", { bubbles: true }));
    expect(q("#noticeMessage").textContent).toBe("Zadejte hodnotu od 20 do 500 cm.");
    q("#dismissNotice").click();

    language.value = "en";
    language.dispatchEvent(new Event("change", { bubbles: true }));
    expect(app.documentElement.lang).toBe("en");
    expect(q("[data-i18n='heading']").textContent).toBe("Make it a wrap.");
  });

  it("wraps localized preview actions on narrow screens", async () => {
    const previousWidth = frame.style.width;
    try {
      frame.style.width = "390px";
      await new Promise(resolve => app.defaultView.requestAnimationFrame(() =>
        app.defaultView.requestAnimationFrame(resolve)
      ));

      expect(app.defaultView.getComputedStyle(q(".stage-head")).flexDirection).toBe("column");
      expect(app.defaultView.getComputedStyle(q(".actions")).flexWrap).toBe("wrap");
      expect(app.defaultView.getComputedStyle(q(".topbar-tools")).flexWrap).toBe("wrap");
      expect(q("#fitWidthButton").scrollWidth).toBeLessThanOrEqual(q("#fitWidthButton").clientWidth);
      const actions = q(".actions").getBoundingClientRect();
      const outOfBounds = [...q(".actions").children].filter(child => {
        const bounds = child.getBoundingClientRect();
        return bounds.left < actions.left - 1 || bounds.right > actions.right + 1;
      });
      expect(outOfBounds).toEqual([]);
    } finally {
      frame.style.width = previousWidth;
    }
  });

  it("groups download, share, and print in an accessible SVG dropdown", () => {
    const menu = q("#exportMenu");
    expect(menu.tagName).toBe("DETAILS");
    expect(menu.querySelectorAll(".export-option")).toHaveSize(3);
    expect(menu.open).toBeFalse();

    q("#exportMenuTrigger").click();
    expect(menu.open).toBeTrue();
    app.body.dispatchEvent(new app.defaultView.KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true
    }));
    expect(menu.open).toBeFalse();
  });

  it("simulates white paper stock without adding a background to exported artwork", () => {
    q('[data-stock="white"]').click();

    expect(app.defaultView.getComputedStyle(q("#paper")).backgroundColor).toBe("rgb(255, 254, 250)");
    expect(artwork().querySelector("rect")).toBeNull();
    expect(q('[data-stock="white"]').getAttribute("aria-pressed")).toBe("true");
    expect(q('[data-stock="kraft"]').getAttribute("aria-pressed")).toBe("false");

    q('[data-stock="kraft"]').click();
  });

  it("updates the SVG when presets and custom dimensions change", () => {
    expect([...app.querySelectorAll(".preset-row .chip")].slice(0, 4)
      .map(chip => Number(chip.dataset.length))).toEqual([84.1, 100, 200, 300]);
    expect([...app.querySelectorAll(".preset-row .chip")].map(chip => chip.textContent.trim()))
      .toEqual(["60 × 84.1 cm", "60 × 100 cm", "60 × 200 cm", "60 × 300 cm", "60 × custom length", "A4 · 21 × 29.7 cm"]);
    q('[data-size="a4"]').click();
    expect(dimensions()).toContain("21.0 × 29.7 cm");
    expect(artwork().getAttribute("viewBox")).toBe("0 0 21 29.7");
    expect(q("#paperWidthLabel").textContent).toBe("21 cm wide");
    expect(q('[data-size="a4"]').classList.contains("selected")).toBeTrue();
    expect(q("#printPageStyle").textContent).toContain("@page { size: 21cm 29.7cm; margin: 0; }");
    expect(q("#printPageStyle").textContent).toContain(".app, .stage, #previewArea { width: 21cm !important; height: auto !important; }");
    expect(q("#printPageStyle").textContent).toContain("#paper { display: block; width: 21cm !important; height: 29.7cm !important;");

    q('[data-length="84.1"]').click();
    expect(artwork().getAttribute("viewBox")).toBe("0 0 60 84.1");
    expect(dimensions()).toContain("60.0 × 84.1 cm");
    expect(q("#paperWidthLabel").textContent).toBe("60 cm wide");
    expect(q("#printPageStyle").textContent).toContain("@page { size: 60cm 84.1cm; margin: 0; }");
    expect(q("#customLengthField").hidden).toBeTrue();
    q('[data-length="custom"]').click();
    expect(q("#customLengthField").hidden).toBeFalse();
    q("#paperLength").value = "120";
    q("#paperLength").dispatchEvent(new Event("change", { bubbles: true }));

    expect(artwork().getAttribute("viewBox")).toBe("0 0 60 120");
    expect(q(".preset-row .selected").dataset.length).toBe("custom");
    expect(q("#printPageStyle").textContent).toContain("@page { size: 60cm 120cm; margin: 0; }");
    expect(q("#printPageStyle").textContent).toContain("height: auto !important;");
    q("#paperLength").value = "500";
    q("#paperLength").dispatchEvent(new Event("change", { bubbles: true }));
    expect(artwork().getAttribute("viewBox")).toBe("0 0 60 500");
    q("#paperLength").value = "120";
    q("#paperLength").dispatchEvent(new Event("change", { bubbles: true }));
  });

  it("fits the full paper preview when changing length and keeps the panel layout fixed", () => {
    const paper = q("#paper");
    q("#paperLength").value = "300";
    q("#paperLength").dispatchEvent(new Event("change", { bubbles: true }));

    const longPaper = paper.getBoundingClientRect();
    const preview = q("#previewArea");
    expect(longPaper.width).toBeLessThan(preview.clientWidth);
    expect(longPaper.height).toBeLessThan(preview.clientHeight);
    expect(longPaper.height / longPaper.width).toBeCloseTo(5, 1);
    expect(q(".app").getBoundingClientRect().height).toBeCloseTo(
      app.defaultView.innerHeight - q(".topbar").getBoundingClientRect().height, 0
    );

    q("#paperLength").value = "120";
    q("#paperLength").dispatchEvent(new Event("change", { bubbles: true }));
  });

  it("supports zooming the preview in and out and fitting the whole sheet", () => {
    const paper = q("#paper");
    const fitWidth = paper.getBoundingClientRect().width;
    expect(q("#zoomLevel").textContent).toBe("100%");
    expect(q("#previewArea").scrollWidth).toBe(q("#previewArea").clientWidth);

    q("#zoomInButton").click();
    expect(paper.getBoundingClientRect().width).toBeGreaterThan(fitWidth);
    expect(q("#zoomLevel").textContent).toBe("125%");

    q("#zoomOutButton").click();
    expect(paper.getBoundingClientRect().width).toBeCloseTo(fitWidth, 0);

    q("#zoomOutButton").click();
    expect(q("#zoomLevel").textContent).toBe("100%");
    expect(paper.getBoundingClientRect().width).toBeCloseTo(fitWidth, 0);
    expect(q("#zoomOutButton").disabled).toBeTrue();
    expect(q("#zoomOutButton").getAttribute("aria-label")).toBe("Zoom out");
    expect(q("#exportDpi").options[1].textContent).toBe("300 DPI · recommended");
    q("#fitWidthButton").click();
    expect(q("#zoomLevel").textContent).toBe("100%");
    expect(paper.getBoundingClientRect().width).toBeCloseTo(fitWidth, 0);
  });

  it("zooms with the mouse wheel and pans the preview by dragging", () => {
    const preview = q("#previewArea");
    const paper = q("#paper");
    const paperBeforeZoom = paper.getBoundingClientRect();
    const cursor = {
      x: paperBeforeZoom.left + paperBeforeZoom.width * .3,
      y: paperBeforeZoom.top + paperBeforeZoom.height * .3
    };
    const pointBeforeZoomY = (cursor.y - paperBeforeZoom.top) / paperBeforeZoom.height;
    const initialZoom = q("#zoomLevel").textContent;
    preview.dispatchEvent(new WheelEvent("wheel", {
      deltaY: -100, bubbles: true, cancelable: true, clientX: cursor.x, clientY: cursor.y
    }));
    expect(q("#zoomLevel").textContent).not.toBe(initialZoom);
    const paperAfterZoom = paper.getBoundingClientRect();
    expect((cursor.y - paperAfterZoom.top) / paperAfterZoom.height).toBeCloseTo(pointBeforeZoomY, 2);

    q("#zoomInButton").click();
    const initialScroll = preview.scrollTop;
    paper.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 300, clientY: 300, bubbles: true }));
    preview.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: 300, clientY: 250, bubbles: true }));
    preview.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, bubbles: true }));
    expect(preview.scrollTop).toBeGreaterThan(initialScroll);
    expect(preview.classList.contains("dragging")).toBeFalse();
    q("#zoomInButton").click();
    preview.scrollTo(0, 0);
    const topLeft = paper.getBoundingClientRect();
    expect(topLeft.left).toBeGreaterThan(preview.getBoundingClientRect().left);
    expect(topLeft.top).toBeGreaterThan(preview.getBoundingClientRect().top);
    preview.scrollTo(preview.scrollWidth, preview.scrollHeight);
    const bottomRight = paper.getBoundingClientRect();
    expect(bottomRight.right).toBeLessThan(preview.getBoundingClientRect().right);
    expect(bottomRight.bottom).toBeLessThan(preview.getBoundingClientRect().bottom);
    q("#fitWidthButton").click();
  });

  it("allows zooming until one quarter of a long sheet fits across the preview", () => {
    q("#paperLength").value = "500";
    q("#paperLength").dispatchEvent(new Event("change", { bubbles: true }));
    const preview = q("#previewArea");
    for (let index = 0; index < 200; index++) q("#zoomInButton").click();

    expect(Number.parseInt(q("#zoomLevel").textContent, 10)).toBeGreaterThan(400);
    const previewStyle = app.defaultView.getComputedStyle(preview);
    const visibleWidth = preview.clientWidth -
      Number.parseFloat(previewStyle.paddingLeft) - Number.parseFloat(previewStyle.paddingRight);
    expect(q("#paper").getBoundingClientRect().width / visibleWidth).toBeCloseTo(4, 1);

    q("#fitWidthButton").click();
    q("#paperLength").value = "120";
    q("#paperLength").dispatchEvent(new Event("change", { bubbles: true }));
  });

  it("rejects out-of-range dimensions without changing the preview", () => {
    const scheduleTimeout = spyOn(app.defaultView, "setTimeout").and.callThrough();
    q("#paperLength").value = "501";
    q("#paperLength").dispatchEvent(new Event("change", { bubbles: true }));

    expect(q("#paperLength").value).toBe("120");
    expect(artwork().getAttribute("viewBox")).toBe("0 0 60 120");
    expect(q("#notice").hidden).toBeFalse();
    expect(q("#noticeMessage").textContent).toContain("Enter a value between");
    expect(q("#notice").dataset.type).toBe("error");
    expect(q("#notice").getAttribute("role")).toBe("alert");
    expect(scheduleTimeout.calls.all().some(call => call.args[1] === 5000)).toBeFalse();
    q("#dismissNotice").click();
    expect(q("#notice").hidden).toBeTrue();
  });

  it("applies motif and palette choices without adding a background fill", () => {
    const winter = artwork().innerHTML;
    q('[data-motif="birthday"]').click();
    q('[data-palette="blue"]').click();

    expect(q(".motif-option.selected").dataset.motif).toBe("birthday");
    expect(q(".swatch.selected").dataset.palette).toBe("blue");
    expect(artwork().innerHTML).not.toBe(winter);
    expect(artwork().querySelector("rect")).toBeNull();
    q('[data-motif="plain"]').click();
  });

  it("hides picture arrangement options until an image is uploaded", () => {
    expect(q("#pictureControls").hidden).toBeTrue();
    expect(q("#imageOrder").closest("#pictureControls").hidden).toBeTrue();
    expect([...app.querySelectorAll(".picture-pattern-option")]
      .every(option => option.closest("#pictureControls").hidden)).toBeTrue();
    expect(q('input[name="distribution"]')).toBeNull();
  });

  it("places global picture controls before the uploaded image list", () => {
    const section = q("#assetList").parentElement;
    const assetListIndex = [...section.children].indexOf(q("#assetList"));

    for (const selector of ["#pictureControls", "#equalizeAssetSettings"]) {
      expect([...section.children].indexOf(q(selector))).toBeLessThan(assetListIndex);
    }
  });

  it("updates the preview when the color story changes", () => {
    q('[data-motif="christmas"]').click();
    const original = artwork().innerHTML;
    q('[data-palette="rose"]').click();

    expect(artwork().innerHTML).not.toBe(original);
    q('[data-palette="pine"]').click();
  });

  it("limits background layout to uniform and scattered motifs", () => {
    q('[data-motif="christmas"]').click();
    expect(q('input[name="backgroundLayout"][value="none"]')).toBeNull();
    q('input[name="backgroundLayout"][value="regular"]').click();
    const uniform = artwork().innerHTML;
    expect(artwork().querySelectorAll("path, circle").length).toBeGreaterThan(0);
    q("#shuffleButton").click();
    expect(artwork().innerHTML).toBe(uniform);

    q('input[name="backgroundLayout"][value="random"]').click();
    const scattered = artwork().innerHTML;
    q("#shuffleButton").click();
    expect(artwork().innerHTML).not.toBe(scattered);
    q('input[name="backgroundLayout"][value="regular"]').click();
    q('[data-motif="plain"]').click();
  });

  it("shows Plain as a mood and hides decorative background controls", () => {
    q('[data-motif="plain"]').click();

    expect(q(".motif-option.selected").dataset.motif).toBe("plain");
    expect(artwork().querySelectorAll("path, circle").length).toBe(0);
    expect(artwork().querySelector("rect")).toBeNull();
    expect(q("#palette").hidden).toBeTrue();
    expect(q("#backgroundControls").hidden).toBeTrue();
    q('[data-motif="christmas"]').click();
    expect(q("#palette").hidden).toBeFalse();
    expect(q("#backgroundControls").hidden).toBeFalse();
  });

  it("changes the background pattern when background density changes", () => {
    q('[data-motif="christmas"]').click();
    q("#backgroundDensity").value = "10";
    q("#backgroundDensity").dispatchEvent(new Event("input", { bubbles: true }));
    const airy = artwork().innerHTML;
    q("#backgroundDensity").value = "90";
    q("#backgroundDensity").dispatchEvent(new Event("input", { bubbles: true }));

    expect(artwork().innerHTML).not.toBe(airy);
  });

  it("shuffles scattered backgrounds when no pictures are uploaded", () => {
    q('[data-motif="christmas"]').click();
    q('input[name="backgroundLayout"][value="random"]').click();
    q("#backgroundDensity").value = "58";
    q("#backgroundDensity").dispatchEvent(new Event("input", { bubbles: true }));
    const before = artwork().innerHTML;
    q("#shuffleButton").click();

    expect(artwork().innerHTML).not.toBe(before);
    q('input[name="backgroundLayout"][value="regular"]').click();
  });

  let uploadedImage;

  it("uploads a user image and includes it in the repeat", async () => {
    const canvas = app.createElement("canvas");
    canvas.width = canvas.height = 64;
    const context = canvas.getContext("2d");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, 64, 64);
    context.fillStyle = "#d33";
    context.beginPath();
    context.arc(32, 32, 15, 0, Math.PI * 2);
    context.fill();
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    const transfer = new DataTransfer();
    transfer.items.add(new File([blob], "test-sticker.png", { type: "image/png" }));
    const input = q("#imageUpload");
    input.files = transfer.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await waitFor(() => q(".asset") && placements().length, "uploaded sticker preview");
    uploadedImage = q(".asset img").src;

    expect(q("#assetCount").textContent).toBe("1 added");
    expect(q("#pictureControls").hidden).toBeFalse();
    expect(q('[data-pattern="honeycomb"]').getAttribute("aria-pressed")).toBe("true");
  });

  it("translates controls and status for uploaded images", () => {
    const language = q("#languageSelect");
    language.value = "cs";
    language.dispatchEvent(new Event("change", { bubbles: true }));

    expect(q(".asset-info small").textContent).toBe("Původní obrázek");
    expect(q(".asset .mini-btn").textContent).toBe("Odstranit pozadí");
    expect(q(".asset .remove-btn").getAttribute("aria-label")).toBe("Odebrat test-sticker.png");

    language.value = "en";
    language.dispatchEvent(new Event("change", { bubbles: true }));
  });

  it("shows white image areas as kraft paper when using brown stock", async () => {
    const imageSource = () => sourceForPlacement(placements()[0]);
    const alphaAt = async (source, x, y) => {
      const bitmap = await createImageBitmap(await (await fetch(source)).blob());
      const canvas = app.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      context.drawImage(bitmap, 0, 0);
      return context.getImageData(x, y, 1, 1).data[3];
    };

    expect(await alphaAt(imageSource(), 0, 0)).toBe(0);
    expect(await alphaAt(imageSource(), 32, 32)).toBe(255);

    q('[data-stock="white"]').click();
    expect(imageSource()).toBe(uploadedImage);
    expect(await alphaAt(imageSource(), 0, 0)).toBe(255);

    q('[data-stock="kraft"]').click();
  });

  it("keeps a 300 DPI preview and uses the selected resolution for export and print", async () => {
    const canvas = app.createElement("canvas");
    canvas.width = 2200;
    canvas.height = 1100;
    const context = canvas.getContext("2d");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#267bd0";
    context.fillRect(700, 300, 800, 500);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    const transfer = new DataTransfer();
    transfer.items.add(new File([blob], "large-sticker.png", { type: "image/png" }));
    q("#imageUpload").files = transfer.files;
    q("#imageUpload").dispatchEvent(new Event("change", { bubbles: true }));
    await waitFor(() => [...app.querySelectorAll(".asset-info strong")]
      .some(name => name.textContent === "large-sticker.png"), "large image upload");

    const assetRow = [...app.querySelectorAll(".asset")]
      .find(row => row.querySelector(".asset-info strong").textContent === "large-sticker.png");
    const largeAssetIndex = [...app.querySelectorAll(".asset")].indexOf(assetRow);
    const largeImageSelector = `#craftwr-app-image-${largeAssetIndex} image`;
    const sources = [...new Set([...artwork().querySelectorAll("defs image")]
      .map(image => image.getAttribute("href")))];
    let bitmap;
    for (const source of sources) {
      const candidate = await createImageBitmap(await (await fetch(source)).blob());
      if (candidate.width / candidate.height > 1.9) {
        bitmap = candidate;
        break;
      }
    }
    expect(bitmap).toBeDefined();
    expect(bitmap.width).toBeLessThanOrEqual(1800);
    expect(bitmap.height).toBeLessThanOrEqual(1800);
    expect(bitmap.width / bitmap.height).toBeCloseTo(2, 2);
    expect(bitmap.width).toBe(591);
    expect(bitmap.height).toBe(296);
    const previewImageSource = artwork().querySelector(`${largeImageSelector}`).getAttribute("href");

    let downloadUrl = "";
    spyOn(app.defaultView.HTMLAnchorElement.prototype, "click").and.callFake(function() {
      downloadUrl = this.href;
    });
    q("#exportDpi").value = "150";
    q("#exportMenu").open = true;
    q("#downloadButton").click();
    expect(q("#exportDpi").value).toBe("150");
    expect(artwork().querySelector(largeImageSelector).getAttribute("href")).toBe(previewImageSource);
    const exportedSource = await (await fetch(downloadUrl)).text();
    const exportedSvg = new app.defaultView.DOMParser().parseFromString(exportedSource, "image/svg+xml");
    const exportedImage = exportedSvg.querySelector(largeImageSelector).getAttribute("href");
    const exportedBitmap = await createImageBitmap(await (await fetch(exportedImage)).blob());
    expect(exportedBitmap.width).toBe(296);
    expect(exportedBitmap.height).toBe(148);
    app.defaultView.URL.revokeObjectURL(downloadUrl);

    let printImageSource = "";
    spyOn(app.defaultView, "print").and.callFake(() => {
      printImageSource = artwork().querySelector(largeImageSelector).getAttribute("href");
    });
    q("#exportDpi").value = "600";
    q("#exportMenu").open = true;
    q("#printButton").click();
    const printBitmap = await createImageBitmap(await (await fetch(printImageSource)).blob());
    expect(printBitmap.width).toBe(1182);
    expect(printBitmap.height).toBe(591);
    app.defaultView.dispatchEvent(new Event("afterprint"));
    expect(artwork().querySelector(largeImageSelector).getAttribute("href")).toBe(previewImageSource);

    q("#globalImageScale").value = "200";
    q("#globalImageScale").dispatchEvent(new Event("input", { bubbles: true }));
    await waitFor(() => artwork().querySelector(largeImageSelector).getAttribute("href") !== previewImageSource,
      "300 DPI preview at increased picture size");
    const enlargedPreviewSource = artwork().querySelector(largeImageSelector).getAttribute("href");
    const enlargedPreview = await createImageBitmap(await (await fetch(enlargedPreviewSource)).blob());
    expect(enlargedPreview.width).toBe(1182);
    expect(enlargedPreview.height).toBe(591);
    q("#globalImageScale").value = "100";
    q("#globalImageScale").dispatchEvent(new Event("input", { bubbles: true }));
    await waitFor(() => artwork().querySelector(largeImageSelector).getAttribute("href") === previewImageSource,
      "300 DPI preview at original picture size");
    assetRow.querySelector(".remove-btn").click();
  });

  it("shows a warning over an image preview when kraft processing fails", async () => {
    const canvas = app.createElement("canvas");
    canvas.width = canvas.height = 32;
    const context = canvas.getContext("2d");
    context.fillStyle = "#387dcc";
    context.fillRect(0, 0, 32, 32);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    const getContext = app.defaultView.HTMLCanvasElement.prototype.getContext;
    spyOn(app.defaultView.HTMLCanvasElement.prototype, "getContext").and.callFake(function(type, options) {
      if (options?.willReadFrequently) throw new Error("test processing failure");
      return getContext.call(this, type, options);
    });
    const transfer = new DataTransfer();
    transfer.items.add(new File([blob], "kraft-failure.png", { type: "image/png" }));
    q("#imageUpload").files = transfer.files;
    q("#imageUpload").dispatchEvent(new Event("change", { bubbles: true }));
    await waitFor(() => [...app.querySelectorAll(".asset-info strong")]
      .some(name => name.textContent === "kraft-failure.png"), "image with failed kraft processing");

    const assetRow = [...app.querySelectorAll(".asset")]
      .find(row => row.querySelector(".asset-info strong").textContent === "kraft-failure.png");
    const warning = assetRow.querySelector(".asset-warning");
    expect(warning.hidden).toBeFalse();
    expect(warning.getAttribute("role")).toBe("img");
    expect(warning.title).toContain("test processing failure");
    expect(assetRow.querySelector(".asset-info small").textContent).toContain("may print white");
    expect(placements().length).toBeGreaterThan(0);
    expect(q("#noticeMessage").textContent).toContain("test processing failure");
    expect(q("#notice").dataset.type).toBe("warning");
    expect(q("#notice").getAttribute("role")).toBe("alert");
    assetRow.querySelector(".remove-btn").click();
  });

  it("supports square, honeycomb, skewed, and scattered picture patterns", () => {
    expect(q('[data-pattern="honeycomb"]').getAttribute("aria-pressed")).toBe("true");
    const positions = () => placements().map(image =>
      image.getAttribute("transform").match(/rotate\(([^ ]+) ([\d.-]+) ([\d.-]+)\)/).slice(2)
    );
    const layouts = {};
    for (const layout of ["square", "honeycomb", "skewed", "random"]) {
      q(`[data-pattern="${layout}"]`).click();
      expect(q(`[data-pattern="${layout}"]`).getAttribute("aria-pressed")).toBe("true");
      layouts[layout] = positions();
    }

    expect(layouts.square.length).toBeGreaterThan(0);
    expect(layouts.honeycomb).not.toEqual(layouts.square);
    expect(layouts.skewed).not.toEqual(layouts.square);
    expect(layouts.random).not.toEqual(layouts.square);
    q('[data-pattern="square"]').click();
  });

  it("uses picture spacing for every layout", () => {
    expect(q("#pictureSpacingRow").hidden).toBeFalse();
    q('[data-pattern="random"]').click();
    q("#pictureSpacing").value = "4.5";
    q("#pictureSpacing").dispatchEvent(new Event("input", { bubbles: true }));
    expect(q("#pictureSpacingLabel").textContent).toBe("cm");
    q('[data-pattern="square"]').click();
    expect(q("#pictureSpacingRow").hidden).toBeFalse();
    expect(q("#skewAmountRow").hidden).toBeTrue();
  });

  it("shows honeycomb and skewed picture patterns accurately in their previews", () => {
    const transforms = pattern => [...q(`.pattern-preview.${pattern}`).querySelectorAll("i")]
      .map(dot => new DOMMatrixReadOnly(app.defaultView.getComputedStyle(dot).transform));
    const honeycomb = transforms("honeycomb");
    const skewed = transforms("skewed");

    expect(honeycomb.map(transform => transform.m41)).toEqual([0, 0, 0, 6.333, 6.333, 6.333, 0, 0, 0]);
    expect(honeycomb.map(transform => transform.m42)).toEqual([1, 1, 1, 0, 0, 0, -1, -1, -1]);
    expect(skewed.map(transform => transform.m41)).toEqual([0, 0, 0, 2, 2, 2, 4, 4, 4]);
  });

  it("offers a skew amount control only for the skewed pattern", () => {
    const patterns = q(".picture-patterns");
    const skewControl = q("#skewAmountRow");
    expect(patterns.nextElementSibling).toBe(skewControl);
    expect(q("#skewAmountRow").hidden).toBeTrue();
    q('[data-pattern="skewed"]').click();
    expect(q("#skewAmountRow").hidden).toBeFalse();
    q("#skewAmount").value = "35";
    q("#skewAmount").dispatchEvent(new Event("input", { bubbles: true }));
    expect(q("#skewAmountLabel").textContent).toBe("%");
    expect(q(".pattern-preview.skewed").style.getPropertyValue("--skew-middle")).toBe("3.5px");
    q('[data-pattern="square"]').click();
    expect(q("#skewAmountRow").hidden).toBeTrue();
  });

  it("controls uploaded-picture spacing independently of the background", () => {
    q("#backgroundDensity").value = "58";
    q("#backgroundDensity").dispatchEvent(new Event("input", { bubbles: true }));
    q('[data-motif="plain"]').click();
    q("#pictureSpacing").value = "0";
    q("#pictureSpacing").dispatchEvent(new Event("input", { bubbles: true }));
    const closeCount = placements().length;
    q("#pictureSpacing").value = "15";
    q("#pictureSpacing").dispatchEvent(new Event("input", { bubbles: true }));
    const spacedCount = placements().length;

    expect(closeCount).toBeGreaterThan(spacedCount);
    q("#pictureSpacing").value = "2";
    q("#pictureSpacing").dispatchEvent(new Event("input", { bubbles: true }));
    q('[data-motif="christmas"]').click();
  });

  it("commits exact slider values only after number input is complete", () => {
    const ranges = [...app.querySelectorAll('input[type="range"]')];
    expect(ranges.length).toBeGreaterThan(0);
    expect(ranges.every(range => range.parentElement.classList.contains("range-number-control"))).toBeTrue();
    expect(ranges.every(range => range.parentElement.querySelector('input[type="number"]'))).toBeTrue();

    const range = q("#globalImageScale");
    range.value = "20";
    range.dispatchEvent(new Event("input", { bubbles: true }));
    const number = range.parentElement.querySelector('input[type="number"]');
    for (const value of ["1", "10", "100"]) {
      number.value = value;
      number.dispatchEvent(new Event("input", { bubbles: true }));
      expect(number.value).toBe(value);
      expect(range.value).toBe("20");
    }
    number.dispatchEvent(new Event("change", { bubbles: true }));
    expect(range.value).toBe("100");
    expect(q("#globalImageScaleLabel").textContent).toBe("%");

    number.value = "";
    number.dispatchEvent(new Event("change", { bubbles: true }));
    expect(number.value).toBe("100");

    number.value = "999";
    number.dispatchEvent(new Event("change", { bubbles: true }));
    expect(number.value).toBe("200");
    expect(range.value).toBe("200");
    number.value = "100";
    number.dispatchEvent(new Event("change", { bubbles: true }));
  });

  it("applies global image scale to size and pattern density", () => {
    const count = () => placements().length;
    const firstWidth = () => Number(placements()[0].getAttribute("width"));
    const standardCount = count();
    const standardWidth = firstWidth();
    const exactScale = q("#globalImageScale").parentElement.querySelector('input[type="number"]');
    exactScale.value = "50";
    exactScale.dispatchEvent(new Event("change", { bubbles: true }));

    expect(q("#globalImageScale").value).toBe("50");
    expect(q("#globalImageScaleLabel").textContent).toBe("%");
    expect(firstWidth()).toBeCloseTo(standardWidth * .5, 1);
    expect(count()).toBeGreaterThan(standardCount);

    exactScale.value = "100";
    exactScale.dispatchEvent(new Event("change", { bubbles: true }));
  });

  it("keeps uploaded-picture arrangements when Plain removes the background", () => {
    q('[data-motif="plain"]').click();

    expect(placements().length).toBeGreaterThan(0);
    expect(artwork().querySelectorAll("path, circle").length).toBe(0);
    expect(q("#backgroundControls").hidden).toBeTrue();

    q('[data-motif="christmas"]').click();
  });

  it("uses the random picture pattern and shuffles its placements", () => {
    q('[data-pattern="random"]').click();
    const randomImages = placements();
    expect(randomImages.length).toBeGreaterThan(0);
    expect(randomImages.every(image => /^rotate\(0\.0 /.test(image.getAttribute("transform")))).toBeTrue();
    const firstPosition = [randomImages[0].getAttribute("x"), randomImages[0].getAttribute("y")].join(",");
    q("#shuffleButton").click();
    const shuffled = placements()[0];
    expect([shuffled.getAttribute("x"), shuffled.getAttribute("y")].join(",")).not.toBe(firstPosition);
    q('[data-pattern="square"]').click();
  });

  it("provides per-image share, scale, rotation, and only-once settings", () => {
    const setting = name => q(`.asset [data-setting="${name}"]`);
    expect(setting("ratio").type).toBe("range");
    expect(setting("scaleMin").type).toBe("range");
    expect(setting("scaleMax").type).toBe("range");
    expect(setting("scaleMin").parentElement.querySelector('input[type="number"]').value).toBe("100");
    expect(setting("ratio").value).toBe("100");
    expect(setting("scaleMin").value).toBe("100");
    expect(setting("scaleMax").value).toBe("100");
    expect(setting("allowRotation").checked).toBeFalse();
    expect(setting("onlyOnce").checked).toBeFalse();
    expect(setting("ratio").closest(".asset-setting-row").hidden).toBeTrue();
    expect(setting("onlyOnce").closest(".asset-setting-row").hidden).toBeTrue();
    expect(setting("scaleMin").closest(".asset-setting-row").hidden).toBeTrue();
    expect(app.defaultView.getComputedStyle(setting("ratio").closest(".asset-setting-row")).display).toBe("none");
    expect(app.defaultView.getComputedStyle(setting("scaleMin").closest(".asset-setting-row")).display).toBe("none");

    q("#customShare").click();
    expect(setting("ratio").closest(".asset-setting-row").hidden).toBeFalse();
    expect(setting("onlyOnce").closest(".asset-setting-row").hidden).toBeFalse();
    setting("ratio").value = "8";
    setting("ratio").dispatchEvent(new Event("input", { bubbles: true }));
    q("#customScale").click();
    expect(setting("scaleMin").closest(".asset-setting-row").hidden).toBeFalse();
    const scaleMinNumber = setting("scaleMin").parentElement.querySelector('input[type="number"]');
    const scaleMaxNumber = setting("scaleMax").parentElement.querySelector('input[type="number"]');
    scaleMinNumber.value = "50";
    scaleMinNumber.dispatchEvent(new Event("change", { bubbles: true }));
    scaleMaxNumber.value = "150";
    scaleMaxNumber.dispatchEvent(new Event("change", { bubbles: true }));
    const renderedWidths = placements()
      .map(image => Number(image.getAttribute("width")));
    expect(new Set(renderedWidths).size).toBeGreaterThan(1);
    setting("allowRotation").click();
    setting("onlyOnce").click();

    expect(setting("ratio").value).toBe("0");
    expect(q(".asset [data-value-for$='-ratio']").textContent).toBe("%");
    expect(setting("scaleMin").value).toBe("50");
    expect(scaleMinNumber.value).toBe("50");
    expect(scaleMaxNumber.value).toBe("150");
    expect(q(".asset [data-value-for$='-scaleMin']").textContent).toBe("");
    expect(setting("allowRotation").checked).toBeTrue();
    expect(setting("onlyOnce").checked).toBeTrue();
    expect(setting("ratio").disabled).toBeTrue();
    expect(setting("ratio").parentElement.querySelector('input[type="number"]').disabled).toBeTrue();
    expect(Number(setting("ratio").value)).toBe(0);
    expect(setting("ratio").closest(".asset-setting").hidden).toBeFalse();
    expect(setting("scaleMin").closest(".asset-scale-controls").hidden).toBeFalse();
    expect(setting("ratio").closest(".asset-setting-row"))
      .toBe(setting("onlyOnce").closest(".asset-setting-row"));
    expect(setting("scaleMin").closest(".asset-setting-row"))
      .toBe(setting("scaleMax").closest(".asset-setting-row"));
    expect(setting("scaleMin").closest(".asset-setting-row").textContent).toContain("Scale");
    expect(setting("scaleMax").closest(".asset-setting-row").textContent).not.toContain("%");
    expect(app.defaultView.getComputedStyle(setting("scaleMin").closest(".asset-setting-row")).fontSize)
      .toBe(app.defaultView.getComputedStyle(setting("ratio").closest(".asset-setting-row")).fontSize);
    setting("onlyOnce").click();
  });

  it("keeps all displayed image shares totaling 100 percent", async () => {
    const canvas = app.createElement("canvas");
    canvas.width = canvas.height = 64;
    const context = canvas.getContext("2d");
    context.fillStyle = "#2684d8";
    context.fillRect(0, 0, 64, 64);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    const transfer = new DataTransfer();
    transfer.items.add(new File([blob], "second-sticker.png", { type: blob.type }));
    q("#imageUpload").files = transfer.files;
    q("#imageUpload").dispatchEvent(new Event("change", { bubbles: true }));
    await waitFor(() => app.querySelectorAll(".asset").length === 2, "second image upload");
    const shares = () => [...app.querySelectorAll('.asset [data-setting="ratio"]')];

    expect(shares().map(input => Number(input.value))).toEqual([50, 50]);
    q("#customShare").checked = true;
    q("#customShare").dispatchEvent(new Event("change", { bubbles: true }));
    q("#customScale").checked = true;
    q("#customScale").dispatchEvent(new Event("change", { bubbles: true }));
    expect(shares().every(input => !input.closest(".asset-setting").hidden)).toBeTrue();
    expect([...app.querySelectorAll('.asset [data-setting="scaleMin"]')]
      .every(input => !input.closest(".asset-scale-controls").hidden)).toBeTrue();
    shares()[0].value = "80";
    shares()[0].dispatchEvent(new Event("input", { bubbles: true }));
    expect(shares().map(input => Number(input.value))).toEqual([80, 20]);
    expect(shares().reduce((total, input) => total + Number(input.value), 0)).toBe(100);
    app.querySelector('.asset [data-setting="onlyOnce"]').click();
    expect(shares()[0].disabled).toBeTrue();
    expect(shares().map(input => Number(input.value))).toEqual([0, 100]);
    expect(shares().reduce((total, input) => total + Number(input.value), 0)).toBe(100);
    app.querySelector('.asset [data-setting="onlyOnce"]').click();
    expect(shares().every(input => !input.disabled)).toBeTrue();
    expect(shares().reduce((total, input) => total + Number(input.value), 0)).toBe(100);

    q("#imageOrder").value = "random";
    q("#imageOrder").dispatchEvent(new Event("change", { bubbles: true }));
    q("#imageOrder").value = "same";
    q("#imageOrder").dispatchEvent(new Event("change", { bubbles: true }));

    app.querySelectorAll(".asset .remove-btn")[1].click();
    expect(shares().map(input => Number(input.value))).toEqual([100]);
  });

  it("equalizes image shares and scales", () => {
    q("#equalizeAssetSettings").click();

    expect([...app.querySelectorAll('.asset [data-setting="ratio"]')].map(input => Number(input.value))).toEqual([100]);
    expect(q("#customShare").checked).toBeFalse();
    expect(q("#customScale").checked).toBeFalse();
    expect([...app.querySelectorAll('.asset [data-setting="scaleMin"], .asset [data-setting="scaleMax"]')]
      .every(input => Number(input.value) === 100)).toBeTrue();
  });

  it("offers image order and pattern options", () => {
    expect([...q("#imageOrder").options].map(option => option.value)).toEqual(["same", "random"]);
    expect([...app.querySelectorAll(".picture-pattern-option")].map(option => option.dataset.pattern))
      .toEqual(["square", "honeycomb", "skewed", "random"]);

    q("#imageOrder").value = "random";
    q("#imageOrder").dispatchEvent(new Event("change", { bubbles: true }));
    expect(q('input[name="distribution"]')).toBeNull();
  });

  it("removes a solid image background and can restore the original", async () => {
    const scheduleTimeout = spyOn(app.defaultView, "setTimeout").and.callThrough();
    q(".asset .mini-btn").click();
    await waitFor(() => q(".asset-info small").textContent === "Background removed", "background removal");
    expect(q("#notice").dataset.type).toBe("info");
    const autoDismiss = scheduleTimeout.calls.all().find(call => call.args[1] === 5000);
    expect(autoDismiss).toBeDefined();
    app.defaultView.clearTimeout(autoDismiss.returnValue);
    autoDismiss.args[0]();
    expect(q("#notice").hidden).toBeTrue();
    const processedUrl = q(".asset img").src;
    expect(processedUrl).toMatch(/^data:image\/png/);
    const processed = await createImageBitmap(await (await fetch(processedUrl)).blob());
    const canvas = app.createElement("canvas");
    canvas.width = processed.width;
    canvas.height = processed.height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(processed, 0, 0);
    expect(context.getImageData(0, 0, 1, 1).data[3]).toBe(0);
    expect(context.getImageData(32, 32, 1, 1).data[3]).toBe(255);
    q(".asset .mini-btn").click();

    expect(q(".asset-info small").textContent).toBe("Original image");
    expect(q(".asset img").src).toBe(uploadedImage);
  });

  it("removes uploaded images from both the list and artwork", () => {
    q(".asset .remove-btn").click();

    expect(q(".asset")).toBeNull();
    expect(placements().length).toBe(0);
    expect(artwork().querySelector("defs image")).toBeNull();
    expect(q("#pictureControls").hidden).toBeTrue();
  });

  it("previews split detections and separates closely spaced images by adjusting grouping distance", async () => {
    const canvas = app.createElement("canvas");
    canvas.width = 560;
    canvas.height = 180;
    const context = canvas.getContext("2d");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#25342d";
    for (const [x, y] of [[20, 20], [65, 20], [110, 20], [155, 20], [20, 90], [65, 90], [110, 90]]) {
      context.fillRect(x, y, 30, 30);
    }
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    const transfer = new DataTransfer();
    transfer.items.add(new File([blob], "close-stickers.png", { type: "image/png" }));
    q("#imageUpload").files = transfer.files;
    q("#imageUpload").dispatchEvent(new Event("change", { bubbles: true }));
    await waitFor(() => q(".asset-info strong")?.textContent === "close-stickers.png", "close sticker upload");

    q(".asset .mini-btn[title='Detect and separate foreground images']").click();
    await waitFor(() => q(".split-result-count")?.textContent.includes("detected"), "initial split preview");
    const initialCount = Number(q(".split-result-count").textContent.match(/\d+/)?.[0]);
    expect(initialCount).toBeLessThan(7);
    expect(q(".split-preview-stage").querySelectorAll(".split-region")).toHaveSize(initialCount);
    expect(q(".split-editor-control input[type='range'][aria-label$='sensitivity']")).not.toBeNull();

    const spacing = q('.split-editor-control input[type="range"][aria-label="close-stickers.png grouping distance"]');
    spacing.value = "0.5";
    spacing.dispatchEvent(new Event("input", { bubbles: true }));
    await waitFor(() => q(".split-result-count")?.textContent === "7 parts detected", "seven split preview regions");
    expect(q(".split-preview-stage").querySelectorAll(".split-region")).toHaveSize(7);
    expect(q(".split-commit-btn").disabled).toBeFalse();

    q(".split-commit-btn").click();
    await waitFor(() => q("#assetCount").textContent === "7 added", "seven split images");
    expect(app.querySelectorAll(".asset")).toHaveSize(7);
    while (q(".asset .remove-btn")) q(".asset .remove-btn").click();
  });

  it("splits a three-scene illustration into three clusters without splitting clusters further", async () => {
    const canvas = app.createElement("canvas");
    canvas.width = 320;
    canvas.height = 240;
    const context = canvas.getContext("2d");
    context.fillStyle = "rgb(240, 240, 240)";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#d33";
    context.fillRect(20, 20, 30, 35);
    context.fillRect(65, 20, 30, 35);
    context.fillStyle = "#36c";
    context.fillRect(210, 20, 35, 40);
    context.fillRect(260, 20, 35, 40);
    context.fillStyle = "#687";
    context.fillRect(150, 150, 30, 40);
    context.fillStyle = "#333";
    context.fillRect(280, 225, 20, 1);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    const transfer = new DataTransfer();
    transfer.items.add(new File([blob], "stickers.png", { type: "image/png" }));
    q("#imageUpload").files = transfer.files;
    q("#imageUpload").dispatchEvent(new Event("change", { bubbles: true }));
    await waitFor(() => q(".asset") && q("#assetCount").textContent === "1 added", "sprite sheet upload");
    [...q(".asset").querySelectorAll(".mini-btn")].find(button => button.textContent === "Split apart").click();
    await waitFor(() => q(".split-result-count")?.textContent === "3 parts detected", "three-scene split preview");
    expect(q(".split-preview-stage").querySelectorAll(".split-region")).toHaveSize(3);
    q(".split-commit-btn").click();
    await waitFor(() => q("#assetCount").textContent === "3 added", "three illustration clusters");

    expect(q(".asset")).not.toBeNull();
    expect(app.querySelectorAll(".asset").length).toBe(3);
    expect(placements().length).toBeGreaterThan(0);
    expect(app.querySelectorAll(".asset-info strong")[0].textContent).toBe("stickers (part 1)");
    expect(app.querySelectorAll(".asset-info strong")[1].textContent).toBe("stickers (part 2)");
    expect(app.querySelectorAll(".asset-info strong")[2].textContent).toBe("stickers (part 3)");
    expect(app.querySelectorAll(".asset .mini-btn").length).toBe(3);
    const firstPart = await createImageBitmap(await (await fetch(q(".asset img").src)).blob());
    expect(firstPart.width).toBe(81);
    expect(firstPart.height).toBe(41);
    const crop = app.createElement("canvas");
    crop.width = firstPart.width;
    crop.height = firstPart.height;
    const cropContext = crop.getContext("2d", { willReadFrequently: true });
    cropContext.drawImage(firstPart, 0, 0);
    expect(cropContext.getImageData(0, 0, 1, 1).data[3]).toBe(0);
    expect(cropContext.getImageData(3, 3, 1, 1).data[3]).toBe(255);
    while (q(".asset .remove-btn")) q(".asset .remove-btn").click();
    expect(app.querySelectorAll(".asset").length).toBe(0);
  });

  it("downloads SVG with exact dimensions and no solid background", async () => {
    let downloadUrl = "";
    let downloadName = "";
    spyOn(app.defaultView.HTMLAnchorElement.prototype, "click").and.callFake(function() {
      downloadUrl = this.href;
      downloadName = this.download;
    });

    q("#exportMenu").open = true;
    q("#downloadButton").click();
    expect(q("#exportMenu").open).toBeFalse();
    expect(downloadUrl).toMatch(/^blob:/);
    const source = await (await fetch(downloadUrl)).text();
    expect(source).toContain('width="60cm"');
    expect(source).toContain('height="120cm"');
    expect(source).toContain('viewBox="0 0 60 120"');
    expect(source).not.toContain("<rect");
    expect(downloadName).toBe("craftwr-app-60x120cm.svg");
    app.defaultView.URL.revokeObjectURL(downloadUrl);
  });

  it("shares the SVG file using the browser's system share API", async () => {
    const navigator = app.defaultView.navigator;
    const originalDescriptors = Object.fromEntries(["canShare", "share"].map(name => [
      name, Object.getOwnPropertyDescriptor(navigator, name)
    ]));
    let sharedData;
    let menuOpenAtShare;

    try {
      Object.defineProperty(navigator, "canShare", {
        configurable: true,
        value: ({ files }) => files.length === 1 && files[0].type === "image/svg+xml"
      });
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: async data => {
          sharedData = data;
          menuOpenAtShare = q("#exportMenu").open;
        }
      });

      expect(q("#shareSvgButton").querySelector("svg").getAttribute("aria-hidden")).toBe("true");
      q("#exportMenu").open = true;
      q("#shareSvgButton").click();
      await waitFor(() => sharedData !== undefined, "system share request");
      expect(menuOpenAtShare).toBeTrue();
      await waitFor(() => !q("#exportMenu").open, "share menu close");
      expect(sharedData.files[0].name).toBe("craftwr-app-60x120cm.svg");
      expect(sharedData.files[0].type).toBe("image/svg+xml");
      expect(await sharedData.files[0].text()).toContain('viewBox="0 0 60 120"');
      expect(sharedData.title).toBe("CraftWr.app wrapping paper");
    } finally {
      for (const name of ["canShare", "share"]) {
        const descriptor = originalDescriptors[name];
        if (descriptor) Object.defineProperty(navigator, name, descriptor);
        else delete navigator[name];
      }
    }
  });

  it("tries file sharing when navigator.canShare is unavailable", async () => {
    const navigator = app.defaultView.navigator;
    const originalDescriptors = Object.fromEntries(["canShare", "share"].map(name => [
      name, Object.getOwnPropertyDescriptor(navigator, name)
    ]));
    let sharedData;

    try {
      Object.defineProperty(navigator, "canShare", { configurable: true, value: undefined });
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: async data => { sharedData = data; }
      });

      q("#exportMenu").open = true;
      q("#shareSvgButton").click();
      await waitFor(() => sharedData !== undefined, "file share without canShare");
      expect(sharedData.files[0].type).toBe("image/svg+xml");
    } finally {
      for (const name of ["canShare", "share"]) {
        const descriptor = originalDescriptors[name];
        if (descriptor) Object.defineProperty(navigator, name, descriptor);
        else delete navigator[name];
      }
    }
  });

  it("explains when Android sharing is cancelled or has no compatible targets", async () => {
    const navigator = app.defaultView.navigator;
    const originalDescriptors = Object.fromEntries(["canShare", "share"].map(name => [
      name, Object.getOwnPropertyDescriptor(navigator, name)
    ]));

    try {
      Object.defineProperty(navigator, "canShare", {
        configurable: true,
        value: () => true
      });
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: async () => {
          throw new app.defaultView.DOMException("No share targets available.", "AbortError");
        }
      });

      q("#exportMenu").open = true;
      q("#shareSvgButton").click();
      await waitFor(
        () => q("#noticeMessage").textContent ===
          "Sharing was cancelled or no compatible app was available.",
        "share cancellation notice"
      );
      expect(q("#notice").dataset.type).toBe("warning");
    } finally {
      for (const name of ["canShare", "share"]) {
        const descriptor = originalDescriptors[name];
        if (descriptor) Object.defineProperty(navigator, name, descriptor);
        else delete navigator[name];
      }
    }
  });

  it("downloads the SVG when system sharing is unavailable", async () => {
    const navigator = app.defaultView.navigator;
    const originalDescriptors = Object.fromEntries(["canShare", "share"].map(name => [
      name, Object.getOwnPropertyDescriptor(navigator, name)
    ]));
    let downloadName = "";
    spyOn(app.defaultView.HTMLAnchorElement.prototype, "click").and.callFake(function() {
      downloadName = this.download;
    });

    try {
      Object.defineProperty(navigator, "canShare", {
        configurable: true,
        value: () => false
      });
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: async () => { throw new Error("System sharing should not be called."); }
      });

      q("#exportMenu").open = true;
      q("#shareSvgButton").click();
      await waitFor(() => downloadName.endsWith(".svg"), "SVG download fallback");
      expect(downloadName).toBe("craftwr-app-60x120cm.svg");
      expect(q("#noticeMessage").textContent)
        .toBe("System sharing is not available for SVG files here. The file was downloaded instead.");
    } finally {
      for (const name of ["canShare", "share"]) {
        const descriptor = originalDescriptors[name];
        if (descriptor) Object.defineProperty(navigator, name, descriptor);
        else delete navigator[name];
      }
    }
  });

  it("saves, updates, copies, loads, and deletes designs with uploaded images", async () => {
    const storage = app.defaultView.CraftWrDesignStorage;
    const prefix = `browser-test-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const names = [`${prefix} design`, `${prefix} updated`, `${prefix} copy`];
    const originalConfirm = app.defaultView.confirm;
    const canvas = app.createElement("canvas");
    canvas.width = 4;
    canvas.height = 4;
    const context = canvas.getContext("2d");
    context.fillStyle = "#b83f43";
    context.fillRect(0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    const transfer = new DataTransfer();
    transfer.items.add(new File([blob], `${prefix}.png`, { type: "image/png" }));

    try {
      q("#imageUpload").files = transfer.files;
      q("#imageUpload").dispatchEvent(new Event("change", { bubbles: true }));
      await waitFor(() => q(".asset-info strong")?.textContent === `${prefix}.png`, "uploaded design image");
      q('[data-motif="christmas"]').click();
      q('[data-length="200"]').click();
      q('[data-stock="white"]').click();
      q("#openDesignManagerButton").click();
      await waitFor(() => q("#designManagerDialog").open, "design manager");

      q("#designName").value = names[0];
      q("#saveDesignForm").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await waitFor(() => q("#designDialogStatus").textContent.includes("saved in this browser"), "design save");
      const firstSaved = (await storage.list()).find(design => design.name === names[0]);
      expect(firstSaved).toBeDefined();

      q("#designName").value = names[1];
      q("#saveDesignForm").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await waitFor(() => q("#designDialogStatus").textContent.includes("updated"), "design update");
      const updated = (await storage.list()).find(design => design.name === names[1]);
      expect(updated.id).toBe(firstSaved.id);

      q("#designName").value = names[2];
      q("#saveNewDesignButton").click();
      await waitFor(() => [...q("#savedDesignList").querySelectorAll(".saved-design-info strong")]
        .some(item => item.textContent === names[2]), "new design copy");
      const copy = (await storage.list()).find(design => design.name === names[2]);
      expect(copy.id).not.toBe(firstSaved.id);

      q('[data-motif="hearts"]').click();
      q('[data-length="100"]').click();
      q('[data-stock="kraft"]').click();
      app.defaultView.confirm = () => true;
      const updatedRow = [...q("#savedDesignList").querySelectorAll(".saved-design")]
        .find(item => item.querySelector("strong").textContent === names[1]);
      updatedRow.querySelector('[data-design-action="load"]').click();
      await waitFor(() => !q("#designManagerDialog").open, "loaded design");
      expect(q(".motif-option.selected").dataset.motif).toBe("christmas");
      expect(dimensions()).toContain("60.0 × 200.0 cm");
      expect(app.querySelector(".asset-info strong").textContent).toBe(`${prefix}.png`);
      expect(app.querySelector(".asset img").src).toMatch(/^data:image\/png/);

      q("#openDesignManagerButton").click();
      await waitFor(() => q("#designManagerDialog").open, "design manager after loading");
      const copyRow = [...q("#savedDesignList").querySelectorAll(".saved-design")]
        .find(item => item.querySelector("strong").textContent === names[2]);
      copyRow.querySelector('[data-design-action="delete"]').click();
      await waitFor(() => ![...q("#savedDesignList").querySelectorAll(".saved-design-info strong")]
        .some(item => item.textContent === names[2]), "deleted design copy");
      const updatedRowAgain = [...q("#savedDesignList").querySelectorAll(".saved-design")]
        .find(item => item.querySelector("strong").textContent === names[1]);
      updatedRowAgain.querySelector('[data-design-action="delete"]').click();
      await waitFor(() => ![...q("#savedDesignList").querySelectorAll(".saved-design-info strong")]
        .some(item => item.textContent === names[1]), "deleted saved design");
      expect((await storage.list()).some(design => names.includes(design.name))).toBeFalse();
    } finally {
      app.defaultView.confirm = originalConfirm;
      const testDesigns = (await storage.list()).filter(design => names.includes(design.name));
      for (const design of testDesigns) await storage.remove(design.id);
    }
  });
});
