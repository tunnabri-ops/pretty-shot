export const ASPECTS = {
  auto: { label: 'Auto', ratio: null },
  '16:9': { label: '16:9', ratio: 16 / 9 },
  '1:1': { label: '1:1', ratio: 1 },
  '4:5': { label: '4:5', ratio: 4 / 5 },
  twitter: { label: 'Twitter / X', width: 1600, height: 900 },
  og: { label: 'Open Graph', width: 1200, height: 630 },
};

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function normalizeImageSize(width, height, maxDimension = 1600) {
  const safeWidth = Math.max(1, Number(width) || 1);
  const safeHeight = Math.max(1, Number(height) || 1);
  const scale = Math.min(1, maxDimension / Math.max(safeWidth, safeHeight));

  return {
    width: Math.max(1, Math.round(safeWidth * scale)),
    height: Math.max(1, Math.round(safeHeight * scale)),
    scale,
  };
}

export function frameBarHeight(contentWidth) {
  return clamp(Math.round(contentWidth * 0.045), 34, 64);
}

function fitContent(image, padding, canvas, frame) {
  const availableWidth = Math.max(80, canvas.width - padding * 2);
  const availableHeight = Math.max(80, canvas.height - padding * 2);

  const measure = (scale) => {
    const width = image.width * scale;
    const barHeight = frame ? frameBarHeight(width) : 0;
    return {
      width,
      height: image.height * scale + barHeight,
      barHeight,
      scale,
    };
  };

  // The frame bar has a minimum height, so a single proportional scale can
  // overshoot by a few pixels. Binary search keeps the fit exact.
  let low = 0;
  let high = 2;
  for (let i = 0; i < 48; i += 1) {
    const scale = (low + high) / 2;
    const candidate = measure(scale);
    if (candidate.width <= availableWidth && candidate.height <= availableHeight) {
      low = scale;
    } else {
      high = scale;
    }
  }

  return measure(low);
}

/**
 * Work out the output canvas and where the screenshot sits inside it.
 * Padding is measured in output pixels at 1x. Fixed-size formats
 * (Twitter/X and Open Graph) scale the screenshot to fit; ratio formats
 * keep the screenshot size and grow the background around it.
 */
export function computeLayout({
  imageWidth,
  imageHeight,
  padding = 96,
  aspect = 'auto',
  frame = false,
}) {
  const image = normalizeImageSize(imageWidth, imageHeight);
  const safePadding = clamp(Number(padding) || 0, 0, 320);
  const format = ASPECTS[aspect] || ASPECTS.auto;

  let canvas;
  let content;

  if (format.width && format.height) {
    canvas = { width: format.width, height: format.height };
    content = fitContent(image, safePadding, canvas, frame);
  } else {
    const barHeight = frame ? frameBarHeight(image.width) : 0;
    content = {
      width: image.width,
      height: image.height + barHeight,
      barHeight,
      scale: 1,
    };

    const paddedWidth = content.width + safePadding * 2;
    const paddedHeight = content.height + safePadding * 2;

    if (!format.ratio) {
      canvas = { width: paddedWidth, height: paddedHeight };
    } else if (paddedWidth / paddedHeight < format.ratio) {
      canvas = {
        width: Math.round(paddedHeight * format.ratio),
        height: paddedHeight,
      };
    } else {
      canvas = {
        width: paddedWidth,
        height: Math.round(paddedWidth / format.ratio),
      };
    }
  }

  const contentX = (canvas.width - content.width) / 2;
  const contentY = (canvas.height - content.height) / 2;
  const drawnImageHeight = content.height - content.barHeight;

  return {
    width: Math.round(canvas.width),
    height: Math.round(canvas.height),
    padding: safePadding,
    aspect,
    content: {
      x: contentX,
      y: contentY,
      width: content.width,
      height: content.height,
    },
    image: {
      x: contentX,
      y: contentY + content.barHeight,
      width: content.width,
      height: drawnImageHeight,
    },
    frameBarHeight: content.barHeight,
    imageScale: image.scale * content.scale,
  };
}

export function exportDimensions(layout, scale = 1) {
  const safeScale = clamp(Number(scale) || 1, 0.25, 4);
  return {
    width: Math.round(layout.width * safeScale),
    height: Math.round(layout.height * safeScale),
    scale: safeScale,
  };
}

export function gradientEndpoints(width, height, angleDegrees = 135) {
  const angle = ((Number(angleDegrees) || 0) * Math.PI) / 180;
  const centerX = width / 2;
  const centerY = height / 2;
  const length = Math.hypot(width, height) / 2;
  // Match CSS linear-gradient angles: 0deg points up, 90deg points right.
  const dx = Math.sin(angle) * length;
  const dy = -Math.cos(angle) * length;

  return {
    x1: centerX - dx,
    y1: centerY - dy,
    x2: centerX + dx,
    y2: centerY + dy,
  };
}

export function shadowSettings(strength = 45) {
  const value = clamp(Number(strength) || 0, 0, 100) / 100;
  return {
    blur: Math.round(12 + value * 72),
    offsetY: Math.round(6 + value * 34),
    alpha: Number((0.08 + value * 0.3).toFixed(3)),
  };
}

export function radiusFor(contentWidth, requestedRadius) {
  return clamp(Number(requestedRadius) || 0, 0, Math.min(96, contentWidth / 2));
}
