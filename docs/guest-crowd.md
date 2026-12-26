# Guest queues, personal space and models

`src/resort/guest-queue.js` replaces numbered queue places. Each lift end has a line: a strip that runs along the boarding platform and bends across open snow, chosen to avoid stations, towers, buildings and steep ground. A guest holds a distance from the gate and a sideways position in that strip. They move up when the person in front has really moved, with their own reaction time, spacing and pace, and drift towards free room or a companion. The rules never let two members of a line share the same space.

Riders are sent to the gate as a carrier approaches. Chair riders form a row at the seat positions and the chair comes to them. Cabin riders wait beside the door and board one after another. Carrier movement, doors, boarding windows and timing are unchanged.

`src/resort/guest-crowd.js` handles bodies. Routes and lines still decide where a guest belongs; this layer keeps footprints apart (a point in boots, a ski length on skis), keeps positions continuous between states and turns people gradually. Pedestrians keep right on footpaths. On pistes, `ski-motion.js` slows a skier behind a slower one or passes when there is width.

`skierSurfaceY` in `empty-map.html` now follows the built part of each platform. Guests used to sink into the Classic deck and stand in the air beyond the newer decks.

`src/resort/guest-model.js` provides ten outfits at human proportions on the existing rig. Height varies by about 13%. Skis are held upright in a line and carried on the shoulder on footpaths. Passengers ride at 0.92 scale, with hips kept on the existing seat anchors.

Nothing new is written to resort saves.
