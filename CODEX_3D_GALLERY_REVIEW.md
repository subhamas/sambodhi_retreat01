# Independent Engineering Review — Sambodhi Retreat 3D Gallery

**Review date:** 2026-12-18  
**Scope:** Read-only review of `CODEX_3D_GALLERY_HANDOFF.md`, the current repository implementation, two local landscaping/water reference boards, and a live browser render of `/gallery-3d-preview`.  
**Implementation status:** No application code, dependencies, branches, or commits were changed. This review document is the only file created for this task.

## 1. Executive assessment

The handover is broadly accurate about which components are mounted, what Part 1–3 code exists, the five camera presets, and the existing gallery CMS foundation. Several statements describe intended or historical behavior rather than independently verified behavior. Most importantly, the waterfall's current UV animation is **mathematically configured to move texture features down the waterfall plane**; that is a code-level conclusion, not proof of the visible animation quality. The live render was inspected, but smooth flow over time and all five camera views were not conclusively verified.

The scene is a functional early environment blockout with an appealing stone path and a recognizable entrance silhouette. It does not yet match the supplied concept boards' level of density, material realism, water detail, or warm resort atmosphere. Part 3B should remain pending visual approval. Do not start Part 4 until the user approves the current phase and its remaining polish is resolved.

## 2. Handover accuracy

### Accurate against current files

- The preview route is `/gallery-3d-preview`; it uses a client-only dynamic wrapper, R3F canvas, HUD, five named camera presets, and horizontal drag yaw. The camera eases position and look target in `useFrame`.
- `PavilionScene` currently mounts the Part 1 floor, Part 2 entrance, Part 3 water feature and vegetation, lighting, sky/fog, and camera. The central pavilion and exhibition architecture files are not mounted.
- Part 1 procedural flagstone, planar world-space UVs, plaza/path elements, and Part 2 curved canopy and pier structure are present. The stated historic Part 1 approval is a project-history fact from the handover; I cannot independently validate prior user approval.
- Part 3 code includes palms, background tree/shrub and grass instancing, broad-leaf plants, boulders/berms, a pond surface, three waterfall sheets, droplets, two ripple rings, lily pads, lotus meshes, and four lanterns.
- The gallery image and zone metadata types, admin actions, admin controls, stable IDs, and published filtering are present in the CMS code. `applyOverridesToContent` excludes records with `published === false` by default, and the public live-content route uses that default. Existing 2D gallery pages/components remain in the repository.
- The listed scene files, responsive DPR settings, `shadows={false}`, one-frame `ContactShadows`, geometry/material memoization, and disposal logic are present.

### Inaccurate, overstated, or stale

- **Waterfall direction is stated too strongly as already visually fixed.** The code supports downward texture-feature motion (see Section 3); the render inspection did not establish the observed animation over time. The handover's earlier root-cause history is not itself evidence that the new result looks right.
- **“Reflective pond” implies more than the implementation guarantees.** The pond uses `MeshPhysicalMaterial` with environment lighting. There is no live scene reflection probe/reflector and no animated surface normal/distortion map; the two animated rings change opacity/scale but do not disturb the water surface.
- **Fallback coverage is overstated.** The component tests WebGL on a temporary canvas and shows `PavilionFallback` if that check returns false. There is no explicit error boundary or WebGL context-loss handler around the actual R3F canvas, so failure after the probe succeeds is not shown to be gracefully handled.
- **“Full CMS integration” applies to admin and 2D gallery data, not the 3D preview.** Gallery `display3d`, zone, order, and publish fields are stored and exposed as content, but `PavilionScene` does not fetch CMS gallery records or render CMS-driven frames. That is correctly listed as future work in some handover sections and must not be confused with completed integration.
- **The 10-part schedule is internally ambiguous.** Part 3 includes water, planting, and lighting; Parts 6–8 repeat those themes as later work. The handover also mentions “Part 3 Entrance Branding & Typography,” though branding is not a distinct item in the numbered 10-part plan. Reconcile the numbering and define the actual remaining scope before sequencing further work.
- **Build/test claims are historical, not current verification.** The reported typecheck/build and 41 CMS test results are dated earlier runs. This review did not rerun tests or a build. Handover assertions about the currently active branch and latest commit were not checked as part of this review.
- **Browser verification status is now stale for a limited case.** I inspected the already-running local preview at `localhost:3000` and saw a live render. This supersedes the statement that no Part 2/3 browser image had ever been captured, but does not amount to approval or complete validation of all presets, responsive sizes, or animation.

