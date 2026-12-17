# Walk review

This review covers the packaged **Island Westbound** walk. In the complete delivery, open `evidence/index.html`. Choose a full-resolution still, a checkpoint from the walk, a fixed-exposure lighting comparison, or a film chapter. **Walk here** opens the playable file near that camera. It starts a new traffic cycle. The inspection shot between the rails returns to the adjacent pavement. In the source archive, [production.md](production.md) lists commands for recreating the captures.

The test platform was Windows with an NVIDIA GeForce RTX 3050 Laptop GPU and the browser’s ANGLE Direct3D 11 backend. Chrome and Edge were run through Playwright. The offline tests opened the single HTML file in fresh browser contexts with networking disabled.

## Looking down the street

The initial references included [King’s Road](https://www.locationscout.net/hong-kong/33813-kings-rd-north-point), [Yee Wo Street](https://www.discoverhongkong.com/content/dam/dhk/intl/explore/nightlife/the-ultimate-midweek-party/yee-wo-street-960x720.jpg), [Causeway Bay](https://www.discoverhongkong.com/content/dam/dhk/intl/explore/shopping/shopping-map-in-cwb/shopping-in-cwb-header-4-3.jpg), [Wan Chai](https://www.thelittleadventurer.com/the-play-areas-of-wan-chai/hennessy-rd-wan-chai/) and [Des Voeux Road Central](https://www.hkcfa.hk/filemanager/gallery/15/14%20View%20from%20Des%20Voeux%20Road%20Central.jpg). The visual target was the view between shop awnings, railings and passing vehicles from a pedestrian’s height. The [architecture](architecture.md), [retail](../tools/shop-assets.md) and [vehicle](traffic.md) notes give further references. Individual lots and buildings use artistic approximations.

| Observation during look development | Change and place to inspect |
| --- | --- |
| The first façades were too uniform at walking distance | Mixed tile bands, recessed windows, AC brackets and drainage stacks. Check the rounded end of Chung Wui Apartments and the view at Fortress Hill. |
| Rooflines and large shop displays competed with small pedestrian features | Added suspended signage, window displays, front counters, red newspaper racks, bottled drinks, leaf litter and scuffs on the red paving. Look across the stand at 59 m. |
| The distant rail grooves broke up into dotted streaks | Filtered the running-head profile by the pixel footprint and cut a gap through the yellow paint at each rail. The gallery includes a view looking down the tracks. |
| Direct sunlight and hard contact shading obscured dark clothes and recessed signs | Tuned the film curve and exposure range, then compared the shaded arcade, the street outside the fruit shop and views tilted towards the sky. |
| Simplified people looked rigid and floated over the pavement | Added a rigged walking cycle, moving arm accessories, step-following contact shadows, frame-dependent separation, and separate height treatment on the sloping curb. Look at the yellow crossing. |
| Smooth tracking made movement feel mechanical | Added a small gait-linked bob and roll, breathing, a finite shutter using previous-frame camera reprojection, and damped guided looks. The route map can disable both the guided turns and walking oscillation. |

### Dynamic range

An early grading test at the tram line placed 2.2329% of pixels at or below code 5 in all three channels. A revised trial at the same camera reduced that to 0.0472%. These are development tests. The final broader sweep below uses a separate set of 27 frames.

- **High preset.** 19 bookmarks and eight street details, each 1,920 × 1,080. The image checks used lossless browser readbacks before the gallery JPEGs were encoded.
- **Linear samples.** Every 37th row of the half-float scene target was sampled. All 4,665,600 sampled colour channels were finite. Every frame had radiance above one. The largest sampled value was 11.671875.
- **Display samples.** The largest fraction of pixels with all channels ≥ 250 was 0.0325%, overlooking Hysan Place. The largest fraction with all channels ≤ 5 was 0.0769%, on Hennessy Road. These tests detect extreme light or dark areas. They cannot rule out clipping in a single colour channel or judge the plausibility of the lighting.
- **Exposure.** At 1,328 m a mouse drag tilted the camera from the roadway up to the sky. GPU gain dropped from about 1.22 to 0.64. A return drag brought the gain back over one. The recorded target also changed as traffic passed below. The gallery plots both traces in its Lighting section. Internal HDR is tone-mapped for an ordinary sRGB display.

### Isolating indirect light

The renderer stores 47,520 probes. Both passes were unpacked and checked for invalid half-float values and layout errors. The second pass increased the luminance of the constant spherical-harmonic coefficient at 47,120 points and lowered it at 400. The median signed change was +0.016092 in linear scene units. The second iteration uses the first estimate in place of part of the baseline ambient illumination, so the result can darken locally.

The [comparison tool](../tools/light-study.mjs) captures four variants of each view with locked exposure and the same camera, direct light, shadows, geometry and glossy probe. Each number is the mean absolute change per 8-bit sRGB channel before JPEG encoding. Smaller changes between the two stored fields can be easier to see in shaded areas. The columns need not add because they are absolute differences after the display curve.

| View | Ambient to second field | First to second field | Second field to full | Ambient to full |
| --- | ---: | ---: | ---: | ---: |
| King’s Road arcade | 9.406 | 0.746 | 5.125 | 13.494 |
| Newsstand | 9.262 | 1.141 | 10.541 | 18.876 |
| Yee Wo Street | 4.124 | 1.141 | 3.469 | 6.200 |
| Hennessy Road | 4.311 | 1.088 | 5.221 | 7.333 |
| HSBC forecourt | 2.032 | 0.428 | 6.602 | 6.960 |

The strongest visual difference in this sample was under the newsstand canopy. In that view the local occlusion and colour transfer stage changed the image more than the second field alone did relative to baseline. The second bake makes a smaller contribution than either the world-space approximation as a whole or the screen-space stage. These differences establish that the passes affect the rendered image. They do not measure agreement with ground-truth radiometry. See [lighting.md](lighting.md) for the estimator and its limitations.

## Movement and scale

The route distance follows the centre of the tramway. For a separate [alignment check](../tools/route-precision.mjs), I placed the North Point Road origin on the first stop coordinate and compared all 21 smoothed centreline positions with the corresponding coordinates in a common local plane. The median horizontal difference was 19.05 m and the largest was 29.09 m at Pottinger Street. This compares two models derived from the same inputs. It cannot establish the accuracy of individual buildings or junctions. Sampling every 12.5 cm, the inside and outside bends gave horizontal lengths of about 5,189 m and 5,163 m on the two automatic walking lines. Speed and route progress use the 5,176 m centreline coordinate.

| Test | Result |
| --- | --- |
| Chrome and Edge offline interaction | Real keyboard events, mouse drags, audio activation, pausing on the map, route jumps, automatic walking, returning to the start and changing to Performance all passed. Both browsers preserved the camera at 1,328 m through the preset reload. |
| Touch emulation | The joystick, rotation, route picker and automatic walk worked in 390 × 844 and 844 × 390 CSS-pixel views. This used a desktop GPU. |
| Route | The 21 stop anchors reproduce 5,175.866 m of stop-to-stop chords. The final playable distance is 5,176 m. The camera steering test sampled 41,408 targets on the two pavements. |
| Walking bounds | 36 full pavement simulations and 300 crossings exercised both directions and two speeds at three update rates. All 25 yellow crossings remained traversable. |
| Traffic | One simulated hour with 642 vehicles in six streams and 375 additional crossing attempts produced no detected overlap, blocked crossing or new red-light entry. These tests use the model’s clearance envelopes. |
| Browser crossing | Four tram door leaves rotated from 0 to 1.439 radians in the dwell test. A late crossing and a reverse jog sampled 2,543 animation frames with no player overlap. The smallest measured distance from the camera centre to a vehicle box was 0.322 m. |
| Structure | Checked the 70 sectors including end buffers at all three detail levels. Mesh attributes, index ranges, landmark heights and repeat visits passed. The closest sampled tram-to-shelter margin was about 23 mm. |
| Shopfronts | All seven kiosks and carts stayed within their reserved verges. The minimum sampled clearance under an overhang was 2.246 m. Checked 103 advertising panels against bridge and adjacent frontage limits. |
| Crowd | 7,000 sampled configurations at 25 junctions gave a minimum centre distance of 0.677 m between viewer and pedestrian, and 0.374 m between nearby pedestrians. These are centre distances. Arms, parasols and shopping bags can intersect. |

### Two corrections at the kerb

A [surface and clearance check](../tools/pavement.mjs) constructed 10,872,737 static triangles at full detail in the curved road coordinate frame. It sampled the centre of each walking band every 12.5 cm, the inner and outer edges every 25 cm, and all marked crossings every 12.5 cm. It intersected the actual ground triangles below each sample and measured the distance from points at heights of 0.95 m and 1.64 m to other nearby triangles. Actors and wind displacement are outside this test.

The first pass found 13 eye positions less than 12 cm from verge trees at the extreme edge of the pavement. At 1,732.25 m, beside a Yee Wo bridge column, a service cover also extended 15.6 cm above the lowered side street. The final placement keeps each utility group on level paving. The collision boundary now widens around planted pits. Replaying 113 steps of forward input at Fortress Hill moved the camera 0.50 m further from a leaning trunk. See the Street details tab for the before and after images.

The revised test found a surface under every one of the 169,863 samples. The maximum difference between the top surface and the height used by the walking controller was 22.6 mm or less including paint, tactile elements, grilles and sloping curbs. Minimum sampled clearances were 23.5 cm at eye height and 13.8 cm at chest height, rounded to a millimetre. The central automatic paths cleared all tested objects by at least the 54 cm search radius. These checks sample discrete positions and do not prove collision freedom for a full articulated body.

### Browser endurance

Both runs use the portable file offline at 1,280 × 720 on Balanced. The logger records an actual screenshot at the start, every 80 m, and at the finish. It checks for invalid camera values, steps backwards, excessive steps forwards, missing near-detail sections, loading failures and a missing finish state.

**Full walk** began on the initial build before the two kerb corrections. **Full jog** uses the revised delivery with Shift held from the start. The two screenshots at a given distance naturally differ because their traffic and signals have had different amounts of time to advance. The two tabs and `evidence/traversal/run.json` and `evidence/jog/run.json` give the elapsed times, exact counters, SHA-256 hashes and input events for each build. These tests overlapped with other GPU work, so use the frame counts to understand the runs under that load.

At normal walking speed the route took 55 minutes and 42.78 seconds. Chrome logged 327,992 animation frames and no missing sections or invalid positions. There were 61 frame intervals longer than 50 ms and a maximum interval of 784.7 ms. The test captured 66 images. The logger recorded one Space key press, with no accelerated time or location jumps.

## Film and limits

The film is a separate 75.5-second fixed-step render of the same scene. All 4,530 frames decoded at 1,920 × 1,080 and 60 frames/s. Consecutive 128 × 72 luminance reductions showed no identical pairs. The 48 kHz stereo AAC stream matched the video duration, with decoded sample peak −3.17 dBFS. The film has 14 bilingual chapters. Sound is synthesized.

The simulation still looks computer-generated most clearly in close views of faces, hands, glass and the occasional slipping step. The crowd and vehicle fleet reuse models. Some shop displays and distant windows use shallow geometry and image sheets. Large jumps can pause for rebuilding. The light volume is too coarse for every local occluder, and reflections can lag or show the wrong angle. Side streets, interiors, elevated walkways and vehicle boarding are outside the playable corridor. No physical mobile device or non-Chromium browser was tested.

