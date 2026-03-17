export class Smoother {
  constructor(size, attackFactor = 0.8, decayFactor = 0.95) {
    this.values = new Float32Array(size);
    this.attackFactor = attackFactor;
    this.decayFactor = decayFactor;
  }

  update(newValues) {
    for (let i = 0; i < this.values.length; i++) {
      const target = newValues[i] || 0;
      const factor = target > this.values[i] ? this.attackFactor : this.decayFactor;
      this.values[i] = this.values[i] * factor + target * (1 - factor);
    }
    return this.values;
  }

  setAttack(factor) {
    this.attackFactor = Math.max(0, Math.min(1, factor));
  }

  setDecay(factor) {
    this.decayFactor = Math.max(0, Math.min(1, factor));
  }

  reset() {
    this.values.fill(0);
  }
}
