---
status: approved
---

# Design brief: SignalDome

## The one spatial moment
I am standing in front of a glowing 3D miniature floorplan of my three-room apartment floating at comfortable table height, sliding a 3D Wi-Fi router across the rooms with one hand while bright 3D signal pulses visibly scatter against a concrete bedroom wall on `5 GHz`, pop open a brief coaching tip pointing to the open hallway doorway, and snap to full three-room emerald coverage the moment I bridge a mesh relay around the corner.

## Why it belongs on glasses
- Uses: draws in the world, leaves your body free
- Why it's better than the phone or laptop version: Wi-Fi wall shadows, doorway line-of-sight corridors, and `2.4 GHz` vs `5 GHz` wave penetration are 3D spatial relationships that flat 2D heatmaps hide. On glasses, the 3D apartment sits right in front of me at table height so I can walk around all four sides to sight straight through doorways and wall shadows from any angle, while reaching directly into the room with a low, relaxed hand to drag the router and relay pucks without holding a phone.

## Product or overlay
- Type: product: the virtual thing is the experience
- What the real version would sense: a live room mesh scan of real apartment walls and live RSSI / band readings from a physical home router
- Stand-in for the preview: a self-contained 3D tabletop apartment model (`Work Desk`, `Living TV`, and `Bedroom` separated by interior walls and an open hallway doorway) driven by real-time Friis free-space path-loss and wall-absorption math, paired with pinch controls to switch `Wall Material` (`Drywall`, `Brick`, `Concrete`) and frequency band (`5 GHz` vs `2.4 GHz`)

## Where things live
- Where the user is looking during the main task: slightly down at comfortable table height (`-12°` to `-18°` pitch `(default)`), straight ahead at the 3D apartment board so arms stay low and the entire apartment fits inside SPECS' narrow `37° × 32°` field of view (`53 cm × 77 cm` binocular area at `110 cm`) at once with comfortable margins.
- **3D Apartment Tabletop Board (`BoardAnchor`)**: anchored in world space `115 cm` in front of the user at start and `21 cm` below eye level `(default)`, `48 cm` wide by `34 cm` deep (`1:20` architectural scale of a `9.6 m × 6.8 m` apartment), with `8.4 cm` tall luminous translucent walls and an open central hallway doorway gap so sightlines stay clear from every angle.
- **Draggable Primary Router Puck (`PrimaryRouterSlot`)**: starts in the `Work Desk` zone (`-15 cm` left of board center on the board floor), `7 cm` diameter sculpted chassis with animated 3D concentric wavelength rings (`2.4 cm` ring spacing on `5 GHz`, `4.4 cm` ring spacing on `2.4 GHz`) and a small coral directional pointer arrow that aims toward any starved room.
- **Three Room Receiver Beacons & Badges (`Work Desk`, `Living TV`, `Bedroom`)**: anchored inside their three rooms (`Work Desk` back-left, `Living TV` front-left, `Bedroom` right wing), each with a glowing 3D orb and staggered UIKit floating `dBm` pill linked to the active signal source by live 3D Fresnel ray tubes with traveling photon beads colored bright emerald (strong `>= -65 dBm`), warm amber (fair `-66` to `-75 dBm`), or bright coral-pink (dead zone `< -75 dBm`).
- **Draggable Hallway Mesh Relay Puck (`MeshRelaySlot`)**: hidden at start; when deployed, spawns at the central hallway doorway (`+10.0 cm, +9.8 cm` on the board floor, glowing lime-aqua) where a golden sweet-spot floor ring highlights the open doorway corridor, routing a clean second-hop line-of-sight beam into shadowed rooms.
- **Spatial RF Coach Callout (`CoachCalloutUI`)**: floats above the board (`112 cm` away, `4.5 cm` above eye level, `38 cm × 8.4 cm` UIKit card) ONLY when a room drops into a dead zone or just got solved, explaining the physics rule in one short line (e.g., `"Concrete absorbs -20 dB on 5 GHz — tap Add Relay for hallway LOS or switch to 2.4 GHz"`).
- **Low-Arm Control Strip (`ControlStripUI`)**: tilted `-16°` toward the user below the front edge of the board (`88 cm` away, `33.5 cm` below eye level `(default)`, `44 cm × 10.6 cm` UIKit `Frame`) with four large, forgiving pinch buttons (`Drywall / Brick / Concrete`, `5 GHz / 2.4 GHz`, `Add Relay / Relay ON`, `Best Spot`) and a bright live coverage header (`3/3 Strong · Avg -51 dBm · Drywall · 5 GHz`).