## 3. Verified implementation status and waterfall analysis

### Ground and entrance

- `PavilionFloorAndWater.tsx` is mounted and includes the continuous ground, curved walkway, radial connectors, flared promenade, plaza and surface inlays. The procedural flagstone is a 768×768 CanvasTexture using a periodic 8×8 Voronoi pattern and planar coordinates.
- `PavilionEntrance.tsx` is mounted. The code builds paired side pier assemblies and a bowed-plan canopy shell with timber ribs/purlins plus two wing walls. The live front render showed the arch and both walls. It showed no 3D sign/logo attached to the wall; the small Sambodhi mark visible in the browser is screen-space site branding, not entrance signage.
- The proportions in code are coherent as a stylized gateway, but the live render makes the thick dark arch and broad blank ochre walls visually dominant; the canopy reads as a heavy arch rather than the light, finely layered timber structure in the concept boards.

### Vegetation and instancing

- Palm trunks and 2-tier fronds are individual meshes using shared geometry and a procedural alpha-cutout texture. Broad-leaf clusters are also individual meshes. The horizon canopy sprays/shrubs and ornamental grass blades use two `InstancedMesh` batches.
- The screenshot shows conspicuous flat, angular palm silhouettes, similarly shaped repeated round horizon crowns, dark foliage with hard cutout edges, and low-detail foreground rocks. These are consistent with the plane-based cards and low-resolution/displaced geometry in code; the visual effect is much more stylized and sparse than the layered, mixed-height planting in the reference boards.
- The “mossy” rock material uses broad procedural terrain texture and bump rather than localized moss geometry/material breakup. The live rocks look faceted and largely bare. Small river pebble beds and finer ground-cover transitions prominent in the reference are absent or not apparent in the render.

### Water geometry, UVs, and flow

- Each cascade is a `THREE.PlaneGeometry(width, height, 10, 14)`. PlaneGeometry's standard UV layout assigns `v=1` to the top edge and `v=0` to the bottom edge. The three sheet meshes are nearly vertical; their rotations are small (`x≈0.08–0.1`) and do not invert that vertical axis.
- The waterfall color and alpha textures both have `wrapT = RepeatWrapping`. Each frame adds `delta * 0.9` to both textures' `offset.y`, modulo 1. Three.js samples the texture at increasing `v + offset`; a fixed texture feature therefore appears at a decreasing mesh `v` as offset grows. Since mesh `v` decreases from top to bottom, the texture features move down the sheet. The UV scroll direction is therefore **downward by construction**, not an assumption based merely on seeing `offset.y + delta` in code.
- The droplets explicitly follow a decreasing local `y` function, `1.95 - 0.35*life - 1.54*life²`, so they move downward until their life wraps. They provide a separate downward cue.
- Visual limitation: the live front screenshot shows the waterfall as a narrow, partially rock-obscured feature at the far right. I did not capture a controlled time-series of the same camera view, so I cannot claim the visible sheet motion was independently observed or judged smooth. Textured alpha sheets and point droplets are flow cues, not volumetric or physically simulated water.

### Pond, reflections, lighting, rendering

