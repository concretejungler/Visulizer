export class Analyzer {
  constructor(analyserNode) {
    this.analyser = analyserNode;
    this.fftSize = analyserNode.fftSize;
    this.freqData = new Uint8Array(analyserNode.frequencyBinCount);
    this.timeData = new Uint8Array(analyserNode.fftSize);
    this.sampleRate = analyserNode.context.sampleRate;
    this.binSize = this.sampleRate / this.fftSize;

    this.bandRanges = [
      [20, 60],
      [60, 250],
      [250, 500],
      [500, 2000],
      [2000, 4000],
      [4000, 6000],
      [6000, 20000]
    ];

    this.bandEnergies = new Float32Array(7);
    this.prevSpectrum = new Float32Array(analyserNode.frequencyBinCount);
  }

  analyze() {
    this.analyser.getByteFrequencyData(this.freqData);
    this.analyser.getByteTimeDomainData(this.timeData);

    for (let b = 0; b < this.bandRanges.length; b++) {
      const [lo, hi] = this.bandRanges[b];
      const binLo = Math.floor(lo / this.binSize);
      const binHi = Math.min(Math.ceil(hi / this.binSize), this.freqData.length - 1);
      let sum = 0;
      let count = 0;
      for (let i = binLo; i <= binHi; i++) {
        sum += this.freqData[i] / 255;
        count++;
      }
      this.bandEnergies[b] = count > 0 ? sum / count : 0;
    }

    let rms = 0;
    for (let i = 0; i < this.timeData.length; i++) {
      const sample = (this.timeData[i] - 128) / 128;
      rms += sample * sample;
    }
    rms = Math.sqrt(rms / this.timeData.length);

    let weightedSum = 0;
    let totalEnergy = 0;
    for (let i = 0; i < this.freqData.length; i++) {
      const energy = this.freqData[i] / 255;
      weightedSum += i * this.binSize * energy;
      totalEnergy += energy;
    }
    const spectralCentroid = totalEnergy > 0
      ? (weightedSum / totalEnergy) / 20000
      : 0;

    let flux = 0;
    for (let i = 0; i < this.freqData.length; i++) {
      const current = this.freqData[i] / 255;
      const diff = current - this.prevSpectrum[i];
      if (diff > 0) flux += diff;
      this.prevSpectrum[i] = current;
    }
    const onsetStrength = Math.min(flux / 30, 1);

    return {
      bands: this.bandEnergies,
      overallEnergy: Math.min(rms * 3, 1),
      spectralCentroid,
      onsetStrength
    };
  }
}
