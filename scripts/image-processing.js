(() => {
  function backgroundColorOf(imageData) {
    const { data, width, height } = imageData;
    const corners = [[0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1]];
    const samples = corners.map(([x, y]) => {
      const offset = (y * width + x) * 4;
      return [data[offset], data[offset + 1], data[offset + 2], data[offset + 3]];
    }).filter(color => color[3] > 16);
    if (!samples.length) return null;
    return [0, 1, 2].map(channel => {
      const values = samples.map(color => color[channel]).sort((a, b) => a - b);
      return values[Math.floor(values.length / 2)];
    });
  }

  function createForegroundMask(imageData, tolerance = 58) {
    const { data, width, height } = imageData;
    const background = backgroundColorOf(imageData);
    const mask = new Uint8Array(width * height);
    if (!background) {
      for (let position = 0; position < mask.length; position++) {
        if (data[position * 4 + 3] > 16) mask[position] = 1;
      }
      return mask;
    }
    const threshold = tolerance * tolerance * 3;
    for (let position = 0; position < mask.length; position++) {
      const offset = position * 4;
      if (data[offset + 3] <= 16) continue;
      const red = data[offset] - background[0];
      const green = data[offset + 1] - background[1];
      const blue = data[offset + 2] - background[2];
      if (red * red + green * green + blue * blue > threshold) mask[position] = 1;
    }
    return mask;
  }

  function removeConnectedBackground(imageData, tolerance = 24) {
    const { data, width, height } = imageData;
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 ||
        data.length !== width * height * 4 || !Number.isFinite(tolerance) || tolerance < 0 || tolerance > 255) {
      throw new TypeError("Expected valid RGBA image data and a tolerance from 0 to 255.");
    }

    const background = backgroundColorOf(imageData);
    if (!background) return { width, height, data: new Uint8ClampedArray(data) };
    const result = new Uint8ClampedArray(data);
    const visited = new Uint8Array(width * height);
    const queue = new Int32Array(width * height);
    const threshold = tolerance * tolerance * 3;
    let head = 0, tail = 0;
    const add = (x, y) => {
      const position = y * width + x;
      if (visited[position]) return;
      const offset = position * 4;
      if (result[offset + 3] <= 16) {
        visited[position] = 1;
        return;
      }
      const red = result[offset] - background[0];
      const green = result[offset + 1] - background[1];
      const blue = result[offset + 2] - background[2];
      if (red * red + green * green + blue * blue > threshold) return;
      visited[position] = 1;
      queue[tail++] = position;
    };
    for (let x = 0; x < width; x++) {
      add(x, 0);
      if (height > 1) add(x, height - 1);
    }
    for (let y = 1; y < height - 1; y++) {
      add(0, y);
      if (width > 1) add(width - 1, y);
    }

    while (head < tail) {
      const position = queue[head++];
      const x = position % width, y = (position / width) | 0;
      if (x > 0) add(x - 1, y);
      if (x + 1 < width) add(x + 1, y);
      if (y > 0) add(x, y - 1);
      if (y + 1 < height) add(x, y + 1);
    }
    for (let position = 0; position < visited.length; position++) {
      if (visited[position]) result[position * 4 + 3] = 0;
    }
    return { width, height, data: result };
  }

  function groupNearbyComponents(components, mergeDistance) {
    const parents = components.map((_, index) => index);
    const find = index => {
      if (parents[index] !== index) parents[index] = find(parents[index]);
      return parents[index];
    };
    const unite = (left, right) => {
      const leftRoot = find(left), rightRoot = find(right);
      if (leftRoot !== rightRoot) parents[rightRoot] = leftRoot;
    };
    const ordered = components.map((component, index) => ({ component, index }))
      .sort((left, right) => left.component.x - right.component.x);
    for (let i = 0; i < ordered.length; i++) {
      const current = ordered[i].component;
      for (let j = i + 1; j < ordered.length; j++) {
        const next = ordered[j].component;
        const gapX = Math.max(0, next.x - (current.x + current.width));
        if (gapX > mergeDistance) break;
        const gapY = Math.max(0, next.y - (current.y + current.height), current.y - (next.y + next.height));
        if (Math.hypot(gapX, gapY) <= mergeDistance) unite(ordered[i].index, ordered[j].index);
      }
    }

    const groups = new Map();
    components.forEach((component, index) => {
      const root = find(index);
      const group = groups.get(root);
      if (group) {
        const right = Math.max(group.x + group.width, component.x + component.width);
        const bottom = Math.max(group.y + group.height, component.y + component.height);
        group.x = Math.min(group.x, component.x);
        group.y = Math.min(group.y, component.y);
        group.width = right - group.x;
        group.height = bottom - group.y;
        group.area += component.area;
      } else {
        groups.set(root, { ...component });
      }
    });
    return [...groups.values()];
  }

  function findForegroundComponents(imageData, {
    tolerance = 58,
    minArea = 4,
    mergeDistance = Math.max(imageData.width, imageData.height) * .075,
    minRelativeArea = .015
  } = {}) {
    const { width, height } = imageData;
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 ||
        imageData.data.length !== width * height * 4) {
      throw new TypeError("Expected valid RGBA image data.");
    }

    const foreground = createForegroundMask(imageData, tolerance);
    const visited = new Uint8Array(foreground.length);
    const queue = new Int32Array(foreground.length);
    const components = [];
    for (let start = 0; start < foreground.length; start++) {
      if (!foreground[start] || visited[start]) continue;
      let head = 0, tail = 0;
      let minX = width, minY = height, maxX = -1, maxY = -1;
      visited[start] = 1;
      queue[tail++] = start;
      while (head < tail) {
        const position = queue[head++];
        const x = position % width;
        const y = (position / width) | 0;
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
        for (let offsetY = -1; offsetY <= 1; offsetY++) {
          for (let offsetX = -1; offsetX <= 1; offsetX++) {
            if (offsetX === 0 && offsetY === 0) continue;
            const nextX = x + offsetX, nextY = y + offsetY;
            if (nextX < 0 || nextX >= width || nextY < 0 || nextY >= height) continue;
            const next = nextY * width + nextX;
            if (foreground[next] && !visited[next]) {
              visited[next] = 1;
              queue[tail++] = next;
            }
          }
        }
      }
      if (tail >= minArea) {
        components.push({ x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1, area: tail });
      }
    }
    const groups = groupNearbyComponents(components, mergeDistance);
    const largestArea = Math.max(0, ...groups.map(group => group.area));
    return groups
      .filter(group => group.area >= Math.max(minArea, largestArea * minRelativeArea))
      .sort((left, right) => left.y - right.y || left.x - right.x);
  }

  function loadImage(source, ImageClass = Image) {
    return new Promise((resolve, reject) => {
      const image = new ImageClass();
      image.onerror = () => reject(new Error("Could not decode the image."));
      image.onload = () => resolve(image);
      image.src = source;
    });
  }

  async function createRasterVariants(source, physicalSizeCm, resolutions = [150, 300, 600]) {
    if (typeof source !== "string" || !source.startsWith("data:image/") ||
        !Number.isFinite(physicalSizeCm) || physicalSizeCm <= 0 ||
        !Array.isArray(resolutions) || resolutions.some(dpi =>
          !Number.isInteger(dpi) || dpi < 1 || dpi > 2400
        )) {
      throw new TypeError("Expected an image data URL, a positive physical size, and valid DPI values.");
    }

    const image = await loadImage(source);
    const longestSourceSide = Math.max(image.naturalWidth, image.naturalHeight);
    const variants = {};
    for (const dpi of resolutions) {
      const maxDimension = Math.max(1, Math.ceil(physicalSizeCm * dpi / 2.54));
      const scale = Math.min(1, maxDimension / longestSourceSide);
      const width = Math.max(1, Math.round(image.naturalWidth * scale));
      const height = Math.max(1, Math.round(image.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("Could not create an image variant canvas.");
      context.drawImage(image, 0, 0, width, height);
      const data = canvas.toDataURL("image/png");
      const cleaned = removeWhitePixels(context.getImageData(0, 0, width, height));
      const output = context.createImageData(width, height);
      output.data.set(cleaned.data);
      context.putImageData(output, 0, 0);
      variants[dpi] = {
        data,
        kraftData: canvas.toDataURL("image/png"),
        width,
        height
      };
      await new Promise(resolve => window.setTimeout(resolve, 0));
    }
    return variants;
  }

  function removeWhitePixels(imageData, threshold = 245) {
    const { width, height, data } = imageData;
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 ||
        data.length !== width * height * 4 || !Number.isFinite(threshold) || threshold < 0 || threshold > 255) {
      throw new TypeError("Expected valid RGBA image data and a threshold from 0 to 255.");
    }
    const result = new Uint8ClampedArray(data);
    const range = 255 - threshold;
    for (let offset = 0; offset < result.length; offset += 4) {
      const whiteness = Math.min(result[offset], result[offset + 1], result[offset + 2]);
      if (whiteness > threshold) {
        result[offset + 3] = Math.round(result[offset + 3] * (255 - whiteness) / range);
      }
    }
    return { width, height, data: result };
  }

  async function removeWhiteFromImage(source, threshold = 245, maxDimension = 1800) {
    const image = await loadImage(source);
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Could not create an image processing canvas.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const cleaned = removeWhitePixels(context.getImageData(0, 0, canvas.width, canvas.height), threshold);
    const output = context.createImageData(cleaned.width, cleaned.height);
    output.data.set(cleaned.data);
    context.putImageData(output, 0, 0);
    return canvas.toDataURL("image/png");
  }

  async function analyzeSplitImage(source, {
    maxDimension = 1800, tolerance = 58, minArea = 4, minRelativeArea = .015, mergeDistanceRatio = .06
  } = {}) {
    const image = await loadImage(source);
    const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Could not create an image processing canvas.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const frame = removeConnectedBackground(context.getImageData(0, 0, canvas.width, canvas.height));
    const components = findForegroundComponents(frame, {
      tolerance,
      minArea,
      minRelativeArea,
      mergeDistance: Math.max(canvas.width, canvas.height) * mergeDistanceRatio
    });
    return { frame, width: canvas.width, height: canvas.height, components };
  }

  async function previewSplitImage(source, options = {}) {
    const { width, height, components } = await analyzeSplitImage(source, options);
    return { width, height, components };
  }

  async function splitImage(source, { padding = 3, ...options } = {}) {
    const { frame, width, height, components } = await analyzeSplitImage(source, options);
    if (components.length < 2) return [];

    return components.map((component, index) => {
      const left = Math.max(0, component.x - padding);
      const top = Math.max(0, component.y - padding);
      const right = Math.min(width, component.x + component.width + padding);
      const bottom = Math.min(height, component.y + component.height + padding);
      const part = document.createElement("canvas");
      part.width = right - left;
      part.height = bottom - top;
      const partContext = part.getContext("2d");
      if (!partContext) throw new Error("Could not create an image crop canvas.");
      const crop = partContext.createImageData(part.width, part.height);
      for (let y = 0; y < part.height; y++) {
        const sourceStart = ((top + y) * width + left) * 4;
        crop.data.set(frame.data.subarray(sourceStart, sourceStart + part.width * 4), y * part.width * 4);
      }
      partContext.putImageData(crop, 0, 0);
      return {
        name: `part-${index + 1}.png`,
        data: part.toDataURL("image/png"),
        width: part.width,
        height: part.height
      };
    });
  }

  window.PaperfolkImageProcessing = Object.freeze({
    createRasterVariants, findForegroundComponents, previewSplitImage, removeConnectedBackground,
    removeWhiteFromImage, removeWhitePixels, splitImage
  });
})();
