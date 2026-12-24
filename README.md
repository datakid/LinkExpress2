# LinkExpress

A bilingual (Arabic and English) keyboard launcher with live previews. It is the next version of `datakid/app-launcher2`.

## Entry path

`index.html`. Serve the folder with any static file server. There is no build step and no framework.

## Tool list

Every name, version and link is read from `fihrist.json` (format `fihrist/5`). No tool link is written in the code. To add or change a tool, edit that file and raise `revision`.

Tool icons are assigned by id in `js/icons.js`. A tool without an assigned icon gets a grid icon.

## Features

- Search across Arabic and English names, aliases, versions, descriptions and hosts, with Arabic letter folding
- Live preview with up to four frames kept in memory, at desktop or phone size
- A WebGL paint background that takes the selected tool's `pigment`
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

`localStorage` only. `linkexpress-prefs-v3` holds preferences, pins and visits, with the same key as the earlier version. `linkexpress-fihrist-v1` holds the cached tool list. Pins carry over only when this version is served from the same address as the old one.

## Files

- `css/style.css`: layout, appearance and pigments
- `js/boot.js`: applies saved appearance before first paint
- `js/field.js`: paint background
- `js/icons.js`: icon set and tool icon map
- `js/app.js`: search, list, preview, actions and keys

## Limits

- A site that refuses framing can show a blank or browser error preview. Open still works.
- Not published yet. There is no public URL.
- There is no offline support.
