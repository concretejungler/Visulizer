# Fractal Sound Visualizer

A real-time audio visualizer that transforms sound into mesmerizing visuals. Built with Electron, WebGL, and GLSL shaders.

![Platform](https://img.shields.io/badge/platform-Windows-blue)
![License](https://img.shields.io/badge/license-ISC-green)

## Features

### Two Visualization Modes

- **Mandelbrot Fractal** — Infinite-zoom fractal that breathes, rotates, and shifts color with the music. Auto-navigates between visually stunning regions like Seahorse Valley and Elephant Valley.
- **Pulse Reactor** — Hyper-responsive visualizer with radial frequency rings, spectrum bars, beat-triggered particle bursts, and a waveform ribbon. Reacts to every beat, note, and transient.

### Audio Analysis

- **7-band frequency analysis** — Sub-bass through brilliance, each driving different visual parameters
- **Beat detection** — Per-band energy comparison detects kicks, snares, and hi-hats independently
- **Spectral centroid** — Tracks the "brightness" of the sound to shift color temperature
- **Onset detection** — Spectral flux catches every transient and sharp attack

### Audio Input

- **Microphone** — Capture live ambient sound or music playing through speakers
- **File playback** — Drag-and-drop or browse for MP3, WAV, OGG, FLAC files with full transport controls (play, pause, scrub)

### Camera Overlay

- **Webcam integration** — Show yourself DJing behind the visuals
- **Test preview** — Preview your camera in the control panel before going live
- **Opacity control** — Adjust how visible you are (5-100%)
- **Blend modes** — Screen, Lighten, Overlay, or Normal blending with the visualizer

### Control Panel

- **Sensitivity** — Master volume, per-band EQ multipliers, attack/decay smoothing, beat threshold
- **Fractal controls** — Iteration depth, auto-zoom, zoom speed, manual pan/zoom
- **Color system** — 4 preset palettes, color cycle speed, glow intensity, background darkness
- **Performance** — Resolution scaling, FPS counter

### Color Palettes

| Palette | Vibe |
|---------|------|
| **Cyberpunk Shaman** | Neon cyan, magenta, green, yellow on void-black |
| **Void Ritual** | Deep ultraviolet, indigo, teal luminescence |
| **Neon Ceremony** | Full rainbow, maximum saturation |
| **Ember Spirit** | Warm reds, oranges, yellows with purple shadows |

## Installation

### Option 1: Download the Installer (Recommended)

1. Go to the [Releases](../../releases) page
2. Download the latest `.exe` installer
3. Run the installer — it will install to your Programs folder
4. Launch "Fractal Sound Visualizer" from the Start Menu

### Option 2: Run from Source

**Requirements:** [Node.js](https://nodejs.org/) 18+ installed

```bash
git clone https://github.com/concretejungler/Visulizer.git
cd Visulizer
npm install
npm start
```

## How to Use

See the full [User Guide](docs/USER-GUIDE.md) for detailed instructions.

**Quick start:**
1. Launch the app
2. Allow microphone access when prompted
3. Play music — the visualizer responds immediately
4. Use the control panel on the right to tweak everything

## Tech Stack

- **Electron** — Desktop app framework
- **WebGL 2 / GLSL** — GPU-accelerated shader rendering
- **Web Audio API** — Real-time FFT analysis, beat detection, spectral features
- **Vanilla JS** — No frameworks, no bundler, pure ES modules

## Building from Source

```bash
# Install dependencies
npm install

# Run in development
npm start

# Build Windows installer
npm run build
# Output: dist/Fractal Sound Visualizer Setup *.exe
```

## Project Structure

```
src/
  main.js              — Electron main process
  preload.js           — Secure context bridge
  renderer/
    app.js             — Entry point, wires all modules
    audio/
      audio-engine.js  — Web Audio context, mic/file switching
      analyzer.js      — 7-band FFT, spectral centroid, onset detection
      beat-detector.js — Per-band beat detection
      file-loader.js   — Audio file decoding
    gl/
      renderer.js      — WebGL program management, multi-shader support
      uniforms.js      — Audio-to-shader parameter mapping
      shaders/
        mandelbrot.frag — Mandelbrot fractal shader
        pulse.frag      — Pulse reactor shader
        quad.vert       — Fullscreen quad vertex shader
    ui/
      controls.js      — Control panel event system
      palette.js       — Color palette definitions
      styles.css       — Cyberpunk UI theme
    utils/
      smooth.js        — Exponential smoothing
      coordinates.js   — Interesting Mandelbrot coordinates
```

## License

ISC
