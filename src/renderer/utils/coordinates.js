export const interestingPoints = [
  [-0.5, 0, 'Full set overview'],
  [-0.75, 0.1, 'Seahorse Valley'],
  [-0.77568377, 0.13646737, 'Deep Seahorse spiral'],
  [-0.745, 0.186, 'Seahorse tail'],
  [0.281717921930775, 0.5771052841488505, 'Elephant Valley'],
  [0.268, 0.0043, 'Spiral arms'],
  [-1.25066, 0.02012, 'Double spiral'],
  [-0.235125, 0.827215, 'Mini-brot island'],
  [-1.749, 0.0, 'Period-3 bulb cusp'],
  [-0.16, 1.0405, 'Top antenna spiral'],
  [0.37, 0.06, 'Spiral cluster'],
  [-0.1011, 0.9563, 'Northern spiral'],
];

export class CoordinateNavigator {
  constructor(points = interestingPoints) {
    this.points = points;
    this.currentIndex = 0;
    this.targetCenter = [points[0][0], points[0][1]];
    this.currentCenter = [points[0][0], points[0][1]];
    this.transitionSpeed = 0.01;
    this.dwellTime = 0;
    this.dwellThreshold = 8;
  }

  update(dt, beatDetected) {
    this.dwellTime += dt;

    if (beatDetected && this.dwellTime > 2.0) {
      this.nextPoint();
    }

    if (this.dwellTime > this.dwellThreshold) {
      this.nextPoint();
    }

    this.currentCenter[0] += (this.targetCenter[0] - this.currentCenter[0]) * this.transitionSpeed;
    this.currentCenter[1] += (this.targetCenter[1] - this.currentCenter[1]) * this.transitionSpeed;

    return this.currentCenter;
  }

  nextPoint() {
    this.currentIndex = (this.currentIndex + 1) % this.points.length;
    this.targetCenter = [this.points[this.currentIndex][0], this.points[this.currentIndex][1]];
    this.dwellTime = 0;
  }

  setSpeed(speed) {
    this.transitionSpeed = 0.002 + speed * 0.03;
    this.dwellThreshold = 12 - speed * 8;
  }
}
