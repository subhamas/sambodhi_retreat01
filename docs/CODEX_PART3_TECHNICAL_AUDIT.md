# Part 3 Technical Audit — Current Integration Baseline

**Reviewed baseline:** codex/3d-gallery-next at d469095, based on the approved integration/3d-gallery baseline.
**Scope:** Source verification and runtime measurement of the current Part 3 implementation. No approved visual components were modified.
**Audit relationship:** This revision reconciles the earlier read-only audit against the post-merge source in b3a2e31. The earlier pond-normal and waterfall-periodicity findings are superseded by current code.

## Executive summary

- The current waterfall fields are periodic across u and v. This corrects the earlier finding of a vertical texture seam. The generated color and alpha fields use the same foam data and remain aligned.
- Waterfall direction remains configured downward. The shared waterfall/foam texture objects are updated twice per frame through two materials, producing an effective shared offset speed of 2.20 UV units/s for both color and alpha maps. The two materials therefore do not scroll at separate 0.95 and 1.25 speeds.
- The pond now has a generated, repeating normal map that scrolls in two directions. Ripple rings remain overlays; there is no live reflection of scene geometry or impact-driven surface deformation.
- Desktop source counts indicate 453 separate foliage meshes, plus 322 canopy instances and 306 grass instances. Mobile counts indicate 315 separate foliage meshes, plus 154 canopy instances and 204 grass instances. These are source-level counts, not measured draw calls.
- Browser instrumentation measured 17 canvas ImageData generation spans totaling 4.15 seconds on the first run; three reload runs ranged from 7.59 to 11.15 seconds. The large variance and headless software-rendered setup prevent treating these as a stable device benchmark. The captured spans exclude some texture setup/drawing work and GPU upload.
- Typecheck, all 41 unit tests, and production build passed. No reliable steady-frame draw-call measurement or representative mobile-device measurement was obtained.

## 1. Waterfall direction and animation

**Current source:** src/components/gallery-3d/PavilionWaterFeature.tsx, src/components/gallery-3d/materials.ts

The waterfall uses vertical PlaneGeometry sheets whose standard UVs have v=1 at the top and v=0 at the bottom. The frame loop increments the shared map offsets by positive delta-scaled values; for the standard plane UV orientation, a fixed texture feature appears at decreasing mesh v, moving down the sheet. Droplet y also decreases during each particle life before respawn.

The map and alpha-map references in both waterfallSheet and waterfallFoamLayer point to the same two CanvasTexture objects returned by createWaterfallTextures. In useFrame, the first material adds 0.95 * delta to each shared y offset, then the foam material adds 1.25 * delta to those same offsets. Since the property is shared by object identity, the effective increment is (0.95 + 1.25) * delta, modulo one: **2.20 UV units per second** for both the color and alpha maps. Color and alpha remain synchronized. The foam layer does not have a separately scrolling texture at 1.25 units/s.

This identifies configured behavior, not a visual judgment. A fixed-view multi-cycle browser capture is still needed to confirm perceived direction, texture continuity, and whether the resulting shared speed looks right. This audit makes no animation-speed change recommendation without that visual review.

## 2. Waterfall texture periodicity

**Current source:** materials.ts, createWaterfallTextures and periodicFbm2D

The current expressions are:

- coarse = periodicFbm2D(u * 6.0, v, 5, 107)
- fine = periodicFbm2D(u * 16.0, v, 12, 211)

For an fBm base period P, its three calls use lattice periods P, 2P, and 4P. periodicNoise2D multiplies each input coordinate by that lattice period and wraps integer lattice indices modulo it. A unit shift in an input coordinate therefore returns every octave to the same wrapped indices and fractional coordinates.

| Field | Octave lattice periods | u=0→1 lattice shift | v=0→1 lattice shift |
|---|---:|---:|---:|
| Coarse, P=5 | 5, 10, 20 | 30, 60, 120 (6 periods each) | 5, 10, 20 (1 period each) |
| Fine, P=12 | 12, 24, 48 | 192, 384, 768 (16 periods each) | 12, 24, 48 (1 period each) |

Both fBm fields match on horizontal and vertical boundaries. The ribbon sine also matches at u=0 and u=1: coarse repeats and its additional phase advances by 14π (seven complete cycles). The horizontal edge fade is zero at both boundaries.

Color and alpha canvases are generated in the same pixel loop from the same foam value; the alpha data additionally multiplies by the horizontal edge fade. Their dimensions are identical and the frame loop increments both offsets equally. The textures use RepeatWrapping vertically, so the periodic field remains continuous as the offset wraps from near 1 to 0. Horizontal wrapping is clamped, with the alpha fade reaching zero on both sides.

This is a source-level continuity proof. No numerical pixel-border test or timed visual capture was performed in this phase. **The earlier audit finding that the waterfall field was vertically non-periodic is outdated and corrected in current source.**

## 3. Pond surface

**Current source:** materials.ts, PavilionWaterFeature.tsx, PavilionLighting.tsx

The pond material now uses a generated 256×256 normal map derived from periodic fBm height differences. The texture repeats, has 3.5× repeat, and its x/y offsets animate slowly in opposite directions. This corrects the earlier audit statement that the pond had no normal map.

The pond still uses environment lighting rather than a live reflection of pavilion geometry. The two expanding/fading rings and pulsing foam are visual overlays and do not perturb the water surface or couple to its normal map. The pond mesh bobs by ±0.004 while nearby shoreline/lily-pad geometry remains fixed. Browser inspection is needed to determine whether the normals, reflections, impact rings, and shoreline contact read well.

## 4. Vegetation and draw-submission overhead