## Hands and input
- **Grab and drag**: pinch-grab the Primary Router puck (or the Mesh Relay puck when active) via InteractionKit `InteractableManipulation` and slide it across the apartment board floor to update 3D ray paths, wall-scatter bursts, and `dBm` readings every frame.
- **Button — `Wall Material` (`WallMaterialButton`)**: big `10.2 × 4.7 cm` UIKit pinch button cycling the structural divider walls through `Drywall (-3 dB)`, `Brick (-11 dB)`, and `Concrete (-20 dB on 5 GHz)`.
- **Button — `Band` (`BandToggleButton`)**: big `9.8 × 4.7 cm` UIKit pinch toggle switching between `5 GHz` (tighter `2.4 cm` wave rings, steeper wall loss) and `2.4 GHz` (wider `4.4 cm` wave rings, `+9 dB` better concrete penetration so users see firsthand why `2.4 GHz` reaches farther through dense walls).
- **Button — `Add Relay` / `Relay ON` (`MeshRelayButton`)**: big `10.4 × 4.7 cm` UIKit pinch toggle placing or removing the draggable Hallway Mesh Relay puck.
- **Button — `Best Spot` (`BestSpotButton`)**: big `9.4 × 4.7 cm` UIKit Prism button that smoothly slides active node(s) to the mathematically optimal `max-min dBm` coordinates on the board so the weakest room gets maximum signal.
- Targets are big (`> 5.5°` angular width, well above the `2°` Snap OS minimum) and highlight when aimed at.
- Voice (if any) and the button that does the same job: none — all interactions use single-hand InteractionKit + UIKit pinch buttons and grab-drag so every feature works with the mouse in Interactive Preview and in LEAF tests.

## When things show
- **Healthy Room Beacons (`>= -65 dBm`)**: display only a compact emerald orb and clean staggered room `dBm` pill while the Spatial RF Coach Callout stays completely hidden so sightlines stay calm.
- **Dead-Zone Alert & Spatial RF Coach Callout (`< -75 dBm`)**: appears above the board only when a room falls into a dead zone, paired with a glowing golden Hallway Sweet-Spot doorway ring, 3D wall-scatter bursts, and a directional coral arrow on the router; once `3/3 Strong` is restored, shows a brief emerald `"SOLVED · 3/3 Rooms Strong"` confirmation and auto-recedes after `2.0 seconds` `(default)`.
- **3D Signal Wave Rings**: pulse brightly during router movement, band switches, or wall changes, then settle to a gentle ambient breath when idle.
- If something needs attention out of view: a spatial low-latency warning chime plays from the starved room's 3D world position and a glowing coral arrow on the router points toward that room.

## Done criteria
Each one can be checked in Lens Studio's preview.
1. At start, the 3D three-room apartment board (`Work Desk`, `Living TV`, `Bedroom`), the glowing cyan Primary Router puck, the 3D signal beams, and the four-button front control strip all appear inside the starting preview frame (`~88–115 cm` away, below eye level) using bright additive colors and readable light text with no dark/black backgrounds. — **logic proven** *(verified in SPECS 27 Interactive Preview + LEAF `dc1_initial_frame_and_ik_reach` including Inverse-Kinematics `IKBodyInteractor` reachability pass)*
2. Pinching `Wall Material` cycles the divider wall through `Drywall`, `Brick`, and `Concrete`; on `Concrete` (`5 GHz`), the Bedroom drops into a dead zone (`< -75 dBm`), turning its beam coral-pink and opening the Spatial RF Coach Callout and Dead-Zone Alert while healthy rooms stay compact. — **logic proven** *(verified in Preview + LEAF `dc2_wall_material_concrete_deadzone`)*
3. Pinching `Band: 5 GHz` toggles to `2.4 GHz`, visibly widening the router's 3D wave rings and improving through-wall `dBm` penetration in the Bedroom, and pinching again returns to `5 GHz`. — **logic proven** *(verified in Preview + LEAF `dc3_band_toggle_24ghz_penetration`)*
4. Pinch-grabbing and dragging the Primary Router puck across the apartment board moves it smoothly along the floorplan and updates every room's 3D ray beam and `dBm` readout live in real time. — **logic proven** *(verified in Preview + LEAF `dc4_grab_drag_router_live_beams`)*
5. With the wall on `Concrete` (`5 GHz`), pinching `Add Relay` spawns the hallway Mesh Relay puck, bends a bright two-hop green relay path around the wall into the Bedroom to reach `3/3 Rooms Strong`, and pinching `Best Spot` slides the active node(s) to the optimal coordinates maintaining `3/3 Rooms Strong`. — **logic proven** *(verified in Preview + LEAF `dc5_hallway_mesh_relay_and_best_spot`)*

## Out of scope
- Live camera room-scanning of real walls or reading hardware Wi-Fi packets from a physical router.
- Cross-session persistence or multi-user Connected Lenses.
- Custom two-hand gestures or voice-only commands.

## Risks and open questions
- Extended arm comfort during repeated tabletop dragging over multi-minute sessions — **feel unproven** *(requires physical SPECS glasses)*.
- Additive cyan/emerald/coral luminance contrast against bright outdoor real-world sunlight — **feel unproven** *(requires physical SPECS waveguides)*.
- Real-world finger pinch tracking jitter when sliding pucks near doorway edges — **feel unproven** *(requires physical SPECS hand tracking)*.

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use InteractionKit (`4.0`) and UIKit (`4.0`) for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test (`0` criteria have no test — all `5/5` Done Criteria are covered by passing LEAF scenarios).
- Don't record, identify, or follow people.
