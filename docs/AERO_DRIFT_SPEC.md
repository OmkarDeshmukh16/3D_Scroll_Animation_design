# Aero Drift — Sneaker Colourway Selector (hero prompt)

Build a single full-screen e-commerce hero for a fictional running sneaker line. It is a product picker styled with console-game UI cues (hexagon badges, round X / Y / B key buttons, a chunky progress bar, a GOLD rank pill), but it is a shop: one big sneaker in the middle, a giant white model name behind it, product facts at the top right, a colourway selector under the shoe, and size guide / wishlist / add-to-bag along the bottom. There are **12 colourways**. Each one is its own model with its own name and its own colour theme, and the whole page (background, text, accents) re-themes when the shoe changes. Scrolling with the mouse wheel or trackpad steps through the shoes one at a time.

One file, `index.html`, plain HTML + CSS + vanilla JS, no libraries. Everything sits in one fixed, non-scrolling stage on desktop.

---

## 1. Design frame and units

- Design frame: **1440 × 900**. Every size below is in frame units `u`, where `--u: min(100vw / 1440, 100vh / 900)`. Write sizes as `calc(N * var(--u))`.
- Positioning helpers (all `position:absolute`; `--x` / `--y` are frame coordinates):
  - `.c` centre-anchored: `left: calc(50% + (x − 720)·u)`, `top: calc(50% + (y − 450)·u)`, then the element itself uses `transform: translate(-50%,-50%)`.
  - `.tl` left `x·u`, top `y·u`. `.tr` right `(1440 − x)·u`, top `y·u`.
  - `.bl` left `x·u`, bottom `(900 − y)·u`. `.br` right `(1440 − x)·u`, bottom `(900 − y)·u`. `.bc` left `calc(50% + (x − 720)·u)`, bottom `(900 − y)·u`.
- `.stage`: `position:fixed; inset:0; overflow:hidden`. `body` has `overflow:hidden` on desktop.

## 2. Font

- **Schibsted Grotesk**, variable weight 400–900, latin subset, loaded as a woff2 with `font-display:block` under the family name `SG`:
  `https://fonts.gstatic.com/s/schibstedgrotesk/v7/Jqz55SSPQuCQF3t8uOwiUL-taUTtap9Gayo.woff2`
  (In the standalone file the same woff2 is embedded as base64.)
- `body`: `font-family:'SG',system-ui,sans-serif; -webkit-font-smoothing:antialiased`.

## 3. Theme colours (they animate)

Register 15 colour custom properties with `@property --name { syntax:'<color>'; inherits:true; initial-value:<Ember value> }` so they interpolate. On `:root`: `transition: --each 1.1s cubic-bezier(.45,0,.25,1)` for all 15. A `:root.notr { transition:none }` class is used for the very first theme set. JS sets them with `document.documentElement.style.setProperty('--' + key, value)` and also updates `<meta name="theme-color">` to `bgA`.

Variables: `bgA` (stage top/bottom), `bgB` (light band), `bgDeep` (top glow, darkest edge), `glow` (band highlight), `ink` (body text), `sub` (small caps subtitles), `esp` (dark fills: GOLD pill, Select glyph, progress fill, cube), `gold` (GOLD text, glyph ring, cube line), `burnt` (new-colourway dots, bag badge), `tip` (progress tip, "$150", hexagon and GOLD drop shadows), `pale` (SNEAKERS word), `sh` (all soft shadows), `disc` (thumbnail disc fill), `keyInk` (icons and letters inside white circles and hexagons), `hexS` (hexagon outline).