- The pond is a flat elliptical circle surface above an ellipse-shaped dark bed, plus boulders, splash disk and two rings. The live screenshot shows only a small turquoise portion of the water from the front view; the concept reference calls for a broad pond surface with clear reflections, ripples, lotus clusters, and pebble border.
- The surface's physical material has high reflectivity/clearcoat and uses the scene's procedural environment lighting, but it has no live reflection of the pavilion and no animated normal map. “Reflective” is a material intention rather than verified visual performance.
- The code combines an HDRI-like procedural environment, sky, fog, ambient/hemisphere fill, two directional lights, several point lights and emissive lantern parts. No cast shadows are enabled. In the screenshot, the background is bright but vegetation reads nearly black in places; warm lanterns are visible, while the overall scene is daylight and does not approach the references' layered warm nighttime illumination.

## 4. Visual review against supplied references

I inspected the local concept boards `04-landscaping-and-water/01-vegetation-and-landscaping-palette.png` and `04-landscaping-and-water/02-natural-waterfall-lotus-pond-and-rock-details.png`, and a live browser screenshot of the front entrance view. These are concept-board references, not photographic ground truth.

### Observed gaps

- **Environmental detail:** Missing clear small pebble margins, dense fern/ground-cover layers, richer species variation, visibly integrated moss, a fuller waterline, and a lush planted backdrop around the waterfall.
- **Vegetation quality:** Flat, repeated alpha-card crowns and blade-like palm leaves read as polygonal/graphic. Horizon trunks/canopies repeat in a regular silhouette. The foreground tree crop and trunk obstruct parts of the composition.
- **Geometry/proportions:** The foreground arch/walls dominate; the pond/waterfall occupy a small, partly hidden area in the front render. Rocks are large and visibly faceted. The plant beds appear as discrete dark patches rather than a continuous layered landscape.
- **Materials:** Wall color and stone texture read flat and uniformly orange at the inspected viewport; wood reads very dark. Stone paving is one of the strongest elements, but its repeated planar pattern looks more like stylized paving than the reference's varied, softly weathered stone.
- **Lighting and rendering:** The scene has no real-time cast shadows. Strong contrast leaves foliage dark, while the reference uses warm uplighting and fine highlights to reveal plant and rock forms. No verified water reflections appear in the inspected frame.
- **Composition:** The waterfall is on the right and partially hidden by rocks when viewed from the front. A prominent foreground trunk/canopy can crop into the view. The scene has no central pavilion or gallery bays yet, so the complete reference composition cannot be evaluated at this stage.

## 5. Technical issues and performance concerns

### P1 — Validate moving water in an actual time sequence

The UV setup and droplets are directionally downward, but the waterfall is small/occluded in the front render, and animated motion quality remains unverified. Make the waterfall readable from the intended approval viewpoints and inspect a short sequence at a fixed camera before treating the flow fix as visually accepted.

### P1 — Water reflection and surface response are incomplete

The pond has a static environment-lit specular response; its ripple rings do not affect the water normals. If the reference requires visible moving reflections, implement and evaluate a low-cost animated normal/distortion approach or a measured reflection solution with a mobile fallback.

### P1 — Procedural texture work can block first paint

`createPavilionMaterials()` runs synchronously inside render-time `useMemo`. The 768×768 flagstone generator scans every pixel and checks a 3×3 neighborhood of sites, with additional noise work; several other canvases are also generated synchronously. This work is not reduced for mobile. No startup timing was measured, so actual device impact is an unmeasured risk, but the algorithm and call site establish a credible first-render/main-thread concern. Measure cold mount on representative mobile hardware and move expensive generation off the critical render path or precompute/optimize the textures if it is material.

### P2 — Geometry and material realism

Alpha-cutout cards, low-subdivision silhouettes, displaced icosahedral rocks, simple lotus petal boxes, and uniform wall colors explain several visible artificial cues. Prioritize improving silhouettes, irregularity, and material breakup rather than merely adding more meshes.

### P2 — Lighting and shadows

The scene explicitly disables dynamic shadows and adds central/exhibition point lights before those architectural elements exist. The live render looks dark in the foliage despite daylight. Tune the light balance and verify how much the unused light pool contributes; keep any mobile/performance tradeoffs explicit.

### P2 — Robustness and controls

