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

function fitContent(image, padding, canvas, frame, reservedHeight = 0) {
  const availableWidth = Math.max(80, canvas.width - padding * 2);
  const availableHeight = Math.max(80, canvas.height - padding * 2 - reservedHeight);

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
 * Height reserved for a headline above or below the screenshot: the text
 * lines plus a gap between the text and the screenshot. Returns null when
 * there is no text to show.
 */
export function textBlock({ lineCount = 0, fontSize = 56, position = 'above' } = {}) {
  const lines = Math.max(0, Math.floor(Number(lineCount) || 0));
  if (lines === 0 || (position !== 'above' && position !== 'below')) return null;

  const size = clamp(Number(fontSize) || 56, 16, 160);
  const lineHeight = Math.round(size * 1.15);
  const gap = Math.round(size * 0.55);
  return {
    position,
    fontSize: size,
    lineCount: lines,
    lineHeight,
    gap,
    height: lines * lineHeight + gap,
  };
}

/** Horizontal inset for headline text inside a canvas of the given width. */
export function textInset(padding, canvasWidth) {
  return Math.min(Math.max(Number(padding) || 0, 24), canvasWidth / 4);
}

/** X coordinate to draw headline text at for the given alignment. */
export function textAnchorX(align, areaX, areaWidth) {
  if (align === 'left') return areaX;
  if (align === 'right') return areaX + areaWidth;
  return areaX + areaWidth / 2;
}

/**
 * Split text into lines that fit maxWidth. `measure` returns the rendered
 * width of a string, which keeps this usable from tests without a canvas.
 * Explicit line breaks are kept, and words longer than a line are broken
 * by character.
 */
export function wrapText(text, maxWidth, measure) {
  const limit = Math.max(1, Number(maxWidth) || 1);
  const lines = [];

  for (const paragraph of String(text ?? '').split('\n')) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;

    let line = '';
    const pushWord = (word) => {
      let rest = word;
      while (measure(rest) > limit && rest.length > 1) {
        let cut = rest.length - 1;
        while (cut > 1 && measure(rest.slice(0, cut)) > limit) cut -= 1;
        lines.push(rest.slice(0, cut));
        rest = rest.slice(cut);
      }
      return rest;
    };

    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (measure(candidate) <= limit) {
        line = candidate;
      } else {
        if (line) lines.push(line);
        line = pushWord(word);
      }
    }
    if (line) lines.push(line);
  }

  return lines;
}

/**
 * Rectangle for drawing an image so it covers the whole canvas, centered,
 * with the overflow cropped. `bleed` grows the rectangle on every side,
 * which keeps blurred edges from showing the canvas behind them.
 */
export function coverFit(imageWidth, imageHeight, canvasWidth, canvasHeight, bleed = 0) {
  const width = Math.max(1, Number(imageWidth) || 1);
  const height = Math.max(1, Number(imageHeight) || 1);
  const targetWidth = Math.max(1, Number(canvasWidth) || 1);
  const targetHeight = Math.max(1, Number(canvasHeight) || 1);
  const extra = clamp(Number(bleed) || 0, 0, 200);
  const scale = Math.max(
    (targetWidth + extra * 2) / width,
    (targetHeight + extra * 2) / height,
  );
  const drawnWidth = width * scale;
  const drawnHeight = height * scale;

  return {
    x: (targetWidth - drawnWidth) / 2,
    y: (targetHeight - drawnHeight) / 2,
    width: drawnWidth,
    height: drawnHeight,
    scale,
  };
}

/** Clamp background blur (px) and darken (percent) slider values. */
export function backgroundAdjust(blur = 0, darken = 0) {
  return {
    blur: clamp(Number(blur) || 0, 0, 40),
    darkenAlpha: clamp(Number(darken) || 0, 0, 85) / 100,
  };
}

/**
 * Work out the output canvas and where the screenshot sits inside it.
 * Padding is measured in output pixels at 1x. Fixed-size formats
 * (Twitter/X and Open Graph) scale the screenshot to fit; ratio formats
 * keep the screenshot size and grow the background around it. An optional
 * headline (`text`: { position, fontSize, lineCount }) reserves space
 * above or below the screenshot.
 */
export function computeLayout({
  imageWidth,
  imageHeight,
  padding = 96,
  aspect = 'auto',
  frame = false,
  text = null,
}) {
  const image = normalizeImageSize(imageWidth, imageHeight);
  const safePadding = clamp(Number(padding) || 0, 0, 320);
  const format = ASPECTS[aspect] || ASPECTS.auto;
  const block = text ? textBlock(text) : null;
  const reservedHeight = block ? block.height : 0;

  let canvas;
  let content;

  if (format.width && format.height) {
    canvas = { width: format.width, height: format.height };
    content = fitContent(image, safePadding, canvas, frame, reservedHeight);
  } else {
    const barHeight = frame ? frameBarHeight(image.width) : 0;
    content = {
      width: image.width,
      height: image.height + barHeight,
      barHeight,
      scale: 1,
    };

    const paddedWidth = content.width + safePadding * 2;
    const paddedHeight = content.height + reservedHeight + safePadding * 2;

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

  const stackHeight = content.height + reservedHeight;
  const stackY = (canvas.height - stackHeight) / 2;
  const contentX = (canvas.width - content.width) / 2;
  const contentY = block && block.position === 'above' ? stackY + reservedHeight : stackY;
  const drawnImageHeight = content.height - content.barHeight;

  let textRect = null;
  if (block) {
    const inset = textInset(safePadding, canvas.width);
    const y = block.position === 'above' ? stackY : stackY + content.height;
    textRect = {
      x: inset,
      y,
      width: canvas.width - inset * 2,
      height: block.height,
      // First line starts below the gap when the text sits under the shot.
      linesY: block.position === 'above' ? y : y + block.gap,
      lineHeight: block.lineHeight,
      position: block.position,
    };
  }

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
    text: textRect,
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