| Theme | bgA | bgB | bgDeep | glow | ink | sub | esp | gold | burnt | tip | pale | sh | disc | keyInk | hexS |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Glacier | #9AA8BD | #E2E8F1 | #6F7F99 | #F2F6FB | #1E2A44 | #3E4E6A | #1E2A44 | #A9C3E6 | #5E7690 | #7FA6D6 | #EEF2F8 | #1E2A44 | #EAF0F7 | #1E2A44 | #1E2A44 |
| Aqua | #7DB4D6 | #DDEFF8 | #4C8DB8 | #F0FAFF | #12304A | #2D5470 | #12304A | #6FE0DE | #1E6E74 | #3CC1C0 | #EAF6FC | #12304A | #E6F4FA | #12304A | #12304A |
| Olive | #BFAF78 | #EFE6C6 | #9A8A50 | #FBF6E2 | #33300F | #57532A | #33300F | #D9D08A | #5F6A2E | #A3B04E | #F8F3DE | #3D3510 | #F3EEDB | #33300F | #33300F |
| Volt | #2B2D2A | #4A4D47 | #1A1B19 | #5E625A | #F1F0E6 | #B9BBAE | #1E1E1E | #C8F04A | #C8F04A | #C8F04A | #E4F5A8 | #000000 | #ECEDE6 | #1E1E1E | #C8F04A |
| Sandstone | #D2A47A | #F4DEC4 | #B07E52 | #FFF0DE | #3B2416 | #6A4630 | #3B2416 | #E8BE8C | #7A4A2A | #C98A55 | #FBEBDA | #5A3418 | #F6ECE2 | #3B2416 | #3B2416 |
| Ember | #EC8961 | #FBCDAA | #CD5C34 | #FFE2C8 | #2A1A14 | #5A3426 | #3A1D0E | #F6A35C | #C2461A | #FF8A3C | #FCE4D4 | #78280E | #F4E9E2 | #2A1A14 | #3A1D0E |
| Coral | #E9705F | #FCCBC0 | #C94A3C | #FFE4DC | #4A1410 | #7A2C24 | #4A1410 | #FF9C88 | #B8322A | #FF6F5B | #FDE3DC | #7A1E14 | #FAEAE6 | #4A1410 | #4A1410 |
| Rose | #E99CB1 | #FBDDE6 | #CC6F8A | #FFF0F4 | #4A1626 | #7A3A4E | #4A1626 | #F7A9BE | #D0607A | #E57D98 | #FDEAF0 | #6E2238 | #FBEFF3 | #4A1626 | #4A1626 |
| Burgundy | #B5586B | #EDB5C0 | #8E3446 | #F8DDE3 | #3A0E18 | #5E2232 | #3A0E18 | #F3C3C8 | #6E1F2E | #D9707F | #F6DCE1 | #4A0E1C | #F6E8EB | #3A0E18 | #3A0E18 |
| Lavender | #AA97DD | #E8DFF8 | #8670C4 | #F6F1FF | #2A1E52 | #4C3E7A | #2A1E52 | #C9B8F2 | #6A4FB8 | #9A80E0 | #F1ECFC | #2A1E52 | #F1ECFA | #2A1E52 | #2A1E52 |
| Navy | #22305E | #3E5191 | #141D3E | #5468A8 | #F4EFE2 | #B9C0D8 | #1D2C5A | #F4C430 | #F4C430 | #F4C430 | #F4D35E | #05091A | #E9ECF4 | #1D2C5A | #F4C430 |
| Panda | #A9A9A9 | #EFEFEF | #858585 | #FFFFFF | #151515 | #444444 | #151515 | #E6E6E6 | #151515 | #5A5A5A | #F4F4F4 | #111111 | #F2F2F2 | #151515 | #151515 |

Volt and Navy are the two dark themes: their `ink` is cream, while white buttons keep dark `keyInk` icons.

