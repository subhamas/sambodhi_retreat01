# Codex Technical Audit — Part 3 Water, Vegetation, Rendering

**Date:** 2026-12-19  
**Mode:** Read-only source audit; no application code, dependencies, branches, tests, builds, or runtime settings changed.  
**Audited source:** `main` worktree at commit `4227237` (`C:\Users\singh\Desktop\sambodhi_retreat01`). The committed source at this SHA is also the HEAD observed on `agy/3d-gallery`. The Codex worktree is still at `d034a95` and does not contain `src/components/gallery-3d/`.  
**AGY worktree status:** Latest status check showed only `package.json` and `package-lock.json` modified. I did not inspect AGY's worktree source or edit either workspace.

## Summary

- **Waterfall direction:** The current UV scroll is mathematically downward. This is verified from the standard `PlaneGeometry` UV orientation, the slight geometry rotations, and the offset update. The droplet trajectory also decreases in Y. No timed runtime capture was made, so visible smoothness and perceived direction remain unverified.
- **Water shader:** There is no custom shader. The waterfall uses `MeshStandardMaterial` with scrolling color and alpha maps; the pond uses `MeshPhysicalMaterial`.
- **Pond behavior:** Environment-lit specular response is present, but there is no live scene reflection or normal/distortion-driven pond ripple. The two visible ring meshes animate independently of the water surface.
- **Vegetation:** Repeated canopy sprays and grass are instanced. Palm fronds, broad leaves, and horizon trunks are individual meshes; geometry is mostly low-segment ribbons/cards and reused displaced icosahedra.
- **Main performance risk:** Synchronous procedural texture generation during React render, particularly the 768×768 Voronoi flagstone generator. Actual device impact is not benchmarked.

No finding confirms an upward-flow bug in the current committed code. The highest priorities are validating the visual flow in a timed capture, making water surface behavior match its intended appearance, and profiling cold-load cost before choosing optimizations.

## Findings

### 1. Waterfall UV flow is downward by construction

**Severity: P2 — correctness direction confirmed; runtime appearance not observed**  
**Files:**

- `src/components/gallery-3d/PavilionWaterFeature.tsx:30-43,105-131`
- `src/components/gallery-3d/materials.ts:362-410,886-898`

`createWaterfallSheetGeometry` uses `THREE.PlaneGeometry(width, height, 10, 14)`, modifies only local Z, and then the three sheets use small X rotations (`0.08–0.1`) plus yaw. The plane remains predominantly vertical; the vertical coordinate is not flipped. Standard PlaneGeometry assigns `v=1` at the top and `v=0` at the bottom.

Each frame increments both the color map and alpha map `offset.y` by `delta * 0.9`, wrapping at 1. Texture lookup uses the transformed coordinate `v + offset`; a fixed texture feature consequently appears at a decreasing mesh `v` as the offset increases. Decreasing `v` moves from top to bottom on this geometry. The droplet update is also downward: `y = 1.95 - 0.35*life - 1.54*life²`; its derivative is negative for `life` from 0 through 1, then the particle respawns when `life` wraps.

**Limits:** This proves the configured direction, not that the texture reads like water, looks smooth, or appears downward at the tested frame rate. No timed browser capture or GPU shader inspection was performed.

**Proposed follow-up:** Capture the same unobstructed viewpoint over multiple seconds and confirm that the flow reads downward at desktop and mobile frame rates. Preserve the current UV sign unless runtime evidence contradicts the geometry math. This touches AGY-owned visual files; coordinate with AGY before any edit.

### 2. Waterfall texture is a simple scrolling sheet, not a water shader

**Severity: P2 — visual/robustness risk**  
**Files:**

- `src/components/gallery-3d/materials.ts:362-410,886-898`
- `src/components/gallery-3d/PavilionWaterFeature.tsx:256-282`

There is no `ShaderMaterial`, `onBeforeCompile`, flow-map shader, or vertex-displaced water shader in this implementation. The waterfall texture and alpha map are generated as 256×256 CanvasTextures; the shared `MeshStandardMaterial` is transparent at opacity `0.92`, uses `depthWrite: false`, `DoubleSide`, and a small emissive contribution. All three cascade meshes share this same material/UV offset.

This gives a lightweight animation path. It also means each sheet repeats the same streak phase and speed, and transparent overlapping ribbons are sorted as objects rather than with a depth-writing water volume. Sorting/overlap artifacts are plausible but need runtime verification; no such artifact is asserted here.

**Proposed follow-up:** If a timed capture shows repetitive sheets or overlap artifacts, use per-sheet UV phase/speed or separate flow controls and inspect transparent ordering. Keep a low-cost fallback for mobile. Coordinate before changes to the material or water-feature component.