**Current source:** PavilionVegetation.tsx

The following are source-derived instance/object counts, not measured renderer calls:

| Foliage group | Desktop | Mobile | Submission form |
|---|---:|---:|---|
| Main palm fronds: 6 palms × (10+6+5 / 7+4+3) | 126 | 84 | Individual meshes |
| Areca fronds: 4 clusters × 3 stems × (7 / 5) | 84 | 60 | Individual meshes |
| Broad leaves: 9 clusters × (11 / 8) | 99 | 72 | Individual meshes |
| Fern fronds: 9 clusters × (10 / 7) | 90 | 63 | Individual meshes |
| Cordyline leaves: 6 clusters × (9 / 6) | 54 | 36 | Individual meshes |
| **Individual foliage meshes subtotal** | **453** | **315** | One object draw per visible mesh in the simple case |
| Canopy sprays/shrubs | 322 | 154 | One InstancedMesh batch |
| Grass blades: 17 tufts × (18 / 12) | 306 | 204 | One InstancedMesh batch |

The table excludes tree trunks, palm trunks, Areca stems, boulders, lanterns, water, architecture, and other scene geometry. Not every object is necessarily visible in each view; frustum culling and transparent foliage overdraw also affect cost. Instancing reduces submission overhead for canopy and grass but does not remove fragment/alpha overdraw. No valid per-frame draw-call or GPU-time measurement was obtained, so the counts justify profiling rather than an unmeasured optimization.

A headless Chrome probe observed 2,830 draw-method calls in one initial interval, then zero in subsequent intervals. A second probe reported zero frame and draw callbacks after reset despite a live, non-lost WebGL context. This is not a reliable steady-frame result and is intentionally excluded as a performance metric.

**Recommendation:** Use a representative browser/device profile to record renderer.info.render.calls (or an equivalent validated counter), CPU frame time, and GPU time for front and overhead views on desktop and mobile. Only consider batching repeated foliage if measured CPU submission cost warrants it; if alpha overdraw/GPU time dominates, instancing alone will not solve it.

## 5. Procedural texture generation

**Current source:** materials.ts; called by PavilionEnvironment.tsx from render-time useMemo

createPavilionMaterials() synchronously generates procedural canvas textures. The 768×768 flagstone path evaluates a 3×3 Voronoi neighborhood for each of 589,824 pixels, or about 5.31 million candidate-distance iterations, plus noise/color/bump/roughness work. Texture resolutions are not reduced by isMobile.

### Browser measurement

I ran the production preview at http://127.0.0.1:3099/gallery-3d-preview using installed Chrome headless, a 1440×900 viewport, DPR 1, and SwiftShader WebGL. An injected, read-only probe timed each CanvasRenderingContext2D.createImageData→putImageData span; no application file was changed.

| Run | 768×768 spans (3) | 512×512 spans (8) | 256×256 spans (6) | Total measured spans |
|---|---:|---:|---:|---:|
| First load | 1.964 s | 1.760 s | 0.429 s | **4.153 s** |
| Reload 1 | 3.790 s | 3.092 s | 0.705 s | **7.587 s** |
| Reload 2 | 5.215 s | 3.889 s | 0.865 s | **9.968 s** |
| Reload 3 | 5.921 s | 4.316 s | 0.909 s | **11.147 s** |

These are observed timings for the instrumented Canvas image-data spans on this host. They include ImageData allocation, the intervening synchronous JavaScript pixel work, and putImageData; they exclude generator setup outside those spans, canvas generators that do not use ImageData, WebGL texture upload, and GPU rendering. The first run’s three 768px flagstone maps account for about 47% of the captured span time. The reload timings rise substantially, demonstrating unstable host/browser timing; the values must not be generalized to production devices or presented as a stable baseline.

**Source-level memory estimate:** the 17 measured ImageData buffers represent 16.25 MiB of RGBA data (3×768², 8×512², 6×256² at four bytes/pixel). This is only the image-data payload estimate; canvas backing stores, retained texture sources, mipmaps, and GPU copies were not measured and can increase peak memory.

**Recommendation:** Repeat profiling on representative desktop and mobile devices with the browser Performance panel, separating JavaScript generation, canvas writes, and WebGL upload. If the main-thread generation cost is material, compare pre-baked deterministic textures against the current output; test a lower-resolution mobile tier only if measurements show memory or upload pressure. Do not lower quality based on source estimates alone.

## 6. Verification results

| Command | Result |
|---|---|
| npm ci --prefer-offline | Passed: 771 packages added, 772 audited; npm reported 4 moderate vulnerabilities and package deprecation notices. |
| npm run typecheck | Passed, exit code 0 (tsc --noEmit). |
| npm test | Passed: 9 test files, 41 tests (Vitest 5.1.2). |
| npm run build | Passed: Next.js 15.5.29 compiled, lint/type validation passed, and all 64 static pages generated. |

The sandboxed install/check attempts first encountered filesystem restrictions; the successful install and checks ran with the workspace access required by npm, TypeScript, Vitest, and Next.js.

## 7. Scope and next steps

- No application source was changed. Preserve the approved waterfall and rock formations, entrance, and ground/path visuals.
- Ask AGY to perform the pending multi-cycle browser review of waterfall direction, repeat boundary, rock-channel contact, pond response, and all five camera presets at desktop/mobile sizes.
- Verify the effective shared 2.20 UV/s offset visually before considering any animation adjustment; this audit did not alter speeds.
- Record reliable draw-call/frame-time measurements and representative device texture-generation/memory measurements before considering foliage or texture optimizations.
- Keep the Part 4 pavilion and later phases gated on the agreed visual review/approval.