### Stage background (same shading for every theme: medium top → light band at ~55% → medium bottom)
```css
background:
  radial-gradient(60% 38% at 50% 0%, color-mix(in srgb,var(--bgDeep) 28%,transparent), color-mix(in srgb,var(--bgDeep) 0%,transparent) 70%),
  radial-gradient(75% 22% at 50% 60%, color-mix(in srgb,var(--glow) 55%,transparent), color-mix(in srgb,var(--glow) 0%,transparent) 75%),
  linear-gradient(180deg, var(--bgA) 0%, color-mix(in oklab,var(--bgA) 88%,var(--bgB)) 22%, color-mix(in oklab,var(--bgA) 60%,var(--bgB)) 40%,
    color-mix(in oklab,var(--bgA) 18%,var(--bgB)) 52%, var(--bgB) 58%, color-mix(in oklab,var(--bgA) 35%,var(--bgB)) 68%,
    color-mix(in oklab,var(--bgA) 75%,var(--bgB)) 82%, color-mix(in oklab,var(--bgA) 92%,var(--bgDeep)) 100%);
```
Every shadow in the page is `color-mix(in srgb, var(--sh) N%, transparent)` so shadows re-tint too.

## 4. Shoe assets (Higgsfield result links)

All shoe images are transparent PNG cut-outs (Higgsfield background remover), always loaded through the Higgsfield image proxy:
`https://images.higgs.ai/?default=1&output=webp&url=<encodeURIComponent(result_url)>&w=<width>&q=85`.
Seven shoes come from single 2048×1360 cut-outs (loaded at w=1600, thumbnails w=420). Six share **one** 3×2 sheet (3504×2336) and are cropped in CSS, never sliced (loaded at w=3504, thumbnails and avatar w=1600, so all six share one request per size).

`bbox` = the shoe's alpha bounds inside its image as fractions `[x0, y0, x1, y1]`.

| # | Colourway | Model name | New dot | Source | bbox | result_url |
|---|---|---|---|---|---|---|
| 01 | Glacier | Polar Glide | no | sheet 3504×2336 | [0.3516, 0.0582, 0.6364, 0.4401] | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_111544_6033edfa-72b6-4565-bea5-98af606a7577.png |
| 02 | Aqua | Wave Shift | yes | sheet 3504×2336 | [0.6815, 0.5214, 0.9823, 0.9264] | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_071531_25726926-dfbe-42fd-9a1b-4d359b7cbfd6.png |
| 03 | Olive | Moss Trail | no | sheet 3504×2336 | [0.3482, 0.0539, 0.6501, 0.4572] | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_071531_25726926-dfbe-42fd-9a1b-4d359b7cbfd6.png |
| 04 | Volt | Volt Surge | no | single 2048×1360 | [0.166, 0.0824, 0.832, 0.9294] | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_064931_d6df0d15-119a-4b3c-92ab-fa3f5edaa476.png |
| 05 | Sandstone | Dune Pacer | no | sheet 3504×2336 | [0.016, 0.0557, 0.3168, 0.4572] | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_071531_25726926-dfbe-42fd-9a1b-4d359b7cbfd6.png |
| 06 | Ember | Aero Drift | no | sheet 3504×2336 | [0.0297, 0.0591, 0.3162, 0.4392] | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_111544_6033edfa-72b6-4565-bea5-98af606a7577.png |
| 07 | Coral | Reef Dash | yes | sheet 3504×2336 | [0.0291, 0.5248, 0.3162, 0.9084] | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_111544_6033edfa-72b6-4565-bea5-98af606a7577.png |
| 08 | Rose | Bloom Rise | yes | sheet 3504×2336 | [0.3482, 0.5214, 0.6501, 0.9255] | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_071531_25726926-dfbe-42fd-9a1b-4d359b7cbfd6.png |
| 09 | Burgundy | Ruby Pulse | no | sheet 3504×2336 | [0.6809, 0.0539, 0.9823, 0.4572] | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_071531_25726926-dfbe-42fd-9a1b-4d359b7cbfd6.png |
| 10 | Lavender | Lilac Float | no | sheet 3504×2336 | [0.6747, 0.0591, 0.9623, 0.4401] | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_111544_6033edfa-72b6-4565-bea5-98af606a7577.png |
| 11 | Navy | Dusk Racer | no | sheet 3504×2336 | [0.3527, 0.524, 0.6364, 0.9092] | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_111544_6033edfa-72b6-4565-bea5-98af606a7577.png |
| 12 | Panda | Mono Flux | yes | sheet 3504×2336 | [0.016, 0.5231, 0.3168, 0.9264] | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_071531_25726926-dfbe-42fd-9a1b-4d359b7cbfd6.png |

