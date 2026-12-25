# Easy Floorplan brand assets

All brand assets are SVG alongside the raster HACS icons (`icon.png`, `icon@2x.png`), matching the layout and dimensions of the [`irori_os`](https://github.com/irori-org/irori_os/tree/main/assets) brand suite while keeping Easy Floorplan's own room-and-door mark and day/night palette.

| File | Use |
| --- | --- |
| `icon.svg`, `icon.png`, `icon@2x.png` | rounded mint tile icon (512×512 SVG, 256×256 and 512×512 PNG for HACS and video) |
| `easy-floorplan-mark.svg` | mark alone, 48×48, transparent |
| `easy-floorplan-mark-mono.svg` | one-colour mark, uses `currentColor` |
| `easy-floorplan-mark-knockout.svg` | mark for dark backgrounds |
| `favicon.svg` | favicon (32px intrinsic, scales) |
| `easy-floorplan-avatar.svg` + `-dark` | square repo/org avatar, 512×512 |
| `easy-floorplan-lockup.svg` + `-dark` | horizontal mark + wordmark |
| `easy-floorplan-stacked.svg` | stacked lockup |
| `easy-floorplan-banner.svg` + `-dark` | README header, 1280×320 |
| `easy-floorplan-og.svg`, `easy-floorplan-og.png` | GitHub social preview / OG card, 1200×630 (GitHub accepts the PNG, not the SVG) |

Tokens:
- Day: paper `#f4f3ed` · ink `#29434c` · muted `#536b70` · accent `#007e7a` · tile `#B2DFDB` · walls `#37474F` · door `#00897B`
- Night: canvas `#10232c` · ink `#e6eeeb` · muted `#a8bdc0` · accent `#53c6b1`
- Type: Noto Sans / IBM Plex Sans (wordmark, 600) and IBM Plex Mono (labels).

## README header

The URLs are absolute because HACS shows this README and doesn't resolve relative image paths in HTML.

```md
<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/irori-org/easy-floorplan/main/assets/easy-floorplan-banner-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/irori-org/easy-floorplan/main/assets/easy-floorplan-banner.svg">
    <img src="https://raw.githubusercontent.com/irori-org/easy-floorplan/main/assets/easy-floorplan-banner.svg" alt="Easy Floorplan: interactive floorplan card for Home Assistant with a visual editor" width="640">
  </picture>
</h1>
```

## Notes

- Lockups, banners, and the OG card use `<text>` with a clean system fallback stack (`Noto Sans`, `IBM Plex Sans`, `Helvetica Neue`, `Arial`). The marks, icon, and avatars are pure geometry and render identically everywhere.
- The mark works down to 16px. When a lockup gets too small to read, use the mark alone.
