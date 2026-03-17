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

// Fractal uniforms
uniform vec2 u_center;
uniform float u_zoom;
uniform float u_rotation;
uniform float u_iterMin;
uniform float u_iterMax;
uniform float u_escapeRadius;
uniform float u_time;
uniform vec2 u_resolution;

// Color uniforms
uniform vec3 u_palette[8];
uniform int u_paletteSize;
uniform float u_colorSpeed;
uniform float u_colorOffset;
uniform float u_glowIntensity;
uniform float u_bgDarkness;

vec2 complexMul(vec2 a, vec2 b) {
  return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x);
}

mat2 rotate2d(float angle) {
  float s = sin(angle);
  float c = cos(angle);
  return mat2(c, -s, s, c);
}

vec3 getPaletteColor(float t) {
  t = fract(t);
  float idx = t * float(u_paletteSize - 1);
  int i0 = int(floor(idx));
  int i1 = min(i0 + 1, u_paletteSize - 1);
  float f = fract(idx);

  f = f * f * (3.0 - 2.0 * f);
  return mix(u_palette[i0], u_palette[i1], f);
}

void main() {
  vec2 uv = v_uv - 0.5;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;

  uv = rotate2d(u_rotation) * uv;

  vec2 c = uv / u_zoom + u_center;

  float maxIter = mix(u_iterMin, u_iterMax, u_energy);
  int iMaxIter = int(maxIter);
  float escape = u_escapeRadius;

  vec2 z = vec2(0.0);
  int iter = 0;
  float smoothIter = 0.0;

  for (int i = 0; i < 1000; i++) {
    if (i >= iMaxIter) break;
    z = complexMul(z, z) + c;
    if (dot(z, z) > escape * escape) {
      smoothIter = float(i) - log2(log2(dot(z, z))) + 4.0;
      break;
    }
    iter = i + 1;
  }

  vec3 color;

  if (iter >= iMaxIter) {
    float pulse = sin(u_time * 2.0) * 0.3 + 0.7;
    float interiorGlow = u_energy * pulse * 0.4;
    color = u_palette[0] * interiorGlow;

    float beatFlash = u_beatHold[0] * 0.3;
    color += u_palette[1] * beatFlash;
  } else {
    float t = smoothIter / maxIter;

    t = fract(t * (3.0 + u_energy * 5.0) + u_colorOffset + u_time * u_colorSpeed * 0.1);

    t = fract(t + u_spectralCentroid * 0.3);

    color = getPaletteColor(t);

    float edgeDist = smoothIter / maxIter;
    float intensity = 1.0 - pow(edgeDist, 0.5);

    float shimmer = 1.0 + u_bands[5] * sin(smoothIter * 10.0 + u_time * 5.0) * 0.3;
    float hiShimmer = 1.0 + u_bands[6] * sin(smoothIter * 20.0 + u_time * 8.0) * 0.2;

    color *= intensity * shimmer * hiShimmer;

    float glow = exp(-edgeDist * 3.0) * u_glowIntensity;
    color += getPaletteColor(fract(t + 0.3)) * glow;

    float beatFlash = u_beatHold[0] * 0.15 + u_beatHold[3] * 0.1;
    color = mix(color, 1.0 - color, beatFlash * 0.3);

    color *= 1.0 + u_onsetStrength * 0.5;
  }

  color *= u_bgDarkness;

  float vignette = 1.0 - length(v_uv - 0.5) * 0.8;
  color *= vignette;

  fragColor = vec4(color, 1.0);
}
