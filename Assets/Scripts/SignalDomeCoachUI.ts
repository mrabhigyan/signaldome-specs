// SignalDomeCoachUI.ts
// Conditional Spatial RF Coach Callout built with UIKit 4.0 primitives.
// Appears ONLY when a room drops into a dead zone (< -75 dBm) or briefly confirms
// "SOLVED!" before auto-receding out of the user's sightlines.

import { ElementContent, TextAlignment } from "UIKit.lspkg/Scripts/Components/Content/ElementContent";
import { addContentToElement } from "UIKit.lspkg/Scripts/Components/Content/ElementContentFactory";
import { FlexItem } from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexItem";
import { FlexLayout } from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout";
import {
  FlexAlign,
  FlexDirection,
  FlexJustify,
} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexTypes";
import { System3 } from "UIKit.lspkg/Scripts/Themes/System-3.0/System3";
import { ThemeService } from "UIKit.lspkg/Scripts/Themes/ThemeService";
import { CanvasController } from "UIKit.lspkg/Scripts/Utility/CanvasController";
import { createChildSceneObjectWithParentLayer } from "UIKit.lspkg/Scripts/Utility/SceneUtilities";
import { RoundedRectangle } from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle";

@component
export class SignalDomeCoachUI extends BaseScriptComponent {
  @input
  @hint("Callout card width in centimeters")
  calloutWidthCm: number = 38.0;

  @input
  @hint("Callout card height in centimeters")
  calloutHeightCm: number = 8.4;

  private canvasController: CanvasController | null = null;
  private toggleHost: SceneObject | null = null;
  private plate: RoundedRectangle | null = null;
  private titleContent: ElementContent | null = null;
  private bodyContent: ElementContent | null = null;
  private hideTimer: DelayedCallbackEvent | null = null;

  private cachedVisible: boolean = false;
  private cachedSolved: boolean = false;
  private cachedTitle: string = "";
  private cachedBody: string = "";

  onAwake(): void {
    this.hideTimer = this.createEvent("DelayedCallbackEvent") as DelayedCallbackEvent;
    this.hideTimer.bind(() => {
      this.cachedVisible = false;
      this.applyCached();
    });
    this.createEvent("OnStartEvent").bind(() => this.onStart());
  }

  private onStart(): void {
    ThemeService.getInstance().setTheme(System3);

    const w = this.calloutWidthCm > 12 ? this.calloutWidthCm : 38.0;
    const h = this.calloutHeightCm > 4 ? this.calloutHeightCm : 8.4;

    this.canvasController = new CanvasController(this.sceneObject);
    this.canvasController.ensure(new vec2(w + 2.0, h + 2.0));

    // Single toggle host holds BOTH backing plate and text content (never disable own SceneObject)
    const host = createChildSceneObjectWithParentLayer("CoachToggleHost", this.sceneObject);
    this.toggleHost = host;

    const plate = host.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
    plate.size = new vec2(w, h);
    plate.cornerRadius = 1.6;
    plate.backgroundColor = new vec4(0.11, 0.17, 0.3, 0.9);
    plate.border = true;
    plate.borderSize = 0.22;
    plate.borderColor = new vec4(1.0, 0.4, 0.54, 0.96);
    plate.initialize();
    this.plate = plate;

    // +Z depth offset above backing plate to prevent coplanar z-fighting
    const layer = createChildSceneObjectWithParentLayer("CoachContentLayer", host);
    layer.getTransform().setLocalPosition(new vec3(0, 0, 0.26));

    const col = layer.createComponent(FlexLayout.getTypeName()) as FlexLayout;
    col.direction = FlexDirection.Column;
    col.width = w - 2.2;
    col.height = h - 1.2;
    col.justifyContent = FlexJustify.Center;
    col.alignItems = FlexAlign.Center;
    col.rowGap = 0.35;

    const titleObj = createChildSceneObjectWithParentLayer("CoachTitleLabel", layer);
    const titleItem = titleObj.createComponent(FlexItem.getTypeName()) as FlexItem;
    titleItem.overrideWidth = w - 2.6;
    titleItem.overrideHeight = 2.8;
    titleItem.flexShrink = 0;

    const titleContent = addContentToElement(titleObj, {
      text: "DEAD ZONE DETECTED",
      textSize: 35,
      textAlignment: TextAlignment.Center,
      sizeOverride: new vec2(w - 2.6, 2.9),
    });
    titleContent.useTextColorOverride = true;
    titleContent.textColorOverride = new vec4(1.0, 0.55, 0.68, 1.0);
    this.titleContent = titleContent;

    const bodyObj = createChildSceneObjectWithParentLayer("CoachTipLabel", layer);
    const bodyItem = bodyObj.createComponent(FlexItem.getTypeName()) as FlexItem;
    bodyItem.overrideWidth = w - 2.6;
    bodyItem.overrideHeight = 3.6;
    bodyItem.flexShrink = 0;

    const bodyContent = addContentToElement(bodyObj, {
      text: "Concrete blocks 5 GHz (-20 dB) — add Hallway Relay or test 2.4 GHz",
      textSize: 29,
      textAlignment: TextAlignment.Center,
      sizeOverride: new vec2(w - 2.6, 3.7),
    });
    bodyContent.wrapText = true;
    bodyContent.useTextColorOverride = true;
    bodyContent.textColorOverride = new vec4(0.94, 0.97, 1.0, 1.0);
    this.bodyContent = bodyContent;

    col.refreshChildren();
    col.forceLayout();
    this.applyCached();
  }

  public showDeadZoneTip(headline: string, physicsTip: string): void {
    if (this.hideTimer) {
      this.hideTimer.enabled = false;
    }
    this.cachedVisible = true;
    this.cachedSolved = false;
    this.cachedTitle = headline;
    this.cachedBody = physicsTip;
    this.applyCached();
  }

  public showSolvedAndAutoHide(headline: string, detail: string, autoHideSec: number = 2.0): void {
    this.cachedVisible = true;
    this.cachedSolved = true;
    this.cachedTitle = headline;
    this.cachedBody = detail;
    this.applyCached();

    if (this.hideTimer) {
      this.hideTimer.enabled = true;
      this.hideTimer.reset(Math.max(0.5, autoHideSec));
    }
  }

  public hideImmediate(): void {
    if (this.hideTimer) {
      this.hideTimer.enabled = false;
    }
    this.cachedVisible = false;
    this.applyCached();
  }

  private applyCached(): void {
    if (this.toggleHost) {
      this.toggleHost.enabled = this.cachedVisible;
    }
    if (this.plate) {
      this.plate.borderColor = this.cachedSolved
        ? new vec4(0.28, 1.0, 0.68, 0.96)
        : new vec4(1.0, 0.42, 0.56, 0.96);
      this.plate.backgroundColor = this.cachedSolved
        ? new vec4(0.08, 0.24, 0.22, 0.9)
        : new vec4(0.18, 0.12, 0.24, 0.92);
    }
    if (this.titleContent) {
      this.titleContent.text = this.cachedTitle;
      this.titleContent.textColorOverride = this.cachedSolved
        ? new vec4(0.45, 1.0, 0.78, 1.0)
        : new vec4(1.0, 0.58, 0.7, 1.0);
    }
    if (this.bodyContent) {
      this.bodyContent.text = this.cachedBody;
    }
  }

  public isCalloutVisible(): boolean {
    return this.cachedVisible;
  }
}