Start shoe: **#06 Ember (Aero Drift)**.

### Fitting an image to its bbox (`fitImg(shoe, width, boxAr)`)
- A `div.fit` (`overflow:hidden`) holds an absolutely positioned `<img>` with `width: 100/bw %`, `height: 100/bh %`, `left: −x0/bw·100 %`, `top: −y0/bh·100 %` (`bw = x1−x0`, `bh = y1−y0`), so the bbox exactly fills the div. Shoe aspect `ar = bw·w / (bh·h)`.
- In the stage every shoe is "contained" in one shared box: `boxAr` = the largest `ar` of all 12. If `ar ≥ boxAr`: fit width 100 %, height `boxAr/ar·100 %`, aligned to the bottom (top = 100 − height). Else height 100 %, width `ar/boxAr·100 %`, centred. This keeps every sole on the same line.
- Thumbnails and the avatar use the fit div with `padding-top: 100/ar %`.

## 5. Elements (desktop, 1440×900 frame)

**Hexagon symbol** `#hexS` (SVG `viewBox 0 0 100 112`): path `M50 5 L93 30 L93 82 L50 107 L7 82 L7 30 Z`, fill #fff, stroke `var(--hexS)` width 8, round joins. Used via `<use>` in an absolutely filled `svg.hx` with `filter: drop-shadow(0 2.5u 0 color-mix(var(--tip) 55%))`. Content inside a hexagon is `color: var(--keyInk)`.

1. **Account block** `.acct.tl` at (55, 24), flex, gap 16u:
   - Hexagon 70×78u with the current shoe as an avatar (62 % width, 2u down).
   - "Member points" 16.5u / 600 / line-height 1.1 / −0.01em, and below it "2,230" 23u / 800.
   - **GOLD** pill: margin-left 16u, margin-top 16u, background `esp`, text `gold`, 14.5u / 800 / +0.02em, padding 5u 13u, radius 9u, hard shadow `0 2.5u 0 color-mix(tip 60%)`.
2. **Product panel** `.prod.tr` at (1388, 26), right-aligned column:
   - "SNEAKERS" 38u / 900 / −0.005em, colour `pale`.
   - List (margin-top 26u, width 240u, rows touching, gap 0):
     - Head row: hexagon 64×71u with the 2-digit model number (01–12) 19u / 800. Next to it the model name 25u / 700 / −0.01em, and below it "RUNNING · " plus the colourway in caps (12u / 600 / +0.16em, `sub`, 3u gap).
     - Three feature rows, indented 42u, each with a 58×64u hexagon icon, a title 17.5u / 700 and a subtitle 12u / 600 / +0.16em, gap 14u:
       - Cloud outline icon: "Plushfoam sole" / "CUSHION".
       - 13-dot knit grid icon: "Breathable knit" / "UPPER".
       - Leaf icon: "Recycled laces" / "ECO".
     - Icons are 42 % of the hexagon, `currentColor` = `keyInk`.
   - The model name, number and colourway sit in `overflow:hidden` inline-block masks so they can slide.
3. **Giant name** `.giant.c` at (700, 372), centre-anchored:
   - Font: 175u × `--gk`, weight 900, letter-spacing −0.05em, line-height 1, white, nowrap, flex, z-index 1, no pointer events.
   - Each word is a `.w` mask (`overflow:hidden`, padding 0 .02em .06em, margin-bottom −.06em) of per-letter `.ch` inline-blocks.
   - The two words are separated by a 1.1em spacer, so the shoe sits in the gap.
   - `--gk` scales every model name to the width of "Aero Drift": measure "Aero Drift" in em once with a hidden clone after fonts load. Then `--gk = min(1, refEm / currentEm)`, recomputed on resize.
