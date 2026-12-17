# Hong Kong Island traffic

The fleet runs in six lanes on the same curved road as the walker. Its local coordinates are metres, with `-Z` forward and a road surface 0.15 m below the pavement. Westbound vehicles keep to the left at negative lateral coordinates. Eastbound vehicles turn through 180 degrees. The visible street has two tram tracks, two lanes for mixed traffic and two outer lanes for smaller cars.

## Reference and modelling choices

Every vehicle mesh, headlamp, wheel, window, door, passenger, advertisement and printed sign in this module is drawn in code. Reference photographs inform proportions, placement and colour. The traffic module loads no external photographs or vehicle models.

| Subject | Sources and interpretation |
| --- | --- |
| Tram dimensions | The [Transport Department’s 2025 digest](https://www.td.gov.hk/mini_site/atd/2025/en/section5-12.html) gives a 1,067 mm track gauge. A [Hong Kong Tramways presentation, slide 11](https://www.ideascentre.hk/wordpress/wp-content/uploads/2014/02/HKT-Presentation-Ideas-Centre-27.3.14.pdf#page=11) gives a 9 m by 2 m car. The simulated tram has a roughly 1.95 m body, a 9.16 m envelope with end fenders and the full wheel gauge. A small body-width allowance keeps the rigid overhang clear of the curved platforms. |
| Tram appearance and operation | [Canon Hong Kong’s photographs](https://www.canon.com.hk/en/club/article/itemDetail.do?itemId=10353) and [Marketing-Interactive’s coverage](https://www.marketing-interactive.com/how-hong-kong-tramways-plans-to-stay-connected-to-youths-in-hk) informed the sash windows, front proportions and livery. The [operator’s history](https://www.hktramways.com/en/our-story) and [fare guide](https://www.hktramways.com/en/schedules-fares) informed the rear barrier and front farebox. The green car combines timber trim with a modern destination display. |
| Double-decker buses | The [Citybus Enviro500 photo gallery](https://www.orientalmodelbuses.co.uk/Xtra/HK-CTB-8320.htm) shows the 12 m vehicles from several sides, particularly [8320](https://www.orientalmodelbuses.co.uk/Xtra/ctb-8320-1-BIG.jpg), [8322](https://www.orientalmodelbuses.co.uk/Xtra/CTB-8322-2-big.jpg) and [8360](https://www.orientalmodelbuses.co.uk/Xtra/CTB-8360-3-big.jpg). The model follows their swept front cap, three axles, upper rail, two doors, ventilation shutters and rear lighting. Destination boards borrow termini from the [route 2 notice](https://mobile.citybus.com.hk/pdf/E202501145a03.pdf) and [route 10 listings](https://mobile.citybus.com.hk/nwp3/?ds=ETA&f=1&l=1). |
| Urban taxis | [Toyota’s Crown Comfort specification](https://www.toyota-global.com/company/history_of_toyota/75years/vehicle_lineage/car/id60005626/index.html) supplied the nominal 4.695 × 1.695 × 1.515 m dimensions and 2.785 m wheelbase. The [Hong Kong cab photograph by nighteye](https://www.flickr.com/photos/myfavoritepictures/12984949294) and [Curbside Classic’s detail photographs](https://www.curbsideclassic.com/curbside-classics-asian/cc-global-1995-toyota-crown-comfort-japans-crown-victoria/) informed the silver roof, fender mirrors, boot, insignia and light assemblies. |
| Other traffic | [Le Petit Journal’s Hong Kong taxi photographs](https://lepetitjournal.com/hong-kong/les-taxis-hongkongais-100-ans-dhistoire-286759) and [Toyota’s Alphard and Vellfire release](https://global.toyota/en/newsroom/toyota/39287317.html) informed the taller hybrid cab and executive MPV. The saloons, vans, local campaigns, plates and seated occupants are illustrative designs. |

## Simulation assumptions

- The fixed 24 Hz car-following simulation advances independently of rendering. It accounts for stopping distance, headway, queue length and time needed to leave the crosswalk. The walker can delay an approach after a pedestrian phase. An abrupt step into the road can trigger emergency braking.
- The route, station and crossing coordinates come from `src/route.js`. The 70-second signal cycle includes a 17-second pedestrian interval. Vehicle density, timings, tram dwell of five seconds and the repeating services are scene choices. Buses follow the main road past shelters. There are no turning routes, live schedules or boardable vehicles.
- Closer trams open four hinged leaves while stopped. Windows, rails, seat backs, fare equipment and static seated figures are modelled for street-level views. Remote models progressively simplify those details. Car and bus wheel faces rotate with distance. Stop lamps illuminate during braking and stops.
- The local lighting probe supplies reflections. The vehicle materials use shared colour and emissive atlases, separate Fresnel glass and feathered contact patches. Three distance levels share geometry among matching vehicles. Models beyond 218 m leave the render pool.

## Repeating the checks

Run the following from the project root after installing the project dependencies. The preview needs Playwright and the Chrome browser channel. It starts a local server, renders each vehicle from both ends and writes JPEGs to `review/`.

```sh
node tools/traffic-check.mjs 3600
node tools/traffic-walk.mjs 20
node tools/traffic-gauge.mjs
node tools/traffic-preview.mjs
```

The hour-long traffic replay recorded a minimum 1.82 m longitudinal queue gap with zero overlaps, new red-light entries or stopped obstructions in the tested boxes. The crossing replay covered 1,500 attempts at 12.5, 19 and 60 Hz, including waiting in the road for 33 s and entering during vehicle green. It reported zero blocked attempts, player overlaps or vehicle occupancy during the pedestrian interval. The gauge check samples the nominal body, mirror and platform envelopes on bends. Its narrowest sampled margin was about 23 mm at a tram shelter roof. These are finite tests of a scene simulation.

The preview sampled 540 route positions and six camera bearings per position at a 66-degree vertical field of view. It checked 142 combinations of vehicle, livery, direction and detail level for finite mesh attributes, plus ground contact for the detailed tyres. Its traffic-only main-view estimate peaked at 101 draws and 114,744 triangles, including instanced wheel and stop-lamp details. Shadow, reflection, scenery and post-processing passes add separate costs.

For the browser test, start the application with `npm run dev -- --port 5186` and run `node tools/traffic-route.mjs` from another terminal. Set the `PORT` environment variable if using a different local server port. The test inspects closed and open tram doors, then sends keyboard input to cross the road in both directions. It starts walking near the end of a pedestrian phase and comes back during vehicle green. It checks vehicle clearance on animation frames and saves screenshots. The initial run completed both crossings with zero overlaps.

For manual review, open `/?s=0&paused&clean` and enter these console calls individually.

```js
walk.jump(6.6, -9.52, -.42, -.145, 0)    // Taxi rear, registration and contact shadow
walk.jump(16.8, 9.54, .49, -.16, 0)      // Approaching taxi and green tram
walk.jump(3.56, 3.05, 1.59, -.43, 8.85)  // Rear tram entrance, barrier and treads
walk.jump(3.56, -3.03, -1.58, -.41, 20.4) // Front exit, driver and farebox
walk.jump(30.52, -4.67, -3.14, .145, 28) // Bus nose, wipers and destination board
walk.jump(30.5, -8.78, -2.75, -.13, 36)  // Stopped bus, tram and taxi queue
```

Close inspection prompted revisions to the Crown Comfort boot and bumper, the curved bus windscreen and front cap, tyre contact shadows, passenger faces, the tram door openings and the driver's seat pedestal. Correcting inward-facing geometric normals removed a moving stripe artefact on the sunlit bonnet and boot.
