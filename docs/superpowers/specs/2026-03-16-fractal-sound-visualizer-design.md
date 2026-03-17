# Fractal Sound Visualizer — Design Spec

## Overview

An Electron desktop app that renders a real-time Mandelbrot fractal driven by audio input. The fractal responds to frequency bands, beats, tonal shifts, and transients — making music feel alive and growing. Aesthetic: modern shamanistic cyberpunk with high-contrast neon colors on deep dark backgrounds.

## Audio Input

- **Microphone:** `getUserMedia()` for live ambient capture
- **File upload:** drag-and-drop or file dialog, supports MP3, WAV, OGG, FLAC via `decodeAudioData()`
- Seamless switching between sources

## Audio Analysis Pipeline

### Web Audio API chain

1. **Source node** (mic or file) → **AnalyserNode** (FFT size 2048)
2. **Band splitter** — 7 frequency bands:
   - Sub-bass (20-60Hz)
   - Bass (60-250Hz)
   - Low-mid (250-500Hz)
   - Mid (500-2kHz)
   - Upper-mid (2-4kHz)
   - Presence (4-6kHz)
   - Brilliance (6-20kHz)
3. **Beat detector** — energy-based, compares current energy to rolling average per band. Detects kicks (sub-bass), snares (mid), hi-hats (high-frequency)
4. **Onset detector** — spectral flux analysis for sudden tonal changes
5. **Smoothing** — exponential moving average with configurable attack/decay

### AudioFeatures output (per frame)

```
bands[7]         — energy per frequency band (0-1)
beatDetected[7]  — boolean per band
overallEnergy    — total RMS energy (0-1)
spectralCentroid — brightness of sound
onsetStrength    — transient sharpness
```

## Rendering

### Technology

WebGL with GLSL fragment shaders. Fullscreen quad rendered each frame. No framework — direct WebGL calls for maximum performance.

### Mandelbrot Shader

Fragment shader computes Mandelbrot set per-pixel with audio-reactive parameters:

| Audio Feature | Shader Parameter | Visual Effect |
|---|---|---|
| Overall energy | Iteration depth (50-500) | More detail as sound gets louder |
| Sub-bass / kicks | Zoom level pulse | Beat = quick zoom punch |
| Bass band | Rotation angle | Low-end drives slow rotation |
| Mid frequencies | Color cycle offset | Melody shifts palette position |
| High frequencies | Edge glow intensity | Treble makes edges shimmer |
| Spectral centroid | Color temperature | Bright sounds → hot colors, dark → cool |
| Beat detection | Zoom target jump | Strong beats shift to new fractal region |
| Onset strength | Escape radius modulation | Transients make boundaries ripple outward |

### Seed-to-Growth Behavior

- **Silence:** tiny glowing point at center, minimal iterations, single color
- **Quiet ambient:** shallow zoom, basic structure, gentle color breathing
- **Full music:** deep zoom into boundary regions, high iterations, full palette, active rotation

### Auto-Zoom Navigation

Pre-computed coordinates of visually rich Mandelbrot regions (Seahorse Valley, Elephant Valley, spiral arms). Auto-pilot drifts toward these. Beat hits trigger jumps between them. Zoom depth oscillates with bass for breathing effect.

## Color System

### Base Palette — Cyberpunk Shaman (default)

**Backgrounds:** `#000000` (black), `#1a0033` (deep indigo), `#2d0050` (deep purple)

**Primary neons:** `#00ffff` (electric cyan), `#ff00ff` (hot magenta), `#0066ff` (electric blue)

**Accents:** `#ffff00` (bright yellow), `#39ff14` (neon green), `#ff0033` (bright red)

### Color Mapping

Mandelbrot iteration count determines pixel color via sinusoidal RGB palette function. Audio modulates phase, frequency, and offset of each channel:

- **Low energy:** 2-3 colors (indigo, cyan, magenta)
- **High energy:** full 8+ color explosion
- **Spectral centroid:** shifts temperature — bass = cool (cyan/blue), treble = hot (magenta/yellow)
- **Beats:** brief color inversions or phase jumps
- **Interior pixels:** glow with pulsing color tied to overall energy (not black)

### Preset Palettes

1. **Cyberpunk Shaman** — default, full neon range on void-black
2. **Void Ritual** — ultraviolet/indigo/teal, restrained
3. **Neon Ceremony** — full rainbow, maximum saturation
4. **Ember Spirit** — warm reds/oranges/yellows, purple shadows

Custom palette editor allows picking 4-8 colors.

## Control Panel

Collapsible sidebar on the right. Dark translucent background (`rgba(10, 0, 30, 0.85)`) with backdrop blur. Neon border accent. Monospace font.

### Sections

**1. Audio Source**
- Mic / File toggle buttons
- File drop zone with drag-and-drop
- Playback controls (play/pause, seek, time)
- Input volume meter

**2. Sensitivity**
- Master sensitivity slider
- Per-band sliders (collapsed by default)
- Attack/decay speed slider
- Beat detection threshold

**3. Fractal**
- Iteration depth range (min/max)
- Auto-zoom toggle
- Zoom speed slider
- Manual zoom (mouse wheel) and pan (click-drag) when auto-zoom off

**4. Colors**
- Palette preset dropdown
- Color cycle speed slider
- Glow/bloom intensity slider
- Background darkness slider
- Custom palette editor

**5. Performance**
- Resolution scale slider (0.5x - 2x)
- FPS counter toggle

## Architecture

### Approach

Single-window Electron app. WebGL canvas fullscreen, control panel as HTML/CSS overlay. Audio analysis on main thread via Web Audio API, shader rendering on GPU.

### Module Structure

```
src/
  main.js                — Electron main process, window, IPC, file dialogs
  renderer/
    index.html           — shell: canvas + control panel markup
    app.js               — entry point, wires modules together
    audio/
      audio-engine.js    — Web Audio setup, source switching
      analyzer.js        — FFT, band splitting, feature extraction
      beat-detector.js   — per-band beat detection
      file-loader.js     — audio file decoding
    gl/
      renderer.js        — WebGL context, shader compilation, render loop
      mandelbrot.frag    — GLSL fragment shader
      quad.vert          — fullscreen quad vertex shader
      uniforms.js        — AudioFeatures → shader uniforms mapping
    ui/
      controls.js        — control panel logic, slider bindings
      palette.js         — color palette management
      styles.css         — all styling
    utils/
      smooth.js          — exponential smoothing
      coordinates.js     — interesting Mandelbrot coordinates
```

### Render Loop (60fps)

1. `analyzer.js` reads FFT data
2. `beat-detector.js` processes energy, flags beats
3. `uniforms.js` maps features to uniforms (with smoothing)
4. `renderer.js` uploads uniforms, draws quad
5. GLSL shader computes Mandelbrot per-pixel

### Build

- Vanilla JS modules (no bundler)
- `electron` + `electron-builder` for packaging to `.exe`
- Node integration enabled in Electron for file system access

## Testing Strategy

- **Audio engine:** unit tests with pre-recorded audio buffers, verify band energy extraction and beat detection
- **Shader:** visual regression — screenshot comparisons at known uniform values
- **Controls:** verify UI bindings update uniform values correctly
- **Integration:** end-to-end test loading a file and verifying render loop runs without errors
- **Performance:** benchmark shader at various iteration depths and resolutions

## Error Handling

- Microphone permission denied → show message in control panel, default to file mode
- Unsupported audio format → show error toast, list supported formats
- WebGL not available → show error screen (unlikely in Electron but defensive)
- Audio file too large → stream decode rather than loading entirely into memory
