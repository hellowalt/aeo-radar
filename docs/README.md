# Assets

Images and media referenced by the project README.

- `screenshot.png` — hero dashboard shot shown at the top of the main README. Aim for 1600-2000px wide, PNG, taken against the demo dataset (`npm run demo:reset`). Crop out browser chrome / OS chrome. Shows KPI cards + at least one chart.
- `screenshot@2x.png` _(optional)_ — retina-resolution version for high-DPI displays.

Keep images under 500 KB where possible. Use `pngquant` or `oxipng` before committing:

```bash
pngquant --quality=80-95 --output docs/screenshot.png docs/screenshot.png
```
