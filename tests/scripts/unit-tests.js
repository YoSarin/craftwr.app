describe("Unit | PaperfolkPattern.randomGenerator", () => {
  it("returns repeatable values for the same seed", () => {
    const first = PaperfolkPattern.randomGenerator(42);
    const second = PaperfolkPattern.randomGenerator(42);
    const values = Array.from({ length: 5 }, () => first());

    expect(values.every(value => value >= 0 && value < 1)).toBeTrue();
    expect(values).toEqual(Array.from({ length: 5 }, () => second()));
  });
});

describe("Unit | PaperfolkImageProcessing.removeWhitePixels", () => {
  it("makes white pixels transparent while preserving colored pixels", () => {
    const result = PaperfolkImageProcessing.removeWhitePixels({
      width: 3,
      height: 1,
      data: new Uint8ClampedArray([
        255, 255, 255, 255,
        250, 250, 250, 255,
        220, 40, 35, 255
      ])
    });

    expect(result.data[3]).toBe(0);
    expect(result.data[7]).toBeGreaterThan(0);
    expect(result.data[7]).toBeLessThan(255);
    expect(result.data[11]).toBe(255);
  });
});

describe("Unit | PaperfolkImageProcessing.removeConnectedBackground", () => {
  it("removes edge-connected backdrop but preserves enclosed light and pale subject colors", () => {
    const width = 5, height = 5;
    const data = new Uint8ClampedArray(width * height * 4);
    for (let position = 0; position < width * height; position++) {
      data.set([255, 255, 255, 255], position * 4);
    }
    const setPixel = (x, y, color) => data.set(color, (y * width + x) * 4);
    setPixel(1, 1, [80, 80, 80, 255]);
    setPixel(2, 1, [80, 80, 80, 255]);
    setPixel(3, 1, [80, 80, 80, 255]);
    setPixel(1, 2, [80, 80, 80, 255]);
    setPixel(3, 2, [80, 80, 80, 255]);
    setPixel(1, 3, [80, 80, 80, 255]);
    setPixel(2, 3, [80, 80, 80, 255]);
    setPixel(3, 3, [80, 80, 80, 255]);
    setPixel(2, 2, [240, 225, 225, 255]);
    setPixel(0, 2, [240, 225, 225, 255]);
    const result = PaperfolkImageProcessing.removeConnectedBackground({ width, height, data });

    expect(result.data[3]).toBe(0);
    expect(result.data[(2 * width + 2) * 4 + 3]).toBe(255);
    expect(result.data[(2 * width) * 4 + 3]).toBe(255);
    expect([...result.data.slice((2 * width + 2) * 4, (2 * width + 2) * 4 + 3)])
      .toEqual([240, 225, 225]);
  });
});

describe("Unit | PaperfolkPattern asset shares", () => {
  it("equalizes shares across all images", () => {
    const assets = [{ ratio: 80 }, { ratio: 10 }, { ratio: 10 }];

    PaperfolkPattern.equalizeAssetShares(assets);

    expect(assets.map(asset => asset.ratio)).toEqual([34, 33, 33]);
  });

  it("normalizes image shares to exactly 100 percent", () => {
    const assets = [{ ratio: 1 }, { ratio: 1 }, { ratio: 1 }];

    PaperfolkPattern.normalizeAssetShares(assets);

    expect(assets.map(asset => asset.ratio)).toEqual([34, 33, 33]);
    expect(assets.reduce((total, asset) => total + asset.ratio, 0)).toBe(100);
  });

  it("redistributes the remaining percentage when an image share changes", () => {
    const assets = [{ ratio: 50 }, { ratio: 30 }, { ratio: 20 }];

    PaperfolkPattern.setAssetShare(assets, 0, 80);

    expect(assets.map(asset => asset.ratio)).toEqual([80, 12, 8]);
    expect(assets.reduce((total, asset) => total + asset.ratio, 0)).toBe(100);
  });

  it("keeps a single image at 100 percent", () => {
    const assets = [{ ratio: 100 }];

    PaperfolkPattern.setAssetShare(assets, 0, 25);

    expect(assets[0].ratio).toBe(100);
  });

  it("excludes only-once images from share normalization and equalization", () => {
    const assets = [
      { ratio: 20 },
      { ratio: 80, onlyOnce: true },
      { ratio: 80 }
    ];

    PaperfolkPattern.normalizeAssetShares(assets);
    expect(assets.map(asset => asset.ratio)).toEqual([20, 0, 80]);

    PaperfolkPattern.equalizeAssetShares(assets);
    expect(assets.map(asset => asset.ratio)).toEqual([50, 0, 50]);

    PaperfolkPattern.setAssetShare(assets, 0, 70);
    expect(assets.map(asset => asset.ratio)).toEqual([70, 0, 30]);
    expect(assets.filter(asset => !asset.onlyOnce).reduce((sum, asset) => sum + asset.ratio, 0)).toBe(100);
  });
});

