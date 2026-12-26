# The lift operator's desk

The interface of `empty-map.html` is a control desk along the bottom of the screen. The mountain keeps the full width above it.

- **Lifts:** one lamp and key per lift (green running, yellow boarding closed, red stopped), a live diagram of the selected line, Run and Stop, a cable speed dial, boarding, fleet and spacing. Unfinished lifts sit behind the **Drafts** key.
- **Pistes, Village, Resort:** the same desk with other controls. While something is being built, the right-hand bay holds the hint, conflicts, undo, Cancel and Build.
- **Editing a line:** steps, the line profile and its towers, settings for the selected tower, station or cable, then Cancel and Build.
- **Top right:** guests, level counts, riding, runs and the simulation speed.

## Where things are

- `src/styles/desk.css`: the whole look. Only `empty-map.html` uses it; older pages keep their own stylesheets.
- `src/resort/interface.js`: arranges the controls into bays and drives the lamps, dial and diagram. Control ids and handlers stay with the modules that own them.
- `src/resort/icons.js`: the pictograms.
- `src/resort/ui-settings.js`: sizes the view above the desk and applies the interface scale.

The lettering is National Park, loaded from Google Fonts, with the bundled Barlow as the offline fallback.