The fallback covers a negative WebGL probe, but there is no explicit error boundary/context-loss recovery for a later canvas failure. Drag tracking also depends on pointer-up/cancel reaching the host element; pointer capture is not used. Verify release outside the canvas and touch interaction before relying on it as navigation.

### P3 — Maintainability and phase clarity

Part responsibilities are mostly modular, but the handover's repeated Part 3 vs Parts 6–8 terms are ambiguous. The 3D data types are ready ahead of actual frame rendering, and should be labeled “CMS foundation complete; 3D consumption pending.”

## 6. Priority summary

| Priority | Finding | Evidence status |
| --- | --- | --- |
| P0 | Part 3B remains unapproved; visible motion and responsive viewpoints are not fully validated | Live front render inspected; approval and full viewpoint review not established |
| P1 | Downward waterfall UV direction is correct in code, but animation visibility/smoothness and scene integration need fixed-view time-series validation | Direction derived from plane UVs, wrapping and offset math; motion quality not observed over time |
| P1 | Pond lacks live reflection and animated surface distortion | Confirmed from material/geometry implementation |
| P1 | Synchronous procedural texture generation may delay initial scene render, especially on mobile | Confirmed algorithm/call site; runtime impact not benchmarked |
| P2 | Vegetation, rocks, lotus, and wall materials look simplified against reference | Live screenshot plus procedural geometry/material inspection |
| P2 | Lighting/shadow result is weaker than warm, layered reference; some point lights target unbuilt areas | Live screenshot and lighting code; contribution of individual lights not isolated |
| P2 | WebGL fallback and pointer interaction edge cases are not explicitly handled | Confirmed by component/control implementation |
| P3 | Phase labels and later Part 6–8 scope overlap; resolve before planning | Confirmed in handover's numbered roadmap |

## 7. Recommended fixes

1. Keep Part 3B pending. Inspect a fixed camera sequence long enough to see the sheet texture and droplets repeat, and verify Front, both three-quarter, Side, and Aerial presets at desktop and mobile sizes. Record the tested browser/device and capture the pond/waterfall at useful scale.
2. Improve water readability and pond appearance: reduce rock occlusion, reveal more surface from the approval viewpoints, add actual surface normal variation and verify reflections, and make the waterfall contact/splash align with the pond visually.
3. Replace the most artificial plant silhouettes with varied, layered species and less repetitive canopy placement. Improve palm leaflet profiles, add fine ground cover and pebble/moss transitions, and introduce localized variation to the rocks and wall material.
4. Rebalance daylight/fill and warm accent lighting so foliage and stone detail remain visible. Decide whether the empty-scene center/bay point lights should be dormant until those structures exist.
5. Measure cold-load texture-generation time and frame rate on representative devices before selecting texture resolution or quality tiers. Move or optimize generation if first paint is affected.
6. Add explicit recovery for actual renderer initialization/context failure and robust pointer capture only if the preview is intended for broad public use.
7. Clarify Part numbering and mark the distinction between CMS/admin completion and CMS-backed 3D frames still pending.

## 8. Recommended next development phase

**Next phase: Part 3B closeout and visual approval only.** Address the highest-impact water readability/reflection and vegetation realism gaps, validate the five presets and mobile behavior, and present the resulting preview for user review. Preserve the Part 1 floor geometry and do not begin the central pavilion or later phases until the user explicitly approves Part 3B and authorizes that implementation.

## 9. Review limits

- No build, typecheck, unit test, or performance benchmark was run for this assessment.
- Browser output was inspected at the live local preview route. The full five-angle interaction sequence was not validated reliably, and the water's animated direction was determined from geometry/UV/animation code rather than a timed visual capture.
- The user-mentioned conversation artifact `media_1797510344416_477ab814.jpg` was not available as a local file during this inspection; the two named landscaping/water concept boards in the Downloads reference library were inspected instead.
- CMS behavior was reviewed from source; no live D1-backed admin edits or public content changes were performed.
