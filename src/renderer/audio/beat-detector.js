export class BeatDetector {
  constructor(bandCount = 7, historySize = 43) {
    this.bandCount = bandCount;
    this.historySize = historySize;
    this.threshold = 1.3;

    this.history = [];
    for (let i = 0; i < bandCount; i++) {
      this.history.push(new Float32Array(historySize));
    }
    this.historyIndex = 0;

    this.beats = new Array(bandCount).fill(false);
    this.beatHold = new Float32Array(bandCount);
  }

  detect(bandEnergies) {
    for (let b = 0; b < this.bandCount; b++) {
      const energy = bandEnergies[b];

      this.history[b][this.historyIndex] = energy;

      let avg = 0;
      for (let i = 0; i < this.historySize; i++) {
        avg += this.history[b][i];
      }
      avg /= this.historySize;

      this.beats[b] = energy > avg * this.threshold && energy > 0.05;

      if (this.beats[b]) {
        this.beatHold[b] = 1.0;
      } else {
        this.beatHold[b] *= 0.9;
      }
    }

    this.historyIndex = (this.historyIndex + 1) % this.historySize;

    return {
      beats: this.beats.slice(),
      beatHold: new Float32Array(this.beatHold)
    };
  }

  setThreshold(value) {
    this.threshold = 1.1 + value * 0.9;
  }
}
