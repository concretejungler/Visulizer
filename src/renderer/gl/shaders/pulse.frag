#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

// Audio uniforms
uniform float u_bands[7];
uniform float u_beatHold[7];
uniform float u_energy;
uniform float u_spectralCentroid;
uniform float u_onsetStrength;

// Core uniforms
uniform float u_time;
uniform vec2 u_resolution;

// Color uniforms
uniform vec3 u_palette[8];
uniform int u_paletteSize;
uniform float u_colorSpeed;
uniform float u_colorOffset;
uniform float u_glowIntensity;
uniform float u_bgDarkness;

// Not used by this shader but declared to avoid warnings
uniform vec2 u_center;
uniform float u_zoom;
uniform float u_rotation;
uniform float u_iterMin;
uniform float u_iterMax;
uniform float u_escapeRadius;

#define PI 3.14159265359
#define TAU 6.28318530718

vec3 getPaletteColor(float t) {
  t = fract(t);
  float idx = t * float(u_paletteSize - 1);
  int i0 = int(floor(idx));
  int i1 = min(i0 + 1, u_paletteSize - 1);
  float f = fract(idx);
  f = f * f * (3.0 - 2.0 * f);
  return mix(u_palette[i0], u_palette[i1], f);
}

// Smooth noise for organic motion
float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

void main() {
  vec2 uv = v_uv - 0.5;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;

  float dist = length(uv);
  float angle = atan(uv.y, uv.x);
  float normAngle = (angle + PI) / TAU;

  vec3 color = vec3(0.0);

  // === LAYER 1: Radial frequency rings ===
  // Each band creates a pulsing ring at a different radius
  for (int i = 0; i < 7; i++) {
    float bandEnergy = u_bands[i];
    float ringRadius = 0.08 + float(i) * 0.06;
    float ringWidth = 0.008 + bandEnergy * 0.025;

    // Ring pulses outward on beat
    ringRadius += u_beatHold[i] * 0.04;

    // Wavy ring distortion based on frequency
    float waveFreq = 3.0 + float(i) * 2.0;
    float wave = sin(angle * waveFreq + u_time * (1.0 + float(i) * 0.3)) * bandEnergy * 0.03;
    float ringDist = abs(dist - ringRadius - wave);

    // Glow falloff
    float ring = exp(-ringDist * ringDist / (ringWidth * ringWidth));
    ring *= bandEnergy;

    // Color per band
    float colorT = fract(float(i) / 7.0 + u_colorOffset + u_time * u_colorSpeed * 0.05);
    vec3 ringColor = getPaletteColor(colorT);

    // Extra brightness on beat
    ring *= 1.0 + u_beatHold[i] * 2.0;

    color += ringColor * ring;
  }

  // === LAYER 2: Central energy orb ===
  float orbSize = 0.02 + u_energy * 0.08;
  float orbGlow = exp(-dist * dist / (orbSize * orbSize));

  // Orb color shifts with spectral centroid
  vec3 orbColor = getPaletteColor(fract(u_spectralCentroid + u_time * 0.1));
  orbGlow *= (0.5 + u_energy * 2.0);
  orbGlow *= 1.0 + u_onsetStrength * 3.0; // flash on transients

  color += orbColor * orbGlow;

  // === LAYER 3: Radial frequency bars (spectrum analyzer) ===
  // 64 bars radiating from center
  float numBars = 64.0;
  float barAngle = TAU / numBars;
  float barIdx = floor(normAngle * numBars);
  float barCenter = (barIdx + 0.5) / numBars * TAU - PI;
  float angleDiff = abs(angle - barCenter);
  if (angleDiff > PI) angleDiff = TAU - angleDiff;

  // Map bar to frequency band
  int bandIdx = int(barIdx * 7.0 / numBars);
  bandIdx = min(bandIdx, 6);
  float barEnergy = u_bands[bandIdx];

  // Bar length extends outward based on energy
  float barLength = 0.5 + barEnergy * 0.4;
  float barWidth = 0.012;

  // Only show bar if within angular width and radial range
  float barMask = smoothstep(barWidth, barWidth * 0.3, angleDiff);
  float radialMask = smoothstep(barLength, barLength - 0.05, dist) * smoothstep(0.12, 0.15, dist);

  float bar = barMask * radialMask * barEnergy;

  // Color bars by position
  float barColorT = fract(barIdx / numBars + u_colorOffset);
  vec3 barColor = getPaletteColor(barColorT);
  bar *= 1.0 + u_beatHold[bandIdx] * 1.5;

  color += barColor * bar * 0.6;

  // === LAYER 4: Particle starburst on beats ===
  float kickBeat = u_beatHold[0]; // sub-bass
  float snareBeat = u_beatHold[3]; // mid
  float hiBeat = u_beatHold[5]; // presence

  // Kick: expanding ring burst
  float burstRadius = kickBeat * 0.5;
  float burstRing = exp(-pow(dist - burstRadius, 2.0) / 0.003);
  burstRing *= kickBeat * kickBeat;
  color += getPaletteColor(fract(u_time * 0.2)) * burstRing * 2.0;

  // Snare: angular flash lines
  float snareLines = pow(abs(sin(angle * 8.0 + u_time * 2.0)), 20.0);
  snareLines *= snareBeat * snareBeat;
  snareLines *= smoothstep(0.5, 0.1, dist);
  color += getPaletteColor(fract(u_time * 0.3 + 0.5)) * snareLines * 1.5;

  // Hi-hat: sparkle noise
  float sparkle = noise(uv * 40.0 + u_time * 10.0);
  sparkle = pow(sparkle, 8.0) * hiBeat * hiBeat;
  sparkle *= smoothstep(0.6, 0.1, dist);
  color += vec3(1.0) * sparkle * 3.0;

  // === LAYER 5: Waveform ribbon ===
  // Horizontal waveform through center, displaced by energy
  float waveY = 0.0;
  for (int i = 0; i < 7; i++) {
    float freq = 1.0 + float(i) * 3.0;
    float amp = u_bands[i] * 0.05;
    waveY += sin(uv.x * freq * 10.0 + u_time * (2.0 + float(i))) * amp;
  }
  float waveDist = abs(uv.y - waveY);
  float waveGlow = exp(-waveDist * waveDist / 0.0004) * u_energy;
  vec3 waveColor = getPaletteColor(fract(uv.x + u_colorOffset + u_time * u_colorSpeed * 0.05));
  waveGlow *= 1.0 + u_onsetStrength * 2.0;
  color += waveColor * waveGlow * 0.8;

  // === LAYER 6: Background pulse ===
  float bgPulse = u_energy * 0.05 + u_beatHold[0] * 0.08;
  vec3 bgColor = getPaletteColor(fract(u_time * 0.02 + 0.7));
  color += bgColor * bgPulse * (1.0 - dist * 1.2);

  // === Post-processing ===
  // Glow intensity control
  color *= 0.7 + u_glowIntensity * 0.8;

  // Background darkness
  color *= u_bgDarkness;

  // Vignette
  float vignette = 1.0 - length(v_uv - 0.5) * 0.9;
  color *= vignette;

  // Tone mapping (prevent blowout)
  color = color / (1.0 + color);

  fragColor = vec4(color, 1.0);
}
