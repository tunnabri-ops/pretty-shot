import assert from 'node:assert/strict';
import test from 'node:test';

import {
  backgroundAdjust,
  computeLayout,
  coverFit,
  exportDimensions,
  frameBarHeight,
  gradientEndpoints,
  normalizeImageSize,
  radiusFor,
  shadowSettings,
  textAnchorX,
  textBlock,
  textInset,
  wrapText,
} from '../core.js';

test('normalizes very large screenshots without upscaling small ones', () => {
  assert.deepEqual(normalizeImageSize(3200, 1600), {
    width: 1600,
    height: 800,
    scale: 0.5,
  });
  assert.deepEqual(normalizeImageSize(900, 600), {
    width: 900,
    height: 600,
    scale: 1,
  });
});

test('auto layout adds padding on every side', () => {
  const layout = computeLayout({
    imageWidth: 1200,
    imageHeight: 700,
    padding: 100,
    aspect: 'auto',
  });

  assert.equal(layout.width, 1400);
  assert.equal(layout.height, 900);
  assert.deepEqual(layout.image, { x: 100, y: 100, width: 1200, height: 700 });
});

test('16:9 layout grows the background instead of cropping', () => {
  const layout = computeLayout({
    imageWidth: 1000,
    imageHeight: 1000,
    padding: 50,
    aspect: '16:9',
  });

  assert.equal(layout.height, 1100);
  assert.ok(Math.abs(layout.width / layout.height - 16 / 9) < 0.01);
  assert.equal(layout.image.width, 1000);
  assert.equal(layout.image.height, 1000);
});

test('1:1 and 4:5 layouts keep the requested ratio', () => {
  const square = computeLayout({
    imageWidth: 1400,
    imageHeight: 700,
    padding: 80,
    aspect: '1:1',
  });
  const portrait = computeLayout({
    imageWidth: 1400,
    imageHeight: 700,
    padding: 80,
    aspect: '4:5',
  });

  assert.equal(square.width, square.height);
  assert.ok(Math.abs(portrait.width / portrait.height - 0.8) < 0.01);
});

test('Open Graph layout is exactly 1200 by 630 and fits the image', () => {
  const layout = computeLayout({
    imageWidth: 1600,
    imageHeight: 1000,
    padding: 72,
    aspect: 'og',
  });

  assert.equal(layout.width, 1200);
  assert.equal(layout.height, 630);
  assert.ok(layout.content.x >= 72 - 0.01);
  assert.ok(layout.content.y >= 72 - 0.01);
  assert.ok(layout.content.x + layout.content.width <= 1128 + 0.01);
  assert.ok(layout.content.y + layout.content.height <= 558 + 0.01);
});

test('Twitter layout is exactly 1600 by 900', () => {
  const layout = computeLayout({
    imageWidth: 900,
    imageHeight: 1200,
    padding: 64,
    aspect: 'twitter',
  });

  assert.equal(layout.width, 1600);
  assert.equal(layout.height, 900);
  assert.ok(layout.content.height <= 772 + 0.01);
});

test('browser frame adds a bar above the screenshot', () => {
  const plain = computeLayout({
    imageWidth: 1200,
    imageHeight: 700,
    padding: 80,
    aspect: 'auto',
    frame: false,
  });
  const framed = computeLayout({
    imageWidth: 1200,
    imageHeight: 700,
    padding: 80,
    aspect: 'auto',
    frame: true,
  });

  assert.equal(framed.frameBarHeight, frameBarHeight(1200));
  assert.equal(framed.height, plain.height + framed.frameBarHeight);
  assert.equal(framed.image.y, framed.content.y + framed.frameBarHeight);
  assert.equal(framed.image.height, 700);
});

test('fixed formats account for the browser frame while fitting', () => {
  const layout = computeLayout({
    imageWidth: 1600,
    imageHeight: 900,
    padding: 60,
    aspect: 'og',
    frame: true,
  });

  assert.ok(layout.frameBarHeight >= 34);
  assert.ok(layout.content.y >= 60 - 0.01);
  assert.ok(layout.content.y + layout.content.height <= 570 + 0.01);
});

test('export dimensions support 1x and 2x', () => {
  const layout = computeLayout({
    imageWidth: 1000,
    imageHeight: 600,
    padding: 50,
    aspect: 'auto',
  });

  assert.deepEqual(exportDimensions(layout, 1), { width: 1100, height: 700, scale: 1 });
  assert.deepEqual(exportDimensions(layout, 2), { width: 2200, height: 1400, scale: 2 });
});

test('gradient endpoints cross the canvas center', () => {
  const points = gradientEndpoints(1200, 630, 135);
  assert.ok(Math.abs((points.x1 + points.x2) / 2 - 600) < 0.001);
  assert.ok(Math.abs((points.y1 + points.y2) / 2 - 315) < 0.001);
  assert.ok(points.x2 > points.x1);
  assert.ok(points.y2 > points.y1);
});

test('shadow and radius values stay in safe ranges', () => {
  assert.deepEqual(shadowSettings(0), { blur: 12, offsetY: 6, alpha: 0.08 });
  assert.deepEqual(shadowSettings(100), { blur: 84, offsetY: 40, alpha: 0.38 });
  assert.equal(radiusFor(120, 72), 60);
  assert.equal(radiusFor(1200, 24), 24);
});


