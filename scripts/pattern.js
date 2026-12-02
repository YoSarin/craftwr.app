(() => {
  const motifRenderers = {
    christmas: (x, y, size, colors) =>
      `<path d="M${x} ${y-size}V${y+size}M${x-size*.7} ${y-size*.45}L${x+size*.7} ${y+size*.45}M${x+size*.7} ${y-size*.45}L${x-size*.7} ${y+size*.45}" stroke="${colors[0]}" stroke-width=".55" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r=".8" fill="${colors[1]}"/>`,
    birthday: (x, y, size, colors) =>
      `<path d="M${x-size*.8} ${y+size*.55}h${size*1.6}v${size*.42}h-${size*1.6}z M${x-size*.55} ${y+size*.15}h${size*1.1}v${size*.4}h-${size*1.1}z M${x} ${y-size*.55}v${size*.7}" fill="${colors[2]}" stroke="${colors[1]}" stroke-width=".35"/><path d="M${x} ${y-size*.7}q-${size*.3} ${size*.22} 0 ${size*.4}q${size*.3}-${size*.18} 0-${size*.4}" fill="${colors[1]}"/>`,
    hearts: (x, y, size, colors) =>
      `<path d="M${x} ${y+size*.62}C${x-size*1.2} ${y-size*.08},${x-size*.72} ${y-size*.82},${x} ${y-size*.35}C${x+size*.72} ${y-size*.82},${x+size*1.2} ${y-size*.08},${x} ${y+size*.62}Z" fill="${colors[1]}" opacity=".78"/>`,
    botanical: (x, y, size, colors) =>
      `<path d="M${x} ${y+size}Q${x-size*.3} ${y} ${x} ${y-size}M${x} ${y}Q${x-size} ${y-size*.55} ${x-size*.9} ${y-size*.75}Q${x-size*.5} ${y-size*.95} ${x} ${y}M${x} ${y-size*.35}Q${x+size*.8} ${y-size*.9} ${x+size} ${y-size*.65}Q${x+size*.55} ${y-size*.35} ${x} ${y-size*.35}" fill="none" stroke="${colors[0]}" stroke-width=".65" stroke-linecap="round"/><circle cx="${x}" cy="${y+size}" r=".45" fill="${colors[1]}"/>`
  };
  const baseGaps = { christmas: 15, birthday: 14, hearts: 14, botanical: 16 };

  function randomGenerator(seed) {
    let value = seed >>> 0;
    return () => {
      value = (value * 1664525 + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  function distributeShares(weights, total) {
    if (!weights.length) return [];
    const positiveWeights = weights.map(weight => Math.max(0, Number(weight) || 0));
    const weightTotal = positiveWeights.reduce((sum, weight) => sum + weight, 0);
    const normalizedWeights = weightTotal
      ? positiveWeights
      : positiveWeights.map(() => 1);
    const normalizedTotal = weightTotal || normalizedWeights.length;
    const exact = normalizedWeights.map(weight => weight / normalizedTotal * total);
    const shares = exact.map(Math.floor);
    let remaining = total - shares.reduce((sum, share) => sum + share, 0);
    const largestRemainders = exact.map((share, index) => ({ index, fraction: share - shares[index] }))
      .sort((left, right) => right.fraction - left.fraction);
    for (let index = 0; index < remaining; index++) shares[largestRemainders[index].index]++;
    return shares;
  }

  function normalizeAssetShares(assets) {
    const activeAssets = assets.filter(asset => !asset.onlyOnce);
    const shares = distributeShares(activeAssets.map(asset => asset.ratio), 100);
    let activeIndex = 0;
    assets.forEach(asset => {
      asset.ratio = asset.onlyOnce ? 0 : shares[activeIndex++];
    });
  }

  function equalizeAssetShares(assets) {
    const activeShares = distributeShares(assets.filter(asset => !asset.onlyOnce).map(() => 1), 100);
    let activeIndex = 0;
    assets.forEach(asset => {
      asset.ratio = asset.onlyOnce ? 0 : activeShares[activeIndex++];
    });
  }

  function setAssetShare(assets, changedIndex, value) {
    if (changedIndex < 0 || changedIndex >= assets.length) throw new RangeError("Invalid image index.");
    if (assets[changedIndex].onlyOnce) return;
    assets.forEach(asset => {
      if (asset.onlyOnce) asset.ratio = 0;
    });
    const activeIndices = assets.map((asset, index) => ({ asset, index }))
      .filter(({ asset }) => !asset.onlyOnce)
      .map(({ index }) => index);
    if (activeIndices.length === 1) {
      assets[activeIndices[0]].ratio = 100;
      return;
    }
    const share = Math.max(0, Math.min(100, Math.round(Number(value))));
    const otherIndices = activeIndices.filter(index => index !== changedIndex);
    const otherShares = distributeShares(otherIndices.map(index => assets[index].ratio), 100 - share);
    assets[changedIndex].ratio = share;
    otherIndices.forEach((index, shareIndex) => { assets[index].ratio = otherShares[shareIndex]; });
  }

  function generateBackground({ width, height, motif, colors, layout = "regular", density = 58, seed = 0 }) {
    if (motif === "plain" || layout === "none") return "";
    const renderMotif = motifRenderers[motif];
    if (!renderMotif) return "";
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
      throw new RangeError("Pattern dimensions must be positive numbers.");
    }

    const random = randomGenerator(seed + 9481 + motif.length * 193 + density * 17);
    const gap = baseGaps[motif] * (1.55 - density * .0085);
    let output = "";
    for (let y = gap * .5; y < height + gap; y += gap) {
      for (let x = gap * .5; x < width + gap; x += gap) {
        const scattered = layout === "random";
        if (scattered && random() > .83) continue;
        const px = scattered ? x + (random() - .5) * gap * .56 : x;
        const py = scattered ? y + (random() - .5) * gap * .56 : y;
        const size = scattered ? 1.15 + random() * 1.25 : gap * .105;
        output += `<g opacity=".58">${renderMotif(px, py, size, colors)}</g>`;
      }
    }
    return output;
  }

  function placeAssets({ width, height, assets, picturePattern = "square", imageOrder = "same", pictureSpacing = 2, globalImageScale = 100, skewAmount = 20, seed = 0 }) {
    if (!assets.length) return "";
    const random = randomGenerator(seed);
    const nominalSize = 5 * globalImageScale / 100;
    const step = nominalSize + pictureSpacing;
    const points = [];
    const useScatter = picturePattern === "random";
    if (!useScatter) {
      const columns = Math.max(1, Math.floor(width / step));
      const rows = Math.max(1, Math.floor(height / step));
      const cellWidth = width / columns;
      const cellHeight = height / rows;
      const verticalStep = picturePattern === "honeycomb"
        ? cellWidth * Math.sqrt(3) / 2
        : height / Math.max(1, Math.ceil(height / cellHeight));
      const layoutRows = Math.ceil(height / verticalStep);
      for (let row = -1; row <= layoutRows + 1; row++) {
        const stagger = ((row % 2) + 2) % 2;
        const rowOffset = picturePattern === "honeycomb"
          ? stagger * cellWidth * .5
          : picturePattern === "skewed"
            ? ((row * cellWidth * skewAmount / 100) % cellWidth + cellWidth) % cellWidth
            : 0;
        const rowColumns = Math.ceil(width / cellWidth);
        for (let column = -1; column <= rowColumns + 1; column++) {
          const x = cellWidth * column + rowOffset;
          points.push({
            x,
            y: verticalStep * row
          });
        }
      }
    }
    const onceAssets = assets.filter(asset => asset.onlyOnce);
    const repeatAssets = assets.filter(asset => !asset.onlyOnce && (asset.ratio ?? 50) > 0);
    const targetCount = useScatter
      ? Math.max(onceAssets.length, Math.floor(width * height * .5 / Math.pow(nominalSize + pictureSpacing, 2)))
      : points.length;
    if (useScatter) {
      const attempts = Math.min(30000, Math.max(targetCount * 12, onceAssets.length));
      for (let i = 0; i < attempts; i++) {
        points.push({ x: random() * width, y: random() * height });
      }
    }
    while (points.length < onceAssets.length) {
      points.push({ x: random() * width, y: random() * height });
    }
    if (onceAssets.length) {
      const maxRadius = Math.max(...onceAssets.map(asset => {
        const maxScale = asset.customScale
          ? Math.max(Number(asset.scaleMin ?? 85), Number(asset.scaleMax ?? 115)) / 100
          : 1;
        return nominalSize * maxScale * Math.SQRT1_2;
      }));
      const visiblePoints = points.filter(point =>
        point.x >= maxRadius && point.x <= width - maxRadius &&
        point.y >= maxRadius && point.y <= height - maxRadius
      );
      const clampInside = (position, length) => length >= maxRadius * 2
        ? Math.max(maxRadius, Math.min(length - maxRadius, position))
        : length / 2;
      const selectedPoints = onceAssets.map((_, index) =>
        visiblePoints[Math.floor((index + .5) * visiblePoints.length / onceAssets.length)] ??
        {
          x: clampInside(width * (index + 1) / (onceAssets.length + 1), width),
          y: clampInside(height / 2, height)
        }
      );
      const selected = new Set(selectedPoints.filter(point => points.includes(point)));
      points.splice(0, points.length, ...selectedPoints, ...points.filter(point => !selected.has(point)));
    }
    const orderedAssets = imageOrder === "random" ? [...repeatAssets] : repeatAssets;
    if (imageOrder === "random") {
      for (let i = orderedAssets.length - 1; i > 0; i--) {
        const swapIndex = Math.floor(random() * (i + 1));
        [orderedAssets[i], orderedAssets[swapIndex]] = [orderedAssets[swapIndex], orderedAssets[i]];
      }
    }
    const totalRatio = orderedAssets.reduce((total, asset) => total + (asset.ratio ?? 50), 0);
    const credits = orderedAssets.map(() => 0);
    const assetIds = new Map(assets.map((asset, index) => [asset, `craftwr-app-image-${index}`]));
    const definitions = assets
      .filter(asset => asset.onlyOnce || (asset.ratio ?? 50) > 0)
      .map(asset => `<svg id="${assetIds.get(asset)}" viewBox="0 0 ${asset.width} ${asset.height}" preserveAspectRatio="none"><image href="${asset.data}" x="0" y="0" width="${asset.width}" height="${asset.height}" preserveAspectRatio="none"/></svg>`)
      .join("");
    const occupied = [];
    let acceptedCount = 0;
    const placements = points.map((point, index) => {
      if (useScatter && acceptedCount >= targetCount) return "";
      const isOnce = index < onceAssets.length;
      let asset;
      if (isOnce) {
        asset = onceAssets[index];
      } else {
        if (!totalRatio) return "";
        let selected;
        if (imageOrder === "random") {
          let choice = random() * totalRatio;
          selected = orderedAssets.findIndex(candidate => {
            choice -= candidate.ratio ?? 50;
            return choice < 0;
          });
          if (selected < 0) selected = orderedAssets.length - 1;
        } else {
          selected = 0;
          for (let assetIndex = 0; assetIndex < orderedAssets.length; assetIndex++) {
            credits[assetIndex] += orderedAssets[assetIndex].ratio ?? 50;
            if (credits[assetIndex] > credits[selected]) selected = assetIndex;
          }
          credits[selected] -= totalRatio;
        }
        asset = orderedAssets[selected];
      }
      if (!asset) return "";
      const aspect = asset.width / asset.height;
      const scaleMin = Number(asset.scaleMin ?? 85) / 100;
      const scaleMax = Number(asset.scaleMax ?? 115) / 100;
      const scale = asset.customScale
        ? scaleMin + random() * Math.max(0, scaleMax - scaleMin)
        : 1;
      const size = nominalSize * scale;
      const imageWidth = aspect >= 1 ? size : size * aspect;
      const imageHeight = aspect >= 1 ? size / aspect : size;
      const rotation = asset.allowRotation ? (random() - .5) * 360 : 0;
      if (useScatter) {
        const radians = rotation * Math.PI / 180;
        const halfWidth = (Math.abs(imageWidth * Math.cos(radians)) + Math.abs(imageHeight * Math.sin(radians))) / 2;
        const halfHeight = (Math.abs(imageWidth * Math.sin(radians)) + Math.abs(imageHeight * Math.cos(radians))) / 2;
        const overlaps = occupied.some(existing => {
          const gapX = Math.max(0, Math.abs(existing.x - point.x) - existing.halfWidth - halfWidth);
          const gapY = Math.max(0, Math.abs(existing.y - point.y) - existing.halfHeight - halfHeight);
          return (gapX === 0 && gapY === 0) || Math.hypot(gapX, gapY) + .01 < pictureSpacing;
        });
        if (overlaps && !isOnce) return "";
        occupied.push({ x: point.x, y: point.y, halfWidth, halfHeight });
      }
      acceptedCount++;
      return `<use href="#${assetIds.get(asset)}" x="${(point.x - imageWidth / 2).toFixed(2)}" y="${(point.y - imageHeight / 2).toFixed(2)}" width="${imageWidth.toFixed(2)}" height="${imageHeight.toFixed(2)}" transform="rotate(${rotation.toFixed(1)} ${point.x.toFixed(2)} ${point.y.toFixed(2)})"/>`;
    }).join("");
    return `<defs>${definitions}</defs>${placements}`;
  }

  window.PaperfolkPattern = Object.freeze({
    equalizeAssetShares, generateBackground, normalizeAssetShares, placeAssets, randomGenerator, setAssetShare
  });
})();
