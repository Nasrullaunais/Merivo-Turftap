# TurfTap logo files

For use outside the apps: the website, slides, social posts, app stores. A ball drops, bounces and flies off, and its trail is a tick ([console-design.md §4](../architecture/console-design.md#4-type-icons-and-numbers)).

| File | What it is |
|---|---|
| `mark.svg` | The mark, for light backgrounds |
| `mark-on-dark.svg` | The mark, for dark backgrounds |
| `logo.svg` | The mark with the name "turftap", for light backgrounds |
| `logo-on-dark.svg` | The mark with the name, for dark backgrounds |
| `loader.svg` | The mark, bouncing on a loop |
| `loader-with-name.svg` | The mark bouncing on a loop, with the name |
| `app-icon.svg`, `app-icon.png` | The mark on a dark green square, for app stores and profile pictures |

The name is Outfit ExtraBold (free, SIL Open Font License), saved as shapes, so no font is needed to show it.

Don't edit these files by hand. They are made from `packages/ui/src/brand/brandShape.ts`, the same shapes the apps use. After changing that file, run `bun run brand:export`, then turn `app-icon.svg` into the two PNGs with any SVG converter, for example:

```bash
rsvg-convert -w 1024 -h 1024 docs/brand/app-icon.svg -o docs/brand/app-icon.png
rsvg-convert -w 180 -h 180 docs/brand/app-icon.svg -o apps/console/public/apple-touch-icon.png
```
