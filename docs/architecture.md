# Architecture and visual references

The walk is a street-level interpretation of the Hong Kong Island tram corridor. The measured route guides the sequence of districts. Individual plots, side streets, building footprints, setbacks and sightlines are reconstructed for this scene. Distances below use the route's internal coordinate in metres west of North Point.

## Visual landmarks

| Location | Approximate route distance | What to look for |
| --- | ---: | --- |
| North Point | 0–100 m | The view across the tracks shows painted concrete, weathered tile, window boxes and the first green scaffold. [King’s Road, North Point](https://www.locationscout.net/hong-kong/33813-kings-rd-north-point) and [the King’s Road shopfront photograph](https://www.stheadline.com/realtime-property/3529696/%E5%8C%97%E8%A7%92%E8%8B%B1%E7%9A%87%E9%81%93%E5%9C%B0%E8%88%96%E6%94%BE%E5%94%AE-%E9%80%A3%E7%B4%84%E6%84%8F%E5%90%91%E5%83%B95000%E8%90%AC) informed the scale of the windows, projecting floor plates and external air conditioning. |
| Hong Kong Central Library | 1,440 m | The broad arch, glazed core, geometric reliefs and wings with small square openings follow the [library’s description](https://www2.hkpl.gov.hk/en/about-us/HKCL/intro.html) and the [front elevation photograph](https://images.hongkonghomes.com/web/districts/causeway-bay/hong-kong-central-library.jpg). |
| Wan Chai | 2,580–3,460 m | [Hennessy Road](https://www.thelittleadventurer.com/the-play-areas-of-wan-chai/hennessy-rd-wan-chai/) informed the mixed frontages. Around 3,006 m, the [Rating and Valuation Department’s register, page 75](https://www.rvd.gov.hk/doc/en/urban.pdf#page=75) identifies the corner building as Chung Wui Apartments (中匯大樓). It also appears as [Chung Wui Mansion](https://www.meganmckean.com/vacation/rainbow-spotting-hong-kong-chung-wui-mansion) in photographic references. The curved end carries the pastel colour changes around the corner, as in [Hong Kong Hike’s photographs](https://www.hongkonghike.com/the-colorful-corner-buildings-of-hong-kong-and-why-theyre-disappearing/). The model compresses the real junction to fit one continuous route. |
| Pacific Place | 4,080 m | Stepped green glazing, granite bands and retail arcades draw on [Swire Properties’ project page](https://www.swireproperties.com/en/portfolio/current-developments/pacific-place/) and this [exterior view](https://www.discoverhongkong.com/content/dam/dhk/data/poi/media/p/pacific-place/pacific-place-02.jpg). Shop names and interiors in the arcade are fictional. |
| Bank of China Tower | 4,560 m | The crystal uses four interlocking prisms on a 52 m plan, following [the architects’ description](https://pcfarchitects.com/projects/bank-of-china-tower/). Its 315 m ridge and 367.4 m mast tips use [the bank’s published heights](https://www.bochk.com/en/aboutus/corpprofile/boctower.html). The entry, water gardens and street setback are condensed. |
| HSBC Main Building | 4,640 m | Look up for the tiered steel frame, service towers and hanging trusses. The model reaches 178.8 m, following the [government’s building profile](https://www.gohk.gov.hk/en/spots/spot_detail.php?spot=HSBC+Main+Building). The [ground-level view](https://www.gohk.gov.hk/uploads/photo/large/1635840225_2.jpg) informed the podium, escalators and bronze lions. |
| Court of Final Appeal | 4,640 m | Opposite the bank, the arcade has separate columns, arched openings, balustrades and a hipped roof. The [official building information](https://www.hkcfa.hk/en/faqs/cfa_bldg/index.html) and [view from Des Voeux Road Central](https://www.hkcfa.hk/filemanager/gallery/15/15%20View%20from%20Des%20Voeux%20Road%20Central.jpg) guided the modelling. |

The repair sites use layered poles, braces, a bowed translucent screen and a sloping catch fan. [Lam Yik Fei’s photographs](https://www.lamyikfei.com/bamboo-scaffolding-in-hong-kong) and [this street view of a scaffold](https://note.com/sophie_bl_hk/n/nf2cdbbd56d7d) guided the silhouette. The locations are illustrative.

## Geometry and materials

- `src/architecture.js` emits indexed quads into one staging buffer per material. The generator keeps a separate seed for each elevation and bay. It builds deep reveals, split air conditioners, opening casements, clothes racks, grilles, drain stacks and side-street service entrances. Long panels split on the same grid as the route before triangulation so they follow street bends with fewer vertices.
- `src/archSurfaces.js` draws original tileable textures, paired roughness maps, a 64-window atlas, condenser faces, fabric, plants and scaffold mesh. Distant buildings share simplified façade sheets. Shopfronts and major advertisements are separate layers.
- `src/archReflections.js` supplements the lighting system’s environment probe with a view-dependent approximation of the opposite side of the street. A reflected ray intersects a virtual wall and samples a procedural city strip. The contribution fades toward the sky and on rough materials. A vehicle or pedestrian passing a window will not produce an accurate individual reflection in this layer.
- `src/civic.js` selects the five landmark sites. `src/archCivicKit.js`, `src/archCulture.js`, `src/archBanks.js` and `src/archPacific.js` build them from extrusions, analytical surfaces and repeated structural elements. The interiors use textured recesses. The library, court and Pacific Place heights are artistic approximations. The library fountain uses parabolic jets, and the Bank of China pools use animated ripple normals driven by the walk clock.
- The linked photographs served as visual references. The architecture layer ships its own geometry and maps. It makes no remote requests for reference photographs. Building names and marks identify the represented sites.

## Rebuild and verify

The generated files are included. Run the following from the project root to regenerate them or check a change.

| Command | Purpose |
| --- | --- |
| `node tools/arch-atlas.mjs` | Draw the eight WebP texture sheets in `public/arch/`, including masonry, paving, roof, planting, glazing, lobby and bilingual labels. Rebuilding the lettering requires locally available fonts with Traditional Chinese glyphs. The packaged labels already contain the glyphs. |
| `node tools/arch-guardian.mjs` | Regenerate `src/arch-guardians.dat`. The two lions use distinct poses. The generator blends signed-distance volumes and spline strokes, cuts channels for the mane, extracts the surface with marching cubes, and simplifies it to two levels of detail. |
| `node tools/arch-check.mjs` | Build all 70 sectors through three detail levels in a browser. Check finite vertex attributes, index ranges, warped geometry and expected heights of the five landmark sites. Revisit the initial sector and compare its vertex streams. The output reports ordinary architecture triangles separately from those landmarks. |

The atlas and validation tools use Playwright Chromium, with installed Chrome as a fallback. The lion generator runs in Node. No asset-generation service is required.

