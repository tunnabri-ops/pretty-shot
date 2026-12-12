# Pretty Shot

Pretty Shot turns a plain screenshot into a polished image for social posts, product launches, portfolios and documentation. Add a gradient background, padding, rounded corners and a soft shadow, then download the result as a PNG.

**Try it:** https://tunnabri-ops.github.io/pretty-shot/

## Features

- Drag and drop, paste from the clipboard, or browse for an image
- 12 gradient presets, custom start/end colors and gradient angle
- Your own background image, cover-fitted, with blur and darken sliders so the screenshot stays readable
- Headline text above or below the screenshot, with size, color and alignment controls; long headlines wrap automatically
- Dots, grid and diagonal-line background patterns
- Padding, corner radius and shadow controls
- Optional light or dark browser frame
- Auto, 16:9, 1:1 and 4:5 layouts
- Exact Twitter/X (1600 × 900) and Open Graph (1200 × 630) sizes
- PNG download at 1x or 2x
- Copy the finished image straight to the clipboard
- Built-in sample screenshot so the controls can be tried immediately

Everything runs locally in the browser with the Canvas API. Images are not uploaded to a server.

## Run locally

No build step is required. Serve the folder with any static file server, for example:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Tests

The layout calculations are covered by Node's built-in test runner:

```sh
node --test tests/core.test.mjs
```

## Limits

- Very large screenshots are normalized to a maximum dimension of 1600px before layout so exports stay manageable; 2x export is available when a larger file is needed.
- Clipboard image copy depends on browser support and permission. PNG download works as the fallback.
- Animated images are exported as a still PNG frame.
- Background blur uses the canvas filter API, which older Safari versions ignore; the darken slider still works there. Picking a gradient preset or color switches back from a background image.

## License

MIT
