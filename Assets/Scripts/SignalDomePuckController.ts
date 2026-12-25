// SignalDomePuckController.ts
// Draggable tabletop router / mesh-relay puck controller using InteractionKit 4.0
// Interactable + InteractableManipulation constrained smoothly to the apartment floor.

import { Interactable } from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable";
import { InteractableManipulation } from "InteractionKit.lspkg/Components/Interaction/InteractableManipulation/InteractableManipulation";
import Event from "InteractionKit.lspkg/Utils/Event";
import { clampPuckToFloor } from "./SignalDomeRfEngine";
import { FloorPoint2D, WallMaterialKind } from "./SignalDomeTypes";

@component
export class SignalDomePuckController extends BaseScriptComponent {
  @input
  @hint("Collider box width/depth in centimeters for easy hand or ray pinch-grab")
  hitSizeCm: number = 8.6;

  public readonly onMoved: Event<FloorPoint2D> = new Event<FloorPoint2D>();

  private interactable: Interactable | null = null;
  private manipulation: InteractableManipulation | null = null;
  private wallMaterial: WallMaterialKind = "Drywall";
  private lastX: number = 0;
  private lastZ: number = 0;
  private dragging: boolean = false;

  // Smooth slide animation state for Best Spot solver
  private tweenActive: boolean = false;
  private tweenElapsed: number = 0;
  private tweenDuration: number = 0.6;
  private tweenFrom: FloorPoint2D = { x: 0, z: 0 };
  private tweenTo: FloorPoint2D = { x: 0, z: 0 };

  onAwake(): void {
    this.setupColliderAndInteraction();
    this.createEvent("OnStartEvent").bind(() => this.onStart());
    this.createEvent("UpdateEvent").bind(() => this.onUpdate());
  }

  private setupColliderAndInteraction(): void {
    const size = this.hitSizeCm > 2 ? this.hitSizeCm : 8.6;
    let collider = this.sceneObject.getComponent("Physics.ColliderComponent") as ColliderComponent | null;
    if (!collider) {
      collider = this.sceneObject.createComponent("Physics.ColliderComponent") as ColliderComponent;
    }
    const box = Shape.createBoxShape();
    box.size = new vec3(size, 6.4, size);
    collider.shape = box;

    let inter = this.sceneObject.getComponent(Interactable.getTypeName()) as Interactable | null;
    if (!inter) {
      inter = this.sceneObject.createComponent(Interactable.getTypeName()) as Interactable;
    }
    // 3 = Direct | Indirect (compatible with InteractableManipulation, mouse, ray, and LEAF)
    inter.targetingMode = 3;
    inter.enableInstantDrag = true;
    this.interactable = inter;

    let manip = this.sceneObject.getComponent(
      InteractableManipulation.getTypeName()
    ) as InteractableManipulation | null;
    if (!manip) {
      manip = this.sceneObject.createComponent(
        InteractableManipulation.getTypeName()
      ) as InteractableManipulation;
    }
    manip.setCanTranslate(true);
    manip.setCanRotate(false);
    manip.setCanScale(false);
    manip.enableXTranslation = true;
    manip.enableYTranslation = false;
    manip.enableZTranslation = true;
    this.manipulation = manip;
  }

  private onStart(): void {
    const pos = this.sceneObject.getTransform().getLocalPosition();
    const clamped = clampPuckToFloor(pos.x, pos.z, this.wallMaterial);
    this.applyLocalFloor(clamped.x, clamped.z, false);

    if (this.interactable) {
      this.interactable.onDragStart.add(() => {
        this.dragging = true;
        this.tweenActive = false;
      });
      this.interactable.onDragEnd.add(() => {
        this.dragging = false;
        this.clampCurrentLocalPosition(true);
      });
    }
    if (this.manipulation) {
      this.manipulation.onTranslationStart.add(() => {
        this.dragging = true;
        this.tweenActive = false;
      });
      this.manipulation.onTranslationUpdate.add(() => {
        this.clampCurrentLocalPosition(true);
      });
      this.manipulation.onTranslationEnd.add(() => {
        this.dragging = false;
        this.clampCurrentLocalPosition(true);
      });
    }
  }

  private onUpdate(): void {
    if (this.tweenActive) {
      this.tweenElapsed += getDeltaTime();
      const t = Math.min(1.0, this.tweenElapsed / Math.max(0.05, this.tweenDuration));
      // Smooth cubic ease-out
      const ease = 1.0 - Math.pow(1.0 - t, 3);
      const nx = this.tweenFrom.x + (this.tweenTo.x - this.tweenFrom.x) * ease;
      const nz = this.tweenFrom.z + (this.tweenTo.z - this.tweenFrom.z) * ease;
      this.applyLocalFloor(nx, nz, true);
      if (t >= 1.0) {
        this.tweenActive = false;
      }
      return;
    }

    this.clampCurrentLocalPosition(true);
  }

  private clampCurrentLocalPosition(emitIfChanged: boolean): void {
    const raw = this.sceneObject.getTransform().getLocalPosition();
    const clamped = clampPuckToFloor(raw.x, raw.z, this.wallMaterial);
    if (
      Math.abs(raw.y) > 0.001 ||
      Math.abs(raw.x - clamped.x) > 0.001 ||
      Math.abs(raw.z - clamped.z) > 0.001
    ) {
      this.sceneObject.getTransform().setLocalPosition(new vec3(clamped.x, 0, clamped.z));
    }
    if (Math.abs(clamped.x - this.lastX) > 0.02 || Math.abs(clamped.z - this.lastZ) > 0.02) {
      this.lastX = clamped.x;
      this.lastZ = clamped.z;
      if (emitIfChanged) {
        this.onMoved.invoke({ x: clamped.x, z: clamped.z });
      }
    }
  }

  private applyLocalFloor(x: number, z: number, emit: boolean): void {
    const clamped = clampPuckToFloor(x, z, this.wallMaterial);
    this.sceneObject.getTransform().setLocalPosition(new vec3(clamped.x, 0, clamped.z));
    this.lastX = clamped.x;
    this.lastZ = clamped.z;
    if (emit) {
      this.onMoved.invoke({ x: clamped.x, z: clamped.z });
    }
  }

  public setWallConstraint(wall: WallMaterialKind): void {
    this.wallMaterial = wall;
    this.clampCurrentLocalPosition(true);
  }

  public setFloorPositionImmediate(x: number, z: number): void {
    this.tweenActive = false;
    this.applyLocalFloor(x, z, true);
  }

  public slideToFloorPosition(x: number, z: number, durationSec: number = 0.65): void {
    const cur = this.getFloorPosition();
    const target = clampPuckToFloor(x, z, this.wallMaterial);
    this.tweenFrom = cur;
    this.tweenTo = target;
    this.tweenDuration = durationSec;
    this.tweenElapsed = 0;
    this.tweenActive = true;
  }

  public getFloorPosition(): FloorPoint2D {
    const p = this.sceneObject.getTransform().getLocalPosition();
    return { x: p.x, z: p.z };
  }

  public isActivelyMoving(): boolean {
    return this.dragging || this.tweenActive;
  }
}
