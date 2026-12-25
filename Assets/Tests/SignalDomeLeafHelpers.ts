// SignalDomeLeafHelpers.ts
// Shared non-component lookup and state helpers for SignalDome LEAF scenarios.

import { Interactable } from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable";
import { findInteractableByName } from "Leaf.lspkg/Interactors/InteractableUtils";
import { DefaultLeafInteractor } from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor";
import {
  DEFAULT_EVENT_TIMEOUT_MS,
  findSceneObjectByName,
  sleep,
  waitUntil,
} from "Leaf.lspkg/Utils/common/Utils";
import { SignalDomeCoachUI } from "../Scripts/SignalDomeCoachUI";
import { SignalDomeControlUI } from "../Scripts/SignalDomeControlUI";
import { SignalDomeMain } from "../Scripts/SignalDomeMain";
import { SignalDomePuckController } from "../Scripts/SignalDomePuckController";

export interface SignalDomeTestHandles {
  main: SignalDomeMain;
  controlUI: SignalDomeControlUI;
  coachUI: SignalDomeCoachUI;
  routerPuck: SignalDomePuckController;
  boardAnchorObj: SceneObject;
  controlStripObj: SceneObject;
  routerSlotObj: SceneObject;
  relaySlotObj: SceneObject;
  wallBtn: Interactable;
  bandBtn: Interactable;
  relayBtn: Interactable;
  bestSpotBtn: Interactable;
  routerInteractable: Interactable;
}

export async function resolveSignalDomeHandles(): Promise<SignalDomeTestHandles> {
  await waitUntil(
    () => {
      const root = findSceneObjectByName("SignalDome");
      if (!root) return false;
      const main = root.getComponent(SignalDomeMain.getTypeName()) as SignalDomeMain | null;
      if (!main || main.getSnapshot() === null) return false;
      return (
        findInteractableByName("WallMaterialButton", undefined, true) !== undefined &&
        findInteractableByName("BandToggleButton", undefined, true) !== undefined &&
        findInteractableByName("MeshRelayButton", undefined, true) !== undefined &&
        findInteractableByName("BestSpotButton", undefined, true) !== undefined &&
        findInteractableByName("PrimaryRouterSlot", undefined, true) !== undefined
      );
    },
    8000,
    () => "SignalDome scene and UIKit buttons ready"
  );

  const rootObj = findSceneObjectByName("SignalDome")!;
  const boardAnchorObj = findSceneObjectByName("BoardAnchor")!;
  const controlStripObj = findSceneObjectByName("ControlStripUI")!;
  const coachObj = findSceneObjectByName("CoachCalloutUI")!;
  const routerSlotObj = findSceneObjectByName("PrimaryRouterSlot")!;
  const relaySlotObj = findSceneObjectByName("MeshRelaySlot")!;

  const main = rootObj.getComponent(SignalDomeMain.getTypeName()) as SignalDomeMain;
  const controlUI = controlStripObj.getComponent(
    SignalDomeControlUI.getTypeName()
  ) as SignalDomeControlUI;
  const coachUI = coachObj.getComponent(SignalDomeCoachUI.getTypeName()) as SignalDomeCoachUI;
  const routerPuck = routerSlotObj.getComponent(
    SignalDomePuckController.getTypeName()
  ) as SignalDomePuckController;

  return {
    main,
    controlUI,
    coachUI,
    routerPuck,
    boardAnchorObj,
    controlStripObj,
    routerSlotObj,
    relaySlotObj,
    wallBtn: findInteractableByName("WallMaterialButton", undefined, true)!,
    bandBtn: findInteractableByName("BandToggleButton", undefined, true)!,
    relayBtn: findInteractableByName("MeshRelayButton", undefined, true)!,
    bestSpotBtn: findInteractableByName("BestSpotButton", undefined, true)!,
    routerInteractable: findInteractableByName("PrimaryRouterSlot", undefined, true)!,
  };
}

export function makeScriptedInteractor(): DefaultLeafInteractor {
  const interactor = new DefaultLeafInteractor("SignalDomeScriptedInteractor");
  interactor.eventTimeoutMs = DEFAULT_EVENT_TIMEOUT_MS;
  return interactor;
}

export async function ensureState(
  h: SignalDomeTestHandles,
  interactor: DefaultLeafInteractor,
  targetWall: "Drywall" | "Brick" | "Concrete",
  targetBand: "5GHz" | "2.4GHz",
  targetRelay: boolean
): Promise<void> {
  let guard = 0;
  while (h.main.getWallMaterial() !== targetWall && guard++ < 4) {
    await interactor.trigger(h.wallBtn);
    await sleep(120);
  }
  if (h.main.getBand() !== targetBand) {
    await interactor.trigger(h.bandBtn);
    await sleep(120);
  }
  if (h.main.isRelayActive() !== targetRelay) {
    await interactor.trigger(h.relayBtn);
    await sleep(120);
  }
}