4. **Shadow** `.shadow.c` at (700, 556):
   - Size 430×34u, radius 50 %, z-index 1, blur 3u.
   - Background: radial gradient of `sh`, 34 % → 12 % at 60 % → 0.
5. **Shoe** `.shoeWrap.c` at (695, 362):
   - Width `--sw` = 452u, height `--sw / boxAr`, z-index 2, perspective 1400u.
   - Inside it, `.shoeFloat` (preserve-3d) holds 12 stacked `.shoe` layers (`inset:0`). Only the current layer has opacity 1.
6. **Selector** `.sel.c` at (720, 604), flex, gap 26u, z-index 3:
   - Arrows: 38u white circles with a chevron at 42 % (stroke 3.4, `keyInk`) and shadow `0 4u 14u sh 16%`. Hover scales them to 1.1 (0.35s, `cubic-bezier(.34,1.56,.64,1)`).
   - **Rail**: a window showing **7 thumbnails**, width `7·82u + 6·22u + 2·18u`.
     - Padding 64u 18u 52u with matching negative margins, `overflow:hidden`.
     - Horizontal mask `linear-gradient(90deg, transparent 0, #000 18u, #000 calc(100% − 18u), transparent)`.
   - **Track** (flex, gap 22u, max-content width) slides with `transition: transform .9s cubic-bezier(.22,1,.36,1)`. Its offset is `clamp(0, thumbCentre − view/2, trackWidth − view)`.
   - **Thumbnails**: 82u buttons.
     - The `.disc` is a `disc` fill with a 5u white border and shadow `0 6u 16u sh 16%`, holding the shoe at 84 % width.
     - Hover scales the disc to 1.07 (0.45s spring).
     - New colourways have a 9u `burnt` dot 15u above, with a 3u white 75 % ring.
     - The selected thumbnail: `translateY(−31u)` (0.7s `cubic-bezier(.22,1,.36,1)`), its disc scales to 0.88 with no shadow, and the dot hides.
   - **Select pill** inside the track, behind the selected thumbnail:
     - 82×126u, margin-top −71u, radius 41u, white, shadow `0 8u 22u sh 18%`.
     - A 30u `esp` glyph circle 16u from the bottom holds a 12u ring (3.4u `gold` border).
     - The label "Select" (18u / 700) sits 7u below the pill.
     - The pill slides with WAAPI to `translateX(thumbCentre − pillWidth/2)` over 750 ms `cubic-bezier(.22,1,.36,1)`.
7. **Description** `.desc.bl` at (56, 750): "Featherlight knit upper on a sculpted foam sole." / "Built for long runs and everyday city miles." — 16.5u, line-height 1.36.
8. **Shipping** `.ship.bc` at (513, 836):
   - White hexagon cube icon, 46×48u, with a white 6u arrow nub on its right. The cube is an `esp` isometric box with `gold` edge lines.
   - **Progress bar**: 228×38u white, radius 19u, padding 3u. The fill is `esp` at 92.8 % with an 18u `tip` cap on its right end.
   - "$132 / $150" sits 44u from the right edge (white 17u / 800, "$150" in `tip`).
   - Then a truck icon and "free shipping" (16u / 600).
9. **Actions** (all 17u / 600, each with a 36u white circle key: 18u / 800, `keyInk`, shadow `0 3u 10u sh 14%`; hover scales the key to 1.1):
   - **X** "Size guide": `.bl` (56, 832).
   - **Y** "Wishlist": `.bc` (1022, 832).
   - **B** "Add to bag  $140": `.br` (1388, 832). Its key holds the badge: 18u `burnt` pill, white 11u / 800, starts at scale 0.

Layering: background → giant name (z 1) → shadow (z 1) → shoe (z 2) → selector (z 3). The side panels sit on top.

## 6. The 12 colourways: switching (`go(i)`)

