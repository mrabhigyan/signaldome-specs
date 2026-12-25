// SignalDomeControlUI.ts
// Low-Arm Spatial Control Strip built exclusively with UIKit 4.0 (System3) primitives:
// Frame + CanvasController + Z-separated FlexLayout + live coverage header + 4 large
// pinch buttons (WallMaterialButton, BandToggleButton, MeshRelayButton, BestSpotButton).

import Event from "InteractionKit.lspkg/Utils/Event";
import { Button } from "UIKit.lspkg/Scripts/Components/Button/Button";
import { ElementContent, TextAlignment } from "UIKit.lspkg/Scripts/Components/Content/ElementContent";
import { addContentToElement } from "UIKit.lspkg/Scripts/Components/Content/ElementContentFactory";
import { Frame } from "UIKit.lspkg/Scripts/Components/Frame/Frame";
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
import { WallMaterialKind, WifiBandKind } from "./SignalDomeTypes";

@component
export class SignalDomeControlUI extends BaseScriptComponent {
  @input
  @hint("Inner width of the tilted front control strip in centimeters")
  panelWidthCm: number = 44.0;

  @input
  @hint("Inner height of the tilted front control strip in centimeters")
  panelHeightCm: number = 10.6;

  public readonly onWallCycle: Event<void> = new Event<void>();
  public readonly onBandToggle: Event<void> = new Event<void>();
  public readonly onRelayToggle: Event<void> = new Event<void>();
  public readonly onBestSpot: Event<void> = new Event<void>();

  private canvasController: CanvasController | null = null;
  private frame: Frame | null = null;
  private headerContent: ElementContent | null = null;
  private wallContent: ElementContent | null = null;
  private bandContent: ElementContent | null = null;
  private relayContent: ElementContent | null = null;

