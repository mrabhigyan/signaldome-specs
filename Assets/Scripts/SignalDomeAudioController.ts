// SignalDomeAudioController.ts
// Low-latency spatial and UI sound-effect controller for SignalDome on Snap SPECS.
// Loads generated 44.1 kHz WAV assets inside OnStartEvent and positions the warning
// chime in 3D world space at the starved room's coordinates.

@component
export class SignalDomeAudioController extends BaseScriptComponent {
  @input
  @hint("Master SFX volume from 0 to 1")
  sfxVolume: number = 0.72;

  private clickAudio: AudioComponent | null = null;
  private alertAudio: AudioComponent | null = null;
  private relayAudio: AudioComponent | null = null;
  private solvedAudio: AudioComponent | null = null;
  private alertEmitterObj: SceneObject | null = null;
  private ready: boolean = false;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.onStart());
  }

  private onStart(): void {
    const vol = Math.max(0.0, Math.min(1.0, this.sfxVolume > 0 ? this.sfxVolume : 0.72));

    this.clickAudio = this.makeLowLatencyEmitter(
      "ClickSfxEmitter",
      requireAsset("../GeneratedSFX/ui_click.wav") as AudioTrackAsset,
      vol * 0.85
    );
    this.relayAudio = this.makeLowLatencyEmitter(
      "RelayDeploySfxEmitter",
      requireAsset("../GeneratedSFX/relay_deploy.wav") as AudioTrackAsset,
      vol * 0.9
    );
    this.solvedAudio = this.makeLowLatencyEmitter(
      "CoverageSolvedSfxEmitter",
      requireAsset("../GeneratedSFX/coverage_solved.wav") as AudioTrackAsset,
      vol
    );

    this.alertEmitterObj = global.scene.createSceneObject("DeadZoneSpatialEmitter");
    this.alertEmitterObj.setParent(this.sceneObject);
    this.alertAudio = this.attachTrack(
      this.alertEmitterObj,
      requireAsset("../GeneratedSFX/deadzone_alert.wav") as AudioTrackAsset,
      vol * 0.9
    );
    this.ready = true;
  }

  private makeLowLatencyEmitter(
    name: string,
    track: AudioTrackAsset,
    volume: number
  ): AudioComponent | null {
    const host = global.scene.createSceneObject(name);
    host.setParent(this.sceneObject);
    return this.attachTrack(host, track, volume);
  }

  private attachTrack(
    host: SceneObject,
    track: AudioTrackAsset,
    volume: number
  ): AudioComponent | null {
    if (!track) return null;
    const ac = host.createComponent("Component.AudioComponent") as AudioComponent;
    ac.audioTrack = track;
    ac.volume = volume;
    ac.playbackMode = Audio.PlaybackMode.LowLatency;
    return ac;
  }

  public playUiClick(): void {
    if (this.ready && this.clickAudio) {
      this.clickAudio.play(1);
    }
  }

  public playRelayDeploy(): void {
    if (this.ready && this.relayAudio) {
      this.relayAudio.play(1);
    }
  }

  public playCoverageSolved(): void {
    if (this.ready && this.solvedAudio) {
      this.solvedAudio.play(1);
    }
  }

  public playDeadZoneAlertAt(worldPos: vec3): void {
    if (!this.ready || !this.alertAudio || !this.alertEmitterObj) return;
    this.alertEmitterObj.getTransform().setWorldPosition(worldPos);
    this.alertAudio.play(1);
  }
}
