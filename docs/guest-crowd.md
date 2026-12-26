# Guest queues, personal space and models

`src/resort/guest-queue.js` replaces numbered queue places. Each lift end has a line: a strip that runs along the boarding platform and bends across open snow, chosen to avoid stations, towers, buildings and steep ground. A guest holds a distance from the gate and a sideways position in that strip. They move up when the person in front has really moved, with their own reaction time, spacing and pace, and drift towards free room or a companion. The rules never let two members of a line share the same space.

Riders are sent to the gate as a carrier approaches. Chair riders form a row at the seat positions and the chair comes to them. Cabin riders wait beside the door and board one after another. Carrier movement, doors, boarding windows and timing are unchanged.

`src/resort/guest-crowd.js` handles bodies. Routes and lines still decide where a guest belongs; this layer keeps footprints apart (a point in boots, a ski length on skis), keeps positions continuous between states and turns people gradually. Pedestrians keep right on footpaths. On pistes, `ski-motion.js` slows a skier behind a slower one or passes when there is width.

`skierSurfaceY` in `empty-map.html` now follows the built part of each platform. Guests used to sink into the Classic deck, also at its ends, and stand in the air beyond the newer decks.

## The figure

Guests are compact characters: one continuous sculpted skin (jacket, trousers, boots, gloves, head and goggles) with no drawn mouth. `tools/build-guests.mjs` sculpts it, cuts the colour seams, reduces it to a near and a far version and weights it to thirteen bones. It writes `assets/generated/guest-pack.js`, which is about 180 KB. Run `node tools/build-guests.mjs` after changing a shape; it takes about ten seconds. Outfit colours are not in the pack, so the ten palettes in `src/resort/guest-model.js` can change without a rebuild.

`src/resort/guest-model.js` colours the figure and poses it. Movement code states where things belong: `upperBody` (hip point and torso rotation), `feet` (sole points and angles), `arms`, `head` rotation, `seatPoseAmount`, `equipmentCarried` and `shoulderEase`. The model then solves legs and arms, puts the skis under the boots, upright in the right hand or on the shoulder, and places the poles. `s.head` stays at the real head position for the first-person camera.

Beyond roughly 35 m the far version is drawn and poles are hidden. A guest is one skinned mesh, two skis and up to two poles. Height varies by about 13% and build by about 12%. Passengers ride at 0.92 scale.

The older offline comparison in `designs/skier-study.html` uses its own frozen copies of the previous figure.

Nothing new is written to resort saves.
