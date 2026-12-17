# Street newsstands and handcarts

The stalls are fictional reconstructions. Their locations serve the walking tour. Prices, printed stories, product labels, barcodes, magazine names and addresses are illustrative.

## Visual research

* The metal shelving, crowded paperbacks, clipped prices, plastic bottle crates, newspaper bundles and short folding supports draw on [HK01’s photographs of a Star Ferry Pier newsstand](https://www.hk01.com/社區專題/95353/天星碼頭百年報檔-解構收納哲學-報紙show到盡-點先唔阻街) and [its illustrated survey of street newsstands](https://www.hk01.com/社區專題/93644/報紙檔-一-街邊報紙檔數目大減-政府業主發展商有份趕走).
* [David Clarke’s 1995 photograph on Queen’s Road](https://arthistory.hku.hk/HKinTransition/image_detail.php?id=1675) informed the parasol construction. The current street model uses original advertising. [A later photograph of the folded newspaper stacks](https://www.japantimes.co.jp/news/2021/06/28/asia-pacific/apple-daily-new-arrest/) informed the paper edges.
* The folding handle, wheel spacing, cords and cardboard packaging draw on [a 2014 trolley on Des Voeux Road West](https://arthistory.hku.hk/HKinTransition/image_detail.php?id=12351) and [a 2023 photograph of local handcarts](https://www.scmp.com/comment/letters/article/3218593/hong-kongs-poverty-problem-needs-targeted-solutions).

The photographs were used for visual study only. The [single local print atlas](../public/kiosk/print.webp) uses 20 magazine designs, four original newspaper fronts, advertising, price cards, freight labels and carton faces. Its photos are crops of the [project’s original campaign artwork](shop-assets.md) and frames of the 3D walking tour captured in Chrome. All text was set by code and baked for devices without Traditional Chinese fonts.

## Locations

Distances run west along the authored path from North Point. A negative lateral coordinate places an object on the left pavement when facing west.

| District | Path distance in metres | Side | Object |
| --- | ---: | --- | --- |
| North Point | 59.62 | Left | Red newsstand and stool |
| Fortress Hill | 379.62 | Left | Trolley and delivery boxes |
| Tin Hau | 939.62 | Right | Blue newsstand |
| Causeway Bay | 1979.62 | Left | Magazine rack under a parasol |
| Wan Chai | 2939.62 | Left | Green newsstand and stool |
| Wan Chai | 3499.62 | Right | Loaded delivery cart |
| Central | 5099.62 | Left | Burgundy newsstand |

## Optional rebuild and review

Run these commands from the project root with Chrome and the Node dependencies installed. The packed atlas already ships with the app. The first command captures the streets used as newspaper photos. The second reads those frames from the temporary shoprefs directory or the original captures in review.

```sh
node tools/shop-walk.mjs
node tools/kiosk-atlas.mjs
node tools/kiosk-check.mjs
```

The last command launches the full production scene in Chrome, validates the seven reservations and material batches, checks bridge clearance for the advertising panels and tests the pavement and canopy clearances. It exercises keyboard movement and saves JPEG captures to the temporary hkKioskRefs directory. To request a subset, pass shot names such as `node tools/kiosk-check.mjs north rack walk`. The exposure check reports the percentage of JPEG pixels with all channels at 250 or higher and all channels at 5 or lower.