  private cachedHeaderText: string = "3/3 Rooms Strong · Avg -51 dBm · 5 GHz";
  private cachedHeaderColor: vec4 = new vec4(0.45, 1.0, 0.76, 1.0);
  private cachedWall: WallMaterialKind = "Drywall";
  private cachedBand: WifiBandKind = "5GHz";
  private cachedRelayActive: boolean = false;
  private built: boolean = false;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.onStart());
  }

  private onStart(): void {
    ThemeService.getInstance().setTheme(System3);

    const w = this.panelWidthCm > 10 ? this.panelWidthCm : 44.0;
    const h = this.panelHeightCm > 4 ? this.panelHeightCm : 10.6;

    this.canvasController = new CanvasController(this.sceneObject);
    this.canvasController.ensure(new vec2(w + 4.0, h + 4.0));

    const frame = this.sceneObject.createComponent(Frame.getTypeName()) as Frame;
    frame.setThemeOverride("System3");
    frame.autoScaleContent = false;
    frame.allowScaling = false;
    frame.allowTranslation = false;
    frame.useDepthScaling = false;
    frame.useDepthClamping = false;
    this.frame = frame;

    frame.onInitialized.add(() => {
      frame.showCloseButton = false;
      frame.showFollowButton = false;
      frame.margin = 1.0;
      frame.interactionPlaneEnabled = false;
      frame.innerSize = new vec2(w, h);
      this.buildContent(frame.content, w, h);
    });
  }

  private buildContent(parent: SceneObject, w: number, h: number): void {
    if (this.built) return;
    this.built = true;

    // Single +Z depth offset above Frame body to eliminate coplanar z-fighting by construction
    const contentRoot = createChildSceneObjectWithParentLayer("ControlContentRoot", parent);
    contentRoot.getTransform().setLocalPosition(new vec3(0, 0, 0.32));

    const col = contentRoot.createComponent(FlexLayout.getTypeName()) as FlexLayout;
    col.direction = FlexDirection.Column;
    col.width = w - 1.0;
    col.height = h - 0.8;
    col.justifyContent = FlexJustify.Center;
    col.alignItems = FlexAlign.Center;
    col.rowGap = 0.7;

    // Row 1: Live Coverage Summary Header
    const headerObj = createChildSceneObjectWithParentLayer("CoverageSummaryLabel", contentRoot);
    const headerItem = headerObj.createComponent(FlexItem.getTypeName()) as FlexItem;
    headerItem.overrideWidth = w - 2.0;
    headerItem.overrideHeight = 3.1;
    headerItem.flexShrink = 0;

    const headerContent = addContentToElement(headerObj, {
      text: this.cachedHeaderText,
      textSize: 36,
      textAlignment: TextAlignment.Center,
      sizeOverride: new vec2(w - 2.0, 3.3),
    });
    headerContent.useTextColorOverride = true;
    headerContent.textColorOverride = this.cachedHeaderColor;
    this.headerContent = headerContent;

    // Row 2: Four Forgiving Pinch Buttons
    const btnRowObj = createChildSceneObjectWithParentLayer("ControlButtonRow", contentRoot);
    const btnRowItem = btnRowObj.createComponent(FlexItem.getTypeName()) as FlexItem;
    btnRowItem.overrideWidth = w - 1.2;
    btnRowItem.overrideHeight = 5.2;
    btnRowItem.flexShrink = 0;

    const row = btnRowObj.createComponent(FlexLayout.getTypeName()) as FlexLayout;
    row.direction = FlexDirection.Row;
    row.justifyContent = FlexJustify.Center;
    row.alignItems = FlexAlign.Center;
    row.columnGap = 0.8;

    let layersTex: Texture | undefined;
    let wifiTex: Texture | undefined;
    let hubTex: Texture | undefined;
    let fixTex: Texture | undefined;
    try {
      layersTex = requireAsset("../Icons/layers.png") as Texture;
      wifiTex = requireAsset("../Icons/wifi.png") as Texture;
      hubTex = requireAsset("../Icons/hub.png") as Texture;
      fixTex = requireAsset("../Icons/auto_fix_high.png") as Texture;
    } catch (e) {
      console.warn("[SignalDomeControlUI] Icon fallback to text labels: " + e);
    }

    this.wallContent = this.makeActionButton(
      btnRowObj,
      "WallMaterialButton",
      10.2,
      4.7,
      "Secondary",
      "Drywall",
      layersTex,
      () => this.onWallCycle.invoke()
    );

    this.bandContent = this.makeActionButton(
      btnRowObj,
      "BandToggleButton",
      9.8,
      4.7,
      "Primary",
      "5 GHz",
      wifiTex,
      () => this.onBandToggle.invoke()
    );

    this.relayContent = this.makeActionButton(
      btnRowObj,
      "MeshRelayButton",
      10.4,
      4.7,
      "Secondary",
      "Add Relay",
      hubTex,
      () => this.onRelayToggle.invoke()
    );

    this.makeActionButton(
      btnRowObj,
      "BestSpotButton",
      9.4,
      4.7,
      "Prism",
      "Best Spot",
      fixTex,
      () => this.onBestSpot.invoke()
    );

    row.refreshChildren();
    col.refreshChildren();
    col.forceLayout();
    this.applyCached();
  }

  private makeActionButton(
    parent: SceneObject,
    name: string,
    widthCm: number,
    heightCm: number,
    style: string,
    initialText: string,
    icon: Texture | undefined,
    onPress: () => void
  ): ElementContent {
    const btnObj = createChildSceneObjectWithParentLayer(name, parent);
    const item = btnObj.createComponent(FlexItem.getTypeName()) as FlexItem;
    item.overrideWidth = widthCm;
    item.overrideHeight = heightCm;
    item.flexShrink = 0;

    const btn = btnObj.createComponent(Button.getTypeName()) as Button;
    btn.setVariant({ theme: "System3", shape: "Rectangle", style });
    btn.size = new vec3(widthCm, heightCm, 0.9);
    btn.cornerRadius = 1.1;
    btn.initialize();

    const content = addContentToElement(btnObj, {
      text: initialText,
      leadingIcon: icon,
      textSize: 32,
      spacing: 0.45,
    });
    if (icon) {
      content.leadingIconSize = 1.25;
    }

    btn.onTriggerUp.add(() => onPress());
    return content;
  }

  public updateDashboard(
    strongCount: number,
    avgDbm: number,
    wall: WallMaterialKind,
    band: WifiBandKind,
    relayActive: boolean
  ): void {
    const bandLabel = band === "5GHz" ? "5 GHz" : "2.4 GHz";
    this.cachedHeaderText =
      strongCount + "/3 Strong · Avg " + Math.round(avgDbm) + " dBm · " + wall + " · " + bandLabel;
    this.cachedHeaderColor =
      strongCount === 3
        ? new vec4(0.42, 1.0, 0.75, 1.0)
        : strongCount === 2
          ? new vec4(1.0, 0.84, 0.36, 1.0)
          : new vec4(1.0, 0.48, 0.62, 1.0);
    this.cachedWall = wall;
    this.cachedBand = band;
    this.cachedRelayActive = relayActive;
    this.applyCached();
  }

  private applyCached(): void {
    if (this.headerContent) {
      this.headerContent.text = this.cachedHeaderText;
      this.headerContent.textColorOverride = this.cachedHeaderColor;
    }
    if (this.wallContent) {
      this.wallContent.text = this.cachedWall;
    }
    if (this.bandContent) {
      this.bandContent.text = this.cachedBand === "5GHz" ? "5 GHz" : "2.4 GHz";
    }
    if (this.relayContent) {
      this.relayContent.text = this.cachedRelayActive ? "Relay ON" : "Add Relay";
    }
  }

  public getDisplayedSummary(): string {
    return this.cachedHeaderText;
  }
}
