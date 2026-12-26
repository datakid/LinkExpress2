# LinkExpress

A bilingual (Arabic and English) keyboard launcher with live previews. It is based on `datakid/app-launcher2`.

## Identity

The mark is the alif wasla (ٱ), the Arabic letter that joins one word to the next. Its stem also reads as a Latin l and as a text cursor.

The interface follows the same idea. The selected row joins the coloured stage as one continuous shape, and the whole window takes that tool's pigment. While a preview loads, the mark writes itself.

- Mark: gold `#ffd23f` on lapis `#1b44c8`, drawn on a 64 unit grid in `favicon.svg`
- Display type: Reem Kufi. Interface type: Readex Pro
- Eight pigments, each with a dark and a light ground, at the top of `css/style.css`

## Entry path

`index.html`. Serve the folder with any static file server. There is no build step and no framework.

## Tool list

Every name, version and link is read from `fihrist.json` (format `fihrist/5`). No tool link is written in the code. To add or change a tool, edit that file and raise `revision`.

Tool icons are assigned by id in `js/icons.js`. A tool without an assigned icon gets a grid icon.

## Features

- Search across Arabic and English names, aliases, versions, descriptions and hosts, with Arabic letter folding
- Live preview with up to four frames kept in memory, at desktop or phone size
- A WebGL fan that opens from the selected row and takes the tool's `pigment`
- Tool names sized to fill the stage
- Pins, version switching, link copying, actions menu, light and dark appearance, optional sound, reduced motion

## Keys

| Key | Action |
| --- | --- |
| Up, Down | Move through tools |
| Left, Right | Switch version when search is empty |
| Tab, Shift Tab | Change group |
| Enter | Open in a new tab |
| Ctrl K or Command K, or `>` | Actions menu |
| Alt 1 to 9 | Open that result |
| Alt V, C, P, R | Next version, copy, pin, reload |
| Alt S, F, L, M | Phone size, expand, language, appearance |
| Esc | Clear search, reset group, leave expanded view |

## Storage

`localStorage` only. `linkexpress-prefs-v3` holds preferences, pins and visits. `linkexpress-fihrist-v1` holds the cached tool list. Both keys are unchanged, so pins carry over when this version is served from the same address as the old one.

## Files

- `css/style.css`: layout, appearance and pigments
- `js/boot.js`: applies saved appearance before first paint
- `js/field.js`: stage background
- `js/icons.js`: mark, icon set and tool icon map
- `js/app.js`: search, list, preview, actions and keys
- `favicon.svg`, `site.webmanifest`: icon and install details

## Limits

- A site that refuses framing can show a blank or browser error preview. Open still works.
- The icon is SVG only. Older Safari versions and iOS home screens need a PNG export.
- Not published yet. There is no public URL.
- There is no offline support.