- Old shoe out: `translateX(−dir·34%) rotate(−dir·7deg)`, opacity 1 → 0, **380 ms**, `cubic-bezier(.45,0,.55,1)`. It is fully gone before the new one starts.
- New shoe in: from `translateX(dir·34%) rotate(dir·7deg)` / opacity 0 to rest, **820 ms**, **delayed 380 ms**, `cubic-bezier(.22,1,.36,1)`. `dir` = +1 going right, −1 going left. There is no cross-fade overlap.
- Theme: set the 15 variables (they glide over 1.1 s).
- Giant name swap:
  - The old letters sink under their masks: from their current transform to `translateY(105%)`, 320 ms each, 16 ms stagger, `cubic-bezier(.5,0,.75,0)`.
  - When the last one is down, rebuild the word for the new model and raise its letters from `translateY(105%)`: 820 ms, 34 ms stagger, `cubic-bezier(.16,1,.3,1)`.
  - A token cancels stale swaps during fast switching.
- Text slides: the model name, model number and colourway label each slide up and out (260 ms ease-in, `translateY(−100%)`, fade). The text is replaced, then it slides in from `translateY(100%)` (420 ms `cubic-bezier(.22,1,.36,1)`). The document title becomes "<Model> — Sneakers".
- Thumbnail state, pill slide, rail slide and avatar update.
- The shadow dips to 35 % opacity and back over 1100 ms.
- While a switch runs (busy), the latest request is queued one deep and plays when it ends.

Model names, in order: 01 Polar Glide · 02 Wave Shift · 03 Moss Trail · 04 Volt Surge · 05 Dune Pacer · 06 Aero Drift · 07 Reef Dash · 08 Bloom Rise · 09 Ruby Pulse · 10 Lilac Float · 11 Dusk Racer · 12 Mono Flux.

## 7. Inputs

- **Mouse wheel / trackpad (desktop layout only, `preventDefault`, `passive:false`)**: one shoe per gesture, never a wheel-silence re-arm. Per event:
  - Normalise the delta (`deltaMode` 1 ×33, 2 ×innerHeight). Use the larger of Y and X. The direction is its sign.
  - A gap over 180 ms, or a direction flip, resets the history and arms.
  - Arm again whenever the value falls below 97 % of the previous one (an inertia tail).
  - **Impulse** = armed, and either the first event or above `avg(last 4)·1.35 + 2` → request one step and disarm.
  - **Sustained** = at least 2 previous events, `a ≥ avg·0.98`, `a ≥ 8`, and 1200 ms since the last step → request one step (continuous scrolling gives one shoe per 1.2 s).
  - `requestStep(dir)`: if 1200 ms have passed since the last step, step now. Otherwise queue the direction one deep on a single timer that fires when the window ends.
  - Steps clamp at the first and last shoe; no looping.
- **Arrows, ← / → keys, touch swipe** (`|dx| > 40` and more horizontal than vertical) step ±1, clamped.
- **Thumbnail click** jumps straight to that shoe.
- **B key or the Add to bag button**: add to bag (section 9).
- **Autoplay**: every 4200 ms, go to the next shoe (wrapping), starting after the intro. Stop it for good on any interaction (wheel, click, key, swipe, add to bag).

## 8. Hover parallax and idle float (one rAF loop)

- `.px` elements carry a depth `data-d`: account 8, product panel 8, giant name 14, selector 5, description / shipping / actions 6.
- The pointer (fine pointers only) sets a target of −1…1 on both axes. It is eased with `m += (t − m)·0.07` per frame and resets to 0 when the pointer leaves.
- Each `.px` gets `translate: (−mx·d·u)px (−my·d·0.6·u)px`, so everything drifts away from the cursor. This is turned off on the small layout.
- The shoe float layer gets `translate3d(mx·8u, bob·−7u, 0) rotateY(mx·9deg) rotateX(−my·5deg)`, so the shoe tilts toward the cursor.
- `bob = sin(t·2π/4.2 s)` once the intro has finished. The shadow gets `scale: (1 + bob·0.05) 1`.

## 9. Add to bag