### 2a. Waterfall texture does not tile seamlessly in the scrolling direction

**Severity: P2 — likely periodic discontinuity; visual impact unmeasured**  
**File:** `src/components/gallery-3d/materials.ts:380-408`

The waterfall color and alpha maps use `RepeatWrapping` vertically and are scrolled modulo one full UV repeat. But their streak field is generated with `periodicFbm2D(u * 4.5, v * 0.5, 6, 107)` (`385`). In the first fBm octave, increasing `v` from 0 to 1 advances the noise lattice by only 3 while the lattice period is 6. That octave therefore does not return to its starting value at the vertical boundary; it carries weight 0.55 of the fBm result. Higher octaves do wrap at that boundary, but do not remove the lower-octave mismatch. The repeated texture can consequently expose a brightness/alpha discontinuity as the offset crosses each repeat boundary (about every 1.11 seconds at `0.9 UV/sec`).

**Proposed follow-up:** Make the generated field periodic over the full texture domain for every octave, then verify the scroll loop in a fixed-view capture. This is a shared material file; coordinate with AGY before changing it.

### 3. Pond reflections and ripple rings do not alter the pond surface

**Severity: P1 — material capability gap against intended reflection/ripple behavior**  
**Files:**

- `src/components/gallery-3d/materials.ts:874-884`
- `src/components/gallery-3d/PavilionLighting.tsx:9-51`
- `src/components/gallery-3d/PavilionWaterFeature.tsx:105-109,223-231,287-318`

The pond is a flat `CircleGeometry` surface using `MeshPhysicalMaterial` with roughness `0.06`, transmission `0.22`, reflectivity `0.95`, clearcoat `1`, and opacity `0.9`. It has no color map, normal map, bump map, or animated surface deformation. The `<Environment frames={1}>` in `PavilionLighting` captures procedural Lightformers/environment illumination; it is not a live reflection of the pavilion geometry.

Two `RingGeometry` meshes animate scale and opacity at the waterfall impact point. A separate foam disk pulses. These are surface overlays; they do not perturb the pond's normals or make ripples travel across its specular reflections. The entire water mesh also bobs vertically by ±0.004 m while the lily pads and shoreline stay fixed (`PavilionWaterFeature.tsx:105-109`), which can create a small moving gap or penetration at its edge without producing wave motion.

**Proposed follow-up:** First confirm the water appearance in runtime capture. If visible ripples/reflections are required, add a low-cost animated normal/distortion method or evaluate a reflection solution behind a quality tier, with a mobile fallback. Replace whole-plane bobbing with subtle surface motion that keeps shoreline contact stable, or remove it if it causes edge separation. Changes belong to AGY-owned visual files and require coordination.

### 4. Instancing is partial; high counts of foliage remain individual meshes

**Severity: P2 — confirmed draw-submission opportunity; frame impact unmeasured**  
**File:** `src/components/gallery-3d/PavilionVegetation.tsx`

At desktop settings, six palms create 10 outer plus 5 inner frond meshes each (`495-497,543-578`): 90 individual frond meshes. Nine broad-leaf clusters create 11 meshes each (`459-492,584-600`): 99 individual leaf meshes. Horizon trunks are 26 individual cylinder meshes (`266-282,617-628`). Repeated horizon canopy sprays and grass blades are instanced in two batches (`293-380,382-423,425-457,630-644`). Geometry and materials are reused, but each ordinary mesh still requires a draw submission. Exact draw calls and CPU cost were not measured.

The three crossed quads in `createCanopySprayGeometry` and ribbon-based palm leaves are compact, but represent foliage as cards rather than volumetric leaves (`16-48,112-143`). The tree trunks use 12 path segments and 8 radial segments (`146-173`); rock geometry uses only two displaced subdivision-3 icosahedra reused throughout (`176-198`). These are confirmed geometry characteristics; any resulting silhouette/realism judgment requires visual review.

**Proposed follow-up:** Profile draw calls and CPU frame time before changing layout. If submission-bound, instance or merge the repeated palm fronds, broad leaves, and optionally trunks by compatible geometry/material, while checking alpha-cutout sorting, bounds, and per-instance color. Preserve visual placement and let AGY approve any visible change.

### 5. Synchronous material generation is the main startup performance risk

**Severity: P1 — credible main-thread stall; device impact unmeasured**  
**Files:**

- `src/components/gallery-3d/materials.ts:70-145,147-194,196-261,264-360,362-410,412-519,521-666,674-728,730-776`
- `src/components/gallery-3d/PavilionEnvironment.tsx:84`

