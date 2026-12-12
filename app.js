import {
  backgroundAdjust,
  computeLayout,
  coverFit,
  exportDimensions,
  gradientEndpoints,
  radiusFor,
  shadowSettings,
  textAnchorX,
  textInset,
  wrapText,
} from './core.js';

const PRESETS = [
  ['Pine', '#0f3d33', '#2f7d5b', 135],
  ['Indigo', '#6366f1', '#ec4899', 135],
  ['Ocean', '#0ea5e9', '#2563eb', 135],
  ['Mint', '#34d399', '#0f766e', 140],
  ['Sunset', '#f59e0b', '#ef4444', 130],
  ['Grape', '#7c3aed', '#db2777', 145],
  ['Forest', '#14532d', '#65a30d', 135],
  ['Peach', '#fdba74', '#f472b6', 125],
  ['Sky', '#7dd3fc', '#a5b4fc', 140],
  ['Slate', '#334155', '#0f172a', 135],
  ['Lemon', '#facc15', '#84cc16', 130],
  ['Rose', '#fb7185', '#e11d48', 140],
];

const state = {
  image: null,
  imageWidth: 1280,
  imageHeight: 800,
  colorStart: '#0f3d33',
  colorEnd: '#2f7d5b',
  angle: 135,
  pattern: 'none',
  backgroundImage: null,
  backgroundBlur: 0,
  backgroundDarken: 0,
  titleText: '',
  titlePosition: 'above',
  titleAlign: 'center',
  titleColor: '#ffffff',
  titleSize: 56,
  titleLines: [],
  padding: 96,
  radius: 24,
  shadow: 45,
  browserFrame: false,
  frameTheme: 'light',
  aspect: 'auto',
  exportScale: 1,
  layout: null,
};

const els = {
  preview: document.querySelector('#preview'),
  stage: document.querySelector('#stage'),
  uploadBox: document.querySelector('#uploadBox'),
  fileInput: document.querySelector('#fileInput'),
  fileName: document.querySelector('#fileName'),
  sampleButton: document.querySelector('#sampleButton'),
  swatches: document.querySelector('#swatches'),
  colorStart: document.querySelector('#colorStart'),
  colorEnd: document.querySelector('#colorEnd'),
  angle: document.querySelector('#angle'),
  angleValue: document.querySelector('#angleValue'),
  pattern: document.querySelector('#pattern'),
  bgFileInput: document.querySelector('#bgFileInput'),
  bgRemoveButton: document.querySelector('#bgRemoveButton'),
  bgFileName: document.querySelector('#bgFileName'),
  bgBlur: document.querySelector('#bgBlur'),
  bgBlurValue: document.querySelector('#bgBlurValue'),
  bgDarken: document.querySelector('#bgDarken'),
  bgDarkenValue: document.querySelector('#bgDarkenValue'),
  titleText: document.querySelector('#titleText'),
  titlePositionButtons: document.querySelector('#titlePositionButtons'),
  titleAlignButtons: document.querySelector('#titleAlignButtons'),
  titleColor: document.querySelector('#titleColor'),
  titleSize: document.querySelector('#titleSize'),
  titleSizeValue: document.querySelector('#titleSizeValue'),
  padding: document.querySelector('#padding'),
  paddingValue: document.querySelector('#paddingValue'),
  radius: document.querySelector('#radius'),
  radiusValue: document.querySelector('#radiusValue'),
  shadow: document.querySelector('#shadow'),
  shadowValue: document.querySelector('#shadowValue'),
  browserFrame: document.querySelector('#browserFrame'),
  frameTheme: document.querySelector('#frameTheme'),
  aspectButtons: document.querySelector('#aspectButtons'),
  scaleButtons: document.querySelector('#scaleButtons'),
  dimensions: document.querySelector('#dimensions'),
  downloadButton: document.querySelector('#downloadButton'),
  copyButton: document.querySelector('#copyButton'),
  status: document.querySelector('#status'),
};

let statusTimer = 0;

function setStatus(message) {
  els.status.textContent = message;
  window.clearTimeout(statusTimer);
  if (message) {
    statusTimer = window.setTimeout(() => {
      els.status.textContent = '';
    }, 3200);
  }
}

function roundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawPattern(ctx, layout) {
  if (state.pattern === 'none') return;

  const spacing = Math.max(28, Math.round(Math.min(layout.width, layout.height) / 18));
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1;

  if (state.pattern === 'dots') {
    const dotRadius = Math.max(1.6, spacing * 0.055);
    for (let y = spacing / 2; y < layout.height; y += spacing) {
      for (let x = spacing / 2; x < layout.width; x += spacing) {
        ctx.beginPath();
        ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (state.pattern === 'grid') {
    ctx.beginPath();
    for (let x = spacing; x < layout.width; x += spacing) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, layout.height);
    }
    for (let y = spacing; y < layout.height; y += spacing) {
      ctx.moveTo(0, y);
      ctx.lineTo(layout.width, y);
    }
    ctx.stroke();
  } else if (state.pattern === 'lines') {
    ctx.beginPath();
    for (let x = -layout.height; x < layout.width; x += spacing) {
      ctx.moveTo(x, layout.height);
      ctx.lineTo(x + layout.height, 0);
    }
    ctx.stroke();
  }

  ctx.restore();
}

function drawBrowserBar(ctx, layout) {
  const { content, frameBarHeight: barHeight } = layout;
  const dark = state.frameTheme === 'dark';

  ctx.fillStyle = dark ? '#111827' : '#f8fafc';
  ctx.fillRect(content.x, content.y, content.width, barHeight);

  const dotY = content.y + barHeight / 2;
  const dotRadius = Math.max(4, barHeight * 0.11);
  const dotGap = dotRadius * 3.1;
  const firstDotX = content.x + Math.max(18, barHeight * 0.48);
  ['#f87171', '#fbbf24', '#34d399'].forEach((color, index) => {
    ctx.beginPath();
    ctx.fillStyle = color;
    ctx.arc(firstDotX + index * dotGap, dotY, dotRadius, 0, Math.PI * 2);
    ctx.fill();
  });

  const pillWidth = Math.min(content.width * 0.46, 460);
  const pillHeight = Math.max(20, barHeight * 0.52);
  const pillX = content.x + (content.width - pillWidth) / 2;
  const pillY = content.y + (barHeight - pillHeight) / 2;
  roundedRect(ctx, pillX, pillY, pillWidth, pillHeight, pillHeight / 2);
  ctx.fillStyle = dark ? '#1f2937' : '#e8edf3';
  ctx.fill();

  ctx.fillStyle = dark ? '#cbd5e1' : '#64748b';
  ctx.font = `500 ${Math.max(11, barHeight * 0.3)}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('your-website.com', content.x + content.width / 2, dotY + 0.5);

  ctx.fillStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
  ctx.fillRect(content.x, content.y + barHeight - 1, content.width, 1);
}

function drawBackground(ctx, layout) {
  if (!state.backgroundImage) {
    const points = gradientEndpoints(layout.width, layout.height, state.angle);
    const gradient = ctx.createLinearGradient(points.x1, points.y1, points.x2, points.y2);
    gradient.addColorStop(0, state.colorStart);
    gradient.addColorStop(1, state.colorEnd);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, layout.width, layout.height);
    return;
  }

  const adjust = backgroundAdjust(state.backgroundBlur, state.backgroundDarken);
  const rect = coverFit(
    state.backgroundImage.naturalWidth || state.backgroundImage.width,
    state.backgroundImage.naturalHeight || state.backgroundImage.height,
    layout.width,
    layout.height,
    adjust.blur * 2,
  );

  ctx.save();
  // Older Safari ignores ctx.filter; the darken overlay below still applies.
  if (adjust.blur > 0) ctx.filter = `blur(${adjust.blur}px)`;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(state.backgroundImage, rect.x, rect.y, rect.width, rect.height);
  ctx.restore();

  if (adjust.darkenAlpha > 0) {
    ctx.fillStyle = `rgba(0, 0, 0, ${adjust.darkenAlpha})`;
    ctx.fillRect(0, 0, layout.width, layout.height);
  }
}

function drawTitle(ctx, layout) {
  if (!layout.text || state.titleLines.length === 0) return;

  ctx.save();
  ctx.fillStyle = state.titleColor;
  ctx.font = `700 ${state.titleSize}px Inter, system-ui, sans-serif`;
  ctx.textAlign = state.titleAlign;
  ctx.textBaseline = 'top';
  const x = textAnchorX(state.titleAlign, layout.text.x, layout.text.width);
  state.titleLines.forEach((line, index) => {
    ctx.fillText(line, x, layout.text.linesY + index * layout.text.lineHeight);
  });
  ctx.restore();
}

function draw(ctx, layout, scale) {
  ctx.save();
  ctx.scale(scale, scale);

  drawBackground(ctx, layout);
  drawPattern(ctx, layout);
  drawTitle(ctx, layout);

  const radius = radiusFor(layout.content.width, state.radius);
  const shadow = shadowSettings(state.shadow);

  ctx.save();
  ctx.shadowColor = `rgba(15, 23, 42, ${shadow.alpha})`;
  ctx.shadowBlur = shadow.blur;
  ctx.shadowOffsetY = shadow.offsetY;
  roundedRect(
    ctx,
    layout.content.x,
    layout.content.y,
    layout.content.width,
    layout.content.height,
    radius,
  );
  ctx.fillStyle = state.browserFrame && state.frameTheme === 'dark' ? '#111827' : '#ffffff';
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundedRect(
    ctx,
    layout.content.x,
    layout.content.y,
    layout.content.width,
    layout.content.height,
    radius,
  );
  ctx.clip();

  if (state.browserFrame) drawBrowserBar(ctx, layout);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(layout.image.x, layout.image.y, layout.image.width, layout.image.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    state.image,
    layout.image.x,
    layout.image.y,
    layout.image.width,
    layout.image.height,
  );
  ctx.restore();

  roundedRect(
    ctx,
    layout.content.x + 0.5,
    layout.content.y + 0.5,
    layout.content.width - 1,
    layout.content.height - 1,
    radius,
  );
  ctx.strokeStyle = 'rgba(15,23,42,0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

const measureCanvas = document.createElement('canvas');

function wrapTitle(maxWidth) {
  const ctx = measureCanvas.getContext('2d');
  ctx.font = `700 ${state.titleSize}px Inter, system-ui, sans-serif`;
  return wrapText(state.titleText, maxWidth, (value) => ctx.measureText(value).width);
}

function currentLayout() {
  const base = {
    imageWidth: state.imageWidth,
    imageHeight: state.imageHeight,
    padding: state.padding,
    aspect: state.aspect,
    frame: state.browserFrame,
  };

  if (!state.titleText.trim()) {
    state.titleLines = [];
    return computeLayout(base);
  }

  let layout = computeLayout(base);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const textWidth = layout.width - textInset(state.padding, layout.width) * 2;
    state.titleLines = wrapTitle(textWidth);
    const next = computeLayout({
      ...base,
      text: {
        position: state.titlePosition,
        fontSize: state.titleSize,
        lineCount: state.titleLines.length,
      },
    });
    layout = next;
    if (!next.text || Math.abs(next.text.width - textWidth) < 1) break;
  }
  return layout;
}

function render() {
  if (!state.image) return;

  const layout = currentLayout();
  state.layout = layout;

  const previewScale = Math.min(1500 / layout.width, 1050 / layout.height, 2);
  const scale = Math.max(0.12, previewScale);
  els.preview.width = Math.round(layout.width * scale);
  els.preview.height = Math.round(layout.height * scale);

  const ctx = els.preview.getContext('2d');
  draw(ctx, layout, scale);

  const output = exportDimensions(layout, state.exportScale);
  els.dimensions.textContent =
    `Output ${output.width} × ${output.height}px · source ${state.imageWidth} × ${state.imageHeight}px`;
}

function makeSampleImage() {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 800;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 230, canvas.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 25px Inter, system-ui, sans-serif';
  ctx.fillText('Northwind', 34, 58);

  const nav = ['Overview', 'Orders', 'Customers', 'Products', 'Reports', 'Settings'];
  nav.forEach((item, index) => {
    const y = 118 + index * 52;
    if (index === 0) {
      roundedRect(ctx, 22, y - 28, 186, 42, 9);
      ctx.fillStyle = '#1f2937';
      ctx.fill();
    }
    ctx.fillStyle = index === 0 ? '#ffffff' : '#9ca3af';
    ctx.font = '500 17px Inter, system-ui, sans-serif';
    ctx.fillText(item, 40, y);
  });

  ctx.fillStyle = '#111827';
  ctx.font = '700 34px Inter, system-ui, sans-serif';
  ctx.fillText('Good morning, Alex', 282, 72);
  ctx.fillStyle = '#64748b';
  ctx.font = '400 17px Inter, system-ui, sans-serif';
  ctx.fillText('Here is what is happening in your store today.', 282, 104);

  const cards = [
    ['Revenue', '$48,290', '+12.4%'],
    ['Orders', '1,284', '+8.1%'],
    ['Visitors', '92,410', '+18.7%'],
  ];

  cards.forEach(([label, value, change], index) => {
    const x = 282 + index * 310;
    roundedRect(ctx, x, 142, 282, 132, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.font = '600 14px Inter, system-ui, sans-serif';
    ctx.fillText(label.toUpperCase(), x + 24, 178);
    ctx.fillStyle = '#111827';
    ctx.font = '750 34px Inter, system-ui, sans-serif';
    ctx.fillText(value, x + 24, 222);
    ctx.fillStyle = '#059669';
    ctx.font = '650 15px Inter, system-ui, sans-serif';
    ctx.fillText(`${change} this week`, x + 24, 252);
  });

  roundedRect(ctx, 282, 312, 910, 400, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = '#111827';
  ctx.font = '700 20px Inter, system-ui, sans-serif';
  ctx.fillText('Sales this week', 312, 356);

  const bars = [118, 164, 142, 205, 184, 248, 226];
  bars.forEach((height, index) => {
    const x = 342 + index * 116;
    const y = 660 - height;
    roundedRect(ctx, x, y, 58, height, 8);
    ctx.fillStyle = index === 5 ? '#1d6f4e' : '#c3d9cb';
    ctx.fill();
  });

  ctx.strokeStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(312, 660);
  ctx.lineTo(1162, 660);
  ctx.stroke();

  return canvas;
}

function useSample() {
  state.image = makeSampleImage();
  state.imageWidth = state.image.width;
  state.imageHeight = state.image.height;
  els.fileName.textContent = 'Sample screenshot';
  render();
}

async function loadFile(file) {
  if (!file || !file.type.startsWith('image/')) {
    setStatus('Please choose an image file.');
    return;
  }

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    state.image = image;
    state.imageWidth = image.naturalWidth;
    state.imageHeight = image.naturalHeight;
    els.fileName.textContent = file.name || 'Pasted image';
    render();
    setStatus('Image loaded.');
  } catch {
    setStatus('That image could not be opened.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function loadBackgroundFile(file) {
  if (!file || !file.type.startsWith('image/')) {
    setStatus('Please choose an image file for the background.');
    return;
  }

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    state.backgroundImage = image;
    els.bgFileName.textContent = file.name || 'Background image';
    els.bgFileName.hidden = false;
    els.bgRemoveButton.hidden = false;
    els.bgBlur.disabled = false;
    els.bgDarken.disabled = false;
    clearActiveSwatch();
    render();
    setStatus('Background image loaded.');
  } catch {
    setStatus('That background image could not be opened.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

function clearBackgroundImage() {
  if (!state.backgroundImage) return;
  state.backgroundImage = null;
  els.bgFileName.hidden = true;
  els.bgRemoveButton.hidden = true;
  els.bgBlur.disabled = true;
  els.bgDarken.disabled = true;
}

function buildSwatches() {
  PRESETS.forEach(([name, start, end, angle], index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `swatch${index === 0 ? ' active' : ''}`;
    button.title = name;
    button.setAttribute('aria-label', `${name} gradient`);
    button.style.background = `linear-gradient(${angle}deg, ${start}, ${end})`;
    button.addEventListener('click', () => {
      clearBackgroundImage();
      state.colorStart = start;
      state.colorEnd = end;
      state.angle = angle;
      els.colorStart.value = start;
      els.colorEnd.value = end;
      els.angle.value = String(angle);
      els.angleValue.textContent = `${angle}°`;
      els.swatches.querySelectorAll('.swatch').forEach((item) => {
        item.classList.toggle('active', item === button);
      });
      render();
    });
    els.swatches.append(button);
  });
}

function clearActiveSwatch() {
  els.swatches.querySelectorAll('.swatch.active').forEach((item) => {
    item.classList.remove('active');
  });
}

function bindSegmented(container, dataKey, onChange) {
  container.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    container.querySelectorAll('button').forEach((item) => {
      item.classList.toggle('active', item === button);
    });
    onChange(button.dataset[dataKey]);
    render();
  });
}

function canvasForExport() {
  const layout = currentLayout();
  const output = exportDimensions(layout, state.exportScale);
  const canvas = document.createElement('canvas');
  canvas.width = output.width;
  canvas.height = output.height;
  draw(canvas.getContext('2d'), layout, output.scale);
  return canvas;
}

function downloadPng() {
  const canvas = canvasForExport();
  canvas.toBlob((blob) => {
    if (!blob) {
      setStatus('Export failed. Try a smaller image or 1x size.');
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pretty-shot.png';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus('PNG downloaded.');
  }, 'image/png');
}

async function copyPng() {
  if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
    setStatus('Copy is not supported in this browser. Use Download PNG.');
    return;
  }

  try {
    const blob = await new Promise((resolve) => canvasForExport().toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('No image blob');
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    setStatus('Image copied to clipboard.');
  } catch {
    setStatus('Copy was blocked by the browser. Use Download PNG.');
  }
}

els.fileInput.addEventListener('change', () => {
  loadFile(els.fileInput.files[0]);
  els.fileInput.value = '';
});

els.sampleButton.addEventListener('click', useSample);

els.colorStart.addEventListener('input', () => {
  clearBackgroundImage();
  state.colorStart = els.colorStart.value;
  clearActiveSwatch();
  render();
});

els.colorEnd.addEventListener('input', () => {
  clearBackgroundImage();
  state.colorEnd = els.colorEnd.value;
  clearActiveSwatch();
  render();
});

els.angle.addEventListener('input', () => {
  state.angle = Number(els.angle.value);
  els.angleValue.textContent = `${state.angle}°`;
  clearActiveSwatch();
  render();
});

els.pattern.addEventListener('change', () => {
  state.pattern = els.pattern.value;
  render();
});

els.padding.addEventListener('input', () => {
  state.padding = Number(els.padding.value);
  els.paddingValue.textContent = `${state.padding}px`;
  render();
});

els.radius.addEventListener('input', () => {
  state.radius = Number(els.radius.value);
  els.radiusValue.textContent = `${state.radius}px`;
  render();
});

els.shadow.addEventListener('input', () => {
  state.shadow = Number(els.shadow.value);
  els.shadowValue.textContent = `${state.shadow}%`;
  render();
});

els.browserFrame.addEventListener('change', () => {
  state.browserFrame = els.browserFrame.checked;
  els.frameTheme.disabled = !state.browserFrame;
  render();
});

els.frameTheme.addEventListener('change', () => {
  state.frameTheme = els.frameTheme.value;
  render();
});

els.bgFileInput.addEventListener('change', () => {
  loadBackgroundFile(els.bgFileInput.files[0]);
  els.bgFileInput.value = '';
});

els.bgRemoveButton.addEventListener('click', () => {
  clearBackgroundImage();
  render();
  setStatus('Background image removed.');
});

els.bgBlur.addEventListener('input', () => {
  state.backgroundBlur = Number(els.bgBlur.value);
  els.bgBlurValue.textContent = `${state.backgroundBlur}px`;
  render();
});

els.bgDarken.addEventListener('input', () => {
  state.backgroundDarken = Number(els.bgDarken.value);
  els.bgDarkenValue.textContent = `${state.backgroundDarken}%`;
  render();
});

els.titleText.addEventListener('input', () => {
  state.titleText = els.titleText.value;
  render();
});

bindSegmented(els.titlePositionButtons, 'position', (value) => {
  state.titlePosition = value;
});

bindSegmented(els.titleAlignButtons, 'align', (value) => {
  state.titleAlign = value;
});

els.titleColor.addEventListener('input', () => {
  state.titleColor = els.titleColor.value;
  render();
});

els.titleSize.addEventListener('input', () => {
  state.titleSize = Number(els.titleSize.value);
  els.titleSizeValue.textContent = `${state.titleSize}px`;
  render();
});

bindSegmented(els.aspectButtons, 'aspect', (value) => {
  state.aspect = value;
});

bindSegmented(els.scaleButtons, 'scale', (value) => {
  state.exportScale = Number(value);
});

els.downloadButton.addEventListener('click', downloadPng);
els.copyButton.addEventListener('click', copyPng);

for (const target of [els.stage, els.uploadBox]) {
  target.addEventListener('dragover', (event) => {
    event.preventDefault();
    els.stage.classList.add('dragging');
    els.uploadBox.classList.add('dragging');
  });
  target.addEventListener('dragleave', () => {
    els.stage.classList.remove('dragging');
    els.uploadBox.classList.remove('dragging');
  });
  target.addEventListener('drop', (event) => {
    event.preventDefault();
    els.stage.classList.remove('dragging');
    els.uploadBox.classList.remove('dragging');
    loadFile(event.dataTransfer.files[0]);
  });
}

window.addEventListener('paste', (event) => {
  const item = [...event.clipboardData.items].find((entry) => entry.type.startsWith('image/'));
  if (item) loadFile(item.getAsFile());
});

buildSwatches();
useSample();
