# Pretty Shot

A screenshot on its own looks unfinished in a launch post or a README. Pretty Shot puts it on a backdrop — a gradient or your own photo — with padding, rounded corners and a soft shadow, and exports a PNG sized for wherever it's going.

**Use it here:** https://tunnabri-ops.github.io/pretty-shot/

No sign-up, no upload. Everything is drawn locally with the Canvas API, so your image never leaves the browser tab.

## What it does

- **Bring an image** — drag and drop, paste from the clipboard (`Ctrl+V`), or browse. A sample screenshot is loaded at the start so you can try the controls first.
- **Background** — 12 gradient presets, or pick your own start/end colors and angle. Dots, grid and diagonal-line patterns sit on top. You can also use your own photo, cover-fitted, with blur and darken sliders to keep the screenshot readable.
- **Headline** — a line of text above or below the screenshot, with size, color and alignment. Long headlines wrap on their own.
- **Frame** — padding, corner radius and shadow strength, plus an optional light or dark browser bar.
- **Canvas size** — Auto, 16:9, 1:1 and 4:5, or exact Twitter/X (1600 × 900) and Open Graph (1200 × 630) output.
- **Export** — download a PNG at 1x or 2x, or copy the finished image straight to the clipboard.

## Run it locally

There is no build step and no dependencies. Serve the folder with any static file server:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Tests

The layout maths (padding, aspect ratios, fixed sizes, text wrapping, cover-fit) is covered by Node's built-in test runner:

```sh
node --test tests/core.test.mjs
```

## Limits worth knowing

- Screenshots larger than 1600px on their longest side are scaled down before layout, so exports stay a sensible size. The 2x export is there when you need a bigger file.
- Copying to the clipboard depends on browser support and permission; downloading the PNG always works.
- Animated images export as a single still frame.
- Photo blur uses the canvas filter API, which older Safari ignores. The darken slider still works there.
- Picking a gradient preset or color switches back from a photo background.

## License

MIT