describe("Unit | PaperfolkPattern.generateBackground", () => {
  const colors = ["#3b684f", "#bb5c53", "#e7d8b8", "#f7f4e9"];

  it("returns no motifs for a plain background", () => {
    const regular = PaperfolkPattern.generateBackground({
      width: 60, height: 100, motif: "plain", layout: "regular", colors
    });
    const scattered = PaperfolkPattern.generateBackground({
      width: 60, height: 100, motif: "plain", layout: "random", colors
    });

    expect(regular).toBe("");
    expect(scattered).toBe("");
  });

  it("keeps a uniform repeat consistent across shuffle seeds", () => {
    const options = { width: 60, height: 100, motif: "christmas", layout: "regular", density: 58, colors };

    expect(PaperfolkPattern.generateBackground({ ...options, seed: 1 }))
      .toBe(PaperfolkPattern.generateBackground({ ...options, seed: 2 }));
  });

  it("makes scattered patterns repeatable per seed and change with a new seed", () => {
    const options = { width: 60, height: 100, motif: "hearts", layout: "random", density: 58, colors };
    const first = PaperfolkPattern.generateBackground({ ...options, seed: 1 });

    expect(first).toBe(PaperfolkPattern.generateBackground({ ...options, seed: 1 }));
    expect(first).not.toBe(PaperfolkPattern.generateBackground({ ...options, seed: 2 }));
  });

  it("increases the number of motifs as background density increases", () => {
    const options = { width: 60, height: 100, motif: "botanical", layout: "regular", colors };
    const airy = PaperfolkPattern.generateBackground({ ...options, density: 10 });
    const dense = PaperfolkPattern.generateBackground({ ...options, density: 90 });

    expect(dense.length).toBeGreaterThan(airy.length);
  });

  it("rejects non-positive dimensions", () => {
    expect(() => PaperfolkPattern.generateBackground({
      width: 0, height: 10, motif: "christmas", colors
    })).toThrowError(RangeError);
  });
});