- A fixed `.flyer` copy of the current shoe (same size and spot as the untilted shoe box `.shoeWrap`; its `.fit` is absolutely positioned and `overflow:hidden` so only that one shoe of a sheet shows) flies to the B key along a quadratic Bézier:
  - Start: the shoe's top-left.
  - Control: x = midpoint + 10 % of dx, y = min(startY, endY) − 160 px.
  - End: centred on the key.
- 17 keyframes over 950 ms `cubic-bezier(.45,0,.35,1)`: scale `1 − 0.9t`, rotate `−18t deg`, opacity 0 after t = 0.92.
- On landing:
  - The badge count +1, popping 0 → 1.35 → 1 (480 ms).
  - The key squishes 1 → (1.28, 0.8) → (0.9, 1.1) → 1 (520 ms ease-out).
  - The subtotal goes from $132 up to min(150, $132 + $140), counted up over 900 ms (cubic ease-out). The bar fill width becomes 100 % (1 s `cubic-bezier(.22,1,.36,1)`), and the label reads "you ship free".

## 10. Load intro (one WAAPI timeline, `fill:'backwards'`)

The stage starts with class `.pre`: letters pushed down to 105 %, and the shoe, shadow, panels, rows, description, actions, thumbnails, arrows and pill at opacity 0. Start the intro when the fonts plus the first images are decoded, or after 2.5 s at the latest (4 s failsafe). Set the Ember theme instantly (`.notr`) and remove `.pre`.

- **Letters**: `translateY(105%) → 0`, 1000 ms, 120 + k·45 ms, `cubic-bezier(.16,1,.3,1)`.
- **Shoe drop and settle**:
  - Keyframes:
    - opacity 0, `translateY(−14%) scale(.94) rotate(−4deg)`
    - opacity 1 at 35 %
    - `translateY(1.2%) scale(1.005) rotate(.4deg)` at 72 %
    - rest
  - Timing: 1500 ms, delay 380 ms, `cubic-bezier(.33,1,.68,1)`.
- **Shadow**: from opacity 0, `scale(.5,.6)`; 1300 ms, delay 520 ms.
- **Fade-ups** (opacity 0, translateY 14u → 0, 800 ms, `cubic-bezier(.22,1,.36,1)`):
  - Account: 650 ms.
  - SNEAKERS: 720 ms.
  - Rows: 800 + k·90 ms (12u).
  - Description: 1000 ms.
  - Shipping: 1080 ms.
  - Actions: 1120 + k·70 ms (10u).
- **Arrows and thumbnails pop in**: scale .55 → 1, opacity 0 → 1, 700 ms, 760 + k·55 ms, `cubic-bezier(.34,1.56,.64,1)`. The selected one keeps its −31u lift (−17u on mobile).
- **Select pill**: `clip-path: inset(60% 0 0 0 round 999px) → inset(0 round 999px)`, 700 ms, delay 980 ms.
- When everything has finished: start the float and the autoplay.

## 11. Small screens and portrait (`max-width:820px` or `max-aspect-ratio:1/1`)

- `--u: min(100vw/430, 100svh/860)`. `body` scrolls.
- The stage becomes a one-column grid: `minmax(0,1fr)`, rows `auto auto 330u auto auto auto auto`, padding 20u 20u 26u, row gap 10u.
- Every element becomes `position:relative`, flowing in this order:
  1. Account.
  2. Product panel: "SNEAKERS" as a small 20u label, the head row full width, the three features in a 2-column grid.
  3. Hero box. Inside it: giant name 74u·gk at 44 %, shoe `--sw` 330u at 47 %, shadow 300u wide at 88 %.
  4. Selector: 5 visible thumbnails at 46u, 8u gaps, pill 46×84u, lift −17u, margin-top 36u.
  5. Description.
  6. Shipping, with a 200u bar.
  7. Actions in one space-between row.
- No wheel stepping here (the page scrolls). Swipe steps the shoes.

## 12. Reduced motion

`prefers-reduced-motion: reduce`: no transitions, no intro (the `.pre` class is removed at once), no float, no autoplay, no parallax. Switching swaps shoe, theme, names and labels instantly.