test('cover fit fills the canvas and crops the overflow', () => {
  // Wide photo into a square canvas: height matches, width overflows.
  const wide = coverFit(2000, 1000, 1000, 1000);
  assert.equal(wide.height, 1000);
  assert.equal(wide.width, 2000);
  assert.equal(wide.x, -500);
  assert.equal(wide.y, 0);

  // Tall photo into a wide canvas: width matches, height overflows.
  const tall = coverFit(800, 1600, 1600, 900);
  assert.equal(tall.width, 1600);
  assert.equal(tall.height, 3200);
  assert.equal(tall.x, 0);
  assert.equal(tall.y, -1150);

  // Same shape: exact fit, no crop.
  const exact = coverFit(1600, 900, 1600, 900);
  assert.deepEqual(
    { x: exact.x, y: exact.y, width: exact.width, height: exact.height },
    { x: 0, y: 0, width: 1600, height: 900 },
  );
});

test('cover fit bleed grows the rect past every edge for blur', () => {
  const rect = coverFit(1600, 900, 1600, 900, 40);
  assert.ok(rect.x <= -39);
  assert.ok(rect.y <= -39);
  assert.ok(rect.x + rect.width >= 1639);
  assert.ok(rect.y + rect.height >= 939);
});

test('background blur and darken values are clamped', () => {
  assert.deepEqual(backgroundAdjust(10, 30), { blur: 10, darkenAlpha: 0.3 });
  assert.deepEqual(backgroundAdjust(999, 999), { blur: 40, darkenAlpha: 0.85 });
  assert.deepEqual(backgroundAdjust(-5, -5), { blur: 0, darkenAlpha: 0 });
});

test('wrapText wraps on word boundaries using the measure function', () => {
  const measure = (value) => value.length * 10;
  assert.deepEqual(wrapText('one two three four', 90, measure), [
    'one two',
    'three',
    'four',
  ]);
  assert.deepEqual(wrapText('short', 500, measure), ['short']);
  assert.deepEqual(wrapText('   ', 500, measure), []);
  assert.deepEqual(wrapText('', 500, measure), []);
});

test('wrapText keeps explicit line breaks and splits long words', () => {
  const measure = (value) => value.length * 10;
  assert.deepEqual(wrapText('first line\nsecond', 500, measure), ['first line', 'second']);
  assert.deepEqual(wrapText('abcdefghij', 40, measure), ['abcd', 'efgh', 'ij']);
});

test('text block reserves lines plus a gap, and is null without text', () => {
  assert.equal(textBlock({ lineCount: 0, fontSize: 56, position: 'above' }), null);
  assert.equal(textBlock({ lineCount: 2, fontSize: 56, position: 'side' }), null);

  const block = textBlock({ lineCount: 2, fontSize: 60, position: 'below' });
  assert.equal(block.lineHeight, 69);
  assert.equal(block.gap, 33);
  assert.equal(block.height, 2 * 69 + 33);
});

test('headline above grows the canvas and pushes the screenshot down', () => {
  const plain = computeLayout({ imageWidth: 1200, imageHeight: 700, padding: 100 });
  const titled = computeLayout({
    imageWidth: 1200,
    imageHeight: 700,
    padding: 100,
    text: { position: 'above', fontSize: 50, lineCount: 1 },
  });

  const block = textBlock({ lineCount: 1, fontSize: 50, position: 'above' });
  assert.equal(titled.width, plain.width);
  assert.equal(titled.height, plain.height + block.height);
  assert.equal(titled.text.y, 100);
  assert.equal(titled.text.linesY, 100);
  assert.equal(titled.content.y, 100 + block.height);
  assert.equal(titled.image.height, 700);
});

test('headline below sits under the screenshot with the gap first', () => {
  const layout = computeLayout({
    imageWidth: 1200,
    imageHeight: 700,
    padding: 100,
    text: { position: 'below', fontSize: 50, lineCount: 2 },
  });

  const block = textBlock({ lineCount: 2, fontSize: 50, position: 'below' });
  assert.equal(layout.content.y, 100);
  assert.equal(layout.text.y, 800);
  assert.equal(layout.text.linesY, 800 + block.gap);
  assert.equal(layout.height, 800 + block.height + 100);
});

test('headline text area respects the padding inset', () => {
  const layout = computeLayout({
    imageWidth: 1200,
    imageHeight: 700,
    padding: 100,
    text: { position: 'above', fontSize: 50, lineCount: 1 },
  });
  assert.equal(layout.text.x, 100);
  assert.equal(layout.text.width, layout.width - 200);

  // Zero padding still leaves a readable inset.
  const flush = computeLayout({
    imageWidth: 1200,
    imageHeight: 700,
    padding: 0,
    text: { position: 'above', fontSize: 50, lineCount: 1 },
  });
  assert.equal(flush.text.x, 24);
  assert.equal(textInset(0, 1200), 24);
  assert.equal(textInset(100, 200), 50);
});

test('fixed formats shrink the screenshot to fit the headline', () => {
  const layout = computeLayout({
    imageWidth: 1600,
    imageHeight: 1000,
    padding: 72,
    aspect: 'og',
    text: { position: 'above', fontSize: 48, lineCount: 1 },
  });

  assert.equal(layout.width, 1200);
  assert.equal(layout.height, 630);
  assert.ok(layout.text.y >= 72 - 0.01);
  assert.ok(layout.content.y > layout.text.y + layout.text.height - 0.01);
  assert.ok(layout.content.y + layout.content.height <= 558 + 0.01);
});

test('no headline leaves the layout unchanged', () => {
  const layout = computeLayout({
    imageWidth: 1200,
    imageHeight: 700,
    padding: 100,
    text: { position: 'above', fontSize: 50, lineCount: 0 },
  });
  assert.equal(layout.text, null);
  assert.equal(layout.height, 900);
});

test('text anchor follows alignment', () => {
  assert.equal(textAnchorX('left', 100, 800), 100);
  assert.equal(textAnchorX('center', 100, 800), 500);
  assert.equal(textAnchorX('right', 100, 800), 900);
});
