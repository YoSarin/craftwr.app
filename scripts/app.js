(() => {
      const $ = (selector, root = document) => root.querySelector(selector);
      const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
      const state = {
        motif: "plain", palette: "pine", backgroundLayout: "regular", backgroundDensity: 58,
        picturePattern: "honeycomb", imageOrder: "random", pictureSpacing: 2, globalImageScale: 100, skewAmount: 20,
        customShare: false, customScale: false,
        width: 60, length: 100, paperStock: "kraft", assets: [], seed: 7543, previewZoom: 1
      };
      const paperStockColors = { kraft: "#d8b98f", white: "#fffefa" };
      let noticeTimeout = null;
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
        number.setAttribute("aria-label", `${range.getAttribute("aria-label") || range.id || "Slider"} exact value`);
        number.addEventListener("input", () => {
          if (number.value === "") return;
          const entered = Number(number.value);
          if (!Number.isFinite(entered)) return;
          const min = range.min === "" ? 0 : Number(range.min);
          const max = range.max === "" ? 100 : Number(range.max);
          const step = range.step === "any" ? 0 : Number(range.step) || 1;
          const bounded = Math.max(min, Math.min(max, entered));
          const stepped = step ? min + Math.round((bounded - min) / step) * step : bounded;
          range.value = Number(stepped.toFixed(6));
          number.value = range.value;
          range.dispatchEvent(new Event("input", { bubbles: true }));
        });
        number.addEventListener("change", () => {
          if (number.value === "") number.value = range.value;
        });
        range.addEventListener("input", () => { number.value = range.value; });
        range.parentNode.insertBefore(control, range);
        control.append(range, number);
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
            data: state.paperStock === "kraft" ? asset.kraftData : asset.data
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
        $("#paperWidthLabel").textContent = `${state.width} cm wide`;
        const skewPreview = $(".pattern-preview.skewed");
        skewPreview.style.setProperty("--skew-middle", `${state.skewAmount / 10}px`);
        skewPreview.style.setProperty("--skew-last", `${state.skewAmount / 5}px`);
        const paper = $("#paper");
        paper.style.aspectRatio = `${width} / ${height}`;
        paper.style.backgroundColor = paperStockColors[state.paperStock];
        fitPaperPreview();
        $("#dimensions").textContent = `${width.toFixed(1)} × ${height.toFixed(1)} cm · scaled preview`;
        $("#assetCount").textContent = state.assets.length ? `${state.assets.length} added` : "Optional";
        $("#equalizeAssetSettings").hidden = !state.assets.length;
        $("#pictureControls").hidden = !state.assets.length;
        $("#skewAmountRow").hidden = state.picturePattern !== "skewed";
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
        count.textContent = "Analyzing…";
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
            image.alt = `Preview of ${asset.name} with detected image regions`;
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
              ? "No parts detected. Adjust sensitivity or grouping distance."
              : partsCount === 1
                ? "1 group detected. Lower grouping distance to separate more images."
                : `${partsCount} parts detected`;
            commit.textContent = `Split into ${partsCount} images`;
            commit.disabled = partsCount < 2;
          } catch (error) {
            if (revision === asset.splitPreviewRevision) {
              count.textContent = "Preview failed.";
              showNotice(`Couldn't preview split for ${asset.name}: ${error.message}`, "error");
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
        addControl("sensitivity", "Sensitivity", 0, 120, 1);
        addControl("spacing", "Grouping distance", 0, 8, .25);
        const footer = document.createElement("div");
        footer.className = "split-editor-footer";
        const count = document.createElement("span");
        count.className = "split-result-count";
        count.setAttribute("aria-live", "polite");
        const actions = document.createElement("span");
        const cancel = document.createElement("button");
        cancel.type = "button";
        cancel.className = "mini-btn";
        cancel.textContent = "Cancel";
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
        help.textContent = "Increase sensitivity to detect lighter details; lower grouping distance to separate nearby images.";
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
          image.src = asset.data;
          image.alt = "";
          const warning = document.createElement("span");
          warning.className = "asset-warning";
          warning.textContent = "!";
          warning.hidden = !asset.kraftProcessingError;
          warning.title = asset.kraftProcessingError
            ? `Kraft-paper processing failed: ${asset.kraftProcessingError}. The original image is being used, so white areas may print white instead of showing the kraft paper.`
            : "";
          warning.setAttribute("role", "img");
          warning.setAttribute("aria-label", warning.title || "Image processing warning");
          thumbnail.append(image, warning);
          const info = document.createElement("span");
          info.className = "asset-info";
          const name = document.createElement("strong");
          name.textContent = asset.name;
          const status = document.createElement("small");
          status.textContent = asset.kraftProcessingError
            ? "Kraft processing failed · may print white"
            : asset.splitPart ? "Split part · transparent" : asset.processed ? "Background removed" : "Original image";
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
            input.setAttribute("aria-label", `${asset.name} ${setting}`);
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
            input.setAttribute("aria-label", `${asset.name} ${labelText}`);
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
          shareInput.title = asset.onlyOnce ? "Share is not used for an image placed only once" : "";
          if (asset.onlyOnce) share.classList.add("is-disabled");
          share.append(
            document.createTextNode("Share"),
            shareInput,
            shareValue
          );
          shareRow.append(share, checkSetting("Only once", "onlyOnce", asset.onlyOnce ?? false));

          const scaleRow = document.createElement("div");
          scaleRow.className = "asset-setting-row";
          scaleRow.hidden = !state.customScale;
          const scaleControls = document.createElement("span");
          scaleControls.className = "asset-scale-controls";
          scaleControls.append(document.createTextNode("Scale"));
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
          rotationRow.append(checkSetting("Allow rotation", "allowRotation", asset.allowRotation ?? false));
          settings.append(shareRow, scaleRow, rotationRow);
          const splitEditor = asset.splitEditorOpen ? createSplitEditor(asset) : null;
          const actions = document.createElement("span");
          actions.className = "asset-actions";
          const removeBg = document.createElement("button");
          removeBg.type = "button";
          removeBg.className = "mini-btn";
          removeBg.textContent = asset.processed ? "Restore" : "Remove BG";
          removeBg.title = asset.processed ? "Restore original image" : "Remove a solid background";
          removeBg.addEventListener("click", () => asset.processed ? restoreBackground(index) : removeBackground(index));
          if (!asset.splitPart) {
            const split = document.createElement("button");
            split.type = "button";
            split.className = "mini-btn";
            split.textContent = asset.splitEditorOpen ? "Close split preview" : "Split apart";
            split.title = "Detect and separate foreground images";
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
          remove.setAttribute("aria-label", `Remove ${asset.name}`);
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
          showNotice(`${file.name} is not a supported image.`, "error");
          return;
        }
        const reader = new FileReader();
        reader.onerror = () => showNotice(`Couldn't read ${file.name}.`, "error");
        reader.onload = () => {
          const image = new Image();
          image.onerror = () => showNotice(`Couldn't open ${file.name}.`, "error");
          image.onload = async () => {
            let kraftData = reader.result;
            let kraftProcessingError = "";
            try {
              kraftData = await window.PaperfolkImageProcessing.removeWhiteFromImage(reader.result);
            } catch (error) {
              kraftProcessingError = error.message || String(error);
            }
            state.assets.push({
              name: file.name, original: reader.result, data: reader.result,
              kraftData, originalKraftData: kraftData,
              kraftProcessingError,
              width: image.naturalWidth, height: image.naturalHeight, processed: false,
              ratio: 0, scaleMin: 100, scaleMax: 100,
              allowRotation: false, onlyOnce: false
            });
            window.PaperfolkPattern.setAssetShare(
              state.assets, state.assets.length - 1, Math.round(100 / state.assets.length)
            );
            syncAssetList();
            render();
            if (kraftProcessingError) {
              showNotice(`Couldn't prepare ${file.name} for kraft paper: ${kraftProcessingError}`, "warning");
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
            showNotice(`Couldn't find separate parts in ${asset.name}.`, "warning");
            return;
          }
          const baseName = asset.name.replace(/\.[^.]+$/, "");
          const replacements = await Promise.all(parts.map(async (part, partIndex) => {
            const kraftData = await window.PaperfolkImageProcessing.removeWhiteFromImage(part.data);
            return {
              ...asset,
              ...part,
              name: `${baseName} (part ${partIndex + 1})`,
              original: part.data,
              kraftData,
              originalKraftData: kraftData,
              ratio: asset.ratio / parts.length,
              processed: false,
              splitPart: true,
              splitEditorOpen: false,
              splitSettings: null
            };
          }));
          state.assets.splice(index, 1, ...replacements);
          window.PaperfolkPattern.normalizeAssetShares(state.assets);
          syncAssetList();
          render();
          showNotice(`Split ${asset.name} into ${parts.length} images.`);
        } catch (error) {
          showNotice(`Couldn't split ${asset.name}: ${error.message}`, "error");
        }
      }
      function removeBackground(index) {
        const asset = state.assets[index];
        const image = new Image();
        image.onerror = () => showNotice(`Couldn't process ${asset.name}.`, "error");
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
          let processedKraftData;
          try {
            processedKraftData = await window.PaperfolkImageProcessing.removeWhiteFromImage(processedData);
          } catch (error) {
            showNotice(`Couldn't prepare ${asset.name} for kraft paper: ${error.message}`, "error");
            return;
          }
          asset.data = processedData;
          asset.kraftData = processedKraftData;
          asset.processed = true;
          syncAssetList();
          render();
          showNotice("Solid background removed. Choose Restore to undo.");
        };
        image.src = asset.original;
      }
      function restoreBackground(index) {
        const asset = state.assets[index];
        asset.data = asset.original;
        asset.kraftData = asset.originalKraftData;
        asset.processed = false;
        syncAssetList();
        render();
      }
      function downloadSvg() {
        const clone = $("#artwork").cloneNode(true);
        clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        const source = `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(clone)}`;
        const url = URL.createObjectURL(new Blob([source], { type: "image/svg+xml;charset=utf-8" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = `craftwr-app-${state.width}x${state.length}cm.svg`;
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showNotice("Print-sized SVG downloaded.");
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
          showNotice(`Enter a value between ${min} and ${max} cm.`, "error");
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
      $("#downloadButton").addEventListener("click", downloadSvg);
      $("#printButton").addEventListener("click", () => window.print());
      $$('input[type="range"]').forEach(enhanceRangeInput);
      new ResizeObserver(fitPaperPreview).observe($(".preview-area"));
      render();
    })();
