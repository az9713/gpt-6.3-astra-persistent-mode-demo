[![Launch the live Hong Kong 3D walking tour from North Point to Central](media/social-preview.jpg)](https://az9713.github.io/gpt-6.3-astra-persistent-mode-demo/)

# Island Westbound · North Point to Central

Walk **5.176 km** from North Point to Central in a first-person Three.js reconstruction of Hong Kong Island. Follow the guided camera, cross the tram tracks on green or turn around to watch the traffic.

The challenge was to build a photorealistic, playable street in three hours. **GPT-6.3 Astra** took **179 minutes** in Codex Persistent mode, with one prompt, one lead agent and three parallel agents. The weekly meter rose **13 percentage points**, an estimated **$3 share of the subscription** if all of that usage came from the tour.

[Play](#play) · [Cost and usage](#what-did-it-cost) · [Development journey](#development-journey) · [Original prompt](#original-prompt) · [Persistent mode](#persistent-mode-goal-and-the-three-hour-limit) · [Technical notes](#how-it-works) · [Setup](#system-and-installation)

## Play

**[Walk from North Point](https://az9713.github.io/gpt-6.3-astra-persistent-mode-demo/) · [Start under the Yee Wo Street bridge on High](https://az9713.github.io/gpt-6.3-astra-persistent-mode-demo/?s=1709&x=10.356&yaw=.651&pitch=.313&quality=high) · [Download the offline game](https://github.com/az9713/gpt-6.3-astra-persistent-mode-demo/releases/download/v1.0.0/Island-Westbound.html)**

Press **Space** to start walking and **V** for stereo street sound. Drag to look around. Open **M** for 19 locations and three quality presets. A desktop GPU and WebGL 2 browser work best. Allow time for the first shader compilation.

<details>
<summary>Controls, crossings, camera settings and suggested stops</summary>

The guided camera resumes a few seconds after you stop dragging. A full automatic walk at 1.55 m/s takes about 56 minutes. Hold Shift to cover it in about 22 minutes.

Press **M** and choose **Yee Wo Street** to walk under the circular bridge, **Causeway Bay** to see the moving tram against the huge retail screens, or **Chung Wui Apartments** for the curved residential frontage.

| Control | Action |
| --- | --- |
| W A S D | Move relative to where you are looking. Manual input stops automatic walking. |
| Up and down arrows | Walk forward and backward |
| Left and right arrows | Turn |
| Mouse drag | Look in any direction. Double-click to capture the mouse and press Esc to release. |
| R | Face along the route towards Central |
| Shift | Jog at 3.9 m/s |
| Space | Start or stop automatic walking along the current pavement |
| M or the district button | Pause the walk, open the map, choose a view, or select a point on the gold line |
| V | Toggle the synthesized stereo street sound, initially muted |
| F | Request fullscreen on supported browsers |
| H | Hide or restore the controls for a clean view |
| Esc | Close the map and restore the controls |
| Touch | Steer with the left thumbstick, drag the street to look, and tap the lower-right control to face forward |

**Crossing the road.** Both pavements are walkable. At the yellow bars, stop automatic walking, turn to face across the road, and walk directly across on the green pedestrian signal. The railings limit crossing to marked openings. If you change your mind mid-crossing, Space finishes the crossing and continues west. The app confines travel to this corridor. Side streets, shop interiors, footbridges, lifts and trams are exterior scenery.

Open **M** to disable camera movement or guided turns independently. The walking camera respects the system’s reduced-motion preference on first load. The map offers three graphics presets. Changing the preset reloads the scene at the same route distance and facing angle. A crossing reload returns you to the nearer pavement. Traffic starts a fresh cycle.

</details>

<details>
<summary>Offline player and complete archive</summary>

Double-click **Island-Westbound.html** in the delivery folder. It contains the code, HDR sky, light field, textures, animations, local sound engine and credits. Chrome on Windows was the primary test environment. Network access, a server and installation are unnecessary for this file. If you have the source archive only, build it with the three commands in [Setup](#system-and-installation).

The [complete offline archive](https://github.com/az9713/gpt-6.3-astra-persistent-mode-demo/releases/download/v1.0.0/Island-Westbound-complete.zip) also includes **Island-Westbound-preview.mp4** and a local gallery at **evidence/index.html**. Extract the complete folder before opening the gallery. Use **Walk here** to visit the selected view. The **Lighting** section lets you drag across the same scene rendered with different indirect lighting, inspect the probe readings along the route and compare the camera’s exposure with the meter target.

</details>

### Video tour

https://github.com/user-attachments/assets/9b3b88c5-f4f4-42d5-a3a0-d032ff5b3162

[Watch the compressed MP4](https://az9713.github.io/gpt-6.3-astra-persistent-mode-demo/media/island-westbound.mp4) · The 75.5-second film uses a fixed simulation step. Try the live build to judge responsiveness.

## What did it cost?

The original creation turn ran from **07:21:55 to 10:20:55 UTC on 17 December 2026**. The later request to open Chrome and the publication work are outside these totals.

| Measure | Result | Meaning |
|---|---:|---|
| Elapsed | **2 h 59 min** | 59.6 seconds left under the three-hour ceiling |
| Weekly allowance used | **+13 percentage points** | Change in the shared weekly meter. Rounded readings include any concurrent usage. |
| Subscription allocation | **$3.00 USD** | Illustrative at $100/month × 12 ÷ 52 × 0.13, assuming all 13 points came from this run. This allocates part of an existing subscription. |
| Standard API equivalent | **$150.91 USD** | Estimated token cost for all four agents at published GPT-6.3 Astra rates, assuming the observed cache hits. |
| Actual incremental charge | **Unknown** | The session records show no itemized dollar charge. The two estimates above are alternatives and should never be added. |

<details>
<summary>How the two estimates were calculated</summary>

Run `node tools/verify-usage.mjs` to check the arithmetic. The [usage data](docs/usage.json) covers 1,684 distinct model responses. Of 246,089,310 input tokens, **98.81% were cached**. Repeated context counts on each call. At [OpenAI’s published rates](https://openai.com/index/introducing-gpt-6-3-astra/), the calculation in USD is

```text
(2,928,554 × $8 + 243,160,756 × $0.40 + 755,373 × $40) / 1,000,000 = $150.9076544
```

These are uncached input, cached input and output respectively. Reasoning is already included in output. The estimate excludes separately priced tools, generated imagery, electricity and hardware. A fresh run could cache a different fraction. See [Pro plan pricing and shared limits](https://help.openai.com/en/articles/9793128-about-chatgpt-pro-tiers) and [recalculate the estimate](https://az9713.github.io/gpt-6.3-astra-persistent-mode-demo/DEVELOPMENT-JOURNEY.html#cost).

</details>

## Development journey

| [179 minutes on Hong Kong Island](https://az9713.github.io/gpt-6.3-astra-persistent-mode-demo/DEVELOPMENT-JOURNEY.html) | [Screenshot gallery](https://az9713.github.io/gpt-6.3-astra-persistent-mode-demo/evidence/) |
|---|---|
| [![Open the interactive development journal on GitHub Pages](media/development-journey.jpg)](https://az9713.github.io/gpt-6.3-astra-persistent-mode-demo/DEVELOPMENT-JOURNEY.html) | [![Nine rendered views from North Point to Central](evidence/contact-sheet.jpg)](https://az9713.github.io/gpt-6.3-astra-persistent-mode-demo/evidence/) |
| Compare indirect light at the newsstand, inspect the kerb repair and vary cache hits in the cost calculator. | Explore 27 views captured on High. Choose **Walk here** to enter the tour at a captured viewpoint. |

[Open the embedded journal](https://az9713.github.io/gpt-6.3-astra-persistent-mode-demo/README.html#journey)

### Original prompt

The inspiration was [@norio’s post on X](https://x.com/norio/status/2132064425373016086). The Hong Kong setting, east-to-west route, camera brief, browser tests and three-hour ceiling came from the original prompt.

<details>
<summary>Read the full prompt, including the hard time limit</summary>

```text
Using Three.js, implement a complete, fully coded 3D scene that runs in real time in a browser, using HDR-capable global illumination (indirect light and bounce light) to make it as photorealistic and visually striking as possible.

Set the scene in contemporary Hong Kong Island on a sunny Summer day. Create a walking tour from North Point to Central. Meticulously build out details that evoke modern day Hong Kong along the main roads that connect the East side and the West such as Kings Road, Hennessey Road etc.

Make it playable as a realistic first-person walking experience.
Implement camera work and post-processing that feel raw (gritty) and close to live-action footage, including an appropriate eye level (eye height), subtle movement while walking (head bob), the perspective characteristic of a wide-angle lens, automatic exposure adjustment (Auto Exposure), and slight lens distortion and film grain.

- Actively gather the reference images you need and use visual understanding tools.
- Don’t stop at writing code. Actually launch the scene in a browser, walk through it, and take screenshots from multiple viewpoints to evaluate it visually. Detect broken scale, blown-out highlights and crushed shadows in the lighting, floating objects, and CG-specific unnaturalness, then iteratively refine the look (lookdev) until it approaches the references.
- Use as many subagents as you like, and appropriately divide and parallelize tasks such as “rendering foundation, HDR/GI, sky and cloud shaders,” “residential architecture shells, road surfaces and drainage channels,” “detailed props such as utility poles, power lines, streetlights, outdoor AC units, potted plants, and vehicles,” and “generating original textures and roughness maps for asphalt and weathered walls,” to achieve an overwhelming density of detail.

Work up to 3 hours and no more.
```

</details>

[Plain text](docs/prompt.txt) · [Development journal source](DEVELOPMENT-JOURNEY.html) · [Lighting method](docs/lighting.md) · [Visual and numerical review](docs/review.md)

### What did persistent mode change?

At minute 17, Chrome already showed a street. At minute 150, an automated geometry test caught a utility cover **15.6 cm above the road** under the Yee Wo Street bridge. The automatic walk passed beside it. Only a separate check along the kerb found the problem. Astra moved the cover, widened the walking boundary around leaning trees and repeated the route on the corrected build.

The team inspected, repaired and verified the scene in one turn. Parallel agents built architecture, shops and traffic while the lead integrated the renderer, crowd, route and tests. The user explicitly requested those agents. No follow-up prompt was needed to start a second lighting pass or check the entire walk.

The cap changed the schedule. Walking 5,176 m at 1.55 m/s consumes nearly 56 minutes. The first full walk began **109 minutes in**, while other checks continued. After the late fixes, about 28 minutes remained. A jog at 3.9 m/s could finish in that window. A second normal-speed walk could not.

<details>
<summary>Compare North Point at minute 16 and at delivery</summary>

| Early North Point render, minute 16 | Delivered North Point render |
|---|---|
| ![Early render of the empty pavement at North Point](media/first-street.jpg) | ![Final North Point with people, tram stop, lighting and signage](evidence/views/01-north-point.jpg) |

</details>

**Only the three-hour run was performed.** The one- and two-hour checkpoints come from that run. A different deadline could change the order of work. There is no controlled comparison showing a speedup or a guaranteed quality difference.

<details>
<summary>Timeline, costs and what five hours might have changed</summary>

| Scenario | What you would see or learn |
|---|---|
| **1 hour** · observed checkpoint | [Working crossings](media/first-hour.jpg), moving traffic, dressed pedestrians, landmarks, street audio and an HDR sky. The first full route-wide bounce bake, offline package and endurance run were still ahead. Cumulative API equivalent **$68.98**. |
| **2 hours** · observed checkpoint | Two lighting passes, exposure refinements, a portable player and a full walk in progress. Cumulative API equivalent **$127.59**. |
| **3 hours** · delivered | A 55:43 walk on the earlier build, clearance repairs, a 22:11 jog on the revised build, 27 High-quality views, an offline rebuild and a film. **$150.91** total. The last hour added **$23.32**. |
| **5 hours** · proposed use | Spend the extra two hours on simultaneous normal-speed traversals of both revised pavements, repeated faces and gait, and loading stalls. Retest the worst frames against the same cameras. A physical phone would still require a device. Cost cannot be projected linearly from this run. |

Without Persistent mode, the same prompt still required browser testing. An earlier handoff at the first playable build could have missed the kerb defect. Without a deadline, Astra could have repeated the full walk or finished earlier. Neither alternative was measured.

**Time and cost are separate.** The prompt set a maximum elapsed time. This run did not test whether the app would automatically stop at three hours. The last hour accounted for only 15.5% of the estimated API cost because long browser tests could run between model calls.

</details>

## Persistent mode, `/goal` and the three-hour limit

**On GPT-6.3 Astra in a supported desktop chat, `/persistent` and `/goal` are functionally equivalent.** Both enable Persistent mode, so Astra can keep working without waiting for another prompt.

- **`/persistent` for open-ended refinement** — “Build a photorealistic Hong Kong walking tour. Refine it for up to three hours.”
- **`/goal` for a measurable outcome** — “Fix all failing tests and achieve 95% code coverage.”

Either command works for either example. The choice is a prompting preference. The tour’s three-hour limit came from the [last line of the prompt](docs/prompt.txt).

<details>
<summary>When does /goal behave differently?</summary>

The distinction is mostly historical. [OpenAI’s desktop guide](https://learn.chatgpt.com/docs/long-running-work?surface=app) explains where the original, separate Goal mode still applies.

| What you choose | How work continues | What counts as done for this tour |
|---|---|---|
| 1. Persistent mode without a user deadline | Astra can build, inspect and revise within one turn. Usage and product limits still apply. | Give it a finish line, such as reaching Central on both pavements and reporting every failed crossing. It can finish as soon as it has the evidence. |
| 2. Persistent mode with a user deadline **(this run)** | The same mode has an extra instruction to budget elapsed time. | “Work up to 3 hours and no more.” Finish early if ready. Otherwise, stop by the deadline and disclose gaps. We jogged the full revised route but had no time to walk it again at normal speed. |
| 3. `/goal` with Persistent mode available in the desktop app | It selects the same mode as the infinity button (∞). There is no second objective to manage. | Without a deadline this is case 1. Add the three-hour sentence and it becomes case 2. |
| 4. `/goal` in a chat that uses separate Goal mode | Codex keeps the objective across turns and prompts itself to resume unfinished work. The desktop progress row lets you pause, edit, resume or clear it. | Specify a testable objective, such as checking all 25 crossings, repairing failures and saving the results. The objective itself sets no three-hour deadline. |

**Check the interface.** In the desktop app, look for **Persistent** in the model picker or a separate goal progress row. In eligible new [Codex CLI 0.178.0 chats](https://learn.chatgpt.com/docs/changelog), enter `/goal` **on its own**, then send the task. [Inline text can be treated as an ordinary prompt](https://github.com/openai/codex/pull/67314), and [resumed chats can retain older goal settings](https://github.com/openai/codex/pull/67315).

**Try it on the existing tour.** Select Persistent and send “Walk both pavements from North Point to Central at 1.55 m/s. Log any stall longer than one second and save both reports.” For a timed version, append “Stop after one hour and list any unfinished checks.” Each walk takes about 56 minutes, so completing both in an hour would require parallel runs. Record the extra GPU load if you compare stall times.

**Other useful choices.** An ordinary request can still run tests and fix defects. Use `/plan` first if you need help defining success. For monitoring, Persistent mode can wait between checks, for example until a route test finishes. The desktop app consumes no model tokens while it shows **Resting**. Checking the result and acting on it use tokens again. [See the tour examples and related limits](https://az9713.github.io/gpt-6.3-astra-persistent-mode-demo/DEVELOPMENT-JOURNEY.html#modes).

</details>

## How it works

A 1.64 m camera follows a curved street assembled in 80 m sections. Two passes over 47,520 lighting probes supply directional bounce light. The live renderer adds local light transfer, shadows, reflections, adaptive exposure, gait, lens distortion and grain. The HDR pipeline finishes in sRGB. Traffic, pedestrians, signals and sound share a simulation clock.

Short offline Chrome tests with sound at North Point and Causeway Bay averaged **102 fps on High at native 1920 × 1080** and **112 fps on Balanced at 1814 × 1020** on an RTX 3050 Laptop GPU. These were two eight-second samples per preset. The full jog under concurrent load recorded a 1.15-second stall. [Benchmark data](evidence/benchmark.json) · [Full walk](evidence/traversal/run.json) · [Revised jog](evidence/jog/run.json)

<details>
<summary>Route, tram stops and reconstruction choices</summary>

The [Transport Department’s tram stop sequence](https://static.data.gov.hk/td/routes-fares-xml/RSTOP_TRAM.xml) and [GTFS stop coordinates](https://static.data.gov.hk/td/pt-headway-en/gtfs.zip) provide 21 anchors between North Point Road and Pottinger Street. The [westbound tram map](https://hktramways.com/images/googleMap/HK-tram-route-map-WB.pdf) and [tram service notice](https://www.td.gov.hk/filemanager/en/content_13/GN_Tramway%20Ordinance_Eng_revised.pdf) informed the sequence of roads and stops. See the [coordinate table](docs/tram-stops.csv).

The length of 5,176 m is the sum of approximate stop-to-stop chords, rounded to metres. The road bends smoothly between the measured headings. Road widths, intersections, plot sizes, building heights, signs, shop tenants, pedestrians, traffic, tram platforms and signal cycles are artistic reconstructions. The street is contemporary in style. It represents a particular imagined summer afternoon. It is unsuitable for real navigation.

The main road sequence is King’s Road, Causeway Road, Yee Wo Street, Hennessy Road, Johnston Road, Hennessy Road again, Queensway, and Des Voeux Road Central. The 19 selectable views include both sides of the street. These are camera bookmarks, separate from the 21 tram anchors. The automatic walk follows the pavement you start on.

</details>

<details>
<summary>Geometry, animation, lighting assets and credits</summary>

The buildings, ground, furniture, bridges and vehicles are geometry. Some signs, shelves, products and views into shops use original synthetic imagery behind modelled surfaces. People use dressed [MakeHuman CC0 assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) with custom animation. The sky uses [Greg Zaal and Jarod Guest’s CC0 HDR capture](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky), adjusted to the scene’s sun. No online map tiles, streaming imagery, trackers or recorded street audio are required.

- [Lighting, camera and experiments](docs/lighting.md) describes the two HDR radiance passes, spherical harmonics, screen-space light transfer, specular probes, lens and exposure controls.
- [Production and verification](docs/production.md) explains the route fit, streaming, character animation, asset inputs, test commands and film export.
- [Architecture](docs/architecture.md), [traffic](docs/traffic.md), [retail](tools/shop-assets.md) and [newsstands](tools/kiosk-assets.md) include visual references and modelling decisions. [Credits](public/credits.txt) also ship inside the app.
- [Walk review](docs/review.md) records image checks, changes, measured limits and remaining flaws.

</details>

### Limits

The large-scale bounce field is precomputed for the static city. Moving people and vehicles receive that light and cast real-time shadows. Screen-space light transfer depends on what the camera sees. The final display is tone-mapped sRGB. At close range, recurring faces and livery, simplified hands, occasional sliding feet, interpenetration between people and accessories, and transitions between levels of detail can still reveal the simulation. Fast location jumps can pause briefly for geometry assembly. Touch controls were exercised with browser emulation. Actual phone GPU performance was not measured.

## System and installation

Use a hardware-accelerated WebGL 2 browser with `EXT_color_buffer_float` and `DecompressionStream`. A dedicated GPU is preferable. The first load includes shader compilation, pedestrian decompression and nearby street construction. If performance is low, choose **Performance** on the map. Some small signs are typeset in your browser, so a Traditional Chinese system font improves coverage.

<details>
<summary>Build from source and reproduce the published site</summary>

The standalone file works via `file://`. For development, use the versions locked in the repository. Node 22.22 and npm 9.9.4 were used on Windows. These commands work from the extracted source directory.

```sh
npm ci
npm run portable
npm run preview
```

The production HTTP version is served on [127.0.0.1:5187](http://127.0.0.1:5187/). Stop the server with Ctrl+C. For an editable build, run `npm run dev` and open [127.0.0.1:5186](http://127.0.0.1:5186/). Hot reload is disabled, so refresh the browser after a source edit. `npm run build` writes the self-contained static site to `dist/`. Serve that folder over HTTP. Use the portable file to play directly from disk.

To reproduce the public edition after building, run `node tools/pages.mjs` followed by `python tools/readme-page.py` (Python-Markdown 3.8.2). Serve the resulting `review/site/` directory over HTTP. It includes the article, the compressed video and the browser gallery. The release ZIP preserves the original pre-publication build.

</details>

[Launch the tour](https://az9713.github.io/gpt-6.3-astra-persistent-mode-demo/) · [Return to play instructions](#play)
