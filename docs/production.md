# Building and checking the walk

[Play and build instructions](../README.md) cover the normal workflow. All runtime assets are already in `public/` and `src/`. The additional scripts in `tools/` document how to make or examine them. The app makes no requests to the reference sites.

## Route, units and streaming

The [GTFS archive](https://static.data.gov.hk/td/pt-headway-en/gtfs.zip) provides the stop coordinates. [RSTOP_TRAM](https://static.data.gov.hk/td/routes-fares-xml/RSTOP_TRAM.xml) provides the westbound order. Both are from the Hong Kong SAR Government’s Transport Department. The extraction uses route 4001, sequence 1, from North Point Road through Pottinger Street. See the [published source catalogue](https://data.gov.hk/en-data/dataset/hk-td-tis_14-routes-fares-xml/resource/f632104e-81d1-4282-b779-6c8b2f10f65c), [extraction script](../tools/route-data.py) and [saved anchors](tram-stops.csv).

For an adjacent pair, let `dx = 103050 Δlongitude` and `dy = 110740 Δlatitude` with angles in degrees. These are local metres per degree. The reference path sums `hypot(dx,dy)`. North Point Road starts at zero. The resulting length before rounding is 5,175.866 m. The extra decimals describe the calculation. Actual road and pavement lengths vary. The renderer takes west as negative Z and north as positive X. Incoming chord yaw is `atan2(−dy,−dx)`. A cubic smoothstep blends adjacent headings over 196 m around the preceding stop. Integrating these directions gives a smooth road spine. The bend smoothing and rounded headings move individual points slightly relative to the raw coordinates. Some streets, junctions and plots are compressed or simplified for the walk.

[route.js](../src/route.js) holds the seed, route and street grammar. A block spans 80 m. Most geometry starts in a straight section using local metres, then [mesh.js](../src/mesh.js) subdivides long edges and warps vertices and normals into a shared road frame. The result is batched by material. [world.js](../src/world.js) keeps a bounded set of sections alive and gradually builds their replacements. An existing section stays visible until its replacement is ready. The scheduler aims to yield after about 2.65 ms, but an individual geometry or material build can exceed this. Jumps assemble all required blocks synchronously. The 70-section architecture test includes the extra edge sections around the playable route.

The pavement and track layout are deterministic. A 1.067 m tram gauge is represented by the running-head profile on each side of a track. The shader integrates the narrow flange and rail bands across a fragment footprint to avoid shimmering interrupted rails. A second shader cuts the crossing paint around the rail grooves. Surface colour, normal and roughness maps come from [surfaces.py](../tools/surfaces.py). Oil streaks, contact shadows, drain slots and curled leaves add smaller details in the nearest sections.

## Traffic and people

The full route has six directional traffic streams and 642 simulated vehicles, including objects behind and well beyond the camera. Only vehicles within 218 m are considered for drawing. Template caching avoids regenerating the same model and livery on every arrival. The traffic model updates in 1/24 s increments with interpolation. The pedestrian signals, vehicle phases, tram dwell and street sounds share the same simulation clock. [Traffic notes](traffic.md) document the assumptions, dimensions, photographs and validation.

The crowd uses eleven dressed adult base models with individual scale, clothing colour, gait phase, accessories and some distinct poses. The offline compiler transfers weights to fitted clothing. It solves knee positions from hip and ankle targets and produces 32 walking and 16 idle intervals with loop endpoints. Each model has a 17-joint palette plus three alternate arm transforms for parasols. The GPU interpolates rows of this palette per instance. The most influential two joints deform each vertex. Bags follow the hand, glasses and face coverings follow the head, and contact shadows follow individual steps. Nearby walkers adjust their paths to separate from one another and from the camera. At maximum density the arrangement and gait still involve approximations.

Street sound is synthesized locally by [audio.js](../src/audio.js). The sound bed mixes filtered noise, motor oscillators, speed-dependent tyre noise, stereo panning, a modest Doppler shift, a multi-part tram bell, alternating footfalls, foliage and electronic crossing ticks. The signal rhythm was informed by the [Transport Department’s description of audible signals](https://www.td.gov.hk/en/road_safety/road_users_code/index/chapter_2_for_pedestrians/persons_with_disabilities/index.html). The sound is an interpretation. V or the speaker button unlocks playback. Opening the route map suspends the audio context.

## Sources and optional asset rebuilds

- [Architecture](architecture.md) documents the towers, library, court, curved tenement corner, lion models and original façade sheets. [Bridge geometry](../src/landmarks.js) cites the reference images for the [Yee Wo footbridge](https://www.discoverhongkong.com/content/dam/dhk/intl/explore/nightlife/the-ultimate-midweek-party/yee-wo-street-960x720.jpg), Queensway walkways and [Canal Road](https://commons.wikimedia.org/wiki/File:Canal_Road_Flyover_Villain_hitting_13-04-2024(1).jpg).
- [Retail notes](../tools/shop-assets.md) include image prompts, shopfront studies, station portals, display canvases and ad lettering. [Newsstand notes](../tools/kiosk-assets.md) describe the seven kiosk and handcart locations. The optional original generated art is in `refs/shops/` in the source archive. Use `node tools/shop-pack.mjs` to pack the four sheets. The app itself uses the smaller WebP atlases.
- Marking references included this [bus-stop view](https://images.cgibackgrounds.com/image/w/800/h/0/hong-kong-city-street-urban-infrastructure), a [street paint detail](https://image.hkhl.hk/f/1024p0/0x0/100/none/0b8ebb79a1f83af97c8abdcb9eb41faa/images/_2019091915231884824.jpg), [North Point traffic](https://a.travel-assets.com/findyours-php/viewfinder/images/res70/464000/464415-North-Point.jpg) and the [Causeway Bay crossing](https://www.discoverhongkong.com/content/dam/dhk/intl/explore/shopping/shopping-map-in-cwb/shopping-in-cwb-header-4-3.jpg). The browser draws the bilingual road markings from code.
- [Poly Haven’s sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) is included at 2,048 × 1,024 in Radiance HDR format. See [lighting.md](lighting.md) for regeneration of the light field.
- The [MakeHuman system assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) supply clothes, hair, fitted meshes and texture inputs. The [MakeHuman repository](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data) supplies the base mesh, morph targets, skeleton and weights. The compiler uses the CC0 data. It does not need the MakeHuman application. See the [licensing notice](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md).

[inputs.json](inputs.json) lists exact source URLs, byte counts and SHA-256 digests. The optional `python tools/inputs.py cast --fetch` downloads about 285 MB into `refs/` if you want to modify the character compiler. `python tools/inputs.py route --fetch` asks for the original transit files. These are live feeds and may change. The downloader checks each hash and refuses to replace an existing file. The stored CSV remains usable when a feed changes.

Python 3.13.5, NumPy 2.2.6, SciPy 1.16, Numba 0.61.2, Pillow 11 and OpenCV 4.13 were used for optional compilation. The ordinary build only uses the npm dependencies.

```sh
python tools/route-data.py
python tools/surfaces.py
python tools/cast.py
python tools/shades.py
node tools/pack-cast.mjs
npm run portable
```

The first command writes `review/tram-stops.csv` for comparison. The surface and character commands regenerate runtime assets. If static surfaces or geometry change significantly, follow the two-pass bake instructions before making the portable build. The small street signs are drawn locally, so reference machines should have Traditional Chinese glyph coverage.

## Verification

Run from the source root. The Playwright scripts use installed Chrome. Scripts which target the development server expect port 5186 by default. The module checks below use the local dependencies and packaged assets.

| Command | Check |
| --- | --- |
| `npm test` | Movement across marked openings, full-route pavement runs, camera steering, an hour of simulated traffic, and varied crossing times |
| `npm run test:route` | All 21 stop positions and headings, light volume size, finite half-floats and per-probe layout |
| `node tools/route-precision.mjs` | Centreline displacement due to rounding and smoothing, and the two offset pavement lengths |
| `node tools/traffic-gauge.mjs` | Swept vehicle, mirror, platform and tram clearances |
| `node tools/pavement.mjs` | Ground coverage, curb height and static clearance at eye and chest heights on the actual warped geometry |
| `node tools/arch-check.mjs` | Vertex attributes, deterministic revisits, bounds and landmarks across all three detail levels |
| `npm run test:crowd` | Crowd separation around the 25 junctions with the dev server running |
| `node tools/test-cast.mjs` | Dressed people at different angles, accessory alignment and animation samples |
| `node tools/profile.mjs` | Short interactive render timing in Chrome at 1,600 × 900 with the dev server running |
| `node tools/benchmark.mjs` | Offline timing at a 1,920 × 1,080 viewport with the internal resolution of each preset. Records browser frame intervals and walked distance at North Point and Causeway Bay with street sound active. |
| `node tools/view.mjs sample,872,-10.1,-0.69,0.083,10.3` | Single development capture given metres along route, lateral offset, yaw, pitch and simulation time |

These PowerShell commands verify the file build completely offline. Run one test at a time on a memory-limited GPU. The continuous test takes about 56 minutes at walking speed. Set `FAST=1` to hold Shift for the full route, or `END` to a shorter distance in metres. The walk logger uses real browser key events and animation frames.

```powershell
$env:FILE = 'Island-Westbound.html'
$env:OUT = 'evidence/controls'
$env:SWITCH = '1'
npm run test:browser
$env:OUT = 'evidence/views'
$env:ALL = '1'
$env:Q = 'high'
$env:W = '1920'
$env:H = '1080'
npm run test:grade
$env:OUT = 'evidence/traversal'
$env:Q = 'balanced'
$env:W = '1280'
$env:H = '720'
npm run test:walk
$env:OUT = 'evidence/jog'
$env:FAST = '1'
npm run test:walk
Remove-Item Env:FAST
$env:OUT = 'evidence'
npm run test:route
$env:OUT = 'evidence/lighting'
npm run test:lighting
```

Open a fresh terminal after these tests so the preset and output directory overrides do not affect other tools. `npm run guide` builds the local review gallery from the resulting files. `node tools/checkpoints.mjs` makes compact contact sheets for visual inspection. Run `node tools/guide-check.mjs` to test the gallery offline at desktop and phone widths. Use `BROWSER=msedge` to run the keyboard and touch tests using Microsoft Edge.

## Optional film

The standalone walk is the primary application. The separate MP4 demonstrates 14 passages. To recreate the film, install FFmpeg with libx264 and AAC support on the executable path, build the standalone file, then run `npm run movie`. The export launches the same offline app in Chrome, hides the HUD and steps the existing simulation at 60 Hz. Each take has a chosen start, duration, traffic phase and look direction. The crossing uses a held W input. Each frame is rendered as a new view of the 3D scene. A browser OfflineAudioContext advances in matching intervals using the same Web Audio synthesis. FFmpeg encodes the images, applies mild audio EQ and loudness normalization, and adds bilingual chapter metadata. The film is a fixed-step export and does not measure interactive frame rate.

Set `MODE=scout` to generate contact sheets instead. `CUTS=1,6,8` selects particular takes. `W`, `H`, `Q` and `FPS` control capture quality. `OUT` sets the intermediate directory and `MOVIE` the final filename.

After a full-length export, run `python tools/verify-movie.py` to decode the MP4 and write `evidence/movie.json`. Regenerate the gallery with `npm run guide` to include the film and extract chapter thumbnails with FFmpeg. Without this report the gallery omits the film tab.

## Archives

The source archive includes all runtime files, the first light field and the original four retail sheets. The complete archive adds the offline player, movie and gallery. Both extract into an `Island-Westbound` directory. From the source root, `python tools/distribute.py` builds the source archive. Adding `--complete` also checks the player and movie hashes against the recorded tests and packages a complete delivery. Each member is hashed a second time from the ZIP and checked against the source file. Use Python 3.11 or later.

