# LinkBench

A bilingual (Arabic and English) launcher that opens the tools a job needs side by side. It combines the Bench demo with the current tool list from `datakid/linkbench`.

## Entry path

`index.html`. Static files, no build step and no framework. `#drug-list:full+protocols:main` in the address opens that exact bench, and the address updates as the bench changes, so it can be shared.

## Features

- Jobs open two to four tools at once. Each job's icon is a small map of its layout
- Resizable columns and rows (double-click a handle to reset), drag a pane header to swap places, fill the bench with one tool
- Version switch, reload, copy link and open in a new tab on each pane
- Save, name and delete your own benches
- Search across names, aliases, versions, descriptions and hosts, with Arabic letter folding
- Pins, light and dark, Arabic and English, narrow sidebar, phone layout

## Keys

| Key | Action |
| --- | --- |
| Any letter, `/`, Ctrl or Command K | Search |
| Up, Down, Enter | Choose a result and put it on the bench |
| Shift Enter | Open the result in a new tab |
| Alt 1 to 9 | Open that job |
| Alt L, Alt M, Alt B | Language, appearance, sidebar |
| Esc | Clear search, or leave the filled view |

Keys do not reach LinkBench while the cursor is inside an embedded tool.

## Data

- `fihrist.json`: every tool, version and link. Unmodified copy from the repository, revision 27
- `jobs.json`: the starting jobs. Each `set` lists tool ids, optionally with a version, such as `drug-list:full`
- `js/icons.js`: icons, unmodified from the repository

## Storage

`localStorage` only.

- `linkexpress-prefs-v3`: language, appearance, pins, visits and versions. Same key as LinkExpress, so these carry over at the same address
- `linkbench-v1`: open tools, saved benches, pane sizes and sidebar width

## Performance

- Fonts are self-hosted. LinkBench itself makes no third-party requests; the embedded tools make their own
- The first pane starts loading first, and panes off screen on a phone wait until they are scrolled to
- Up to four tools from earlier jobs stay loaded, so going back to a job does not reload them. Devices with 4 GB of memory or less keep one. Entertainment tools are always unloaded
- `sw.js` serves the app from cache and updates it in the background. A published change therefore appears on the second visit. It does not run inside an embedded preview

## Not carried over from LinkExpress

Phone-size preview, actions menu, sound, manual motion setting (the system setting is respected), copy all links, manual list refresh, and the WebGL background.

## Limits

- A site that refuses embedding shows a blank or browser error pane. Open in a new tab still works
- Embedded tools need a connection. Only LinkBench itself works offline
- Not published. There is no public URL

## Next steps

Replace the five jobs in `jobs.json`, which came from the demo as guesses, then publish.
