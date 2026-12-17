# Hong Kong retail frontages

The walking tour uses an original reconstruction. The named anchor stores help identify each district. Most shop names, tenant layouts, campaign copy, prices and poster designs are fictional. The source photographs below informed proportions, fixture placement and typography. They are separate from the shipped textures.

## Visual references

* The narrow tenancies, vertical Chinese lettering, air conditioners, medicine shops and corner cafés draw on [King’s Road shopfronts in North Point](https://www.stheadline.com/realtime-property/3529696/) and [the local Citybus stop photograph](https://www.citybus.com.hk/en/uploadedFiles/busstopweb/w001373A001.jpg).
* The upper-level directories and signs draw on [Hennessy Road in Wan Chai](https://oir.centanet.com/lease/retail/hong-kong-wan-chai-wan-chaihennessy-road/detail/8ffb41a1-785a-4beb-b3fd-5c7978f2992c/) and [Yee Wo Street](https://oir.centanet.com/en/all/retail/hong-kong-causeway-bay-causeway-bay-yee-wo-street/detail/1036d5cb-54d1-447c-b633-8badc64c238c/).
* At [SOGO Causeway Bay](https://www.sogo.com.hk/en/support/contact-us), the digital screen uses the documented 71.7 × 19.2 metre face before the streets are curved. See [CVISION specifications](https://www.cvision.com.hk/wp-content/uploads/Cvision_EN.pdf) and [the Tourism Board’s crossing photograph](https://www.discoverhongkong.com/content/dam/dhk/intl/explore/shopping/shopping-map-in-cwb/shopping-in-cwb-header-4-3.jpg).
* The glazed technology store and blond wood display benches draw on [Hysan Place opening photographs](https://9to5mac.com/2012/12/14/tons-of-images-of-apples-new-hysan-place-hong-kong-flagship-store-gallery/). The massing at Central draws on [the Landmark entrance](https://n.oneday.com.hk/im/AofnMGiKZmg.jpg). These elevations are interpretive and the displays change during play.

## Assets

The built-in `image_gen` tool generated four original colour sheets. The exact prompts follow below. The runtime loads the packed [retail atlas](../public/shops/retail.webp) and [campaign atlas](../public/shops/campaigns.webp) locally. The photographs of the advertised products and the adult fashion models are synthetic. No one needs a generation service or a font download to play.

* `public/shops/retail.webp` holds 18 interior projections and 12 shelf images, stacked in three 1536 × 1024 sheets. Recessed rooms use a projective texture coordinate with a depth factor, real jambs, glass, cabinets and ceiling fixtures. The buildings are viewed from the street. Full walkable store interiors are outside the simulation.
* `public/shops/campaigns.webp` holds nine separate product and fashion images. A shader combines them with campaign copy and handles the LED display transitions.
* `public/shops/signs.webp` and `public/shops/ad-type.webp` hold signs, directories, menus, price cards, shop names and campaign lettering. The lettering was drawn in code and baked in Chrome with Traditional Chinese font support.

### Optional rebuild and checks

Install the repository dependencies and use a workstation with Chrome. The packed runtime atlases ship with the application.

```sh
node tools/shop-atlas.mjs
node tools/shop-campaigns.mjs
node tools/shop-preview.mjs check market glass station corner hysan landmark
node tools/shop-walk.mjs
```

The preview uses the production geometry, sky, radiance probe and film pass in an isolated browser scene. The `check` argument validates positions, normals, UVs, colours, indices and the seven station portals, and reports material counts and per-sector face counts. The images are written to the operating system’s temporary `shoprefs` directory.

The walk check launches the complete app in Chrome, uses keyboard movement, steering and automatic walking, and saves views in the same directory. It reports the proportion of pixels where all three 8-bit colour channels are at least 250 or at most 5. These capture statistics reflect the final tone mapping and JPEG output. They provide a quick exposure check and are best interpreted alongside visual inspection.

For new PNG sources, run `node tools/shop-pack.mjs path/to/sources`. The input folder must contain 1536 × 1024 files named `interiors.png`, `variants.png`, `shelves.png` and `campaigns.png`. Regeneration can change image alignment. Check the texture coordinates and the principal points in `src/shops.js` if the source sheets change.

## Generation prompts

### interiors.png

```text
Use case: photorealistic-natural
Asset type: Detailed texture atlas for an original 3D Hong Kong walking simulation. Wide landscape image in 3:2 ratio.
A contact sheet of EXACTLY TWELVE different professional documentary color photographs, laid out edge-to-edge as a regular grid of EXACTLY THREE COLUMNS AND FOUR ROWS. All tiles EXACTLY same landscape ratio 2:1, touching, no borders or gutters anywhere. Each tile is a separate ultra-realistic straight-on frontal interior view from just INSIDE the door of a small, busy contemporary Hong Kong street-level shop, natural wide-angle lens at eye level 1.55 metres above ground looking directly into back of shop, fill each frame with the INTERIOR. No street, no storefront, no glass storefront doors, no people, no exterior at all. Clear aisles leading to back walls showing depth, detailed product packaging clutter along both shelf-lined sides, tiny incidental labels, glowing practical strip-light reflections, realistic shadow falloff, realistic contrast and color. Avoid lettering, no brand names, no titles, no watermarks. 
Top row left to right: Hong Kong pharmacy packed with medicine boxes under cold fluorescent lights; warm fresh bread bakery with pastries in lit wooden display cases; very colorful Hong Kong convenience store with shelves filled with tiny colorful packets.
Second row: Cantonese cha chaan teng diner with rows of red vinyl bench booths and metal tables lit by fluorescent ceiling; Hong Kong wet market fruit vendor with vivid oranges and vegetables on racks and red pendant lights; warm old Chinese herbal apothecary with round jars, wooden drawers and glass counters.
Third row: Luxury designer fashion boutique in light cream marble with clothing on racks; contemporary premium jewellery shop with warmly lit elegant glass and brass display cases; deep high-end business tower entrance lobby with dark marble, reception desk and elevators.
Bottom row: Cozy modern coffee shop counter with espresso machine, plants and wooden stools; cool contemporary bank branch interior with rows of tellers and ATMs; clean minimalist white technology store with rows of blonde wood tables, electronic devices on tables.
12 distinct equally sized photographs, pixel perfect grid, three columns, four rows, no gaps or outlines. Avoid text, people or characters. Documentary photography, fine natural grain, high detail.
```

### variants.png

```text
Use case: photorealistic-natural
Asset type: texture atlas for an original walkable 3D Hong Kong street built in code, landscape 3:2.
A grid of EXACTLY SIX contemporary Hong Kong retail interior photographs, exactly TWO COLUMNS and THREE ROWS. Each cell a perfectly equal size wide panoramic photograph, 2.25:1 ratio, touching at shared edges with NO gutters, NO margin anywhere. All six are independent photographs taken from just inside a street shop entrance looking into its interior with a rectilinear 22 mm wide-angle lens. Camera level at 1.6 metres, straight-on, no visible storefront doors or glass partitions, no outside street at all. Sharp realistic documentaries of busy Hong Kong Island street shops lit by luminous practical fixtures, visible reflection, plausible depth and detailed products. Each photo has its vanishing point right near centre, a single aisle with merchandise lining the left and right, ceiling at the top, floor at the bottom. No people, no letters or brands, no graphic overlay.
Top left photograph: high-end Hong Kong gold jewelry house displaying intricate gold pieces in glass cases with vivid red velvet backing, antique dark red lacquer cabinet walls, warm spotlights, subtle glints of gold, polished cream marble floor.
Top right photograph: black granite contemporary luxury designer boutique lined with wall-lit red and ivory handbags and folded scarves, slim brushed gold rods and dark stone display plinths, pendant lighting.
Middle left photograph: packed Hong Kong western pharmacy with rows of very densely stacked tiny colored cartons of medicine, white and mint walls, cool fluorescent strip lights, eye-level foreground stacks.
Middle right photograph: a bustling Hong Kong fruit market, stacked wooden crates filled with ripe mangoes, oranges, dragon fruit, bunches of yellow bananas, watermelons and grapes, hanging glossy red enamel lamps, very narrow and dark green aisle.
Bottom left photograph: warm Hong Kong bakery, glass display cases packed with pineapple buns, egg tarts, pork floss buns, golden loaves on silver trays, cream and wood accents, warm lights.
Bottom right photograph: authentic Hong Kong roast-meat and wonton noodle restaurant, stainless kitchen pass on one side with coppery roasted ducks hanging on hooks, white tiled walls and tiny green-backed vinyl booths, framed menus in the distance, bowl stacks, strip lighting.
Exactly six independent photos TWO COLUMNS BY THREE ROWS perfect aligned grid, no outlines, no people, no captions, no lettering. Photographically realistic detail.
```

### shelves.png

```text
Use case: photorealistic-natural
Asset type: High-detail texture atlas for a realtime 3D walking simulation, realistic photographic supermarket product displays photographed in Hong Kong. Landscape 3:2.
Make a perfect contact sheet of EXACTLY TWELVE independent photographs in EXACTLY FOUR COLUMNS and THREE ROWS. Twelve equal, nearly square photos touching at shared edges, no borders, no gaps, no padding. Perfectly aligned. Each photo is completely filled edge to edge by the products in a single shelf or produce bin. No people, no characters, no signs, no readable lettering, no price labels and no recognizable brands. No diagonal perspective or fisheye. Detailed high-end documentary product photography with ambient occlusion and natural variation of colors.
Top row, across left to right, four different FRONT VIEW DISPLAY PHOTOS shot square on, no room visible:
1. Dense Hong Kong pharmacy display shelves, four rows of neatly packed tiny medicine cartons, white accented in teal, orange and purple, each shelf covers frame width.
2. Neatly displayed golden baked goods including fluffy pineapple buns, egg tarts, roll cake, small pastries on three rows of bakery shelves.
3. Cold drink display fridge fully packed with colorful bottles and cans of tea, soda, water, juices arranged in four horizontal rows across.
4. Convenience store shelves fully packed with small chip bags, cracker packets and confectionery pouches, three horizontal rows, vibrantly colorful.
Middle row across left to right:
5. Straight front view of dark wood herbal apothecary shelf with three horizontal rows of glass jars stuffed with dried dates, roots, herbs, ginseng and orange peels.
6. A gold jewelry counter seen straight-on with a red velvet background, rows of filigree gold bracelets, necklaces and rings on tiny burgundy stands.
7. TOP DOWN straight overhead view filling the tile with a pile of 60 fresh ripe mandarins and a few dark green leaves.
8. TOP DOWN straight overhead view filling the tile with a pile of fresh small green apples.
Bottom row, across left to right, four more TOP DOWN OVERHEAD produce photographs filling each frame edge to edge:
9. Fresh red tomatoes and tiny green stems.
10. Crisp green bok choy leafy vegetables bunched neatly with white stalks.
11. Piles of bright pink dragon fruit with green tips.
12. Fresh ripe yellow bananas in overlapping hands.
Each image is independent and filled edge to edge, evenly lit, realistic size, sharp and detailed. Exactly 4 columns by 3 rows. No text or logos.
```

### campaigns.png

```text
Use case: ads-marketing
Asset type: original texture for a 3D Hong Kong summer walking simulation, modern commercial product photography for street advertising panels.
Landscape 3:2 aspect image. Make a contact sheet of EXACTLY NINE totally different professional ad photographs arranged edge-to-edge in an EXACTLY THREE BY THREE regular grid. All nine landscape photographs must have exactly equal size, no spacing, no outlines, no borders or gutter, no captions anywhere. The subjects should be perfectly centered, filling 70 percent of each frame, lit dramatically with contemporary fashion photography and bold saturated colors, extremely detailed realistic materials. Avoid any letters, Chinese characters, logos, trademarks, branding or watermarks. No real people or famous figures.
Top row: 1. close portrait of a fictional stylish 35-year-old East Asian woman who wears a crisp white high-collared blouse and sculptural gold earrings with her dark hair tied back, emerald-green studio backdrop, direct poised gaze, luxury cosmetics. 2. Macro photo of a unique silver mechanical diving watch with black dial and luminous tick marks seen at a diagonal splashed by water against a navy backdrop, no letters or numerals. 3. Chilled sweating glass of iced lemon tea with ice cubes and a fresh lemon slice surrounded by a splash of tea on a bright apricot-orange backdrop.
Middle row: 4. One futuristic purple and lime running shoe floating diagonally with electric neon pink speed lines on a cobalt backdrop. 5. Hero product shot of etched jade-green translucent rectangular unlabelled perfume bottle with a gold cap surrounded by pink orchid petals in water on a pale pastel pink background. 6. Fashion photography of a fictional stylish 32-year-old East Asian male model, black hair, mirrored sunglasses and dark green bomber jacket, crimson studio background, close portrait.
Bottom row: 7. Rich burgundy leather women's bag with a gold clasp and dramatic architectural curved shadows, on a warm saffron yellow backdrop. 8. Pair of unbranded polished chrome wireless headphones reflecting iridescence, in front of abstract glowing cyan turquoise background. 9. Mouthwatering Cantonese dim sum in perfectly photographed stacked bamboo steam baskets with dumplings, bright sesame greens and plumes of steam, deep red restaurant background.
Nine independent landscape photos, precisely aligned 3x3 grid, vivid light, no text or logos of any kind.
```
