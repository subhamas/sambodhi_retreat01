# Sambodhi Retreat — Immersive 3D Gallery Engineering Handover (`CODEX_3D_GALLERY_HANDOFF.md`)

**Prepared by:** Antigravity (AGY)  
**Date:** 2026-12-18  
**Target Audience:** Codex (Senior Three.js / React Three Fiber / Next.js Engineering Partner)  
**Repository Root:** `c:\Users\singh\Desktop\sambodhi_retreat01`

---

## 1. Project Overview

### What the Sambodhi Retreat 3D Gallery Is
The Sambodhi Retreat 3D Gallery is an interactive, WebGL-based architectural exhibition pavilion being built inside the existing Sambodhi Retreat resort web application (`Next.js 15` + `React 19` + `Three.js` / `React Three Fiber`). Rather than a flat grid of photographs, the gallery immerses visitors in an open-air tropical resort pavilion inspired by Sambodhi Retreat's Bodhgaya and Dhanbad properties.

### Purpose & Intended Visitor Experience
Visitors enter through a stone-and-timber arched gateway, walk along irregular natural sandstone pathways bordered by subtle warm lighting, tropical foliage, and a cascading stone waterfall with a lotus pond, and explore a central garden pavilion surrounded by curved sandstone exhibition bays displaying curated resort photography (Stay Collection, Experiences, Dining & Cuisine, Celebrations). Clicking or focusing on exhibition bays/frames will connect directly to CMS-managed photography and resort metadata.