`PavilionEnvironment` calls `createPavilionMaterials()` inside render-time `useMemo`. In the browser, the material factory synchronously creates several canvases and fills image buffers. The 768×768 flagstone routine performs a 3×3 neighborhood scan for every pixel (about 5.3 million candidate distance calculations) and evaluates two fBm fields per pixel, then creates color, bump, and roughness textures. Other 256–512px procedural texture generators also run synchronously. `isMobile` is not passed to the material factory, so mobile still runs the same texture-generation sizes.

This source pattern can block the main thread during mount and temporarily hold canvas and `ImageData` buffers. Actual first-paint delay, peak memory, and mobile impact are not measured; no test, build, benchmark, or profiling run was made.

**Proposed follow-up:** Measure cold mount and memory on a representative desktop and mobile device. If generation time is material, pre-bake procedural images, generate off the render path/worker, or select a smaller measured mobile texture tier. Do not reduce quality blindly. This file is shared with AGY's visual work; coordinate before editing.

### 6. Foliage instancing does not remove alpha overdraw

**Severity: P2 — GPU-bound candidate, not benchmarked**  
**Files:**

- `src/components/gallery-3d/PavilionVegetation.tsx:293-380,382-457,543-640`
- `src/components/gallery-3d/materials.ts:264-360,972-987`

The desktop canopy batch comprises 26 foreground sprays, 26×10 horizon sprays, and 12×3 shrub cards (322 instances total). The grass batch has 10×15 (150 instances). Instancing reduces draw calls but not the fragment cost of overlapping cutout cards. The leaf and canopy materials use alpha-tested, double-sided CanvasTextures; the foreground and horizon cards overlap substantially by construction. There is also additional individual palm and broad-leaf geometry.

This is a GPU/fill-rate risk, not a proven bottleneck. `PavilionEnvironment.tsx:139-149` allows DPR up to 2 on desktop / 1.5 on mobile and requests `high-performance`, while disabling real-time shadows and mobile antialiasing. No frame-time or GPU timing was captured.

**Proposed follow-up:** Measure GPU frame time and overdraw on target devices. If GPU-bound, tune distance culling or instance density, alpha-tested card coverage, and DPR/quality tiers while checking the approved composition. Coordinate because foliage placement and material appearance are AGY-owned.

### 7. Small avoidable allocation in camera animation

**Severity: P3 — low-cost cleanup, impact unmeasured**  
**File:** `src/components/gallery-3d/PavilionCamera.tsx:27-43`

When yaw is nonzero, `desiredLook.current.clone()` allocates a new `Vector3` every frame. The code already has reusable refs for current and desired camera positions. This is a small continuous allocation; no GC or frame-time issue was measured.

**Proposed follow-up:** If editing is approved, use a reusable scratch vector/ref or perform the yaw calculation without creating a temporary vector. This file is shared with the navigation work and must be coordinated with AGY first.

### 8. Claimed seamless flagstone texture has non-periodic grain

**Severity: P2 — possible tile seam, source-level defect**  
**File:** `src/components/gallery-3d/materials.ts:582-616,659-665`

The flagstone generator uses periodic fBm for weathering but derives per-pixel grain from `pseudoRandom(x * 19.3 + y * 47.7)`. The grain value at `x=0`/`x=767` and `y=0`/`y=767` is not constructed to match. These textures wrap in both dimensions (`659-665`), so the procedural grain can break the otherwise intended seamless texture at tile boundaries. This is a code-level periodicity issue; visible seam severity depends on scale and viewing conditions and was not measured.

**Proposed follow-up:** If a seam is visible in the floor, use periodic grain coordinates/noise or blend opposing texture borders. This touches the shared material generator; coordinate with AGY before modifying it.

## Verification and integration notes

- `agy/3d-gallery` was observed at `4227237` with uncommitted changes to `package.json` and `package-lock.json`. No edits were made in that worktree.
- The Codex branch is `codex/3d-gallery` at `d034a95`; it does not include the gallery directory. This report therefore reviews committed main source at `4227237`, not independent uncommitted Codex source.
- No runtime browser recording, automated test, typecheck, build, device benchmark, or shader compilation trace was performed. The waterfall direction result is a source/UV derivation; pond/vegetation visual quality and performance impact need measured validation.
- Proposed fixes in `PavilionWaterFeature.tsx`, `PavilionVegetation.tsx`, `materials.ts`, `PavilionEnvironment.tsx`, and `PavilionCamera.tsx` overlap AGY's visual component ownership. No changes should begin until the relevant file and change are coordinated with AGY and you approve implementation.
