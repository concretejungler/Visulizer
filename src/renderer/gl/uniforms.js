import { Smoother } from '../utils/smooth.js';

export class UniformMapper {
  constructor() {
    this.bandSmoother = new Smoother(7, 0.6, 0.92);
    this.energySmoother = new Smoother(1, 0.7, 0.95);
    this.centroidSmoother = new Smoother(1, 0.5, 0.95);

    this.time = 0;
    this.zoom = 0.0001;
    this.targetZoom = 0.5;
    this.rotation = 0;
    this.colorOffset = 0;
    this.center = [-0.5, 0];
    this.escapeRadius = 4.0;

    this.settings = {
      sensitivity: 1.0,
      bandMultipliers: new Float32Array(7).fill(1.0),
      iterMin: 50,
      iterMax: 500,
      autoZoom: true,
      zoomSpeed: 0.5,
      colorSpeed: 0.5,
      glowIntensity: 0.5,
      bgDarkness: 0.8,
      palette: [],
      paletteSize: 0
    };

    this.zoomTarget = null;
    this.zoomTransition = 0;
  }

  update(audioFeatures, beatData, dt) {
    this.time += dt;

    const sens = this.settings.sensitivity;

    const scaledBands = new Float32Array(7);
    for (let i = 0; i < 7; i++) {
      scaledBands[i] = audioFeatures.bands[i] * this.settings.bandMultipliers[i] * sens;
    }

    const bands = this.bandSmoother.update(scaledBands);
    const energy = this.energySmoother.update([audioFeatures.overallEnergy * sens])[0];
    const centroid = this.centroidSmoother.update([audioFeatures.spectralCentroid])[0];

    if (this.settings.autoZoom) {
      this.targetZoom = 0.3 + energy * 2.0;
      const bassPulse = 1.0 + bands[0] * 0.3 + beatData.beatHold[0] * 0.2;
      this.zoom += (this.targetZoom * bassPulse - this.zoom) * 0.02 * this.settings.zoomSpeed;
    }

    this.rotation += bands[1] * 0.003 * this.settings.zoomSpeed;

    this.colorOffset += bands[3] * 0.01 * this.settings.colorSpeed;

    const escape = 4.0 + audioFeatures.onsetStrength * 8.0;

    return {
      bands: Array.from(bands),
      beatHold: Array.from(beatData.beatHold),
      energy,
      spectralCentroid: centroid,
      onsetStrength: audioFeatures.onsetStrength * sens,
      center: this.center,
      zoom: this.zoom,
      rotation: this.rotation,
      iterMin: this.settings.iterMin,
      iterMax: this.settings.iterMax,
      escapeRadius: escape,
      time: this.time,
      palette: this.settings.palette,
      paletteSize: this.settings.paletteSize,
      colorSpeed: this.settings.colorSpeed,
      colorOffset: this.colorOffset,
      glowIntensity: this.settings.glowIntensity,
      bgDarkness: this.settings.bgDarkness
    };
  }

  setCenter(x, y) {
    this.center = [x, y];
  }

  setZoom(zoom) {
    this.zoom = zoom;
  }

  updateSettings(newSettings) {
    Object.assign(this.settings, newSettings);
  }

  setSmoothing(attackDecay) {
    const attack = 0.3 + attackDecay * 0.6;
    const decay = 0.85 + attackDecay * 0.14;
    this.bandSmoother.setAttack(attack);
    this.bandSmoother.setDecay(decay);
    this.energySmoother.setAttack(attack);
    this.energySmoother.setDecay(decay);
  }
}
