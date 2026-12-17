# Light in the street canyon

Inspect [lighting.js](../src/lighting.js), [irradiance.js](../src/irradiance.js), [film.js](../src/film.js) and [the probe integrator](../tools/bake-client.js). The default path combines a directional sun, a precomputed world-space diffuse field, a moving reflection probe and a local screen-space pass. The final display is sRGB. The scene, environment, irradiance field, metering and adaptation use floating-point radiance.

## Direct sun, sky and shadow

A high, warm, shadow-casting sun points along the normalized vector `(−0.14, 0.954, 0.30)`. Its altitude is about 71°. This is an art-directed summer lighting choice. The [sky photograph](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) was taken elsewhere and contains no city. A sky shader rotates it and remaps elevation so that its solar disc coincides with the direct light while the horizon and zenith stay fixed. It caps the tiny bright source before convolution to limit double counting. An analytic blue-to-haze sky and a procedural cloud fallback are available if the HDR file cannot decode.

| Feature | Performance | Balanced | High |
| --- | ---: | ---: | ---: |
| Approximate internal pixel budget | 0.83 MP | 1.85 MP | 3.04 MP |
| Requested MSAA samples | 0 | 2 | 4 |
| Shadow setting | One directional map | Cascaded | Cascaded |
| Shadow map size setting | 1,536 | 2,304 | 3,584 |
| Sky cube face | 512 | 512 | 1,024 |
| Distance between reflection updates | 112 m | 64 m | 42 m |
| Screen-space bounce taps | 0 | 11 | 18 |
| Streamed detail radii | 92 / 184 / 340 m | 126 / 250 / 488 m | 126 / 250 / 488 m |

The pixel budgets are ceilings. The renderer also respects the device pixel ratio. GPU and driver limits can reduce the available antialiasing. All presets retain directional shadows, HDR metering, the static light field and local reflections.

## Why there are two passes

At street level an open plaza, a bus shelter and a deep shop arcade can lie within a few paces of each other. A single ambient colour misses these differences. Conversely, a window behind the viewer can illuminate a visible wall even though the window is absent from the screen.

1. Build the static scene with sky lighting, direct sun, shadows and a small ambient contribution. Capture incoming radiance in six 24 × 24 half-float cube faces at each sample position. Vehicles and people are excluded from this bake.
2. Project those radiances onto the first nine real spherical harmonics. Apply the cosine kernel during projection. For each probe the shader uses 864 approximately uniform spherical Fibonacci directions.
3. Repeat the captures with the first field now supplying indirect diffuse light to the materials in the scene. This lets light reflected from one surface affect another before the second radiance measurement. Direct sun, sky radiance and the environment contribution still participate. The second field replaces the first at runtime.
4. Sample the resulting field at each shaded fragment’s world position, with a small normal offset and a fade beyond the measured street volume. Evaluate the SH polynomial on the surface normal. Apply the diffuse material response in Three’s physical lighting shader. Glossy response remains separate.

This is a low-frequency, two-iteration approximation. There is no claim of a converged path-traced solution or calibrated lux. The bake uses reduced detail for distant objects and bounded sample radiance. Later changes to subpixel rail filtering, paint masks, leaf movement and the position of a few utility covers are runtime details. Shadow edges, small occluders and moving objects depend on the real-time stages.

### Sampling and packing

The volume follows the route, with 1,320 longitudinal samples at 4 m intervals, including a buffer at each end. Each step has lateral offsets of ±11.93, ±10.17, ±7.70, ±4.00 and 0 m. Heights are 1.54, 5.31, 13.2 and 36 m. That gives 47,520 probes, 285,120 cube faces per pass and 570,240 face renders across both passes.

For a unit normal **n** and incident radiance **L** at a fixed point, the stored function approximates irradiance divided by π.

```text
F(n) = (1 / π) ∫ L(ω) max(0, n·ω) dω
     ≈ a₀ + a₁ n.x + a₂ n.y + a₃ n.z
       + b₀ n.x n.y + b₁ n.y n.z + b₂ (3 n.z² − 1)
       + b₃ n.x n.z + c (n.x² − n.y²)
```

Each coefficient is an RGB triple. The clamped-cosine band multipliers after division by π are 1, 2/3 and 1/4. The basis normalization and the spherical integration factor are folded into the constants in the shader. For example the first-order contribution uses `2 mean(L ω)·n`, and a constant input yields the same constant up to sampling and quantization error.

