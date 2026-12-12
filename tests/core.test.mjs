import assert from 'node:assert/strict';
import test from 'node:test';

import {
  computeLayout,
  exportDimensions,
  frameBarHeight,
  gradientEndpoints,
  normalizeImageSize,
  radiusFor,
  shadowSettings,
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
