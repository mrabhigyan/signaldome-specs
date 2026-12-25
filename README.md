# SignalDome — 3D Spatial Wi-Fi Physics Coach for Snap SPECS

[![Platform: Snap SPECS](https://img.shields.io/badge/Platform-Snap_SPECS_(Lens_Studio_5.26+)-00E5FF.svg)](https://learn-specs.devpost.com/)
[![Framework: InteractionKit 4.0 + UIKit 4.0](https://img.shields.io/badge/SPECS_SDK-InteractionKit_4.0_%2B_UIKit_4.0-00E676.svg)](#architecture)
[![Automated LEAF Tests: 5/5 Passing](https://img.shields.io/badge/LEAF_Automated_Tests-5%2F5_Passing-00C853.svg)](#automated-leaf-verification-55-done-criteria)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)

> **Engineered by Abhigyan Singh (`@mrabhigyan`) at [Indratos®](https://indratos.com)** for **Learn AR with SPECS (Round 3)** — planned with `plan-lens` ([`devpost/design-brief.md`](devpost/design-brief.md)), built via **Snap CLAD + Lens Studio MCP**, and verified end-to-end with **5/5 passing LEAF automated scenarios** (including Inverse-Kinematics reachability).

---

## Why SignalDome Belongs on Smart Glasses (Not a Phone Screen)

Wi-Fi dead zones, structural wall shadows, open doorway line-of-sight corridors, and `5 GHz` vs `2.4 GHz` wave penetration are **3D spatial phenomena** that flat 2D smartphone heatmaps flatten away.

On **Snap SPECS**, **SignalDome** anchors a luminous `48 cm × 34 cm` (`1:20` scale) 3D holographic miniature of your three-room apartment (`Work Desk`, `Living TV`, and `Bedroom`) floating at comfortable tabletop height (`115 cm` forward, `21 cm` below eye level — fitting cleanly inside SPECS' narrow `37° × 32°` binocular field of view with low, relaxed arms):

- **Walk Around in 6DOF**: Step around all four sides of the floating apartment to sight straight through open hallway doorways and structural wall shadows from any angle while your hands stay free.
- **Direct Single-Hand Tabletop Dragging (`InteractionKit 4.0`)**: Pinch-grab the glowing cyan **Primary Router** puck (or the **Hallway Mesh Relay** puck) and slide it smoothly across the apartment floor while 3D Fresnel ray beams, traveling photon beads, and room `dBm` badges recompute at 60 FPS.
- **Teach the Underlying RF Physics**:
  - Cycle **`Wall Material`** across `Drywall (-3 dB)`, `Brick (-11 dB)`, and `Concrete (-20 dB on 5 GHz)` — watch `5 GHz` scatter against reinforced concrete with a 3D impact burst, dropping the Bedroom into a `< -75 dBm` coral-pink dead zone.
  - Toggle **`Band: 5 GHz ↔ 2.4 GHz`** — watch the router's 3D concentric wavelength rings physically widen (`2.4 cm → 4.4 cm`) and see `2.4 GHz` penetrate concrete `+9 dB` better.
  - Tap **`Add Relay`** — deploy a dual-band Mesh Relay in the golden **Hallway Doorway Sweet Spot** to bend a clean two-hop `5 GHz` emerald line-of-sight beam around the concrete wall (`3/3 Rooms Strong`), or tap **`Best Spot`** to smoothly slide active nodes to the continuous `max-min dBm` mathematical optimum.
- **Additive-First & Calm Sightlines**: Built strictly with bright luminous colors and light typography (zero dark/black opaque backgrounds, since `#000000` renders transparent on SPECS waveguides). Healthy rooms stay compact; the **Spatial RF Coach Callout** appears only during a dead zone and auto-recedes `2.0 seconds` after `3/3 Strong` is solved.

---

## Architecture

| Layer | Authored Scene Roots & Scripts | Responsibility |
| --- | --- | --- |
| **Design Brief** | [`devpost/design-brief.md`](devpost/design-brief.md) | `plan-lens` spatial design brief with 5 testable Done Criteria and `logic proven` / `feel unproven` audit labels |
| **Scene Orchestrator** | `SignalDome` → [`Assets/Scripts/SignalDomeMain.ts`](Assets/Scripts/SignalDomeMain.ts) | Connects authored scene slots and UIKit events inside `OnStartEvent`, drives 60-FPS RF evaluation |
| **RF Physics & Optimizer** | [`Assets/Scripts/SignalDomeRfEngine.ts`](Assets/Scripts/SignalDomeRfEngine.ts), [`SignalDomeTypes.ts`](Assets/Scripts/SignalDomeTypes.ts) | Segment-wall intersection, Friis log-distance path loss, dual-band wall absorption, 2-hop mesh backhaul, and `max-min dBm` `solveBestSpot` solver |
| **3D Hologram (`MeshBuilder`)** | `BoardAnchor` → [`Assets/Scripts/SignalDomeBoardRenderer.ts`](Assets/Scripts/SignalDomeBoardRenderer.ts), [`SignalDomeMeshPrimitives.ts`](Assets/Scripts/SignalDomeMeshPrimitives.ts) | Zero-GC `Float32Array`/`Uint16Array` CCW procedural 3D apartment, dynamic `Drywall/Brick/Concrete` walls, lathe router/relay pucks, wave rings, and 3D Fresnel tubes |
| **Tabletop Dragging (`IK 4.0`)** | `PrimaryRouterSlot`, `MeshRelaySlot` → [`Assets/Scripts/SignalDomePuckController.ts`](Assets/Scripts/SignalDomePuckController.ts) | `InteractionKit 4.0` `Interactable` + `InteractableManipulation` floor-clamped `(X, Z)` translation + smooth cubic ease-out `Best Spot` tweening |
| **Spatial UI (`UIKit 4.0`)** | `ControlStripUI`, `CoachCalloutUI`, `*BadgeUI` → [`SignalDomeControlUI.ts`](Assets/Scripts/SignalDomeControlUI.ts), [`SignalDomeCoachUI.ts`](Assets/Scripts/SignalDomeCoachUI.ts), [`SignalDomeRoomBadgeUI.ts`](Assets/Scripts/SignalDomeRoomBadgeUI.ts) | `UIKit 4.0` (`System3`) `Frame`, `RoundedRectangle`, `CanvasController`, `+Z` coplanar depth separation, `FlexLayout`, and Material Symbols iconography |
| **Spatial Audio** | `AudioController` → [`Assets/Scripts/SignalDomeAudioController.ts`](Assets/Scripts/SignalDomeAudioController.ts) | Low-latency 44.1 kHz algorithmic WAV cues (`Assets/GeneratedSFX/*.wav`) including 3D world-positioned dead-zone chime |

---

## Automated LEAF Verification (`5/5` Done Criteria)

All 5 Done Criteria in [`devpost/design-brief.md`](devpost/design-brief.md) are covered by automated **LEAF (`Leaf 4.0.1`)** integration scenarios registered on root `LeafIndex` ([`Assets/Tests/LeafIndex.ts`](Assets/Tests/LeafIndex.ts)):

| LEAF Scenario ID | Done Criterion Verified | Interactor Family | Status |
| --- | --- | --- | --- |
| `dc1_initial_frame_and_ik_reach` | Criterion 1: Starting FOV framing (`BoardAnchor` & `ControlStripUI`), `3/3 Strong` clean view, plus physical UI reachability | `IKBodyInteractor` (Inverse Kinematics) + `DefaultLeafInteractor` | **PASSED (`succeeded`)** |
| `dc2_wall_material_concrete_deadzone` | Criterion 2: `Drywall → Brick → Concrete` cycle drops Bedroom `< -75 dBm`, opens Spatial RF Coach Callout & router arrow | `DefaultLeafInteractor` | **PASSED (`succeeded`)** |
| `dc3_band_toggle_24ghz_penetration` | Criterion 3: `5 GHz ↔ 2.4 GHz` widens 3D wave rings (`2.4 → 4.4 cm`) and improves Concrete Bedroom penetration by `> +7 dB` | `DefaultLeafInteractor` | **PASSED (`succeeded`)** |
| `dc4_grab_drag_router_live_beams` | Criterion 4: Pinch-grabbing & dragging `PrimaryRouterSlot` moves smoothly along `y = 0` floor and updates live room `dBm` | `DefaultLeafInteractor.drag` | **PASSED (`succeeded`)** |
| `dc5_hallway_mesh_relay_and_best_spot` | Criterion 5: `Add Relay` bends 2-hop emerald beam around Concrete to restore `3/3 Strong`; `Best Spot` slides to optimal `max-min dBm` | `DefaultLeafInteractor` | **PASSED (`succeeded`)** |

---

## Opening & Running in Lens Studio (`5.25+`)

1. Open [`SignalDome-SPECS.esproj`](SignalDome-SPECS.esproj) in **Snap Lens Studio `5.25+`** (built and verified on `v5.26.0`).
2. In the **Preview** panel, select **SPECS 27** (`Interactive Preview`) — click with the mouse to pinch buttons, click-and-drag the glowing cyan router puck across the rooms, and use `WASD` + right-drag to walk around the 3D apartment hologram in 6DOF.
3. Open **Window → LEAF** to run all 5 automated LEAF scenarios directly in Preview.

---

## License

Licensed under the [Apache License, Version 2.0](LICENSE). See [NOTICE](NOTICE) for attribution and trademark terms (**Indratos®**).