Nine coefficients × three channels fit in seven RGBA16F texels, with one spare channel set to one for validation. The packed file is exactly 47,520 × 56 = 2,661,120 bytes. Probes are stored by distance, height and lateral column. The CPU transposes these into a single 63 × 4 × 1,320 3D texture. GPU limits below 1,320 reduce longitudinal resolution by an integer factor while covering the full route. Runtime shading needs seven trilinear samples. A separate world-XZ lookup texture splits the longitudinal coordinate into high and low parts, which avoids metre-scale quantization from storing a large distance in one half float.

The runtime blends this field at a strength of 0.85 near eye height. The blend attenuates the ambient approximation in the same region. Direct light is evaluated independently. Smooth falloffs outside the measured width and height avoid extending sidewalk lighting all the way up a glass tower. Coarse interpolation may still leak light across a narrow barrier.

## Specular reflections and local occlusion

A cube camera captures the lit street from near the middle of the tramway, 8.2 m above ground and 8 m ahead. The roughness-filtered environment is updated one face per frame as the camera advances. Once the new PMREM is ready, both environments are blended for about 1.47 seconds. During capture the sky provides the environment, avoiding recursive sampling of the same target. Some façades also use a low-weight synthetic opposite-wall reflection for parallax. A shared local probe cannot give perfect reflections in every pane.

On Balanced and High, a half-resolution pass reconstructs nearby view-space points from depth. It derives a normal with discontinuity-aware neighbours and samples a rotated spiral. Each sample contributes short-range horizon occlusion and colour transfer from nearby HDR radiance. A depth-aware filter upsamples the result to the full image. This helps ground shoes, railings, window reveals and vehicles. Sources outside the screen cannot contribute to this stage. Soft contact stamps under small props and animated feet support the larger world-space shadow maps.

## Camera response

The eye is 1.64 m above the local pavement, with a damped 15 cm step down at the road. At walking speed the camera shifts up to 2.6 cm laterally and 2.3 cm vertically, plus a small roll and breathing motion. Landscape vertical field of view is 65° or approximately 97° horizontal at 16:9. Portrait uses 78° vertically. Reprojecting depth into the previous camera gives a short, depth-gated shutter smear during motion. The shutter is limited to 7.2 pixels. Reduced camera movement disables the walking oscillation and shutter. Performance mode also omits the shutter pass.

A 128 × 128 GPU meter records weighted log luminance and weights in two channels. Its highest mip estimates a centre-weighted geometric mean with distant sky downweighted. The exposure target is clamped to [0.44, 2.30]. Two floating-point one-pixel buffers alternate every frame. The blend coefficient is `1 − exp(−k Δt)` with `k = 3.6` when reducing gain and `k = 1.35` when increasing it. These correspond to time constants of roughly 0.28 s and 0.74 s. Jumps reset the meter. The display transform adds slight barrel distortion, colour fringing, bright-edge diffusion, peripheral light falloff, a gentle toe and shoulder and time-varying grain. Midtones retain more grain than deep shadows and highlights.

## Reproduce the bake

Use the development server on port 5186. The following PowerShell commands explicitly request every block so that old cache files cannot be reused. The first field is written to `review/irradiance1.bin`. The second is written to `public/irradiance.bin` only after every block exists.

```powershell
$blocks = 0..65
Remove-Item Env:SECOND -ErrorAction SilentlyContinue
node tools/bake.mjs @blocks
if ($LASTEXITCODE -ne 0) { throw "First lighting pass failed" }
$env:SECOND = '1'
node tools/bake.mjs @blocks
if ($LASTEXITCODE -ne 0) { throw "Second lighting pass failed" }
Remove-Item Env:SECOND
node tools/calibration.mjs
npm run portable
node tools/light-study.mjs
```

Without block arguments, the bake resumes completed 40,320-byte blocks from `review/bounce-pass-1` or `review/bounce-pass-2`. Supply explicit indices to invalidate changed sections. For large lighting, geometry or surface changes, run both full passes. The included field is sufficient for normal use. Rerendering can vary with GPU, driver, browser, local fonts and later geometry edits.

The light study captures the same frame four ways. It changes only the diffuse uniforms and local screen-space contribution, holding the exposure and reflection probe fixed. The ambient version uses the existing hemisphere and environment lighting. The next two use the first or second stored field with the screen-space effect disabled. The full version enables both. The exported differences are measured on uncompressed sRGB frames before the JPEG previews are written.

