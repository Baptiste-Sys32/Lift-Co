# Lift Co.

A ski resort game that runs in the browser, built around the lifts.

![A resort at golden hour, with a chairlift and a gondola climbing between groomed pistes](docs/images/resort.jpg)

You start with an empty 3.6 × 3.6 km mountain. You choose a lift, place its stations and towers, and open the line. Then you cut pistes below it and build a village at the bottom. Skiers leave home, queue, ride up, ski down and go back.

Lift Co. is a personal project by [Baptiste](https://github.com/Baptiste-Sys32). The current version is V4, and it is still in development.

## Play

You need Python, or any other local web server. There is nothing to build or install.

```sh
git clone https://github.com/Baptiste-Sys32/Lift-Co.git
cd Lift-Co
python3 -m http.server
```

Then open <http://localhost:8000/empty-map.html>. Opening the file directly will not work.

**Your first lift**

1. Press **Build lift** and pick a lift type.
2. Click the snow for the start station, then higher up for the end station.
3. Click along the line to add towers. Drag the dots in the line profile to set their heights.
4. Press **Build & open lift**.
5. Open **Pistes**, choose **Create a piste**, and link the top station to the bottom one.

## The lifts

There are thirteen lifts to build. Most are modelled on real installations, worked out from photos and technical reports.

| Lift | Carries | Line speed | Modelled on |
| --- | --- | --- | --- |
| **Chairlifts** | | | |
| Fixed-grip chair | 2 | 1.8 m/s | Alps n°5, Ansaku. The real one is detachable; the game's is slow on purpose. |
| Fixed-grip chair | 4 | 1.8 m/s | |
| Detachable chair | 6 | 6 m/s | |
| Detachable bubble chair | 6 | 5 m/s | Arcabulle (Poma, 2006) |
| Detachable bubble chair with an angle station | 4 | 5 m/s | Panoramabahn (Leitner, 2004) |
| **Gondolas** | | | |
| Sliding-door cabin | 4 | 7.8 m/s | |
| Faceted cabin | 4 | 7.8 m/s | Mont d'Arbois, Megève |
| Clamshell cabin | 4 | 7.8 m/s | Jaillet, Megève |
| Panoramic cabin | 4 | 7.8 m/s | Princesse, Megève |
| Tall cabin | 4 | 7.8 m/s | Princesse, Megève |
| Palace8 cabin with a passenger mid-station | 8 | 6 m/s | Princesse, Megève (Poma, 2002) |
| **Tramway and funitel** | | | |
| Reversible aerial tramway | 12 per cabin | 10.25 m/s | Machinery from the Rochebrune téléphérique |
| Reversible funitel, three-section cabin | 75 per cabin | 5 m/s | Rocharbois (Poma, 1985) |

| | |
| --- | --- |
| ![White six-seat bubble chairs on the line](docs/images/arcabulle-chairlift.jpg) | ![Rounded four-person cabins leaving a red station](docs/images/jaillet-gondola.jpg) |
| Arcabulle bubble chairlift | Jaillet gondola |
| ![Three-section funitel cabin hanging from paired ropes near a tower](docs/images/rocharbois-funitel.jpg) | ![Red tramway cabin passing a lattice tower](docs/images/solo-tramway.jpg) |
| Rocharbois funitel | Reversible tramway |

The working parts are modelled too:

- **Grips and stations.** Detachable carriers leave the cable and crawl through the station while guests board. Fixed-grip chairs keep one speed all the way round.
- **Cables.** Ropes sag between towers. On the funitel, the rope dips under each cabin as it passes.
- **Sway.** Chairs swing forward when they brake and trail when they speed up. The tramway cabins swing on their hangers.
- **Wheels.** Sheaves turn with the rope, and hold-down wheels lift as a grip passes under them.
- **Special layouts.** The angle station bends a chairlift mid-line. The tramway can arrive in a flat upper hall, but only over a real cliff.

You can set each line's speed. On circulating lifts you can also change the number of carriers. Close a lift to stop new boarding, or stop the line completely.

## The rest of the resort

- **Pistes.** Pick two ends and a colour: green, blue, red or black. The game finds a route that fits the slope and grooms the snow. You can pull the route through points of your choice, and add trees or rocks along it.
- **Terrain.** Raise, lower, smooth or flatten the snow by hand.
- **Skiers.** Each guest has an ability and a skiing style. They only set out when there is a run they can ski and a way back. Until you build homes, they arrive at a lift station you choose as the entrance. Up to 120 are on the mountain at once.
- **Village.** Build chalets (6 beds), apartments (24) and lodges (48). Link them to the lifts with footpaths, or with a road and a 24-seat shuttle bus.
- **Lift inspection.** Click a cabin, chair or station to follow it, ride as a passenger, stand on the platform or look along the cable.
- **Play as a guest.** Click a guest to take over. Walk, ski, join a queue or choose your own seat, in first or third person.
- **Time of day and graphics.** Change the light, shadows, snowfall, tree density and interface size.

## Controls

| Action | Input |
| --- | --- |
| Move | W A S D, with Shift to go faster |
| Look around | Right-drag, or hold Space and move the mouse |
| Orbit | Drag |
| Zoom | Scroll or pinch |
| Place or select | Click |
| Rotate a building | Q / E |
| Confirm a village or piste edit | Enter |
| Undo / redo | Ctrl/Cmd + Z / Ctrl/Cmd + Shift + Z |

As a guest: W A S D to move, Shift to sprint, Space to brake, E to board, V to change camera, Esc to leave.

## Saves

The resort saves in your browser, tied to the address you play from. If you change browser or port, you will not see the same resort. Use **Resort > Download resort backup** to keep a copy.

## Design workshop

Lifts and vehicles get their own viewer page, where you can turn them around, open the doors and compare versions. Start the server as above to open them. Most of these pages load Three.js from the internet.

| Subject | Pages |
| --- | --- |
| Chairlifts | [First two chairs](designs/chairlifts.html), [Arcabulle](designs/chair-arcabulle.html), [Alps n°5](designs/chair-alps5.html), [Panoramabahn](designs/chair-panoramabahn.html) |
| Gondolas | [Mont d'Arbois](designs/gondola-mont-arbois.html), [Jaillet](designs/gondola-jaillet.html), [Princesse](designs/gondola-princesse.html), [Princesse Palace8](designs/gondola-princesse8.html) |
| Funitel and tramways | [Rocharbois](designs/funitel-rocharbois.html), [Solo tramway](designs/single-arm.html), [Heritage and Glacier](designs/telepheriques.html) |
| 3S gondolas | [Coblence](designs/3s-coblence.html), [Campitello](designs/3s-campitello.html), [Alpin Express](designs/3s-alpin-express.html) |
| Stations | [Station variants](designs/station-variants.html) |
| Vehicles | [Buses](designs/bus-showroom.html), [cars and snow machines](designs/vehicles.html) |

The 3S gondolas, Heritage and Glacier are studies. You cannot build them in the game yet.

[`experiments/`](experiments/) holds earlier tests, such as the [Solo tramway line](experiments/solo-line.html) and the [mountain maps](experiments/mountain-maps.html) the current terrain came from. [`index.html`](index.html) is the original resort, from before the empty map.

## Code

The game is plain JavaScript and [Three.js](https://threejs.org), with no framework and no build step.

| Path | Contents |
| --- | --- |
| [`empty-map.html`](empty-map.html) | The game page, including the terrain and the main loop |
| [`src/lifts/`](src/lifts/) | Lift models, machinery and motion. [`catalog.js`](src/lifts/catalog.js) lists every buildable lift. |
| [`src/builder/`](src/builder/) | Lift placement, towers and cable profile |
| [`src/resort/`](src/resort/) | Skiers, pistes, paths, village, saves and interface |
| [`src/terrain/`](src/terrain/) | The mountain |
| [`src/vehicles/`](src/vehicles/) | Bus, car and snow machine models |
| [`docs/`](docs/) | Design and build notes |
| [`tools/`](tools/) | Scripts that generate the terrain and tree data |

Good places to start in the notes: [lift types](docs/lift-types.md), [building and operating](docs/build-operate.md), [pistes](docs/automatic-pistes.md), [village](docs/village-workbench.md).

## Credits

- Lift reports and many of the reference photos: [Remontées-Mécaniques.net](https://www.remontees-mecaniques.net) and its photographers. The photos in [`assets/references/`](assets/references/) belong to their authors. Where recorded, credits are in the `sources.json` files next to them.
- Elevation data: [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), around Courchevel ([attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)). It adds natural detail to a mountain that is otherwise invented.
- [Three.js](https://threejs.org) (MIT) and the [Barlow](https://github.com/jpt/barlow) typeface (SIL Open Font License).

The lift models are interpretations drawn from photos. They are not manufacturer drawings.