### Visual & Architectural Concept
- **Open-Air Tropical Resort Pavilion:** Warm natural sandstone walls, rich teak and dark walnut timber canopies, brushed antique bronze inlays, irregular flagstone paving, lush layered tropical vegetation, and a natural-stone waterfall & lotus pond.
- **Reference Library (Primary Visual Source of Truth):** Located locally on disk at:
  `C:\Users\singh\Downloads\sambodhi-retreat-3d-gallery-reference-images-1\sambodhi-retreat-3d-gallery-references-renamed\`
  Includes master layout aerial plans (`01-architecture-and-layout\04-overall-gallery-master-layout-aerial.png`), entrance gateway and official branding (`02-entrance-and-branding\02-official-logo-on-grand-entrance-sign-wall.png`), curved stone pathways (`01-architecture-and-layout\06-curved-stone-pathway-and-gallery-circulation.png`), materials (`03-materials-and-details\01-architectural-materials-and-timber-canopy-details.png`), lighting (`06-lighting-and-atmosphere\01-ambient-lighting-palette-and-atmosphere.png`), and the Part 3 natural-environment composite reference uploaded by the user (`media_1797510344416_477ab814.jpg` in conversation artifacts).

### Technology Stack & Architecture
- **Framework:** Next.js `^15.3.2` (observed build `15.5.29`, App Router) with React `^19.1.0`, TypeScript `^5.8.3`
- **3D Engine:** `three` `^0.187.0`, `@react-three/fiber` `^9.8.2`, `@react-three/drei` `^10.7.9`
- **Motion / Smooth Scroll (Site-wide):** `gsap` `^3.15.1`, `lenis` `^1.3.30`, `motion` `^12.12.1`
- **Validation & Forms:** `zod` `^4.6.7`, `react-hook-form` `^7.56.4`
- **Hosting & Database:** Cloudflare Workers via `@opennextjs/cloudflare` `^1.20.20` and `wrangler` `^4.172.1`, backed by Cloudflare D1 (`sambodhi-bookings`)
- **CMS Integration:** Extended the existing D1 JSON CMS overrides (`src/lib/cms-overrides.ts`) and `/api/admin/content` rather than creating a separate CMS or new database tables.

---

## 2. Complete Development History (Chronological)

### Pre-3D Website & Admin Enhancements (Earlier in Session)
- Refined site navigation transparency, custom cursor behavior, footer deduplication, mobile hero/service-line animations, loading curtain fabric background/physics, amenities layout fixes, property image interlude sections, individual accommodation pages with room carousels, and admin panel property gallery editing + dedicated gallery sidebar management.

### Phase 0: Existing Admin & Backend Architecture Audit
- Audited the existing Next.js App Router admin panel, D1 JSON CMS override store, Zod validation, role-based access control, and `/api/admin/upload` workflow.
- Confirmed no separate CMS or extra database tables should be added; existing `GalleryImageOverride` and `PUT /api/admin/content` should be extended backward-compatibly.

### Phases 1 & 2: Gallery CMS Foundation (Completed & Verified)
- **Planned & Implemented:**
  - Extended `GalleryImageOverride` (`id`, `src`, `title`, `description`, `alt`, `category`, `zone`, `order`, `published`, `display3d`) and added `GalleryZoneConfig` (`id`, `label`, `order`) for independent `bodhgaya` and `dhanbad` locations.
  - Added stable ID generation for legacy gallery records without IDs; ensured array indices are never used as persistent identifiers.
  - Extended `PUT /api/admin/content` with `save_gallery_image`, `delete_gallery_image`, `reorder_gallery_images`, and `save_gallery_zones` using Zod validation and server-side permission checks.
  - Enforced draft/published filtering so public gallery endpoints expose only published records (while preserving backward compatibility for legacy records lacking a `published` boolean).
  - Updated admin UI modals and dashboard (`AdminContentModals.tsx`, `AdminDashboardClient.tsx`) to support metadata editing, ordering, zones, and publish toggles.
- **Tested:** Verified with `npm run typecheck`, `npm run build`, and `tests/unit/gallery-cms.test.ts` (41/41 tests passed in an earlier run).

### Phase 3A (Initial Prototype & Reset to 10-Part Incremental Rebuild)
- **Initial Attempt:** Built an initial modular 3D pavilion scaffold (`PavilionEnvironment`, `PavilionFloorAndWater`, `PavilionEntrance`, `PavilionCenterpiece`, `PavilionArchitecture`, `PavilionVegetation`, `PavilionLighting`, `PavilionCamera`) on `/gallery-3d-preview`.
- **Visual Review Outcome:** User reviewed browser screenshots and rejected the all-at-once prototype as too low-poly, dark, and geometrically disconnected from the reference library.
- **Workflow Reset:** Switched to a **strict 10-part sequential rebuild**, requiring explicit visual approval after each part:
  1. **Part 1:** Ground and environment foundation *(APPROVED)*
  2. **Part 2:** Grand entrance architecture *(Implemented through Final Structural Polish; awaiting explicit user approval / browser check)*
  3. **Part 3 / 3B:** Natural environment (vegetation, waterfall, pond, lighting, horizon) *(Implemented through Part 3B + Waterfall Flow Fix; awaiting visual approval)*
  4. **Part 4:** Central garden pavilion *(Not started — legacy `PavilionCenterpiece.tsx` exists unmounted)*
  5. **Part 5:** Exhibition architecture *(Not started — legacy `PavilionArchitecture.tsx` exists unmounted)*
  6. **Part 6:** Waterfall and lotus pond *(Note: entrance-side waterfall & pond were brought forward into Part 3 per the Part 3 reference image; courtyard/remaining water integration may need alignment during Parts 4–6)*
  7. **Part 7:** Tropical landscaping *(Core landscaping implemented in Part 3/3B; further courtyard/exhibition landscaping pending Parts 4–5)*
  8. **Part 8:** Lighting and atmosphere *(Daylight + lanterns implemented in Part 3; final architectural/exhibition bay lighting pending Parts 4–5)*
  9. **Part 9:** Photography frames and CMS integration *(Not started)*
  10. **Part 10:** Camera navigation and interactions *(Basic preset lerp + horizontal drag implemented; zone/frame focus & click interaction pending)*

### Detailed Part 1 -> Part 3B History
- **Part 1 (Ground & Environment Foundation — APPROVED):**
  - Evolved through 3 passes: separated ground from pond/bollards, replaced 5×5 hex cobbles with a seamless 8×8 Voronoi natural sandstone generator (`768×768`) + periodic fBm weathering, added `withWorldPlanarUVs` (`STONE_TILE_METERS = 5.2`) for uniform stone scale across plaza/walkways/connectors/promenade, added organic fBm turf/soil textures (`createOrganicTerrainTextures`), thinned bronze/cream plaza inlays (`0.022m` bronze rings), and removed the floating circular terrace edge. **User approved Part 1.**
- **Part 2 (Grand Entrance Architecture — Implemented, Pending Approval):**
  - Evolved through 3 passes: replaced 2×2 paired columns + overlapping knee-braces with single intentional stone-and-timber piers (`x = ±2.98m`, `z = 0`), reduced canopy depth with a custom bowed-plan curved canopy (`createCurvedPlanCanopyGeometry`, `0.065m` thick, 3 exposed laminated teak ribs, tapered purlins), and anchored balanced sandstone side walls cleanly into the outer pier faces.
- **Part 3 / 3B (Natural Environment — Implemented, Pending Visual Review):**
  - Added `<Sky>`, sunlit horizon fog, `PavilionVegetation.tsx` (2-tier alpha-cutout pinnate palm crowns, instanced alpha-cutout tree canopies & shrubs, broad-leaf plants, instanced ornamental grasses, sculpted mossy boulders, rolling berms, courtyard planting beds), and `PavilionWaterFeature.tsx` (3-ribbon cascading stone waterfall, reflective pond, expanding ripple rings, notched lily pads, multi-petal lotus flowers, 4 warm bollard lanterns).
  - Fixed a critical waterfall UV scroll bug where `offset.y -= delta * 0.85` caused water to flow upward; corrected to `(offset.y + delta * 0.9) % 1` and added gravity-driven downward splash droplets (`THREE.Points`).

---

## 3. Current Implementation Architecture

### 3D Gallery Files (`src/app/gallery-3d-preview/` & `src/components/gallery-3d/`)
| File Path | Responsibility | Status in Scene |
| :--- | :--- | :--- |
| [src/app/gallery-3d-preview/page.tsx](file:///c:/Users/singh/Desktop/sambodhi_retreat01/src/app/gallery-3d-preview/page.tsx) | Preview route (`noIndex: true`) rendering `PavilionEnvironmentWrapper`. | **Active** |
| [src/components/gallery-3d/PavilionEnvironmentWrapper.tsx](file:///c:/Users/singh/Desktop/sambodhi_retreat01/src/components/gallery-3d/PavilionEnvironmentWrapper.tsx) | Client-only `next/dynamic(..., { ssr: false })` loader and responsive `isMobile` media-query detector. | **Active** |
| [src/components/gallery-3d/PavilionEnvironment.tsx](file:///c:/Users/singh/Desktop/sambodhi_retreat01/src/components/gallery-3d/PavilionEnvironment.tsx) | R3F `<Canvas>` (`dpr`, `ACESFilmicToneMapping`, `exposure: 1.16`, `shadows={false}`), `<Sky>`, `<fog>`, `ContactShadows` (`frames={1}`), HUD overlay, preset buttons, horizontal pointer drag. | **Active** |
| [src/components/gallery-3d/constants.ts](file:///c:/Users/singh/Desktop/sambodhi_retreat01/src/components/gallery-3d/constants.ts) | `PAVILION_DIMS`, `PAVILION_PALETTE`, `EXHIBITION_ZONES`, `CAMERA_PRESETS` (5 Part 2/3 validation views), `CAMERA_START`. | **Active** |
| [src/components/gallery-3d/materials.ts](file:///c:/Users/singh/Desktop/sambodhi_retreat01/src/components/gallery-3d/materials.ts) | Procedural `CanvasTexture` generators (Voronoi sandstone, fBm grass/soil/moss rock, wood grain, bark, leaf veins, alpha-cutout palm frond, alpha-cutout leaf cluster, streaked waterfall) + `PavilionMaterialSet` + `dispose()`. | **Active** |
| [src/components/gallery-3d/PavilionLighting.tsx](file:///c:/Users/singh/Desktop/sambodhi_retreat01/src/components/gallery-3d/PavilionLighting.tsx) | Procedural `<Environment frames={1}>` with `<Lightformer>`s, `ambientLight`, `hemisphereLight`, warm directional sunlight, cool fill, and bay/entrance point lights. | **Active** |
| [src/components/gallery-3d/PavilionFloorAndWater.tsx](file:///c:/Users/singh/Desktop/sambodhi_retreat01/src/components/gallery-3d/PavilionFloorAndWater.tsx) | **Part 1 (Locked):** Estate lawn, soil transition shoulders, central circular plaza with brass/sandstone inlays & center plinth, curved outer walkway, 3 radial connectors, flared entrance promenade, world-space planar UVs. | **Active** |
| [src/components/gallery-3d/PavilionEntrance.tsx](file:///c:/Users/singh/Desktop/sambodhi_retreat01/src/components/gallery-3d/PavilionEntrance.tsx) | **Part 2:** Single-pier-per-side stone-and-timber gateway, bowed-plan curved canopy with 3 teak ribs & purlins, and balanced sandstone side walls. | **Active** |
| [src/components/gallery-3d/PavilionWaterFeature.tsx](file:///c:/Users/singh/Desktop/sambodhi_retreat01/src/components/gallery-3d/PavilionWaterFeature.tsx) | **Part 3/3B:** Natural-stone pond, 3-ribbon cascading waterfall, downward UV scroll + gravity droplets, ripple rings, notched lily pads, multi-petal lotuses, 4 bollard lanterns. | **Active** |
| [src/components/gallery-3d/PavilionVegetation.tsx](file:///c:/Users/singh/Desktop/sambodhi_retreat01/src/components/gallery-3d/PavilionVegetation.tsx) | **Part 3/3B:** 2-tier palms, foreground framing tree, instanced horizon canopies & shrubs, instanced ornamental grasses, broad-leaf rosettes, mossy boulders, courtyard mulch beds, terrain berms. | **Active** |
| [src/components/gallery-3d/PavilionCamera.tsx](file:///c:/Users/singh/Desktop/sambodhi_retreat01/src/components/gallery-3d/PavilionCamera.tsx) | Smooth `useFrame` lerp of camera position & `lookAt` with horizontal `yawOffset` orbit around target. | **Active** |
| [src/components/gallery-3d/PavilionFallback.tsx](file:///c:/Users/singh/Desktop/sambodhi_retreat01/src/components/gallery-3d/PavilionFallback.tsx) | Graceful fallback UI when WebGL is unsupported or context creation fails. | **Active** |
| [src/components/gallery-3d/PavilionEnvironment.module.css](file:///c:/Users/singh/Desktop/sambodhi_retreat01/src/components/gallery-3d/PavilionEnvironment.module.css) | Full-viewport layout, HUD header/bottom pill bar, skeleton loader, fallback card styles. | **Active** |
| [src/components/gallery-3d/PavilionCenterpiece.tsx](file:///c:/Users/singh/Desktop/sambodhi_retreat01/src/components/gallery-3d/PavilionCenterpiece.tsx) | Legacy prototype central pavilion/tree/seating. **Unmounted** in `PavilionScene` (awaiting Part 4 rebuild). | **Unmounted Legacy** |
| [src/components/gallery-3d/PavilionArchitecture.tsx](file:///c:/Users/singh/Desktop/sambodhi_retreat01/src/components/gallery-3d/PavilionArchitecture.tsx) | Legacy prototype curved exhibition bays/canopy. **Unmounted** in `PavilionScene` (awaiting Part 5 rebuild). | **Unmounted Legacy** |

### CMS, API, Admin & Public Gallery Files
- **Types & Data Layer:**
  - `src/types/content.ts`: Defines `GalleryImageOverride`, `GalleryZoneConfig`, `Gallery3DDisplaySettings`, `PropertySlug`.
  - `src/lib/cms-overrides.ts`: Reads/merges D1 JSON overrides, filters published vs draft records, assigns stable IDs.
  - `src/lib/admin-data.ts` & `src/lib/admin-users.ts`: Admin data helpers and role/permission enforcement.
- **API Routes:**
  - `src/app/api/admin/content/route.ts`: `PUT /api/admin/content` with Zod schemas for `save_gallery_image`, `delete_gallery_image`, `reorder_gallery_images`, `save_gallery_zones`, plus server-side edit-permission checks.
  - `src/app/api/admin/upload/route.ts`: Existing image upload endpoint.
- **Admin UI:**
  - `src/components/admin/AdminDashboardClient.tsx` & `src/components/admin/AdminContentModals.tsx`: Dedicated Gallery management section, location selector (Bodhgaya/Dhanbad), zone assignment, ordering, publish status, and 3D display settings.
- **Existing Public Gallery Routes (Must Not Break):**
  - `src/app/bodhgaya/gallery/page.tsx`
  - `src/app/dhanbad/gallery/page.tsx`

---

## 4. Existing Functionality

### Fully Implemented
- **Gallery CMS & Admin Controls:** Full CRUD, reordering, zoning, publish/unpublish, role enforcement, and public published-only filtering for Bodhgaya and Dhanbad.
- **Public 2D Gallery Routes:** `/bodhgaya/gallery` and `/dhanbad/gallery` continue to work using published CMS data.
- **Client-Only 3D Preview & Fallback:** `/gallery-3d-preview` loads Three.js/R3F client-only with a loading skeleton, WebGL detection, and `PavilionFallback` card.
- **Part 1 Ground & Pathways:** Continuous estate lawn, natural sandstone paving with world-space planar UVs, concentric central plaza with brass/sandstone inlays, radial connectors, and flared approach promenade.
- **Part 2 Entrance Architecture:** Symmetrical gateway piers, bowed-plan curved teak canopy, and integrated sandstone side walls.
- **Camera Preset & Drag Controls:** 5 viewpoint buttons (`Front View`, `Left 3/4 View`, `Right 3/4 View`, `Side Elevation`, `Top-Down Aerial`) with smooth interpolation and horizontal pointer drag.

### Partially Implemented / In Progress
- **Part 3 / 3B Natural Environment:** Implemented in code and passing typecheck/build, but **not yet visually verified in a live browser** because `localhost:3099` browser access was declined during automated screenshot attempts.
- **Lighting:** `PavilionLighting.tsx` still includes pre-positioned point lights for exhibition bays and central pavilion (`EXHIBITION_ZONES`, `(0, 2.2, 0)`) even though Parts 4 & 5 are not mounted yet.

### Not Yet Implemented
- **Part 3 Entrance Branding & Typography:** Official Sambodhi logo (`public/images/logo.webp`) and 3D lettering on the right sandstone sign-wall (Note: `OfficialBrandPlaque` was removed during the Part 2 reset and has not been re-added yet).
- **Part 4 Central Garden Pavilion:** Central open-air timber canopy, central tree, and circular seating around `centerPlinthRadius`.
- **Part 5 Exhibition Architecture:** Curved sandstone exhibition bays and timber colonnade along the outer curved walkway (`r = 8.6..12.8`).
- **Part 9 Photography Frames & CMS Integration:** Backlit walnut photo frames populated dynamically from published CMS `GalleryImageOverride` records.
- **Part 10 Full Camera Navigation & Interactions:** Clicking frames/zones, lightbox/detail inspection, property switcher (`bodhgaya` vs `dhanbad`).

---

## 5. Current Phase 3A Status

- **Part 1 (Ground & Environment Foundation):** **APPROVED & LOCKED.** Do not alter `PavilionFloorAndWater.tsx` geometry or layout without explicit user instruction.
- **Part 2 (Grand Entrance Architecture):** Refined in `PavilionEntrance.tsx` (single pier per side, bowed canopy plan, balanced side walls). Visually unverified via screenshots in the latest pass.
- **Part 3 / 3B (Natural Environment):** Refined in `PavilionVegetation.tsx`, `PavilionWaterFeature.tsx`, `materials.ts`, `PavilionEnvironment.tsx`, and `PavilionLighting.tsx` to match the user's Part 3 reference (`media_1797510344416_477ab814.jpg`). **Pending user visual inspection & approval.**

---

## 6. Known Issues & Unfinished Work (Prioritized Register)

| Priority | Issue | Affected Files | Cause (Confirmed vs Unconfirmed) | Recommended Solution |
| :--- | :--- | :--- | :--- | :--- |
| **P0** | **Part 3B & Waterfall Fix Not Visually Verified in Browser** | `PavilionVegetation.tsx`, `PavilionWaterFeature.tsx`, `PavilionEntrance.tsx` | **Confirmed:** User declined `localhost:3099` browser access during automated verification runs after Part 1 `Aerial Plan`. | Run `npm run start` (or `dev`) and visually inspect all 5 camera angles on `/gallery-3d-preview` in a real browser before starting Part 4. |
| **P1** | **Palm Fronds & Foliage Realism Under Real Browser Lighting** | `materials.ts`, `PavilionVegetation.tsx` | **Unconfirmed:** Earlier builds had skeletal fronds and polygonal crowns. Part 3B replaced them with `alphaTest` procedural `CanvasTexture` blades (`palmFrond`, `canopyFoliage`), which have not been visually inspected yet. | Inspect in browser; if procedural `CanvasTexture` edges look too flat/noisy, refine `createPalmFrondTexture`/`createLeafClusterTexture` or introduce higher-detail curved leaflet geometry / normal maps. |
| **P1** | **Waterfall Visual Integration & Upward-Flow Fix Verification** | `PavilionWaterFeature.tsx`, `materials.ts` | **Confirmed root cause of upward flow:** `PlaneGeometry` has `v=1` at top and `v=0` at bottom, so `offset.y -= delta` scrolled streaks upward. Fixed to `(offset.y + delta * 0.9) % 1` + downward `Points` droplets, **unverified visually** in browser. | Inspect animated waterfall from `Front View`, `Right 3/4 View`, and `Top-Down Aerial` to confirm smooth downward flow and natural rockery blending. |
| **P1** | **Water Reflections & Ripple Realism** | `PavilionWaterFeature.tsx`, `materials.ts`, `PavilionLighting.tsx` | **Unconfirmed:** `waterSurface` uses `MeshPhysicalMaterial` with procedural `<Environment>` Lightformers and two expanding `RingGeometry` ripples; static `<Environment frames={1}>` may look flat at grazing angles. | Inspect pond reflections in browser; if flat, consider custom normal-map ripple animation on `waterSurface` or `MeshReflectorMaterial` (desktop-only) for crisp architectural reflections. |
| **P2** | **Unnecessary Pre-Mounted Bay/Center Point Lights** | `PavilionLighting.tsx` | **Confirmed:** Lines 74–108 emit point lights at `(0, 2.2, 0)` and `EXHIBITION_ZONES` where Parts 4 & 5 are not yet built, potentially over-brightening the empty courtyard. | Scope or gate those point lights until Parts 4 & 5 are built, or verify they do not wash out Part 1/Part 3 grass & stone. |
| **P2** | **Minor Part 1 Walkway End-Cap & Promenade Curb Flare** | `PavilionFloorAndWater.tsx` | **Confirmed (observed in `part1_aerial_plan.png`):** Straight promenade curbs/LEDs meet the flared promenade mouth slightly inside its curve, and outer ends of the curved walkway loop have no curved end-caps. | Keep Part 1 locked unless user requests this polish later (or address seamlessly when Part 5 exhibition walls sit along the outer walkway). |
| **P2** | **Entrance Branding & Official Logo Pending** | `PavilionEntrance.tsx`, `public/images/logo.webp` | **Confirmed:** Intentionally omitted per Part 2/3 rules until branding stage. | Re-introduce official Sambodhi logo (`public/images/logo.webp`) + 3D typography on the right sandstone wall in the designated branding step. |
| **P3** | **Parts 4, 5, 9, 10 Unbuilt (Legacy Prototypes Unmounted)** | `PavilionCenterpiece.tsx`, `PavilionArchitecture.tsx`, `PavilionEnvironment.tsx` | **Confirmed:** Intentionally unmounted during the 10-part sequential rebuild. | Rebuild `PavilionCenterpiece` (Part 4) and `PavilionArchitecture` (Part 5) cleanly against the reference library after Part 3 approval. |

---

## 7. Design Decisions & Restrictions (Must Preserve)

1. **Sequential Gatekeeping:** Do NOT proceed to Part 4 (or later parts) until the user visually inspects and approves Part 3B.
2. **Lock Approved Geometry:** Preserve Part 1 (`PavilionFloorAndWater.tsx`) and Part 2 (`PavilionEntrance.tsx`) structure/layout unless explicitly asked to refine.
3. **Real 3D Geometry Only:** Never replace the environment or architecture with flat background images.
4. **Official Branding Only:** When entrance signage is added, use `public/images/logo.webp` (twin palms + cottage), never a generic lotus symbol.
5. **CMS & Route Integrity:** Do not break `/bodhgaya/gallery`, `/dhanbad/gallery`, `/admin`, `/api/admin/content`, or `/api/admin/upload`. Keep gallery content CMS-driven via D1 JSON overrides.
6. **Performance & Mobile Budgets:**
   - Keep `shadows={false}` on `<Canvas>` and use baked `ContactShadows` (`frames={1}`).
   - Keep `dpr={isMobile ? [1, 1.5] : [1, 2]}` and `antialias={!isMobile}`.
   - Reuse geometries/materials in `useMemo`, use `InstancedMesh` for repeated foliage/grasses, and dispose all geometries/textures on unmount.
   - Preserve `ssr: false` dynamic import and `PavilionFallback` for non-WebGL browsers.

---

## 8. Build, Testing & Deployment

### Key Dependencies (`package.json`)
- `next`: `^15.3.2` (built with `15.5.29`)
- `react` / `react-dom`: `^19.1.0`
- `three`: `^0.187.0` (`@types/three`: `^0.187.0`)
- `@react-three/fiber`: `^9.8.2`
- `@react-three/drei`: `^10.7.9`
- `zod`: `^4.6.7`
- `@opennextjs/cloudflare`: `^1.20.20`, `wrangler`: `^4.172.1`

### NPM Scripts & Verification Commands
- `npm run typecheck` (`tsc --noEmit`)
- `npm run build` (`next build`)
- `npm run lint` (`next lint`)
- `npm test` (`vitest run`)
- `npm run cf:build` / `npm run cf:preview` / `npm run cf:deploy`

### Deployment Configuration (`wrangler.jsonc`)
- Worker name: `sambodhiretreat`, entry `.open-next/worker.js`, `compatibility_flags: ["nodejs_compat", "global_fetch_strictly_public"]`, D1 binding `DB` (`sambodhi-bookings`).
- **Cloudflare Constraints:** Workers bundle size and D1 JSON document limits apply; large user-uploaded images must continue going through the existing upload endpoint rather than embedding base64 into D1 CMS JSON.

### Latest Verified Results (Observed)
- **2026-12-17 (after final Part 3B Waterfall Flow Fix):**
  - `npm run typecheck`: **PASSED** (exit code `0`).
  - `npm run build`: **PASSED** (exit code `0`, `64/64` static pages generated, `/gallery-3d-preview` at `1.83 kB` / `105 kB` First Load JS).
- **Earlier in Session (Phases 1 & 2 CMS):**
  - `tests/unit/gallery-cms.test.ts`: **PASSED** (41/41 tests), not re-run after Phase 3A 3D-only changes.
- **Browser Visual Verification:**
  - Part 1 `Aerial Plan` screenshot verified (`part1_aerial_plan.png`, zero console/page errors).
  - Part 2 & Part 3B live browser screenshots **NOT YET CAPTURED** due to declined `localhost:3099` browser origin permission.

---

## 9. Git & Collaboration Information

- **Current Branch:** `main` (other branch: `update`)
- **Latest Commit:** `d034a95` (`deleted unwanted images`)
- **Working Tree State:** **Dirty (many uncommitted changes)** — DO NOT commit, stash, reset, or overwrite anything.
- **Active/Uncommitted 3D & Gallery CMS Files:**
  - **Untracked 3D directories:** `src/app/gallery-3d-preview/`, `src/components/gallery-3d/`
  - **Modified CMS/Admin/Gallery files:** `package.json`, `package-lock.json`, `src/types/content.ts`, `src/lib/cms-overrides.ts`, `src/lib/admin-data.ts`, `src/lib/admin-users.ts`, `src/app/api/admin/content/route.ts`, `src/app/api/admin/upload/route.ts`, `src/components/admin/AdminContentModals.tsx`, `src/components/admin/AdminDashboardClient.tsx`, `src/app/bodhgaya/gallery/page.tsx`, `src/app/dhanbad/gallery/page.tsx`, `tests/unit/gallery-cms.test.ts`
  - **Other uncommitted website work:** Home/layout/accommodations/menu images (outside 3D gallery scope — do not touch).
- **Shared-File Conflict Risks:**
  - `src/components/gallery-3d/constants.ts`, `materials.ts`, `PavilionEnvironment.tsx`, `PavilionVegetation.tsx`, `PavilionWaterFeature.tsx`, and `PavilionLighting.tsx` are the primary active files for Phase 3A. Coordinate before editing any of these concurrently.

---

## 10. Instructions for Codex

Welcome to the Sambodhi Retreat 3D Gallery codebase. As an independent engineering and code-review partner:
1. **Read this document (`CODEX_3D_GALLERY_HANDOFF.md`) completely** before touching any code.
2. **Inspect the actual files** in `src/components/gallery-3d/` and the reference images in `C:\Users\singh\Downloads\sambodhi-retreat-3d-gallery-reference-images-1\` before making assumptions.
3. **Verify documented behavior against current code** (especially `PavilionVegetation.tsx`, `PavilionWaterFeature.tsx`, and `materials.ts`).
4. **Prioritize live visual verification** of `/gallery-3d-preview` across all 5 camera presets (`Front View`, `Left 3/4 View`, `Right 3/4 View`, `Side Elevation`, `Top-Down Aerial`) and review foliage/palm/waterfall quality against the Part 3 reference.
5. **Coordinate with AGY** before editing overlapping files in `src/components/gallery-3d/`, `src/lib/cms-overrides.ts`, or `src/app/api/admin/content/route.ts`.
6. **Avoid unnecessary rewrites or new dependencies** — `three`, `@react-three/fiber`, `@react-three/drei`, `zod`, and `gsap` are already installed.
7. **Preserve all working functionality** (Part 1 ground, Part 2 entrance, existing 2D gallery routes, admin panel, and CMS APIs) and never proceed to Part 4+ without explicit user approval.