describe("Unit | PaperfolkPattern.placeAssets", () => {
  const assets = [{ data: "data:image/png;base64,AA==", width: 1, height: 1 }];

  it("returns no markup for an empty asset list", () => {
    expect(PaperfolkPattern.placeAssets({ width: 60, height: 100, assets: [] })).toBe("");
  });

  it("keeps regular image placements upright", () => {
    const markup = PaperfolkPattern.placeAssets({
      width: 60, height: 100, assets, seed: 4
    });
    const rotations = [...markup.matchAll(/transform="rotate\(([^ ]+)/g)].map(match => match[1]);

    expect(rotations.length).toBeGreaterThan(0);
    expect(rotations.every(rotation => rotation === "0.0")).toBeTrue();
  });

  it("places more images as picture spacing decreases", () => {
    const options = { width: 60, height: 100, assets, seed: 4 };
    const count = markup => (markup.match(/<use /g) || []).length;

    expect(count(PaperfolkPattern.placeAssets({ ...options, pictureSpacing: 0 })))
      .toBeGreaterThan(count(PaperfolkPattern.placeAssets({ ...options, pictureSpacing: 10 })));
  });

  it("uses global image scale to change image size and pattern density", () => {
    const options = {
      width: 60, height: 100, picturePattern: "square", pictureSpacing: 2,
      assets, seed: 4
    };
    const markupAtScale = scale => PaperfolkPattern.placeAssets({ ...options, globalImageScale: scale });
    const count = markup => (markup.match(/<use /g) || []).length;
    const firstWidth = markup => Number(markup.match(/<use [^>]*width="([\d.]+)"/)[1]);
    const small = markupAtScale(50);
    const standard = markupAtScale(100);

    expect(firstWidth(small)).toBeCloseTo(firstWidth(standard) * .5, 1);
    expect(count(small)).toBeGreaterThan(count(standard));
  });

  it("embeds each image once and reuses it across every placement", () => {
    const data = `data:image/png;base64,${"A".repeat(300000)}`;
    const markup = PaperfolkPattern.placeAssets({
      width: 60, height: 100, pictureSpacing: 2, seed: 4,
      assets: [{ data, width: 1024, height: 768, ratio: 100 }]
    });

    expect((markup.match(/<image /g) || []).length).toBe(1);
    expect(markup).toContain('id="craftwr-app-image-0"');
    expect(markup).toContain('href="#craftwr-app-image-0"');
    expect(markup).not.toContain("paperfolk");
    expect((markup.match(/<use /g) || []).length).toBeGreaterThan(100);
    expect(markup.split(data).length - 1).toBe(1);
    expect(markup.length).toBeLessThan(data.length + 50000);
  });

  it("supports grid, honeycomb, and skewed regular placements", () => {
    const options = {
      width: 60, height: 45, assets, pictureSpacing: 2, seed: 4
    };
    const positions = layout => [...PaperfolkPattern.placeAssets({ ...options, picturePattern: layout }).matchAll(
      /transform="rotate\([^ ]+ ([\d.-]+) ([\d.-]+)\)"/g
    )].map(match => ({ x: Number(match[1]), y: Number(match[2]) }));
    const grid = positions("square");
    const honeycomb = positions("honeycomb");
    const skewed = positions("skewed");
    const scatter = positions("random");
    expect(grid.length).toBeGreaterThan(0);
    expect(grid).not.toEqual(honeycomb);
    expect(grid).not.toEqual(skewed);
    expect(scatter).not.toEqual(grid);
  });

  it("uses hexagonal spacing for honeycomb rows", () => {
    const markup = PaperfolkPattern.placeAssets({
      width: 60, height: 45, picturePattern: "honeycomb", pictureSpacing: 2, seed: 4,
      assets: [{ data: "asset", width: 1, height: 1, ratio: 100 }]
    });
    const points = [...markup.matchAll(/transform="rotate\([\d.-]+ ([\d.-]+) ([\d.-]+)\)"/g)]
      .map(match => ({ x: Number(match[1]), y: Number(match[2]) }));
    const rows = [...new Set(points.map(point => point.y))].sort((a, b) => a - b);
    const firstRow = [...new Set(points.filter(point => point.y === rows[0]).map(point => point.x))].sort((a, b) => a - b);
    const secondRow = [...new Set(points.filter(point => point.y === rows[1]).map(point => point.x))].sort((a, b) => a - b);
    const horizontalStep = firstRow[1] - firstRow[0];
    const verticalStep = rows[1] - rows[0];

    expect(verticalStep).toBeCloseTo(horizontalStep * Math.sqrt(3) / 2, 1);
    expect(Math.abs(secondRow[0] - firstRow[0])).toBeCloseTo(horizontalStep / 2, 1);
  });

  it("uses share values as relative weights when distributing regular placements", () => {
    const options = {
      width: 60, height: 45, pictureSpacing: 2, seed: 4,
      picturePattern: "square",
      assets: [
        { data: "first", width: 1, height: 1, ratio: 3 },
        { data: "second", width: 1, height: 1, ratio: 1 }
      ]
    };
    const images = [...PaperfolkPattern.placeAssets(options).matchAll(/<use href="#craftwr-app-image-(\d+)"/g)];
    const firstCount = images.filter(match => match[1] === "0").length;
    const secondCount = images.filter(match => match[1] === "1").length;

    expect(firstCount / (firstCount + secondCount)).toBeCloseTo(.75, 1);
  });

  it("randomizes image placements while keeping them reproducible per seed", () => {
    const options = {
      width: 60, height: 45, pictureSpacing: 2, seed: 4,
      picturePattern: "square",
      assets: ["first", "second", "third"].map(data => ({ data, width: 1, height: 1, ratio: 50 }))
    };
    const sameOrder = PaperfolkPattern.placeAssets(options);
    const randomOrder = PaperfolkPattern.placeAssets({ ...options, imageOrder: "random" });

    expect(randomOrder).not.toBe(sameOrder);
    expect(PaperfolkPattern.placeAssets({ ...options, imageOrder: "random" })).toBe(randomOrder);
    const assigned = [...randomOrder.matchAll(/<use href="#craftwr-app-image-(\d+)"/g)].map(match => match[1]);
    expect(assigned.some((image, index) => image === assigned[index + 1])).toBeTrue();
  });

  it("keeps random image bounds separated by the requested spacing", () => {
    const markup = PaperfolkPattern.placeAssets({
      width: 60, height: 100, picturePattern: "random", pictureSpacing: 3,
      seed: 19,
      assets: [
        { data: "square", width: 1, height: 1, ratio: 50, customScale: true, scaleMin: 80, scaleMax: 130, allowRotation: true },
        { data: "landscape", width: 2, height: 1, ratio: 50, customScale: true, scaleMin: 80, scaleMax: 130, allowRotation: true }
      ]
    });
    const images = [...markup.matchAll(/<use [^>]*x="([\d.-]+)" y="([\d.-]+)" width="([\d.]+)" height="([\d.]+)"[^>]*transform="rotate\(([\d.-]+) ([\d.-]+) ([\d.-]+)\)"/g)]
      .map(match => {
        const width = Number(match[3]), height = Number(match[4]);
        const radians = Number(match[5]) * Math.PI / 180;
        return {
          x: Number(match[6]), y: Number(match[7]),
          halfWidth: (Math.abs(width * Math.cos(radians)) + Math.abs(height * Math.sin(radians))) / 2,
          halfHeight: (Math.abs(width * Math.sin(radians)) + Math.abs(height * Math.cos(radians))) / 2
        };
      });

    expect(images.length).toBeGreaterThan(5);
    for (let first = 0; first < images.length; first++) {
      for (let second = first + 1; second < images.length; second++) {
        const a = images[first], b = images[second];
        const gapX = Math.max(0, Math.abs(a.x - b.x) - a.halfWidth - b.halfWidth);
        const gapY = Math.max(0, Math.abs(a.y - b.y) - a.halfHeight - b.halfHeight);
        const distance = Math.hypot(gapX, gapY);
        expect(gapX === 0 && gapY === 0).toBeFalse();
        expect(distance).toBeGreaterThanOrEqual(2.98);
      }
    }
  });

  it("places only-once images once and does not place zero-share images", () => {
    const markup = PaperfolkPattern.placeAssets({
      width: 60, height: 45, pictureSpacing: 2, seed: 4,
      assets: [
        { data: "once", width: 1, height: 1, ratio: 100, onlyOnce: true },
        { data: "disabled", width: 1, height: 1, ratio: 0 },
        { data: "repeat", width: 1, height: 1, ratio: 100 }
      ]
    });

    expect((markup.match(/<use href="#craftwr-app-image-0"/g) || []).length).toBe(1);
    const onceImage = markup.match(/<use href="#craftwr-app-image-0"[^>]+>/)[0];
    const x = Number(onceImage.match(/ x="([\d.-]+)"/)[1]);
    const y = Number(onceImage.match(/ y="([\d.-]+)"/)[1]);
    const imageWidth = Number(onceImage.match(/ width="([\d.-]+)"/)[1]);
    const imageHeight = Number(onceImage.match(/ height="([\d.-]+)"/)[1]);
    expect(x).toBeGreaterThanOrEqual(0);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(x + imageWidth).toBeLessThanOrEqual(60);
    expect(y + imageHeight).toBeLessThanOrEqual(45);
    expect(markup).not.toContain('href="disabled"');
    expect((markup.match(/<use href="#craftwr-app-image-2"/g) || []).length).toBeGreaterThan(1);

    const crowdedMarkup = PaperfolkPattern.placeAssets({
      width: 20, height: 20, picturePattern: "random", globalImageScale: 200,
      pictureSpacing: 0, seed: 4,
      assets: [
        { data: "once-a", width: 1, height: 1, onlyOnce: true },
        { data: "once-b", width: 1, height: 1, onlyOnce: true }
      ]
    });
    expect((crowdedMarkup.match(/<use href="#craftwr-app-image-0"/g) || []).length).toBe(1);
    expect((crowdedMarkup.match(/<use href="#craftwr-app-image-1"/g) || []).length).toBe(1);
  });

  it("keeps rotation disabled unless an asset allows it", () => {
    const options = {
      width: 60, height: 45, pictureSpacing: 2, seed: 4,
      assets: [{ data: "asset", width: 1, height: 1, ratio: 100 }]
    };
    const rotations = markup => [...markup.matchAll(/transform="rotate\(([^ ]+)/g)].map(match => Number(match[1]));
    expect(rotations(PaperfolkPattern.placeAssets(options)).every(rotation => rotation === 0)).toBeTrue();
    expect(rotations(PaperfolkPattern.placeAssets({
      ...options, assets: [{ ...options.assets[0], allowRotation: true }]
    })).some(rotation => rotation !== 0)).toBeTrue();
  });

  it("chooses a new scale independently for each occurrence within the asset range", () => {
    const markup = PaperfolkPattern.placeAssets({
      width: 60, height: 45, pictureSpacing: 2, seed: 12,
      assets: [{ data: "asset", width: 1, height: 1, ratio: 100, scaleMin: 50, scaleMax: 150, customScale: true }]
    });
    const widths = [...markup.matchAll(/<use [^>]*width="([\d.]+)"/g)].map(match => Number(match[1]));
    const nominalSize = 5;

    expect(widths.length).toBeGreaterThan(2);
    expect(new Set(widths).size).toBeGreaterThan(1);
    expect(widths.every(width => width >= nominalSize * .5 - .01 && width <= nominalSize * 1.5 + .01)).toBeTrue();
  });

  it("extends picture placements through every paper edge", () => {
    const markup = PaperfolkPattern.placeAssets({
      width: 60, height: 45, picturePattern: "square",
      pictureSpacing: 2, seed: 4, assets: [{ data: "asset", width: 1, height: 1, ratio: 100 }]
    });
    const images = [...markup.matchAll(/<use [^>]*x="([\d.-]+)" y="([\d.-]+)" width="([\d.]+)" height="([\d.]+)"[^>]*transform="rotate\([\d.-]+ ([\d.-]+) ([\d.-]+)\)"/g)]
      .map(match => ({
        x: Number(match[1]), y: Number(match[2]), width: Number(match[3]), height: Number(match[4]),
        centerX: Number(match[5]), centerY: Number(match[6])
      }));

    expect(images.some(image => image.x < 0 && image.x + image.width > 0)).toBeTrue();
    expect(images.some(image => image.x < 60 && image.x + image.width > 60)).toBeTrue();
    expect(images.some(image => image.y < 0 && image.y + image.height > 0)).toBeTrue();
    expect(images.some(image => image.y < 45 && image.y + image.height > 45)).toBeTrue();
  });

  it("keeps the first and last regular rows on the same vertical spacing as interior rows", () => {
    const markup = PaperfolkPattern.placeAssets({
      width: 60, height: 45, picturePattern: "square",
      pictureSpacing: 2, seed: 4, assets: [{ data: "asset", width: 1, height: 1, ratio: 100 }]
    });
    const centers = [...markup.matchAll(/transform="rotate\([\d.-]+ [\d.-]+ ([\d.-]+)\)"/g)]
      .map(match => Number(match[1]));
    const rows = [...new Set(centers)].sort((a, b) => a - b);
    const gaps = rows.slice(1).map((row, index) => Number((row - rows[index]).toFixed(2)));

    expect(rows[0]).toBeLessThan(0);
    expect(rows[rows.length - 1]).toBeGreaterThan(45);
    expect(new Set(gaps).size).toBe(1);
  });

  it("adjusts the skewed pattern using its skew amount", () => {
    const options = {
      width: 60, height: 45, picturePattern: "skewed", pictureSpacing: 2, seed: 4,
      assets: [{ data: "asset", width: 1, height: 1, ratio: 100 }]
    };
    const positions = skewAmount => [...PaperfolkPattern.placeAssets({ ...options, skewAmount })
      .matchAll(/transform="rotate\([\d.-]+ ([\d.-]+) ([\d.-]+)\)"/g)]
      .map(match => ({ x: Number(match[1]), y: Number(match[2]) }));
    const low = positions(10);
    const high = positions(40);

    expect(high).not.toEqual(low);
    expect(high.find(point => point.y > 0).x).toBeGreaterThan(low.find(point => point.y > 0).x);
  });

  it("keeps every skewed row spanning the paper at maximum skew", () => {
    const markup = PaperfolkPattern.placeAssets({
      width: 60, height: 100, picturePattern: "skewed", skewAmount: 50, pictureSpacing: 2, seed: 4,
      assets: [{ data: "asset", width: 1, height: 1, ratio: 100 }]
    });
    const points = [...markup.matchAll(/transform="rotate\([\d.-]+ ([\d.-]+) ([\d.-]+)\)"/g)]
      .map(match => ({ x: Number(match[1]), y: Number(match[2]) }));
    const rows = [...new Set(points.map(point => point.y))];
    for (const y of rows) {
      const row = points.filter(point => point.y === y);
      expect(Math.min(...row.map(point => point.x))).toBeLessThan(0);
      expect(Math.max(...row.map(point => point.x))).toBeGreaterThan(60);
    }
  });

  it("fills the lower paper edge with vertically dense honeycomb rows", () => {
    const width = 60, height = 240, pictureSpacing = 2;
    const markup = PaperfolkPattern.placeAssets({
      width, height, picturePattern: "honeycomb",
      pictureSpacing, seed: 4, assets: [{ data: "asset", width: 1, height: 1, ratio: 100 }]
    });
    const positions = [...markup.matchAll(/transform="rotate\([\d.-]+ ([\d.-]+) ([\d.-]+)\)"/g)]
      .map(match => ({ x: Number(match[1]), y: Number(match[2]) }));
    const interiorRows = positions.filter(point => point.x > 0 && point.x < width && point.y > 0 && point.y < height);
    const horizontalStep = width / Math.floor(width / (5 + pictureSpacing));
    const verticalStep = horizontalStep * Math.sqrt(3) / 2;

    const lastInteriorRow = Math.max(...interiorRows.map(point => point.y));
    expect(lastInteriorRow).toBeLessThanOrEqual(height);
    expect(height - lastInteriorRow).toBeLessThanOrEqual(verticalStep + .01);
  });
});

describe("Unit | PaperfolkImageProcessing.findForegroundComponents", () => {
  function spriteSheet() {
    const width = 32, height = 20;
    const data = new Uint8ClampedArray(width * height * 4);
    for (let position = 0; position < width * height; position++) {
      data.set([255, 255, 255, 255], position * 4);
    }
    for (let y = 4; y < 9; y++) {
      for (let x = 3; x < 8; x++) data.set([220, 30, 30, 255], (y * width + x) * 4);
      for (let x = 21; x < 26; x++) data.set([30, 70, 220, 255], (y * width + x) * 4);
    }
    return { width, height, data };
  }

  function threeSceneSheet() {
    const width = 1029, height = 768;
    const data = new Uint8ClampedArray(width * height * 4);
    for (let position = 0; position < width * height; position++) {
      data.set([255, 255, 255, 255], position * 4);
    }
    const block = (x, y, blockWidth, blockHeight, color) => {
      for (let row = y; row < y + blockHeight; row++) {
        for (let column = x; column < x + blockWidth; column++) {
          data.set(color, (row * width + column) * 4);
        }
      }
    };
    const red = [180, 50, 40, 255], blue = [40, 90, 160, 255], green = [80, 110, 75, 255];
    block(130, 100, 70, 120, red);
    block(230, 90, 70, 120, green);
    block(180, 235, 70, 32, blue);
    block(555, 215, 70, 120, red);
    block(675, 120, 110, 180, green);
    block(835, 110, 100, 180, blue);
    block(420, 610, 80, 80, red);
    block(555, 545, 90, 150, green);
    block(695, 560, 105, 160, blue);
    block(960, 735, 50, 5, [50, 50, 50, 255]);
    block(40, 500, 8, 8, [30, 30, 30, 255]);
    return { width, height, data };
  }

  function twoSceneSheet() {
    const width = 1029, height = 768;
    const data = new Uint8ClampedArray(width * height * 4);
    for (let position = 0; position < width * height; position++) {
      data.set([255, 255, 255, 255], position * 4);
    }
    const block = (x, y, blockWidth, blockHeight, color) => {
      for (let row = y; row < y + blockHeight; row++) {
        for (let column = x; column < x + blockWidth; column++) {
          data.set(color, (row * width + column) * 4);
        }
      }
    };
    block(80, 100, 60, 120, [180, 50, 40, 255]);
    block(155, 80, 60, 110, [80, 110, 75, 255]);
    block(130, 220, 65, 80, [40, 90, 160, 255]);
    block(550, 350, 90, 130, [180, 50, 40, 255]);
    block(670, 300, 80, 140, [80, 110, 75, 255]);
    block(790, 330, 100, 150, [40, 90, 160, 255]);
    block(640, 455, 80, 80, [180, 50, 40, 255]);
    block(960, 735, 50, 5, [50, 50, 50, 255]);
    return { width, height, data };
  }

  it("detects separate foreground clusters and returns their bounds", () => {
    const components = PaperfolkImageProcessing.findForegroundComponents(spriteSheet());

    expect(components).toEqual([
      { x: 3, y: 4, width: 5, height: 5, area: 25 },
      { x: 21, y: 4, width: 5, height: 5, area: 25 }
    ]);
  });

  it("groups diagonally touching pixels into one component", () => {
    const image = spriteSheet();
    image.data.set([220, 30, 30, 255], (9 * image.width + 8) * 4);

    expect(PaperfolkImageProcessing.findForegroundComponents(image)).toHaveSize(2);
  });

  it("ignores small isolated noise", () => {
    const image = spriteSheet();
    image.data.set([0, 0, 0, 255], (15 * image.width + 15) * 4);

    expect(PaperfolkImageProcessing.findForegroundComponents(image)).toHaveSize(2);
  });

  it("finds separate images on a transparent sprite sheet", () => {
    const image = spriteSheet();
    for (let position = 0; position < image.width * image.height; position++) {
      if (image.data[position * 4 + 3] === 255 &&
          image.data[position * 4] === 255 &&
          image.data[position * 4 + 1] === 255) {
        image.data[position * 4 + 3] = 0;
      }
    }

    expect(PaperfolkImageProcessing.findForegroundComponents(image)).toHaveSize(2);
  });

  it("groups a multi-scene illustration into three clusters and drops a small signature", () => {
    const image = threeSceneSheet();
    const components = PaperfolkImageProcessing.findForegroundComponents(image, {
      mergeDistance: Math.max(image.width, image.height) * .06,
      minRelativeArea: .015
    });

    expect(components).toHaveSize(3);
    expect(components.map(({ x, y }) => ({ x, y }))).toEqual([
      { x: 130, y: 90 },
      { x: 555, y: 110 },
      { x: 420, y: 545 }
    ]);
  });

  it("keeps two spatially separated illustrations as two clusters", () => {
    const image = twoSceneSheet();
    const components = PaperfolkImageProcessing.findForegroundComponents(image, {
      mergeDistance: Math.max(image.width, image.height) * .06,
      minRelativeArea: .015
    });

    expect(components).toHaveSize(2);
    expect(components[0].x).toBeLessThan(components[1].x);
  });
});
