// SignalDomeRoomBadgeUI.ts
// Floating compact room dBm pill above each room station built with UIKit 4.0:
// CanvasController + RoundedRectangle + Z-separated FlexLayout + ElementContent.
// Stays compact and calm on strong rooms; highlights bright coral on dead zones.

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
import { SignalTier } from "./SignalDomeTypes";

@component
export class SignalDomeRoomBadgeUI extends BaseScriptComponent {
  @input
  @hint("Short room tag displayed on the floating badge")
  roomShortName: string = "ROOM";

  private canvasController: CanvasController | null = null;
  private plate: RoundedRectangle | null = null;
  private labelContent: ElementContent | null = null;

  private cachedText: string = "ROOM · -50 dBm";
  private cachedTier: SignalTier = "strong";

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.onStart());
  }

  private onStart(): void {
    ThemeService.getInstance().setTheme(System3);

    const w = 13.4;
    const h = 3.4;

    this.canvasController = new CanvasController(this.sceneObject);
    this.canvasController.ensure(new vec2(w + 1.0, h + 1.0));

    const plateHost = createChildSceneObjectWithParentLayer("BadgePlateHost", this.sceneObject);
    const plate = plateHost.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
    plate.size = new vec2(w, h);
    plate.cornerRadius = 1.05;
    plate.backgroundColor = new vec4(0.08, 0.22, 0.24, 0.86);
    plate.border = true;
    plate.borderSize = 0.16;
    plate.borderColor = new vec4(0.24, 0.98, 0.66, 0.95);
    plate.initialize();
    this.plate = plate;

    // Single +Z depth offset above badge plate
    const textLayer = createChildSceneObjectWithParentLayer("BadgeTextLayer", plateHost);
    textLayer.getTransform().setLocalPosition(new vec3(0, 0, 0.22));

    const row = textLayer.createComponent(FlexLayout.getTypeName()) as FlexLayout;
    row.direction = FlexDirection.Row;
    row.width = w - 0.8;
    row.height = h - 0.4;
    row.justifyContent = FlexJustify.Center;
    row.alignItems = FlexAlign.Center;

    const labelObj = createChildSceneObjectWithParentLayer("BadgeLabel", textLayer);
    const item = labelObj.createComponent(FlexItem.getTypeName()) as FlexItem;
    item.overrideWidth = w - 1.0;
    item.overrideHeight = h - 0.5;
    item.flexShrink = 0;

    const content = addContentToElement(labelObj, {
      text: this.roomShortName + " · -50 dBm",
      textSize: 32,
      textAlignment: TextAlignment.Center,
      sizeOverride: new vec2(w - 1.0, h - 0.5),
    });
    content.useTextColorOverride = true;
    content.textColorOverride = new vec4(0.92, 1.0, 0.96, 1.0);
    this.labelContent = content;

    row.refreshChildren();
    row.forceLayout();
    this.applyCached();
  }

  public setRoomReading(shortLabel: string, dbm: number, tier: SignalTier, viaRelay: boolean): void {
    const rounded = Math.round(dbm);
    const suffix = tier === "dead" ? " !" : viaRelay ? " MESH" : "";
    this.cachedText = shortLabel + " " + rounded + " dBm" + suffix;
    this.cachedTier = tier;
    this.applyCached();
  }

  private applyCached(): void {
    if (this.labelContent) {
      this.labelContent.text = this.cachedText;
      if (this.cachedTier === "strong") {
        this.labelContent.textColorOverride = new vec4(0.78, 1.0, 0.9, 1.0);
      } else if (this.cachedTier === "fair") {
        this.labelContent.textColorOverride = new vec4(1.0, 0.9, 0.55, 1.0);
      } else {
        this.labelContent.textColorOverride = new vec4(1.0, 0.65, 0.76, 1.0);
      }
    }
    if (this.plate) {
      if (this.cachedTier === "strong") {
        this.plate.borderColor = new vec4(0.22, 0.98, 0.64, 0.95);
        this.plate.backgroundColor = new vec4(0.08, 0.23, 0.22, 0.86);
      } else if (this.cachedTier === "fair") {
        this.plate.borderColor = new vec4(1.0, 0.78, 0.24, 0.95);
        this.plate.backgroundColor = new vec4(0.24, 0.19, 0.09, 0.88);
      } else {
        this.plate.borderColor = new vec4(1.0, 0.34, 0.5, 1.0);
        this.plate.backgroundColor = new vec4(0.28, 0.1, 0.18, 0.92);
      }
    }
  }

  public getDisplayedBadgeText(): string {
    return this.cachedText;
  }
}
