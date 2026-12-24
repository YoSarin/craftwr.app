(() => {
      const $ = (selector, root = document) => root.querySelector(selector);
      const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
      const { formatDateTime, formatNumber, plural, t } = window.CraftWrI18n;
      const designStorage = window.CraftWrDesignStorage;
      const rasterResolutions = [150, 300, 600];
      const previewResolution = 300;
      const state = {
        motif: "plain", palette: "pine", backgroundLayout: "regular", backgroundDensity: 58,
        picturePattern: "honeycomb", imageOrder: "random", pictureSpacing: 2, globalImageScale: 100, skewAmount: 20,
        customShare: false, customScale: false,
        width: 60, length: 100, paperStock: "kraft", assets: [], seed: 7543, previewZoom: 1
      };
      const paperStockColors = { kraft: "#d8b98f", white: "#fffefa" };
      let noticeTimeout = null;
      let activeDesignId = null;
      let activeDesignName = "";
      const palettes = {
        pine: ["#3b684f", "#bb5c53", "#e7d8b8", "#f7f4e9"],
        blue: ["#5784a0", "#e6b75f", "#c5d6dc", "#f2f5f2"],
        rose: ["#d78383", "#806181", "#e8c3bd", "#faf1eb"],
        sage: ["#8b9b76", "#ca805f", "#d9d4b8", "#f7f2e7"]
      };
      function escapeXml(value) {
        return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[char]);
      }
      function showNotice(message, type = "info") {
        const notice = $("#notice");
        const persistent = type !== "info";
        window.clearTimeout(noticeTimeout);
        noticeTimeout = null;
        $("#noticeMessage").textContent = message;
        notice.dataset.type = type;
        notice.setAttribute("role", persistent ? "alert" : "status");
        notice.setAttribute("aria-live", persistent ? "assertive" : "polite");
        notice.hidden = false;
        notice.classList.add("show");
        if (!persistent) noticeTimeout = window.setTimeout(dismissNotice, 5000);
      }
      function dismissNotice() {
        const notice = $("#notice");
        window.clearTimeout(noticeTimeout);
        noticeTimeout = null;
        notice.classList.remove("show");
        notice.hidden = true;
      }
      function getPreviewSizing() {
        const preview = $(".preview-area");
        if (!preview) return null;
        const previewStyle = getComputedStyle(preview);
        const previewBounds = preview.getBoundingClientRect();
        const availableWidth = previewBounds.width -
          parseFloat(previewStyle.borderLeftWidth) - parseFloat(previewStyle.borderRightWidth) -
          parseFloat(previewStyle.paddingLeft) - parseFloat(previewStyle.paddingRight);
        const availableHeight = previewBounds.height -
          parseFloat(previewStyle.borderTopWidth) - parseFloat(previewStyle.borderBottomWidth) -
          parseFloat(previewStyle.paddingTop) - parseFloat(previewStyle.paddingBottom);
        const fitWidth = Math.min(availableWidth * .9, availableHeight * state.width / state.length);
        const visibleWidth = preview.clientWidth -
          parseFloat(previewStyle.paddingLeft) - parseFloat(previewStyle.paddingRight);
        return { availableWidth, fitWidth, maxZoom: visibleWidth * 4 / fitWidth };
      }
      function fitPaperPreview() {
        const paper = $("#paper");
        const sizing = getPreviewSizing();
        if (!paper || !sizing) return;
        state.previewZoom = Math.min(state.previewZoom, sizing.maxZoom);
        const paperWidth = sizing.fitWidth * state.previewZoom;
        paper.style.width = `${Math.max(0, paperWidth)}px`;
        $("#zoomLevel").textContent = `${Math.round(state.previewZoom * 100)}%`;
        $("#zoomOutButton").disabled = state.previewZoom <= 1;
      }
      function enhanceRangeInput(range) {
        if (range.parentElement?.classList.contains("range-number-control")) return;
        const control = document.createElement("span");
        control.className = "range-number-control";
        const number = document.createElement("input");
        number.type = "number";
        number.min = range.min;
        number.max = range.max;
        number.step = range.step;
        number.value = range.value;
        number.disabled = range.disabled;
        number.setAttribute("aria-label", t("exactValue", {
          label: range.getAttribute("aria-label") || range.id || t("slider")
        }));
        number.addEventListener("change", () => {
          if (number.value === "") {
            number.value = range.value;
            return;
          }
          const entered = Number(number.value);
          if (!Number.isFinite(entered)) {
            number.value = range.value;
            return;
          }
          const min = range.min === "" ? 0 : Number(range.min);
          const max = range.max === "" ? 100 : Number(range.max);
          const step = range.step === "any" ? 0 : Number(range.step) || 1;
          const bounded = Math.max(min, Math.min(max, entered));
          const stepped = step ? min + Math.round((bounded - min) / step) * step : bounded;
          range.value = Number(stepped.toFixed(6));
          number.value = range.value;
          range.dispatchEvent(new Event("input", { bubbles: true }));
        });
        range.addEventListener("input", () => { number.value = range.value; });
        range.parentNode.insertBefore(control, range);
        control.append(range, number);
      }
      function physicalAssetSize(asset) {
        const customScale = state.customScale
          ? Math.max(Number(asset.scaleMin ?? 85), Number(asset.scaleMax ?? 115)) / 100
          : 1;
        return 5 * state.globalImageScale / 100 * customScale;
      }
      function rasterVariantKey(asset) {
        const maxPixels = Math.ceil(physicalAssetSize(asset) * 600 / 2.54);
        return `${asset.rasterRevision || 0}:${maxPixels}`;
      }
      function hasCurrentRasterVariants(asset) {
        return asset.rasterVariants?.key === rasterVariantKey(asset);
      }
      function getRasterVariant(asset, dpi) {
        if (hasCurrentRasterVariants(asset)) return asset.rasterVariants[dpi];
        if (asset.rasterVariants?.revision === (asset.rasterRevision || 0)) {
          return asset.rasterVariants[dpi];
        }
        return null;
      }
      function ensureRasterVariants(asset) {
        const key = rasterVariantKey(asset);
        if (asset.rasterVariants?.key === key) return Promise.resolve();
        if (asset.rasterFailureKey === key) return Promise.resolve();
        if (asset.rasterPreparation?.key === key) return asset.rasterPreparation.promise;
        const revision = asset.rasterRevision || 0;
        const promise = window.PaperfolkImageProcessing.createRasterVariants(
          asset.data,
          physicalAssetSize(asset),
          rasterResolutions
        ).then(variants => {
          if (!state.assets.includes(asset) || revision !== (asset.rasterRevision || 0) ||
              key !== rasterVariantKey(asset)) return;
          asset.rasterVariants = { ...variants, key, revision };
          asset.kraftData = variants[previewResolution].kraftData;
          if (!asset.processed) asset.originalKraftData = asset.kraftData;
          render();
        }).catch(error => {
          if (state.assets.includes(asset) && revision === (asset.rasterRevision || 0) &&
              key === rasterVariantKey(asset)) {
            asset.rasterFailureKey = key;
          }
          throw error;
        }).finally(() => {
          if (asset.rasterPreparation?.key === key) delete asset.rasterPreparation;
        });
        asset.rasterPreparation = { key, promise };
        return promise;
      }
      function scheduleRasterVariants() {
        state.assets.forEach(asset => {
          ensureRasterVariants(asset).catch(error => {
            showNotice(t("imageResolutionFailed", {
              name: asset.name,
              error: error.message || String(error)
            }), "error");
          });
        });
      }
      function render() {
        const width = state.width;
        const height = state.length;
        $("#printPageStyle").textContent =
          `@page { size: ${width}cm ${height}cm; margin: 0; }\n` +
          `@media print { .app, .stage, #previewArea { width: ${width}cm !important; height: auto !important; } ` +
          `#paper { display: block; width: ${width}cm !important; height: ${height}cm !important; ` +
          `max-width: none; max-height: none; margin: 0; break-inside: avoid; page-break-inside: avoid; } }`;
        const colors = palettes[state.palette];
        const svg = $("#artwork");
        svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
        svg.setAttribute("width", `${width}cm`);
        svg.setAttribute("height", `${height}cm`);
        svg.innerHTML = `${window.PaperfolkPattern.generateBackground({
          width, height, motif: state.motif, colors,
          layout: state.motif === "plain" ? "none" : state.backgroundLayout,
          density: state.backgroundDensity, seed: state.seed
        })}${window.PaperfolkPattern.placeAssets({
          width, height,
          assets: state.assets.map(asset => ({
            ...asset,
            customScale: state.customScale,
            data: (getRasterVariant(asset, previewResolution) ||
              { data: asset.data, kraftData: asset.kraftData })[
              state.paperStock === "kraft" ? "kraftData" : "data"
            ]
          })),
          picturePattern: state.picturePattern, imageOrder: state.imageOrder,
          pictureSpacing: state.pictureSpacing, globalImageScale: state.globalImageScale,
          skewAmount: state.skewAmount, seed: state.seed
        })}`;
        $("#palette").hidden = state.motif === "plain";
        $("#backgroundControls").hidden = state.motif === "plain";
        $$(".paper-stock-option").forEach(option => {
          const selected = option.dataset.stock === state.paperStock;
          option.classList.toggle("selected", selected);
          option.setAttribute("aria-pressed", String(selected));
        });
        $$(".picture-pattern-option").forEach(option => {
          const selected = option.dataset.pattern === state.picturePattern;
          option.classList.toggle("selected", selected);
          option.setAttribute("aria-pressed", String(selected));
        });
        $("#paperWidthLabel").textContent = t("paperWidth", { width: state.width });
        const skewPreview = $(".pattern-preview.skewed");
        skewPreview.style.setProperty("--skew-middle", `${state.skewAmount / 10}px`);
        skewPreview.style.setProperty("--skew-last", `${state.skewAmount / 5}px`);
        const paper = $("#paper");
        paper.style.aspectRatio = `${width} / ${height}`;
        paper.style.backgroundColor = paperStockColors[state.paperStock];
        fitPaperPreview();
        $("#dimensions").textContent = t("dimensions", {
          width: formatNumber(width),
          height: formatNumber(height)
        });
        $("#assetCount").textContent = state.assets.length
          ? plural("assetsAdded", state.assets.length)
          : t("assetsOptional");
        $("#equalizeAssetSettings").hidden = !state.assets.length;
        $("#pictureControls").hidden = !state.assets.length;
        $("#skewAmountRow").hidden = state.picturePattern !== "skewed";
        scheduleRasterVariants();
      }
      function getDesignSnapshot() {
        const assetFields = [
          "name", "original", "data", "kraftData", "originalKraftData", "kraftProcessingError",
          "width", "height", "processed", "ratio", "scaleMin", "scaleMax", "allowRotation",
          "onlyOnce", "shareBeforeOnlyOnce", "splitPart", "splitSettings"
        ];
        return {
          version: 1,
          settings: {
            motif: state.motif,
            palette: state.palette,
            backgroundLayout: state.backgroundLayout,
            backgroundDensity: state.backgroundDensity,
            picturePattern: state.picturePattern,
            imageOrder: state.imageOrder,
            pictureSpacing: state.pictureSpacing,
            globalImageScale: state.globalImageScale,
            skewAmount: state.skewAmount,
            customShare: state.customShare,
            customScale: state.customScale,
            width: state.width,
            length: state.length,
            paperStock: state.paperStock,
            seed: state.seed
          },
          assets: state.assets.map(asset => Object.fromEntries(
            assetFields.filter(field => Object.hasOwn(asset, field)).map(field => [
              field,
              field === "splitSettings" && asset[field] ? { ...asset[field] } : asset[field]
            ])
          ))
        };
      }
      function isValidDesignSnapshot(snapshot) {
        const settings = snapshot?.settings;
        const validMotifs = ["plain", "christmas", "birthday", "hearts", "botanical"];
        const validPalettes = Object.keys(palettes);
        const validPatterns = ["square", "honeycomb", "skewed", "random"];
        const validAssets = Array.isArray(snapshot?.assets) && snapshot.assets.every(asset =>
          asset && typeof asset.name === "string" &&
          typeof asset.original === "string" && typeof asset.data === "string" &&
          Number.isFinite(asset.width) && Number.isFinite(asset.height)
        );
        return snapshot?.version === 1 && settings &&
          validMotifs.includes(settings.motif) &&
          validPalettes.includes(settings.palette) &&
          ["regular", "random"].includes(settings.backgroundLayout) &&
          validPatterns.includes(settings.picturePattern) &&
          ["same", "random"].includes(settings.imageOrder) &&
          ["kraft", "white"].includes(settings.paperStock) &&
          Number.isFinite(settings.width) && settings.width > 0 &&
          Number.isFinite(settings.length) && settings.length >= 20 && settings.length <= 500 &&
          Number.isFinite(settings.backgroundDensity) &&
          Number.isFinite(settings.pictureSpacing) &&
          Number.isFinite(settings.globalImageScale) &&
          Number.isFinite(settings.skewAmount) &&
          Number.isFinite(settings.seed) &&
          typeof settings.customShare === "boolean" &&
          typeof settings.customScale === "boolean" &&
          validAssets;
      }
      function applyDesignSnapshot(snapshot) {
        Object.assign(state, snapshot.settings, {
          assets: snapshot.assets.map(asset => ({ ...asset })),
          previewZoom: 1
        });
        state.assets.forEach(asset => {
          asset.splitEditorOpen = false;
          delete asset.splitPreviewTimer;
          delete asset.splitPreviewRevision;
        });
        $("#paperLength").value = state.length;
        const presetMatches = chip => chip.dataset.size === "a4"
          ? state.width === 21 && state.length === 29.7
          : chip.dataset.length !== "custom" &&
            state.width === 60 && Number(chip.dataset.length) === state.length;
        const hasPreset = $$(".preset-row .chip").some(presetMatches);
        $("#customLengthField").hidden = hasPreset;
        $$(".preset-row .chip").forEach(chip => {
          chip.classList.toggle("selected", presetMatches(chip) || (!hasPreset && chip.dataset.length === "custom"));
        });
        $$(".motif-option").forEach(option => {
          option.classList.toggle("selected", option.dataset.motif === state.motif);
        });
        $$(".swatch").forEach(option => {
          option.classList.toggle("selected", option.dataset.palette === state.palette);
        });
        $$('input[name="backgroundLayout"]').forEach(input => {
          input.checked = input.value === state.backgroundLayout;
        });
        const setRangeValue = (selector, value) => {
          const range = $(selector);
          range.value = value;
          const number = range.parentElement.querySelector('input[type="number"]');
          if (number) number.value = value;
        };
        setRangeValue("#backgroundDensity", state.backgroundDensity);
        $("#imageOrder").value = state.imageOrder;
        $("#customShare").checked = state.customShare;
        $("#customScale").checked = state.customScale;
        setRangeValue("#pictureSpacing", state.pictureSpacing);
        setRangeValue("#globalImageScale", state.globalImageScale);
        setRangeValue("#skewAmount", state.skewAmount);
        syncAssetList();
        render();
      }
      function updateActiveDesignMessage() {
        $("#activeDesignMessage").textContent = activeDesignId === null
          ? t("newDesignNotSaved")
          : t("editingSavedDesign", { name: activeDesignName });
      }
      function reportDesignStorageError(error) {
        const message = error?.message || String(error);
        const noticeKey = error?.name === "QuotaExceededError"
          ? "storageQuotaExceeded"
          : "designStorageFailed";
        const notice = noticeKey === "storageQuotaExceeded"
          ? t(noticeKey)
          : t(noticeKey, { error: message });
        $("#designDialogStatus").textContent = notice;
        showNotice(notice, "error");
      }
      async function refreshSavedDesigns() {
        const designs = await designStorage.list();
        const list = $("#savedDesignList");
        list.replaceChildren();
        $("#savedDesignEmpty").hidden = designs.length > 0;
        designs.forEach(design => {
          const item = document.createElement("div");
          item.className = "saved-design";
          item.setAttribute("role", "listitem");
          const info = document.createElement("span");
          info.className = "saved-design-info";
          const name = document.createElement("strong");
          name.textContent = design.name;
          const date = document.createElement("small");
          date.textContent = formatDateTime(design.updatedAt);
          info.append(name, date);
          const actions = document.createElement("span");
          actions.className = "saved-design-actions";
          for (const [action, key] of [["load", "loadDesign"], ["delete", "deleteDesign"]]) {
            const button = document.createElement("button");
            button.className = "button";
            button.type = "button";
            button.dataset.designAction = action;
            button.dataset.designId = design.id;
            button.textContent = t(key);
            button.setAttribute("aria-label", t(
              action === "load" ? "loadNamedDesign" : "deleteNamedDesign",
              { name: design.name }
            ));
            actions.append(button);
          }
          item.append(info, actions);
          list.append(item);
        });
      }
      async function openDesignManager() {
        $("#designDialogStatus").textContent = "";
        $("#designName").value = activeDesignName;
        updateActiveDesignMessage();
        const dialog = $("#designManagerDialog");
        if (!dialog.open) dialog.showModal();
        $("#designName").focus();
        try {
          await refreshSavedDesigns();
        } catch (error) {
          reportDesignStorageError(error);
        }
      }
      async function saveDesign(asNew = false) {
        const creating = asNew || activeDesignId === null;
        const name = $("#designName").value.trim();
        if (!name) {
          $("#designDialogStatus").textContent = t("designNameRequired");
          $("#designName").focus();
          return;
        }
        try {
          const saved = await designStorage.save(
            asNew ? null : activeDesignId,
            name,
            getDesignSnapshot()
          );
          activeDesignId = saved.id;
          activeDesignName = saved.name;
          $("#designDialogStatus").textContent = t(
            creating ? "designSaved" : "designUpdated",
            { name: saved.name }
          );
          updateActiveDesignMessage();
          showNotice($("#designDialogStatus").textContent);
        } catch (error) {
          reportDesignStorageError(error);
          return;
        }
        try {
          await refreshSavedDesigns();
        } catch (error) {
          reportDesignStorageError(error);
        }
      }
      async function loadSavedDesign(id, name) {
        if (!window.confirm(t("loadDesignConfirm", { name }))) return;
        let record;
        try {
          record = await designStorage.load(id);
        } catch (error) {
          reportDesignStorageError(error);
          return;
        }
        if (!record || !isValidDesignSnapshot(record.data)) {
          const message = t("invalidSavedDesign");
          $("#designDialogStatus").textContent = message;
          showNotice(message, "error");
          return;
        }
        applyDesignSnapshot(record.data);
        activeDesignId = record.id;
        activeDesignName = record.name;
        updateActiveDesignMessage();
        $("#designManagerDialog").close();
        showNotice(t("designLoaded", { name: record.name }));
      }
      async function deleteSavedDesign(id, name) {
        if (!window.confirm(t("deleteDesignConfirm", { name }))) return;
        try {
          await designStorage.remove(id);
          if (activeDesignId === id) {
            activeDesignId = null;
            activeDesignName = "";
            updateActiveDesignMessage();
          }
          $("#designDialogStatus").textContent = t("designDeleted");
          showNotice(t("designDeleted"));
          await refreshSavedDesigns();
        } catch (error) {
          reportDesignStorageError(error);
        }
      }
      function splitOptions(asset) {
        const settings = asset.splitSettings || { sensitivity: 62, spacing: 6 };
        return { tolerance: 120 - settings.sensitivity, mergeDistanceRatio: settings.spacing / 100 };
      }
      function scheduleSplitPreview(asset, editor) {
        window.clearTimeout(asset.splitPreviewTimer);
        const revision = (asset.splitPreviewRevision || 0) + 1;
        asset.splitPreviewRevision = revision;
        const count = $(".split-result-count", editor);
        const commit = $(".split-commit-btn", editor);
        count.textContent = t("splitAnalyzing");
        commit.disabled = true;
        asset.splitPreviewTimer = window.setTimeout(async () => {
          try {
            const result = await window.PaperfolkImageProcessing.previewSplitImage(asset.data, splitOptions(asset));
            if (revision !== asset.splitPreviewRevision || !asset.splitEditorOpen) return;
            const stage = $(".split-preview-stage", editor);
            stage.replaceChildren();
            stage.style.width = `${Math.min(editor.clientWidth, 240 * result.width / result.height)}px`;
            stage.style.aspectRatio = `${result.width} / ${result.height}`;
            const image = document.createElement("img");
            image.className = "split-preview-image";
            image.src = asset.data;
            image.alt = t("previewOfAsset", { name: asset.name });
            stage.append(image);
            result.components.forEach((component, index) => {
              const region = document.createElement("span");
              region.className = "split-region";
              region.style.left = `${component.x / result.width * 100}%`;
              region.style.top = `${component.y / result.height * 100}%`;
              region.style.width = `${component.width / result.width * 100}%`;
              region.style.height = `${component.height / result.height * 100}%`;
              const label = document.createElement("span");
              label.className = "split-region-label";
              label.textContent = String(index + 1);
              region.append(label);
              stage.append(region);
            });
            const partsCount = result.components.length;
            count.textContent = partsCount === 0
              ? t("splitNoParts")
              : partsCount === 1
                ? t("splitOneGroup")
                : plural("splitParts", partsCount);
            commit.textContent = plural("splitIntoImages", partsCount);
            commit.disabled = partsCount < 2;
          } catch (error) {
            if (revision === asset.splitPreviewRevision) {
              count.textContent = t("splitPreviewFailed");
              showNotice(t("splitPreviewError", { name: asset.name, error: error.message }), "error");
            }
          }
        }, 100);
      }
      function createSplitEditor(asset) {
        const editor = document.createElement("div");
        editor.className = "split-editor";
        const stage = document.createElement("div");
        stage.className = "split-preview-stage";
        const controls = document.createElement("div");
        controls.className = "split-editor-controls";
        const addControl = (setting, labelText, min, max, step) => {
          const label = document.createElement("label");
          label.className = "split-editor-control";
          label.append(document.createTextNode(labelText));
          const input = document.createElement("input");
          input.type = "range";
          input.min = min;
          input.max = max;
          input.step = step;
          input.value = asset.splitSettings[setting];
          input.setAttribute("aria-label", `${asset.name} ${labelText.toLowerCase()}`);
          const output = document.createElement("output");
          output.textContent = setting === "spacing" ? `${input.value}%` : input.value;
          input.addEventListener("input", () => {
            asset.splitSettings[setting] = Number(input.value);
            output.textContent = setting === "spacing" ? `${input.value}%` : input.value;
            scheduleSplitPreview(asset, editor);
          });
          label.append(input, output);
          controls.append(label);
        };
        addControl("sensitivity", t("sensitivity"), 0, 120, 1);
        addControl("spacing", t("groupingDistance"), 0, 8, .25);
        const footer = document.createElement("div");
        footer.className = "split-editor-footer";
        const count = document.createElement("span");
        count.className = "split-result-count";
        count.setAttribute("aria-live", "polite");
        const actions = document.createElement("span");
        const cancel = document.createElement("button");
        cancel.type = "button";
        cancel.className = "mini-btn";
        cancel.textContent = t("cancel");
        cancel.addEventListener("click", () => {
          asset.splitEditorOpen = false;
          asset.splitPreviewRevision++;
          window.clearTimeout(asset.splitPreviewTimer);
          syncAssetList();
        });
        const commit = document.createElement("button");
        commit.type = "button";
        commit.className = "mini-btn split-commit-btn";
        commit.disabled = true;
        commit.addEventListener("click", () => splitAsset(asset));
        actions.append(cancel, commit);
        footer.append(count, actions);
        const help = document.createElement("p");
        help.className = "split-editor-help";
        help.textContent = t("splitHelp");
        editor.append(stage, help, controls, footer);
        return editor;
      }
      function syncAssetList() {
        const list = $("#assetList");
        list.innerHTML = "";
        state.assets.forEach((asset, index) => {
          const row = document.createElement("div");
          row.className = "asset";
          const thumbnail = document.createElement("span");
          thumbnail.className = "asset-thumbnail";
          const image = document.createElement("img");
          image.src = (getRasterVariant(asset, previewResolution) || { data: asset.data }).data;
          image.alt = "";
          const warning = document.createElement("span");
          warning.className = "asset-warning";
          warning.textContent = "!";
          warning.hidden = !asset.kraftProcessingError;
          warning.title = asset.kraftProcessingError
            ? t("kraftWarningTitle", { error: asset.kraftProcessingError })
            : "";
          warning.setAttribute("role", "img");
          warning.setAttribute("aria-label", warning.title || t("imageProcessingWarning"));
          thumbnail.append(image, warning);
          const info = document.createElement("span");
          info.className = "asset-info";
          const name = document.createElement("strong");
          name.textContent = asset.name;
          const status = document.createElement("small");
          status.textContent = asset.kraftProcessingError
            ? t("kraftPrintWarning")
            : asset.splitPart ? t("splitPartTransparent") : asset.processed ? t("backgroundRemoved") : t("originalImage");
          info.append(name, status);
          const settings = document.createElement("div");
          settings.className = "asset-settings";
          const rangeInput = (setting, value, min, max, step = 1) => {
            const input = document.createElement("input");
            input.type = "range";
            input.min = min;
            input.max = max;
            input.step = step;
            input.value = value;
            input.dataset.assetIndex = index;
            input.dataset.setting = setting;
            const settingLabel = setting === "ratio"
              ? t("share")
              : setting === "scaleMin" || setting === "scaleMax"
                ? t("scale")
                : t(setting);
            input.setAttribute("aria-label", t("assetSetting", { name: asset.name, setting: settingLabel }));
            return input;
          };
          const checkSetting = (labelText, setting, checked) => {
            const label = document.createElement("label");
            label.className = "asset-setting";
            const input = document.createElement("input");
            input.type = "checkbox";
            input.checked = checked;
            input.dataset.assetIndex = index;
            input.dataset.setting = setting;
            input.setAttribute("aria-label", t("assetSetting", { name: asset.name, setting: labelText }));
            label.append(input, document.createTextNode(labelText));
            return label;
          };
          const shareRow = document.createElement("div");
          shareRow.className = "asset-setting-row";
          shareRow.hidden = !state.customShare;
          const share = document.createElement("label");
          share.className = "asset-setting custom-control";
          const shareValue = document.createElement("output");
          shareValue.className = "asset-value";
          shareValue.dataset.valueFor = `${index}-ratio`;
          shareValue.textContent = "%";
          const shareInput = rangeInput("ratio", asset.ratio ?? 100, 0, 100);
          shareInput.disabled = Boolean(asset.onlyOnce);
          shareInput.title = asset.onlyOnce ? t("shareNotUsedOnce") : "";
          if (asset.onlyOnce) share.classList.add("is-disabled");
          share.append(
            document.createTextNode(t("share")),
            shareInput,
            shareValue
          );
          shareRow.append(share, checkSetting(t("onlyOnce"), "onlyOnce", asset.onlyOnce ?? false));

          const scaleRow = document.createElement("div");
          scaleRow.className = "asset-setting-row";
          scaleRow.hidden = !state.customScale;
          const scaleControls = document.createElement("span");
          scaleControls.className = "asset-scale-controls";
          scaleControls.append(document.createTextNode(t("scale")));
          for (const [setting, value] of [["scaleMin", asset.scaleMin ?? 85], ["scaleMax", asset.scaleMax ?? 115]]) {
            const label = document.createElement("label");
            label.className = "asset-setting";
            const output = document.createElement("output");
            output.className = "asset-value";
            output.dataset.valueFor = `${index}-${setting}`;
            output.textContent = setting === "ratio" ? "%" : "";
            label.append(
              rangeInput(setting, value, 20, 250, 5),
              output
            );
            scaleControls.append(label);
            if (setting === "scaleMin") scaleControls.append(document.createTextNode(" - "));
          }
          scaleRow.append(scaleControls);

          const rotationRow = document.createElement("div");
          rotationRow.className = "asset-setting-row";
          rotationRow.append(checkSetting(t("allowRotation"), "allowRotation", asset.allowRotation ?? false));
          settings.append(shareRow, scaleRow, rotationRow);
          const splitEditor = asset.splitEditorOpen ? createSplitEditor(asset) : null;
          const actions = document.createElement("span");
          actions.className = "asset-actions";
          const removeBg = document.createElement("button");
          removeBg.type = "button";
          removeBg.className = "mini-btn";
          removeBg.textContent = asset.processed ? t("restore") : t("removeBg");
          removeBg.title = asset.processed ? t("restoreOriginal") : t("removeSolidBackground");
          removeBg.addEventListener("click", () => asset.processed ? restoreBackground(index) : removeBackground(index));
          if (!asset.splitPart) {
            const split = document.createElement("button");
            split.type = "button";
            split.className = "mini-btn";
            split.textContent = asset.splitEditorOpen ? t("closeSplitPreview") : t("splitApart");
            split.title = t("detectSeparateImages");
            split.addEventListener("click", () => {
              asset.splitEditorOpen = !asset.splitEditorOpen;
              if (!asset.splitSettings) asset.splitSettings = { sensitivity: 62, spacing: 6 };
              asset.splitPreviewRevision = (asset.splitPreviewRevision || 0) + 1;
              window.clearTimeout(asset.splitPreviewTimer);
              syncAssetList();
            });
            actions.append(split);
          }
          const remove = document.createElement("button");
          remove.type = "button";
          remove.className = "remove-btn";
          remove.setAttribute("aria-label", t("removeAsset", { name: asset.name }));
          remove.textContent = "×";
          remove.addEventListener("click", () => {
            state.assets.splice(index, 1);
            window.PaperfolkPattern.normalizeAssetShares(state.assets);
            syncAssetList();
            render();
          });
          actions.prepend(removeBg);
          actions.append(remove);
          row.append(thumbnail, info, actions, settings);
          if (splitEditor) row.append(splitEditor);
          list.append(row);
          settings.querySelectorAll('input[type="range"]').forEach(enhanceRangeInput);
          if (splitEditor) {
            splitEditor.querySelectorAll('input[type="range"]').forEach(enhanceRangeInput);
            scheduleSplitPreview(asset, splitEditor);
          }
        });
      }
      function loadImage(file) {
        if (!file.type.startsWith("image/")) {
          showNotice(t("unsupportedImage", { name: file.name }), "error");
          return;
        }
        const reader = new FileReader();
        reader.onerror = () => showNotice(t("readImageFailed", { name: file.name }), "error");
        reader.onload = () => {
          const image = new Image();
          image.onerror = () => showNotice(t("openImageFailed", { name: file.name }), "error");
          image.onload = async () => {
            const asset = {
              name: file.name, original: reader.result, data: reader.result,
              width: image.naturalWidth, height: image.naturalHeight, processed: false,
              ratio: 0, scaleMin: 100, scaleMax: 100,
              allowRotation: false, onlyOnce: false, rasterRevision: 0
            };
            try {
              const variants = await window.PaperfolkImageProcessing.createRasterVariants(
                asset.data,
                physicalAssetSize(asset),
                rasterResolutions
              );
              asset.rasterVariants = {
                ...variants,
                key: rasterVariantKey(asset),
                revision: asset.rasterRevision
              };
              asset.kraftData = variants[previewResolution].kraftData;
              asset.originalKraftData = asset.kraftData;
            } catch (error) {
              asset.kraftProcessingError = error.message || String(error);
              asset.kraftData = asset.data;
              asset.originalKraftData = asset.kraftData;
              asset.rasterFailureKey = rasterVariantKey(asset);
            }
            state.assets.push(asset);
            window.PaperfolkPattern.setAssetShare(
              state.assets, state.assets.length - 1, Math.round(100 / state.assets.length)
            );
            syncAssetList();
            render();
            if (asset.kraftProcessingError) {
              showNotice(t("prepareKraftFailed", {
                name: file.name,
                error: asset.kraftProcessingError
              }), "warning");
            }
          };
          image.src = reader.result;
        };
        reader.readAsDataURL(file);
      }
      async function splitAsset(asset) {
        try {
          const parts = await window.PaperfolkImageProcessing.splitImage(asset.data, splitOptions(asset));
          const index = state.assets.indexOf(asset);
          if (index < 0) return;
          if (parts.length < 2) {
            showNotice(t("splitPartsNotFound", { name: asset.name }), "warning");
            return;
          }
          const baseName = asset.name.replace(/\.[^.]+$/, "");
          const replacements = await Promise.all(parts.map(async (part, partIndex) => {
            const replacement = {
              ...asset,
              ...part,
              name: `${baseName} (part ${partIndex + 1})`,
              original: part.data,
              ratio: asset.ratio / parts.length,
              processed: false,
              splitPart: true,
              splitEditorOpen: false,
              splitSettings: null,
              rasterRevision: 0
            };
            const variants = await window.PaperfolkImageProcessing.createRasterVariants(
              replacement.data,
              physicalAssetSize(replacement),
              rasterResolutions
            );
            return {
              ...replacement,
              rasterVariants: {
                ...variants,
                key: rasterVariantKey(replacement),
                revision: replacement.rasterRevision
              },
              kraftData: variants[previewResolution].kraftData,
              originalKraftData: variants[previewResolution].kraftData
            };
          }));
          state.assets.splice(index, 1, ...replacements);
          window.PaperfolkPattern.normalizeAssetShares(state.assets);
          syncAssetList();
          render();
          showNotice(plural("splitSuccess", parts.length, { name: asset.name }));
        } catch (error) {
          showNotice(t("splitFailed", { name: asset.name, error: error.message }), "error");
        }
      }
      function removeBackground(index) {
        const asset = state.assets[index];
        const image = new Image();
        image.onerror = () => showNotice(t("processImageFailed", { name: asset.name }), "error");
        image.onload = async () => {
          const scale = Math.min(1, 1800 / Math.max(image.naturalWidth, image.naturalHeight));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          const context = canvas.getContext("2d", { willReadFrequently: true });
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          const frame = context.getImageData(0, 0, canvas.width, canvas.height);
          const cleaned = window.PaperfolkImageProcessing.removeConnectedBackground(frame);
          const output = context.createImageData(cleaned.width, cleaned.height);
          output.data.set(cleaned.data);
          context.putImageData(output, 0, 0);
          const processedData = canvas.toDataURL("image/png");
          let processedVariants;
          try {
            processedVariants = await window.PaperfolkImageProcessing.createRasterVariants(
              processedData,
              physicalAssetSize(asset),
              rasterResolutions
            );
          } catch (error) {
            showNotice(t("prepareKraftFailed", { name: asset.name, error: error.message }), "error");
            return;
          }
          asset.data = processedData;
          asset.rasterRevision = (asset.rasterRevision || 0) + 1;
          asset.rasterVariants = {
            ...processedVariants,
            key: rasterVariantKey(asset),
            revision: asset.rasterRevision
          };
          asset.kraftData = processedVariants[previewResolution].kraftData;
          asset.processed = true;
          syncAssetList();
          render();
          showNotice(t("backgroundRemovedNotice"));
        };
        image.src = asset.original;
      }
      function restoreBackground(index) {
        const asset = state.assets[index];
        asset.data = asset.original;
        asset.kraftData = asset.originalKraftData;
        asset.rasterRevision = (asset.rasterRevision || 0) + 1;
        delete asset.rasterVariants;
        asset.processed = false;
        syncAssetList();
        render();
      }
      function createArtworkForResolution(dpi) {
        const clone = $("#artwork").cloneNode(true);
        clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        state.assets.forEach((asset, index) => {
          const image = clone.querySelector(`#craftwr-app-image-${index} image`);
          if (!image) return;
          const currentVariants = hasCurrentRasterVariants(asset);
          if (!currentVariants && asset.rasterFailureKey !== rasterVariantKey(asset)) {
            throw new Error(t("imageResolutionPreparing"));
          }
          const variant = currentVariants ? asset.rasterVariants[dpi] : null;
          if (currentVariants && !variant) throw new RangeError(`Unsupported output resolution: ${dpi} DPI.`);
          const source = state.paperStock === "kraft"
            ? variant?.kraftData ?? asset.kraftData
            : variant?.data ?? asset.data;
          image.setAttribute("href", source);
        });
        return clone;
      }
      function createSvgBlob(dpi = previewResolution) {
        const clone = createArtworkForResolution(dpi);
        const source = `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(clone)}`;
        return new Blob([source], { type: "image/svg+xml;charset=utf-8" });
      }
      function svgFileName() {
        return `craftwr-app-${state.width}x${state.length}cm.svg`;
      }
      function downloadSvg(blob = createSvgBlob(), noticeKey = "svgDownloaded", values = {}) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = svgFileName();
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showNotice(t(noticeKey, values));
      }
      function selectedExportResolution() {
        return Number($("#exportDpi").value);
      }
      function reportExportPreparationError(error) {
        const message = error?.message || String(error);
        if (message === t("imageResolutionPreparing")) {
          showNotice(message, "warning");
        } else {
          showNotice(t("printPreparationFailed", { error: message }), "error");
        }
      }
      function downloadSelectedSvg() {
        try {
          downloadSvg(createSvgBlob(selectedExportResolution()));
        } catch (error) {
          reportExportPreparationError(error);
        }
      }
      function closeExportMenu() {
        $("#exportMenu").open = false;
      }
      async function shareSvg() {
        let blob;
        try {
          blob = createSvgBlob(selectedExportResolution());
        } catch (error) {
          reportExportPreparationError(error);
          closeExportMenu();
          return;
        }
        if (typeof File !== "function") {
          closeExportMenu();
          downloadSvg(blob, "shareUnavailableDownload");
          return;
        }
        let file;
        try {
          file = new File([blob], svgFileName(), { type: "image/svg+xml" });
        } catch (error) {
          closeExportMenu();
          downloadSvg(blob, "shareFailedDownload", {
            error: error?.message || String(error)
          });
          return;
        }

        const files = [file];
        if (typeof navigator.share !== "function") {
          closeExportMenu();
          downloadSvg(blob, "shareUnavailableDownload");
          return;
        }

        const shareData = {
          files,
          title: t("shareSvgTitle"),
          text: t("shareSvgText")
        };
        if (typeof navigator.canShare === "function") {
          let canShareFiles;
          try {
            canShareFiles = navigator.canShare(shareData);
          } catch (error) {
            closeExportMenu();
            downloadSvg(blob, "shareFailedDownload", {
              error: error?.message || String(error)
            });
            return;
          }
          if (!canShareFiles) {
            closeExportMenu();
            downloadSvg(blob, "shareUnavailableDownload");
            return;
          }
        }
        try {
          await navigator.share(shareData);
          closeExportMenu();
        } catch (error) {
          closeExportMenu();
          if (error?.name === "AbortError") {
            showNotice(t("shareCancelled"), "warning");
            return;
          }
          downloadSvg(blob, "shareFailedDownload", {
            error: error?.message || String(error)
          });
        }
      }
      function printSelectedArtwork() {
        let printArtwork;
        try {
          printArtwork = createArtworkForResolution(selectedExportResolution());
        } catch (error) {
          reportExportPreparationError(error);
          closeExportMenu();
          return;
        }
        const currentArtwork = $("#artwork");
        const restoreArtwork = () => {
          if (printArtwork.isConnected) printArtwork.replaceWith(currentArtwork);
        };
        window.addEventListener("afterprint", restoreArtwork, { once: true });
        currentArtwork.replaceWith(printArtwork);
        try {
          window.print();
        } catch (error) {
          window.removeEventListener("afterprint", restoreArtwork);
          restoreArtwork();
          showNotice(t("printPreparationFailed", { error: error.message || String(error) }), "error");
        }
      }
      function setSize(length, width = 60) {
        state.width = width;
        state.length = length;
        $("#paperLength").value = length;
        $("#customLengthField").hidden = true;
        $$(".preset-row .chip").forEach(chip => {
          const selected = chip.dataset.size === "a4"
            ? width === 21 && length === 29.7
            : width === 60 && Number(chip.dataset.length) === length;
          chip.classList.toggle("selected", selected);
        });
        render();
      }

      $$(".preset-row .chip").forEach(chip => chip.addEventListener("click", () => {
        if (chip.dataset.size === "a4") {
          setSize(29.7, 21);
          return;
        }
        if (chip.dataset.length === "custom") {
          state.width = 60;
          state.length = Number($("#paperLength").value) || state.length;
          $("#customLengthField").hidden = false;
          $$(".preset-row .chip").forEach(option => option.classList.toggle("selected", option === chip));
          render();
          $("#paperLength").focus();
          return;
        }
        setSize(Number(chip.dataset.length));
      }));
      $("#paperLength").addEventListener("change", event => {
        const min = 20;
        const max = 500;
        const value = Number(event.target.value);
        if (!Number.isFinite(value) || value < min || value > max) {
          event.target.value = state.length;
          showNotice(t("invalidLength", { min, max }), "error");
          return;
        }
        state.width = 60;
        state.length = value;
        $("#customLengthField").hidden = false;
        $$(".preset-row .chip").forEach(chip => {
          chip.classList.toggle("selected", chip.dataset.length === "custom");
        });
        render();
      });
      $$(".motif-option").forEach(button => button.addEventListener("click", () => {
        $$(".motif-option").forEach(option => option.classList.toggle("selected", option === button));
        state.motif = button.dataset.motif;
        render();
      }));
      $$(".swatch").forEach(button => button.addEventListener("click", () => {
        $$(".swatch").forEach(option => option.classList.toggle("selected", option === button));
        state.palette = button.dataset.palette;
        render();
      }));
      $$(".picture-pattern-option").forEach(option => option.addEventListener("click", () => {
        state.picturePattern = option.dataset.pattern;
        render();
      }));
      $("#imageOrder").addEventListener("change", event => {
        state.imageOrder = event.target.value;
        render();
      });
      $$(".paper-stock-option").forEach(option => option.addEventListener("click", () => {
        state.paperStock = option.dataset.stock;
        render();
      }));
      $("#equalizeAssetSettings").addEventListener("click", () => {
        window.PaperfolkPattern.equalizeAssetShares(state.assets);
        state.assets.forEach(asset => {
          asset.scaleMin = 100;
          asset.scaleMax = 100;
        });
        state.customShare = false;
        state.customScale = false;
        $("#customShare").checked = false;
        $("#customScale").checked = false;
        syncAssetList();
        render();
      });
      $("#customShare").addEventListener("change", event => {
        state.customShare = event.target.checked;
        if (!state.customShare) window.PaperfolkPattern.equalizeAssetShares(state.assets);
        syncAssetList();
        render();
      });
      $("#customScale").addEventListener("change", event => {
        state.customScale = event.target.checked;
        if (!state.customScale) state.assets.forEach(asset => { asset.scaleMin = asset.scaleMax = 100; });
        syncAssetList();
        render();
      });
      $("#assetList").addEventListener("input", event => {
        const input = event.target;
        if (!input.matches("[data-setting]")) return;
        const asset = state.assets[Number(input.dataset.assetIndex)];
        if (!asset) return;
        const setting = input.dataset.setting;
        if (input.type === "checkbox") {
          asset[setting] = input.checked;
          if (setting === "onlyOnce") {
            if (asset.onlyOnce) {
              asset.shareBeforeOnlyOnce = asset.ratio;
              asset.ratio = 0;
            } else {
              asset.ratio = asset.shareBeforeOnlyOnce ?? 0;
              delete asset.shareBeforeOnlyOnce;
            }
            window.PaperfolkPattern.normalizeAssetShares(state.assets);
            syncAssetList();
          }
        } else {
          const value = Math.max(Number(input.min), Math.min(Number(input.max), Number(input.value)));
          if (!Number.isFinite(value)) return;
          input.value = value;
          if (setting === "ratio") {
            window.PaperfolkPattern.setAssetShare(state.assets, Number(input.dataset.assetIndex), value);
            state.assets.forEach((currentAsset, index) => {
              $(`[data-asset-index="${index}"][data-setting="ratio"]`).value = currentAsset.ratio;
              $(`[data-asset-index="${index}"][data-setting="ratio"]`).parentElement
                .querySelector('input[type="number"]').value = currentAsset.ratio;
            });
          } else {
            asset[setting] = value;
          }
          if (setting === "scaleMin" && value > asset.scaleMax) {
            asset.scaleMax = value;
            $(`[data-asset-index="${input.dataset.assetIndex}"][data-setting="scaleMax"]`).value = value;
            $(`[data-asset-index="${input.dataset.assetIndex}"][data-setting="scaleMax"]`).parentElement
              .querySelector('input[type="number"]').value = value;
          } else if (setting === "scaleMax" && value < asset.scaleMin) {
            asset.scaleMin = value;
            $(`[data-asset-index="${input.dataset.assetIndex}"][data-setting="scaleMin"]`).value = value;
            $(`[data-asset-index="${input.dataset.assetIndex}"][data-setting="scaleMin"]`).parentElement
              .querySelector('input[type="number"]').value = value;
          }
        }
        render();
      });
      $$('input[name="backgroundLayout"]').forEach(input => input.addEventListener("change", () => {
        state.backgroundLayout = input.value;
        render();
      }));
      $("#backgroundDensity").addEventListener("input", event => {
        state.backgroundDensity = Number(event.target.value);
        render();
      });
      $("#pictureSpacing").addEventListener("input", event => {
        state.pictureSpacing = Number(event.target.value);
        render();
      });
      $("#globalImageScale").addEventListener("input", event => {
        state.globalImageScale = Number(event.target.value);
        render();
      });
      $("#skewAmount").addEventListener("input", event => {
        state.skewAmount = Number(event.target.value);
        render();
      });
      $("#imageUpload").addEventListener("change", event => {
        [...event.target.files].forEach(loadImage);
        event.target.value = "";
      });
      const dropZone = $("#dropZone");
      ["dragenter", "dragover"].forEach(name => dropZone.addEventListener(name, event => {
        event.preventDefault();
        dropZone.classList.add("dragover");
      }));
      ["dragleave", "drop"].forEach(name => dropZone.addEventListener(name, event => {
        event.preventDefault();
        dropZone.classList.remove("dragover");
      }));
      dropZone.addEventListener("drop", event => [...event.dataTransfer.files].forEach(loadImage));
      $("#shuffleButton").addEventListener("click", () => { state.seed += 1; render(); });
      function changePreviewZoom(zoom, anchorX, anchorY) {
        const preview = $("#previewArea");
        const paper = $("#paper");
        const oldBounds = paper.getBoundingClientRect();
        const previewBounds = preview.getBoundingClientRect();
        const oldScrollLeft = preview.scrollLeft;
        const oldScrollTop = preview.scrollTop;
        const oldWidth = oldBounds.width;
        const oldHeight = oldBounds.height;
        const previousZoom = state.previewZoom;
        const maxZoom = getPreviewSizing()?.maxZoom ?? 4;
        state.previewZoom = Math.max(1, Math.min(maxZoom, zoom));
        fitPaperPreview();
        const newBounds = paper.getBoundingClientRect();
        if (anchorX !== undefined && oldWidth > 0 && oldHeight > 0) {
          const paperX = (anchorX - oldBounds.left) / oldWidth;
          const paperY = (anchorY - oldBounds.top) / oldHeight;
          const anchorInPreviewX = anchorX - previewBounds.left - preview.clientLeft;
          const anchorInPreviewY = anchorY - previewBounds.top - preview.clientTop;
          preview.scrollLeft = newBounds.left - previewBounds.left - preview.clientLeft +
            oldScrollLeft + paperX * newBounds.width - anchorInPreviewX;
          preview.scrollTop = newBounds.top - previewBounds.top - preview.clientTop +
            oldScrollTop + paperY * newBounds.height - anchorInPreviewY;
        }
        return previousZoom !== state.previewZoom;
      }
      $("#zoomOutButton").addEventListener("click", () => {
        changePreviewZoom(state.previewZoom - .25);
      });
      $("#zoomInButton").addEventListener("click", () => {
        changePreviewZoom(state.previewZoom + .25);
      });
      $("#fitWidthButton").addEventListener("click", () => {
        state.previewZoom = 1;
        $("#previewArea").scrollTo(0, 0);
        fitPaperPreview();
      });
      const preview = $("#previewArea");
      preview.addEventListener("wheel", event => {
        event.preventDefault();
        const step = event.deltaY < 0 ? 1.1 : 1 / 1.1;
        changePreviewZoom(state.previewZoom * step, event.clientX, event.clientY);
      }, { passive: false });
      let dragPosition;
      preview.addEventListener("pointerdown", event => {
        if (event.button !== 0 || event.target.closest("button")) return;
        dragPosition = { x: event.clientX, y: event.clientY };
        if (event.isTrusted) preview.setPointerCapture(event.pointerId);
        preview.classList.add("dragging");
      });
      preview.addEventListener("pointermove", event => {
        if (!dragPosition) return;
        preview.scrollLeft -= event.clientX - dragPosition.x;
        preview.scrollTop -= event.clientY - dragPosition.y;
        dragPosition = { x: event.clientX, y: event.clientY };
      });
      const stopDragging = () => {
        dragPosition = null;
        preview.classList.remove("dragging");
      };
      preview.addEventListener("pointerup", stopDragging);
      preview.addEventListener("pointercancel", stopDragging);
      $("#dismissNotice").addEventListener("click", dismissNotice);
      document.addEventListener("craftwr:languagechange", () => {
        render();
        syncAssetList();
        updateActiveDesignMessage();
        if ($("#designManagerDialog").open) {
          refreshSavedDesigns().catch(reportDesignStorageError);
        }
      });
      document.addEventListener("craftwr:language-storage-error", () => {
        showNotice(t("languagePreferenceNotSaved"), "warning");
      });
      $("#downloadButton").addEventListener("click", downloadSelectedSvg);
      $("#shareSvgButton").addEventListener("click", () => { void shareSvg(); });
      $("#printButton").addEventListener("click", printSelectedArtwork);
      const exportMenu = $("#exportMenu");
      exportMenu.addEventListener("click", event => {
        const option = event.target.closest(".export-option");
        if (option && option.id !== "shareSvgButton") exportMenu.open = false;
      });
      document.addEventListener("click", event => {
        if (exportMenu.open && !exportMenu.contains(event.target)) exportMenu.open = false;
      });
      document.addEventListener("keydown", event => {
        if (event.key === "Escape" && exportMenu.open) {
          exportMenu.open = false;
          $("#exportMenuTrigger").focus();
        }
      });
      $("#openDesignManagerButton").addEventListener("click", () => { void openDesignManager(); });
      $("#closeDesignManagerButton").addEventListener("click", () => $("#designManagerDialog").close());
      $("#saveDesignForm").addEventListener("submit", event => {
        event.preventDefault();
        void saveDesign();
      });
      $("#saveNewDesignButton").addEventListener("click", () => { void saveDesign(true); });
      $("#savedDesignList").addEventListener("click", event => {
        const button = event.target.closest("button[data-design-action]");
        if (!button) return;
        const id = Number(button.dataset.designId);
        if (button.dataset.designAction === "load") {
          const name = button.closest(".saved-design").querySelector("strong").textContent;
          void loadSavedDesign(id, name);
        } else if (button.dataset.designAction === "delete") {
          const name = button.closest(".saved-design").querySelector("strong").textContent;
          void deleteSavedDesign(id, name);
        }
      });
      $$('input[type="range"]').forEach(enhanceRangeInput);
      new ResizeObserver(fitPaperPreview).observe($(".preview-area"));
      render();
    })();
