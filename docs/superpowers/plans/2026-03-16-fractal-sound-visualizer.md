# Fractal Sound Visualizer Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an Electron desktop app that renders a real-time Mandelbrot fractal driven by audio input (mic + file), with a cyberpunk shamanistic aesthetic and full control panel.

**Architecture:** Single-window Electron app. WebGL canvas renders Mandelbrot via GLSL fragment shader. Web Audio API analyzes audio into frequency bands, beats, and transients. Audio features are passed as shader uniforms each frame. HTML/CSS control panel overlays the canvas.

**Tech Stack:** Electron, vanilla JS (ES modules), WebGL 2, GLSL, Web Audio API, electron-builder

---

## File Structure

```
package.json
src/
  main.js                    — Electron main process, window creation, IPC, file dialogs
  preload.js                 — context bridge exposing IPC to renderer
  renderer/
    index.html               — shell: canvas + control panel markup
    app.js                   — entry point, wires all modules together
    audio/
      audio-engine.js        — Web Audio context, source node management, mic/file switching
      analyzer.js            — FFT reading, band splitting, feature extraction
      beat-detector.js       — per-band energy comparison beat detection
      file-loader.js         — audio file decoding and buffer management
    gl/
      renderer.js            — WebGL context setup, shader compilation, render loop
      shaders/
        mandelbrot.frag      — GLSL fragment shader for Mandelbrot rendering
        quad.vert             — fullscreen quad vertex shader
      uniforms.js            — maps AudioFeatures object to shader uniform values
    ui/
      controls.js            — control panel DOM bindings, event handlers
      palette.js             — color palette definitions and management
      styles.css             — all application styling
    utils/
      smooth.js              — exponential moving average smoothing
      coordinates.js         — pre-computed interesting Mandelbrot coordinates
```

---

## Chunk 1: Project Scaffold & Electron Shell

### Task 1: Initialize Project

**Files:**
- Create: `package.json`
- Create: `.gitignore`

- [ ] **Step 1: Initialize npm project**

Run: `npm init -y`

- [ ] **Step 2: Install Electron**

Run: `npm install --save-dev electron electron-builder`

- [ ] **Step 3: Update package.json**

Set `"main": "src/main.js"` and add scripts:

```json
{
  "scripts": {
    "start": "electron .",
    "build": "electron-builder"
  },
  "build": {
    "appId": "com.visualizer.fractal",
    "productName": "Fractal Sound Visualizer",
    "files": ["src/**/*"],
    "win": {
      "target": "nsis"
    }
  }
}
```

- [ ] **Step 4: Create .gitignore**

```
node_modules/
dist/
.superpowers/
```

- [ ] **Step 5: Initialize git and commit**

```bash
git init
git add package.json .gitignore package-lock.json
git commit -m "chore: initialize project with Electron"
```

---

### Task 2: Electron Main Process

**Files:**
- Create: `src/main.js`

- [ ] **Step 1: Write main.js**

```javascript
const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    frame: false,
    backgroundColor: '#000000',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  app.quit();
});

ipcMain.handle('open-audio-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Audio Files', extensions: ['mp3', 'wav', 'ogg', 'flac'] }
    ]
  });
  if (result.canceled) return null;
  return result.filePaths[0];
});
```

- [ ] **Step 2: Write preload.js**

Create: `src/preload.js`

```javascript
const { contextBridge, ipcRenderer } = require('electron');
const fs = require('fs');

contextBridge.exposeInMainWorld('electronAPI', {
  openAudioFile: () => ipcRenderer.invoke('open-audio-file'),
  readAudioFile: (filePath) => {
    const buffer = fs.readFileSync(filePath);
    return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
  },
  minimize: () => ipcRenderer.send('minimize'),
  maximize: () => ipcRenderer.send('maximize'),
  close: () => ipcRenderer.send('close')
});
```

- [ ] **Step 3: Run to verify window opens**

Run: `npm start`
Expected: Black frameless window opens and closes cleanly.

- [ ] **Step 4: Commit**

```bash
git add src/main.js src/preload.js
git commit -m "feat: add Electron main process with frameless window"
```

---

### Task 3: HTML Shell & Canvas

**Files:**
- Create: `src/renderer/index.html`

- [ ] **Step 1: Write index.html**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Fractal Sound Visualizer</title>
  <link rel="stylesheet" href="ui/styles.css">
</head>
<body>
  <!-- Custom title bar -->
  <div id="titlebar">
    <span class="title">FRACTAL VISUALIZER</span>
    <div class="titlebar-buttons">
      <button id="btn-minimize">&#x2014;</button>
      <button id="btn-maximize">&#x25A1;</button>
      <button id="btn-close">&#x2715;</button>
    </div>
  </div>

  <!-- WebGL canvas -->
  <canvas id="gl-canvas"></canvas>

  <!-- Control panel sidebar -->
  <div id="control-panel" class="panel-open">
    <button id="panel-toggle" title="Toggle Controls">&#x2630;</button>

    <div class="panel-content">
      <!-- Audio Source -->
      <section class="control-section">
        <h3>AUDIO SOURCE</h3>
        <div class="source-toggle">
          <button id="btn-mic" class="source-btn active">MIC</button>
          <button id="btn-file" class="source-btn">FILE</button>
        </div>
        <div id="file-drop-zone" class="drop-zone">
          <span>Drop audio file here</span>
          <button id="btn-browse">Browse...</button>
        </div>
        <div id="playback-controls" class="hidden">
          <button id="btn-play-pause">&#x25B6;</button>
          <input type="range" id="seek-bar" min="0" max="10000" value="0">
          <span id="time-display">0:00 / 0:00</span>
        </div>
        <div class="volume-meter">
          <div id="volume-bar"></div>
        </div>
      </section>

      <!-- Sensitivity -->
      <section class="control-section">
        <h3>SENSITIVITY</h3>
        <label>Master
          <input type="range" id="sensitivity-master" min="0" max="200" value="100">
        </label>
        <label>Attack/Decay
          <input type="range" id="sensitivity-decay" min="1" max="100" value="50">
        </label>
        <label>Beat Threshold
          <input type="range" id="sensitivity-beat" min="1" max="100" value="50">
        </label>
        <details class="band-details">
          <summary>Per-Band</summary>
          <label>Sub-Bass <input type="range" id="band-0" min="0" max="200" value="100"></label>
          <label>Bass <input type="range" id="band-1" min="0" max="200" value="100"></label>
          <label>Low-Mid <input type="range" id="band-2" min="0" max="200" value="100"></label>
          <label>Mid <input type="range" id="band-3" min="0" max="200" value="100"></label>
          <label>Upper-Mid <input type="range" id="band-4" min="0" max="200" value="100"></label>
          <label>Presence <input type="range" id="band-5" min="0" max="200" value="100"></label>
          <label>Brilliance <input type="range" id="band-6" min="0" max="200" value="100"></label>
        </details>
      </section>

      <!-- Fractal -->
      <section class="control-section">
        <h3>FRACTAL</h3>
        <label>Min Iterations
          <input type="range" id="iter-min" min="10" max="200" value="50">
        </label>
        <label>Max Iterations
          <input type="range" id="iter-max" min="100" max="1000" value="500">
        </label>
        <label class="toggle-label">
          <input type="checkbox" id="auto-zoom" checked> Auto-Zoom
        </label>
        <label>Zoom Speed
          <input type="range" id="zoom-speed" min="1" max="100" value="50">
        </label>
      </section>

      <!-- Colors -->
      <section class="control-section">
        <h3>COLORS</h3>
        <label>Palette
          <select id="palette-select">
            <option value="cyberpunk-shaman">Cyberpunk Shaman</option>
            <option value="void-ritual">Void Ritual</option>
            <option value="neon-ceremony">Neon Ceremony</option>
            <option value="ember-spirit">Ember Spirit</option>
          </select>
        </label>
        <label>Color Speed
          <input type="range" id="color-speed" min="1" max="100" value="50">
        </label>
        <label>Glow Intensity
          <input type="range" id="glow-intensity" min="0" max="100" value="50">
        </label>
        <label>Background
          <input type="range" id="bg-darkness" min="0" max="100" value="80">
        </label>
      </section>

      <!-- Performance -->
      <section class="control-section">
        <h3>PERFORMANCE</h3>
        <label>Resolution
          <input type="range" id="resolution-scale" min="25" max="200" value="100">
        </label>
        <label class="toggle-label">
          <input type="checkbox" id="show-fps"> Show FPS
        </label>
        <div id="fps-counter" class="hidden">FPS: 60</div>
      </section>
    </div>
  </div>

  <script type="module" src="app.js"></script>
</body>
</html>
```

- [ ] **Step 2: Run to verify HTML loads**

Run: `npm start`
Expected: Window shows with canvas and control panel layout (unstyled).

- [ ] **Step 3: Commit**

```bash
git add src/renderer/index.html
git commit -m "feat: add HTML shell with canvas and control panel markup"
```

---

### Task 4: CSS Styling

**Files:**
- Create: `src/renderer/ui/styles.css`

- [ ] **Step 1: Write styles.css**

```css
/* Reset */
*, *::before, *::after {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

:root {
  --bg-primary: #000000;
  --bg-panel: rgba(10, 0, 30, 0.85);
  --border-neon: #ff00ff;
  --text-primary: #e0e0e0;
  --text-secondary: #888;
  --accent-cyan: #00ffff;
  --accent-magenta: #ff00ff;
  --accent-blue: #0066ff;
  --accent-yellow: #ffff00;
  --accent-green: #39ff14;
  --accent-red: #ff0033;
  --font-mono: 'Consolas', 'Courier New', monospace;
}

html, body {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--bg-primary);
  font-family: var(--font-mono);
  color: var(--text-primary);
  user-select: none;
}

/* Title bar */
#titlebar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
  background: rgba(0, 0, 0, 0.6);
  -webkit-app-region: drag;
  z-index: 1000;
}

#titlebar .title {
  font-size: 11px;
  letter-spacing: 3px;
  color: var(--accent-cyan);
  text-shadow: 0 0 8px var(--accent-cyan);
}

.titlebar-buttons {
  display: flex;
  gap: 2px;
  -webkit-app-region: no-drag;
}

.titlebar-buttons button {
  width: 36px;
  height: 32px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 12px;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.titlebar-buttons button:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
}

#btn-close:hover {
  background: var(--accent-red);
  color: white;
}

/* Canvas */
#gl-canvas {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
}

/* Control Panel */
#control-panel {
  position: fixed;
  top: 32px;
  right: 0;
  bottom: 0;
  width: 280px;
  background: var(--bg-panel);
  backdrop-filter: blur(12px);
  border-left: 1px solid var(--border-neon);
  box-shadow: -4px 0 20px rgba(255, 0, 255, 0.15);
  z-index: 100;
  transition: transform 0.3s ease;
  overflow-y: auto;
  overflow-x: hidden;
}

#control-panel:not(.panel-open) {
  transform: translateX(280px);
}

#control-panel::-webkit-scrollbar {
  width: 4px;
}

#control-panel::-webkit-scrollbar-track {
  background: transparent;
}

#control-panel::-webkit-scrollbar-thumb {
  background: var(--accent-magenta);
  border-radius: 2px;
}

#panel-toggle {
  position: absolute;
  left: -36px;
  top: 8px;
  width: 32px;
  height: 32px;
  border: 1px solid var(--border-neon);
  background: var(--bg-panel);
  color: var(--accent-cyan);
  font-size: 16px;
  cursor: pointer;
  border-radius: 4px 0 0 4px;
  transition: background 0.2s;
  backdrop-filter: blur(12px);
}

#panel-toggle:hover {
  background: rgba(255, 0, 255, 0.2);
}

.panel-content {
  padding: 12px;
}

/* Control sections */
.control-section {
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid rgba(255, 0, 255, 0.2);
}

.control-section:last-child {
  border-bottom: none;
}

.control-section h3 {
  font-size: 10px;
  letter-spacing: 3px;
  color: var(--accent-magenta);
  text-shadow: 0 0 6px var(--accent-magenta);
  margin-bottom: 10px;
}

/* Source toggle */
.source-toggle {
  display: flex;
  gap: 4px;
  margin-bottom: 8px;
}

.source-btn {
  flex: 1;
  padding: 6px;
  border: 1px solid var(--accent-cyan);
  background: transparent;
  color: var(--accent-cyan);
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 2px;
  cursor: pointer;
  transition: all 0.2s;
}

.source-btn.active {
  background: var(--accent-cyan);
  color: var(--bg-primary);
  box-shadow: 0 0 12px rgba(0, 255, 255, 0.4);
}

/* Drop zone */
.drop-zone {
  border: 1px dashed var(--text-secondary);
  padding: 16px;
  text-align: center;
  margin-bottom: 8px;
  transition: border-color 0.2s, background 0.2s;
  font-size: 11px;
  color: var(--text-secondary);
}

.drop-zone.drag-over {
  border-color: var(--accent-green);
  background: rgba(57, 255, 20, 0.05);
}

.drop-zone span {
  display: block;
  margin-bottom: 8px;
}

#btn-browse {
  padding: 4px 12px;
  border: 1px solid var(--accent-magenta);
  background: transparent;
  color: var(--accent-magenta);
  font-family: var(--font-mono);
  font-size: 10px;
  cursor: pointer;
  transition: all 0.2s;
}

#btn-browse:hover {
  background: rgba(255, 0, 255, 0.15);
}

/* Playback controls */
#playback-controls {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
}

#btn-play-pause {
  width: 28px;
  height: 28px;
  border: 1px solid var(--accent-cyan);
  background: transparent;
  color: var(--accent-cyan);
  cursor: pointer;
  font-size: 12px;
  flex-shrink: 0;
}

#time-display {
  font-size: 10px;
  color: var(--text-secondary);
  white-space: nowrap;
}

/* Volume meter */
.volume-meter {
  height: 4px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
  overflow: hidden;
}

#volume-bar {
  height: 100%;
  width: 0%;
  background: linear-gradient(90deg, var(--accent-cyan), var(--accent-green), var(--accent-yellow), var(--accent-red));
  transition: width 0.05s;
}

/* Sliders */
label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11px;
  color: var(--text-secondary);
  margin-bottom: 6px;
  gap: 8px;
}

input[type="range"] {
  -webkit-appearance: none;
  flex: 1;
  height: 4px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
  outline: none;
}

input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--accent-cyan);
  cursor: pointer;
  box-shadow: 0 0 6px var(--accent-cyan);
}

input[type="range"]:active::-webkit-slider-thumb {
  box-shadow: 0 0 12px var(--accent-cyan);
}

/* Seek bar special styling */
#seek-bar {
  flex: 1;
}

/* Select */
select {
  width: 100%;
  padding: 4px 8px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--accent-magenta);
  color: var(--text-primary);
  font-family: var(--font-mono);
  font-size: 11px;
  cursor: pointer;
}

select option {
  background: #1a0033;
}

/* Toggle */
.toggle-label {
  cursor: pointer;
}

input[type="checkbox"] {
  accent-color: var(--accent-magenta);
}

/* Band details */
.band-details {
  margin-top: 6px;
}

.band-details summary {
  font-size: 10px;
  color: var(--accent-cyan);
  cursor: pointer;
  letter-spacing: 1px;
}

.band-details label {
  font-size: 10px;
  margin-top: 4px;
}

/* FPS counter */
#fps-counter {
  font-size: 10px;
  color: var(--accent-green);
  text-shadow: 0 0 4px var(--accent-green);
}

/* Utilities */
.hidden {
  display: none !important;
}
```

- [ ] **Step 2: Run to verify styling**

Run: `npm start`
Expected: Dark themed control panel with neon accents, translucent background, properly styled sliders and buttons.

- [ ] **Step 3: Commit**

```bash
git add src/renderer/ui/styles.css
git commit -m "feat: add cyberpunk-styled control panel CSS"
```

---

## Chunk 2: Audio Engine

### Task 5: Smoothing Utility

**Files:**
- Create: `src/renderer/utils/smooth.js`

- [ ] **Step 1: Write smooth.js**

```javascript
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
```

- [ ] **Step 2: Commit**

```bash
git add src/renderer/utils/smooth.js
git commit -m "feat: add exponential smoothing utility"
```

---

### Task 6: Audio Engine Core

**Files:**
- Create: `src/renderer/audio/audio-engine.js`

- [ ] **Step 1: Write audio-engine.js**

```javascript
export class AudioEngine {
  constructor() {
    this.context = null;
    this.analyser = null;
    this.sourceNode = null;
    this.sourceType = 'mic'; // 'mic' or 'file'
    this.micStream = null;
    this.audioBuffer = null;
    this.isPlaying = false;
    this.startTime = 0;
    this.pauseTime = 0;
  }

  async init() {
    this.context = new AudioContext();
    this.analyser = this.context.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.4;
    this.analyser.connect(this.context.destination);
  }

  async connectMic() {
    this.disconnectSource();
    this.sourceType = 'mic';

    // Disconnect analyser from destination to prevent mic feedback
    try { this.analyser.disconnect(); } catch (e) {}

    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.sourceNode = this.context.createMediaStreamSource(this.micStream);
      this.sourceNode.connect(this.analyser);
      // Analyser NOT connected to destination — mic audio is analyzed only, not played back
    } catch (err) {
      console.error('Microphone access denied:', err);
      throw err;
    }
  }

  async loadFile(arrayBuffer) {
    this.audioBuffer = await this.context.decodeAudioData(arrayBuffer);
    return {
      duration: this.audioBuffer.duration,
      sampleRate: this.audioBuffer.sampleRate
    };
  }

  playFile() {
    if (!this.audioBuffer) return;
    this.disconnectSource();
    this.sourceType = 'file';

    // Reconnect analyser to destination for file playback
    this.analyser.connect(this.context.destination);

    this.sourceNode = this.context.createBufferSource();
    this.sourceNode.buffer = this.audioBuffer;
    this.sourceNode.connect(this.analyser);

    const offset = this.pauseTime;
    this.sourceNode.start(0, offset);
    this.startTime = this.context.currentTime - offset;
    this.isPlaying = true;

    this.sourceNode.onended = () => {
      this.isPlaying = false;
    };
  }

  pauseFile() {
    if (!this.isPlaying) return;
    this.pauseTime = this.context.currentTime - this.startTime;
    this.sourceNode.stop();
    this.isPlaying = false;
  }

  seekFile(time) {
    this.pauseTime = time;
    if (this.isPlaying) {
      this.playFile();
    }
  }

  getCurrentTime() {
    if (!this.isPlaying) return this.pauseTime;
    return this.context.currentTime - this.startTime;
  }

  getDuration() {
    return this.audioBuffer ? this.audioBuffer.duration : 0;
  }

  disconnectSource() {
    if (this.sourceNode) {
      try { this.sourceNode.disconnect(); } catch (e) {}
      if (this.sourceNode.stop) {
        try { this.sourceNode.stop(); } catch (e) {}
      }
      this.sourceNode = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach(t => t.stop());
      this.micStream = null;
    }
    this.isPlaying = false;
  }

  getAnalyser() {
    return this.analyser;
  }

  resume() {
    if (this.context && this.context.state === 'suspended') {
      return this.context.resume();
    }
  }

  destroy() {
    this.disconnectSource();
    if (this.context) {
      this.context.close();
    }
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/renderer/audio/audio-engine.js
git commit -m "feat: add audio engine with mic and file source support"
```

---

### Task 7: Frequency Band Analyzer

**Files:**
- Create: `src/renderer/audio/analyzer.js`

- [ ] **Step 1: Write analyzer.js**

```javascript
export class Analyzer {
  constructor(analyserNode) {
    this.analyser = analyserNode;
    this.fftSize = analyserNode.fftSize;
    this.freqData = new Uint8Array(analyserNode.frequencyBinCount);
    this.timeData = new Uint8Array(analyserNode.fftSize);
    this.sampleRate = analyserNode.context.sampleRate;
    this.binSize = this.sampleRate / this.fftSize;

    // 7 frequency bands: sub-bass, bass, low-mid, mid, upper-mid, presence, brilliance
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

    // Band energies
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

    // Overall energy (RMS from time domain)
    let rms = 0;
    for (let i = 0; i < this.timeData.length; i++) {
      const sample = (this.timeData[i] - 128) / 128;
      rms += sample * sample;
    }
    rms = Math.sqrt(rms / this.timeData.length);

    // Spectral centroid
    let weightedSum = 0;
    let totalEnergy = 0;
    for (let i = 0; i < this.freqData.length; i++) {
      const energy = this.freqData[i] / 255;
      weightedSum += i * this.binSize * energy;
      totalEnergy += energy;
    }
    const spectralCentroid = totalEnergy > 0
      ? (weightedSum / totalEnergy) / 20000  // normalize to 0-1
      : 0;

    // Spectral flux (onset strength)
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
      overallEnergy: Math.min(rms * 3, 1), // scale up for visibility
      spectralCentroid,
      onsetStrength
    };
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/renderer/audio/analyzer.js
git commit -m "feat: add frequency band analyzer with spectral features"
```

---

### Task 8: Beat Detector

**Files:**
- Create: `src/renderer/audio/beat-detector.js`

- [ ] **Step 1: Write beat-detector.js**

```javascript
export class BeatDetector {
  constructor(bandCount = 7, historySize = 43) {
    this.bandCount = bandCount;
    this.historySize = historySize;
    this.threshold = 1.3;

    // Rolling energy history per band
    this.history = [];
    for (let i = 0; i < bandCount; i++) {
      this.history.push(new Float32Array(historySize));
    }
    this.historyIndex = 0;

    this.beats = new Array(bandCount).fill(false);
    this.beatHold = new Float32Array(bandCount); // decaying beat intensity
  }

  detect(bandEnergies) {
    for (let b = 0; b < this.bandCount; b++) {
      const energy = bandEnergies[b];

      // Store in history
      this.history[b][this.historyIndex] = energy;

      // Calculate average energy for this band
      let avg = 0;
      for (let i = 0; i < this.historySize; i++) {
        avg += this.history[b][i];
      }
      avg /= this.historySize;

      // Beat if current energy exceeds average by threshold
      this.beats[b] = energy > avg * this.threshold && energy > 0.05;

      // Beat hold (decaying flash)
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
    // value: 0-1 slider, maps to 1.1 - 2.0 threshold
    this.threshold = 1.1 + value * 0.9;
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/renderer/audio/beat-detector.js
git commit -m "feat: add per-band beat detector with energy history"
```

---

### Task 9: File Loader

**Files:**
- Create: `src/renderer/audio/file-loader.js`

- [ ] **Step 1: Write file-loader.js**

```javascript
export class FileLoader {
  constructor(audioEngine) {
    this.engine = audioEngine;
  }

  async loadFromPath(filePath) {
    // Use preload's Node.js fs to read file (avoids file:// URL issues on Windows)
    const arrayBuffer = window.electronAPI.readAudioFile(filePath);
    return this.engine.loadFile(arrayBuffer);
  }

  async loadFromDrop(file) {
    const arrayBuffer = await file.arrayBuffer();
    return this.engine.loadFile(arrayBuffer);
  }

  getFileName(filePath) {
    return filePath.split(/[/\\]/).pop();
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/renderer/audio/file-loader.js
git commit -m "feat: add audio file loader for drag-drop and file dialog"
```

---

## Chunk 3: WebGL Renderer & Shaders

### Task 10: Vertex Shader

**Files:**
- Create: `src/renderer/gl/shaders/quad.vert`

- [ ] **Step 1: Write quad.vert**

```glsl
#version 300 es
in vec2 a_position;
out vec2 v_uv;

void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
```

- [ ] **Step 2: Commit**

```bash
git add src/renderer/gl/shaders/quad.vert
git commit -m "feat: add fullscreen quad vertex shader"
```

---

### Task 11: Mandelbrot Fragment Shader

**Files:**
- Create: `src/renderer/gl/shaders/mandelbrot.frag`

- [ ] **Step 1: Write mandelbrot.frag**

```glsl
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

  // Smooth interpolation
  f = f * f * (3.0 - 2.0 * f);
  return mix(u_palette[i0], u_palette[i1], f);
}

void main() {
  vec2 uv = v_uv - 0.5;
  float aspect = u_resolution.x / u_resolution.y;
  uv.x *= aspect;

  // Apply rotation
  uv = rotate2d(u_rotation) * uv;

  // Apply zoom and center
  vec2 c = uv / u_zoom + u_center;

  // Mandelbrot iteration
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
      // Smooth iteration count
      smoothIter = float(i) - log2(log2(dot(z, z))) + 4.0;
      break;
    }
    iter = i + 1;
  }

  vec3 color;

  if (iter >= iMaxIter) {
    // Interior: pulsing glow based on energy
    float pulse = sin(u_time * 2.0) * 0.3 + 0.7;
    float interiorGlow = u_energy * pulse * 0.4;
    color = u_palette[0] * interiorGlow;

    // Beat flash on interior
    float beatFlash = u_beatHold[0] * 0.3;
    color += u_palette[1] * beatFlash;
  } else {
    // Exterior: color based on iteration count
    float t = smoothIter / maxIter;

    // Audio-driven color cycling
    t = fract(t * (3.0 + u_energy * 5.0) + u_colorOffset + u_time * u_colorSpeed * 0.1);

    // Spectral centroid shifts color temperature
    t = fract(t + u_spectralCentroid * 0.3);

    color = getPaletteColor(t);

    // Intensity based on distance from set boundary
    float edgeDist = smoothIter / maxIter;
    float intensity = 1.0 - pow(edgeDist, 0.5);

    // High frequency shimmer on edges
    float shimmer = 1.0 + u_bands[5] * sin(smoothIter * 10.0 + u_time * 5.0) * 0.3;
    float hiShimmer = 1.0 + u_bands[6] * sin(smoothIter * 20.0 + u_time * 8.0) * 0.2;

    color *= intensity * shimmer * hiShimmer;

    // Glow effect (bloom simulation)
    float glow = exp(-edgeDist * 3.0) * u_glowIntensity;
    color += getPaletteColor(fract(t + 0.3)) * glow;

    // Beat color flash
    float beatFlash = u_beatHold[0] * 0.15 + u_beatHold[3] * 0.1;
    color = mix(color, 1.0 - color, beatFlash * 0.3);

    // Onset explosion brightness
    color *= 1.0 + u_onsetStrength * 0.5;
  }

  // Background darkness
  color *= u_bgDarkness;

  // Vignette
  float vignette = 1.0 - length(v_uv - 0.5) * 0.8;
  color *= vignette;

  fragColor = vec4(color, 1.0);
}
```

- [ ] **Step 2: Commit**

```bash
git add src/renderer/gl/shaders/mandelbrot.frag
git commit -m "feat: add Mandelbrot fragment shader with audio-reactive coloring"
```

---

### Task 12: WebGL Renderer

**Files:**
- Create: `src/renderer/gl/renderer.js`

- [ ] **Step 1: Write renderer.js**

```javascript
export class GLRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      preserveDrawingBuffer: false
    });

    if (!this.gl) {
      throw new Error('WebGL 2 not supported');
    }

    this.program = null;
    this.uniformLocations = {};
    this.resolutionScale = 1.0;

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  async init() {
    const vertSrc = await this.loadShader('gl/shaders/quad.vert');
    const fragSrc = await this.loadShader('gl/shaders/mandelbrot.frag');
    this.program = this.createProgram(vertSrc, fragSrc);
    this.setupQuad();
    this.cacheUniformLocations();
  }

  async loadShader(path) {
    const resp = await fetch(path);
    return resp.text();
  }

  createProgram(vertSrc, fragSrc) {
    const gl = this.gl;
    const vert = this.compileShader(gl.VERTEX_SHADER, vertSrc);
    const frag = this.compileShader(gl.FRAGMENT_SHADER, fragSrc);

    const program = gl.createProgram();
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(program);
      gl.deleteProgram(program);
      throw new Error('Program link failed: ' + log);
    }

    gl.deleteShader(vert);
    gl.deleteShader(frag);
    return program;
  }

  compileShader(type, source) {
    const gl = this.gl;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error('Shader compile failed: ' + log);
    }
    return shader;
  }

  setupQuad() {
    const gl = this.gl;
    const vertices = new Float32Array([
      -1, -1,  1, -1,  -1, 1,
      -1,  1,  1, -1,   1, 1
    ]);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(this.program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
  }

  cacheUniformLocations() {
    const gl = this.gl;
    const names = [
      'u_energy', 'u_spectralCentroid', 'u_onsetStrength',
      'u_center', 'u_zoom', 'u_rotation',
      'u_iterMin', 'u_iterMax', 'u_escapeRadius',
      'u_time', 'u_resolution',
      'u_paletteSize', 'u_colorSpeed', 'u_colorOffset',
      'u_glowIntensity', 'u_bgDarkness'
    ];

    for (const name of names) {
      this.uniformLocations[name] = gl.getUniformLocation(this.program, name);
    }

    // Array uniforms
    for (let i = 0; i < 7; i++) {
      this.uniformLocations[`u_bands[${i}]`] = gl.getUniformLocation(this.program, `u_bands[${i}]`);
      this.uniformLocations[`u_beatHold[${i}]`] = gl.getUniformLocation(this.program, `u_beatHold[${i}]`);
    }
    for (let i = 0; i < 8; i++) {
      this.uniformLocations[`u_palette[${i}]`] = gl.getUniformLocation(this.program, `u_palette[${i}]`);
    }
  }

  setUniforms(uniforms) {
    const gl = this.gl;
    gl.useProgram(this.program);

    // Scalars
    gl.uniform1f(this.uniformLocations.u_energy, uniforms.energy);
    gl.uniform1f(this.uniformLocations.u_spectralCentroid, uniforms.spectralCentroid);
    gl.uniform1f(this.uniformLocations.u_onsetStrength, uniforms.onsetStrength);
    gl.uniform2f(this.uniformLocations.u_center, uniforms.center[0], uniforms.center[1]);
    gl.uniform1f(this.uniformLocations.u_zoom, uniforms.zoom);
    gl.uniform1f(this.uniformLocations.u_rotation, uniforms.rotation);
    gl.uniform1f(this.uniformLocations.u_iterMin, uniforms.iterMin);
    gl.uniform1f(this.uniformLocations.u_iterMax, uniforms.iterMax);
    gl.uniform1f(this.uniformLocations.u_escapeRadius, uniforms.escapeRadius);
    gl.uniform1f(this.uniformLocations.u_time, uniforms.time);
    gl.uniform2f(this.uniformLocations.u_resolution, this.canvas.width, this.canvas.height);
    gl.uniform1i(this.uniformLocations.u_paletteSize, uniforms.paletteSize);
    gl.uniform1f(this.uniformLocations.u_colorSpeed, uniforms.colorSpeed);
    gl.uniform1f(this.uniformLocations.u_colorOffset, uniforms.colorOffset);
    gl.uniform1f(this.uniformLocations.u_glowIntensity, uniforms.glowIntensity);
    gl.uniform1f(this.uniformLocations.u_bgDarkness, uniforms.bgDarkness);

    // Arrays
    for (let i = 0; i < 7; i++) {
      gl.uniform1f(this.uniformLocations[`u_bands[${i}]`], uniforms.bands[i]);
      gl.uniform1f(this.uniformLocations[`u_beatHold[${i}]`], uniforms.beatHold[i]);
    }
    for (let i = 0; i < uniforms.paletteSize; i++) {
      const c = uniforms.palette[i];
      gl.uniform3f(this.uniformLocations[`u_palette[${i}]`], c[0], c[1], c[2]);
    }
  }

  render() {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  resize() {
    const dpr = window.devicePixelRatio * this.resolutionScale;
    this.canvas.width = window.innerWidth * dpr;
    this.canvas.height = window.innerHeight * dpr;
  }

  setResolutionScale(scale) {
    this.resolutionScale = scale;
    this.resize();
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/renderer/gl/renderer.js
git commit -m "feat: add WebGL renderer with shader compilation and uniform management"
```

---

### Task 13: Uniforms Mapper

**Files:**
- Create: `src/renderer/gl/uniforms.js`

- [ ] **Step 1: Write uniforms.js**

```javascript
import { Smoother } from '../utils/smooth.js';

export class UniformMapper {
  constructor() {
    this.bandSmoother = new Smoother(7, 0.6, 0.92);
    this.energySmoother = new Smoother(1, 0.7, 0.95);
    this.centroidSmoother = new Smoother(1, 0.5, 0.95);

    this.time = 0;
    this.zoom = 0.0001; // start as tiny seed
    this.targetZoom = 0.5;
    this.rotation = 0;
    this.colorOffset = 0;
    this.center = [-0.5, 0];
    this.escapeRadius = 4.0;

    // Control panel values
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

    // Apply band multipliers
    const scaledBands = new Float32Array(7);
    for (let i = 0; i < 7; i++) {
      scaledBands[i] = audioFeatures.bands[i] * this.settings.bandMultipliers[i] * sens;
    }

    // Smooth values
    const bands = this.bandSmoother.update(scaledBands);
    const energy = this.energySmoother.update([audioFeatures.overallEnergy * sens])[0];
    const centroid = this.centroidSmoother.update([audioFeatures.spectralCentroid])[0];

    // Zoom: grows from seed based on accumulated energy
    if (this.settings.autoZoom) {
      this.targetZoom = 0.3 + energy * 2.0;
      // Bass pulse on zoom
      const bassPulse = 1.0 + bands[0] * 0.3 + beatData.beatHold[0] * 0.2;
      this.zoom += (this.targetZoom * bassPulse - this.zoom) * 0.02 * this.settings.zoomSpeed;
    }

    // Rotation from bass
    this.rotation += bands[1] * 0.003 * this.settings.zoomSpeed;

    // Color offset from mid frequencies
    this.colorOffset += bands[3] * 0.01 * this.settings.colorSpeed;

    // Escape radius modulation from onset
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
    // attackDecay: 0-1 slider
    const attack = 0.3 + attackDecay * 0.6;
    const decay = 0.85 + attackDecay * 0.14;
    this.bandSmoother.setAttack(attack);
    this.bandSmoother.setDecay(decay);
    this.energySmoother.setAttack(attack);
    this.energySmoother.setDecay(decay);
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/renderer/gl/uniforms.js
git commit -m "feat: add uniform mapper with audio-to-shader parameter mapping"
```

---

### Task 14: Interesting Coordinates

**Files:**
- Create: `src/renderer/utils/coordinates.js`

- [ ] **Step 1: Write coordinates.js**

```javascript
// Pre-computed visually interesting Mandelbrot coordinates
// Each entry: [centerX, centerY, description]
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
    this.dwellThreshold = 8; // seconds before auto-moving
  }

  update(dt, beatDetected) {
    this.dwellTime += dt;

    // Jump to new point on strong beat (with cooldown)
    if (beatDetected && this.dwellTime > 2.0) {
      this.nextPoint();
    }

    // Auto-advance if dwelling too long
    if (this.dwellTime > this.dwellThreshold) {
      this.nextPoint();
    }

    // Smooth interpolation to target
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
    this.dwellThreshold = 12 - speed * 8; // faster speed = shorter dwell
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/renderer/utils/coordinates.js
git commit -m "feat: add Mandelbrot coordinate navigator with interesting points"
```

---

## Chunk 4: Palette System & UI Controls

### Task 15: Palette Definitions

**Files:**
- Create: `src/renderer/ui/palette.js`

- [ ] **Step 1: Write palette.js**

```javascript
// Colors as [r, g, b] normalized 0-1
function hex(h) {
  return [
    parseInt(h.slice(1, 3), 16) / 255,
    parseInt(h.slice(3, 5), 16) / 255,
    parseInt(h.slice(5, 7), 16) / 255
  ];
}

export const palettes = {
  'cyberpunk-shaman': {
    name: 'Cyberpunk Shaman',
    colors: [
      hex('#000000'),
      hex('#1a0033'),
      hex('#0066ff'),
      hex('#00ffff'),
      hex('#39ff14'),
      hex('#ffff00'),
      hex('#ff00ff'),
      hex('#ff0033'),
    ]
  },
  'void-ritual': {
    name: 'Void Ritual',
    colors: [
      hex('#050010'),
      hex('#1a0044'),
      hex('#4a00e0'),
      hex('#7b2fff'),
      hex('#00f5d4'),
      hex('#008080'),
      hex('#2d0050'),
      hex('#0066aa'),
    ]
  },
  'neon-ceremony': {
    name: 'Neon Ceremony',
    colors: [
      hex('#ff0000'),
      hex('#ff6600'),
      hex('#ffff00'),
      hex('#39ff14'),
      hex('#00ffff'),
      hex('#0066ff'),
      hex('#ff00ff'),
      hex('#ff0066'),
    ]
  },
  'ember-spirit': {
    name: 'Ember Spirit',
    colors: [
      hex('#0a0005'),
      hex('#2d0020'),
      hex('#660000'),
      hex('#cc3300'),
      hex('#ff6600'),
      hex('#ffaa00'),
      hex('#ffdd44'),
      hex('#ff4488'),
    ]
  }
};

export function getPalette(name) {
  return palettes[name] || palettes['cyberpunk-shaman'];
}

export function getPaletteNames() {
  return Object.keys(palettes);
}
```

- [ ] **Step 2: Commit**

```bash
git add src/renderer/ui/palette.js
git commit -m "feat: add color palette definitions for 4 presets"
```

---

### Task 16: Control Panel Logic

**Files:**
- Create: `src/renderer/ui/controls.js`

- [ ] **Step 1: Write controls.js**

```javascript
import { getPalette } from './palette.js';

export class Controls {
  constructor() {
    this.callbacks = {};
    this.elements = {};
    this.isPanelOpen = true;
  }

  init() {
    // Cache DOM elements
    this.elements = {
      panel: document.getElementById('control-panel'),
      panelToggle: document.getElementById('panel-toggle'),
      btnMic: document.getElementById('btn-mic'),
      btnFile: document.getElementById('btn-file'),
      fileDropZone: document.getElementById('file-drop-zone'),
      btnBrowse: document.getElementById('btn-browse'),
      playbackControls: document.getElementById('playback-controls'),
      btnPlayPause: document.getElementById('btn-play-pause'),
      seekBar: document.getElementById('seek-bar'),
      timeDisplay: document.getElementById('time-display'),
      volumeBar: document.getElementById('volume-bar'),
      sensitivityMaster: document.getElementById('sensitivity-master'),
      sensitivityDecay: document.getElementById('sensitivity-decay'),
      sensitivityBeat: document.getElementById('sensitivity-beat'),
      iterMin: document.getElementById('iter-min'),
      iterMax: document.getElementById('iter-max'),
      autoZoom: document.getElementById('auto-zoom'),
      zoomSpeed: document.getElementById('zoom-speed'),
      paletteSelect: document.getElementById('palette-select'),
      colorSpeed: document.getElementById('color-speed'),
      glowIntensity: document.getElementById('glow-intensity'),
      bgDarkness: document.getElementById('bg-darkness'),
      resolutionScale: document.getElementById('resolution-scale'),
      showFps: document.getElementById('show-fps'),
      fpsCounter: document.getElementById('fps-counter'),
      btnMinimize: document.getElementById('btn-minimize'),
      btnMaximize: document.getElementById('btn-maximize'),
      btnClose: document.getElementById('btn-close'),
    };

    this.bindEvents();
    return this.getCurrentSettings();
  }

  bindEvents() {
    const el = this.elements;

    // Panel toggle
    el.panelToggle.addEventListener('click', () => {
      this.isPanelOpen = !this.isPanelOpen;
      el.panel.classList.toggle('panel-open', this.isPanelOpen);
    });

    // Source selection
    el.btnMic.addEventListener('click', () => {
      el.btnMic.classList.add('active');
      el.btnFile.classList.remove('active');
      el.playbackControls.classList.add('hidden');
      this.emit('source-change', 'mic');
    });

    el.btnFile.addEventListener('click', () => {
      el.btnFile.classList.add('active');
      el.btnMic.classList.remove('active');
      this.emit('source-change', 'file');
    });

    // File drop
    el.fileDropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      el.fileDropZone.classList.add('drag-over');
    });

    el.fileDropZone.addEventListener('dragleave', () => {
      el.fileDropZone.classList.remove('drag-over');
    });

    el.fileDropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      el.fileDropZone.classList.remove('drag-over');
      const file = e.dataTransfer.files[0];
      if (file) this.emit('file-drop', file);
    });

    el.btnBrowse.addEventListener('click', () => {
      this.emit('browse-file');
    });

    // Playback
    el.btnPlayPause.addEventListener('click', () => {
      this.emit('play-pause');
    });

    el.seekBar.addEventListener('input', () => {
      this.emit('seek', parseFloat(el.seekBar.value) / 10000);
    });

    // Sliders - emit settings on any change
    const sliderEvents = [
      ['sensitivityMaster', 'sensitivity'],
      ['sensitivityDecay', 'decay'],
      ['sensitivityBeat', 'beat-threshold'],
      ['iterMin', 'iter-min'],
      ['iterMax', 'iter-max'],
      ['zoomSpeed', 'zoom-speed'],
      ['colorSpeed', 'color-speed'],
      ['glowIntensity', 'glow-intensity'],
      ['bgDarkness', 'bg-darkness'],
      ['resolutionScale', 'resolution-scale'],
    ];

    for (const [elName, eventName] of sliderEvents) {
      el[elName].addEventListener('input', () => {
        this.emit('setting-change', this.getCurrentSettings());
      });
    }

    // Per-band sliders
    for (let i = 0; i < 7; i++) {
      const bandEl = document.getElementById(`band-${i}`);
      if (bandEl) {
        bandEl.addEventListener('input', () => {
          this.emit('setting-change', this.getCurrentSettings());
        });
      }
    }

    // Checkboxes
    el.autoZoom.addEventListener('change', () => {
      this.emit('setting-change', this.getCurrentSettings());
    });

    el.showFps.addEventListener('change', () => {
      el.fpsCounter.classList.toggle('hidden', !el.showFps.checked);
    });

    // Palette
    el.paletteSelect.addEventListener('change', () => {
      this.emit('setting-change', this.getCurrentSettings());
    });

    // Window controls
    el.btnMinimize.addEventListener('click', () => this.emit('minimize'));
    el.btnMaximize.addEventListener('click', () => this.emit('maximize'));
    el.btnClose.addEventListener('click', () => this.emit('close'));
  }

  getCurrentSettings() {
    const el = this.elements;
    const palette = getPalette(el.paletteSelect.value);
    const bandMultipliers = new Float32Array(7);
    for (let i = 0; i < 7; i++) {
      const bandEl = document.getElementById(`band-${i}`);
      bandMultipliers[i] = bandEl ? parseFloat(bandEl.value) / 100 : 1.0;
    }

    return {
      sensitivity: parseFloat(el.sensitivityMaster.value) / 100,
      bandMultipliers,
      iterMin: parseFloat(el.iterMin.value),
      iterMax: parseFloat(el.iterMax.value),
      autoZoom: el.autoZoom.checked,
      zoomSpeed: parseFloat(el.zoomSpeed.value) / 50,
      colorSpeed: parseFloat(el.colorSpeed.value) / 50,
      glowIntensity: parseFloat(el.glowIntensity.value) / 100,
      bgDarkness: parseFloat(el.bgDarkness.value) / 100,
      palette: palette.colors,
      paletteSize: palette.colors.length,
      resolutionScale: parseFloat(el.resolutionScale.value) / 100,
    };
  }

  updatePlaybackTime(current, duration) {
    this.elements.seekBar.value = (current / duration) * 10000;
    this.elements.timeDisplay.textContent = `${this.formatTime(current)} / ${this.formatTime(duration)}`;
  }

  showPlaybackControls() {
    this.elements.playbackControls.classList.remove('hidden');
  }

  setPlayButton(isPlaying) {
    this.elements.btnPlayPause.textContent = isPlaying ? '\u23F8' : '\u25B6';
  }

  updateVolumeMeter(level) {
    this.elements.volumeBar.style.width = `${level * 100}%`;
  }

  updateFps(fps) {
    this.elements.fpsCounter.textContent = `FPS: ${fps}`;
  }

  formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  on(event, callback) {
    if (!this.callbacks[event]) this.callbacks[event] = [];
    this.callbacks[event].push(callback);
  }

  emit(event, data) {
    if (this.callbacks[event]) {
      this.callbacks[event].forEach(cb => cb(data));
    }
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/renderer/ui/controls.js
git commit -m "feat: add control panel logic with event system"
```

---

## Chunk 5: App Entry Point & Integration

### Task 17: App Entry Point

**Files:**
- Create: `src/renderer/app.js`

- [ ] **Step 1: Write app.js**

```javascript
import { AudioEngine } from './audio/audio-engine.js';
import { Analyzer } from './audio/analyzer.js';
import { BeatDetector } from './audio/beat-detector.js';
import { FileLoader } from './audio/file-loader.js';
import { GLRenderer } from './gl/renderer.js';
import { UniformMapper } from './gl/uniforms.js';
import { Controls } from './ui/controls.js';
import { CoordinateNavigator } from './utils/coordinates.js';

class App {
  constructor() {
    this.audioEngine = new AudioEngine();
    this.analyzer = null;
    this.beatDetector = new BeatDetector();
    this.fileLoader = null;
    this.glRenderer = null;
    this.uniformMapper = new UniformMapper();
    this.controls = new Controls();
    this.navigator = new CoordinateNavigator();
    this.isRunning = false;
    this.lastTime = 0;
    this.fpsFrames = 0;
    this.fpsTime = 0;
    this.mouseDown = false;
    this.lastMouse = [0, 0];
  }

  async init() {
    // Init WebGL
    const canvas = document.getElementById('gl-canvas');
    this.glRenderer = new GLRenderer(canvas);
    await this.glRenderer.init();

    // Init audio
    await this.audioEngine.init();
    this.analyzer = new Analyzer(this.audioEngine.getAnalyser());
    this.fileLoader = new FileLoader(this.audioEngine);

    // Init controls
    const settings = this.controls.init();
    this.uniformMapper.updateSettings(settings);

    // Bind control events
    this.bindControls();

    // Bind mouse events for manual pan/zoom
    this.bindMouse(canvas);

    // Start with mic by default
    try {
      await this.audioEngine.connectMic();
    } catch (e) {
      console.warn('Mic unavailable, waiting for file input');
    }

    // Start render loop
    this.isRunning = true;
    this.lastTime = performance.now() / 1000;
    requestAnimationFrame((t) => this.loop(t));
  }

  bindControls() {
    this.controls.on('source-change', async (source) => {
      await this.audioEngine.resume();
      if (source === 'mic') {
        try {
          await this.audioEngine.connectMic();
        } catch (e) {
          console.error('Mic access failed:', e);
        }
      }
    });

    this.controls.on('file-drop', async (file) => {
      await this.audioEngine.resume();
      const info = await this.fileLoader.loadFromDrop(file);
      this.controls.showPlaybackControls();
      this.audioEngine.playFile();
      this.controls.setPlayButton(true);
    });

    this.controls.on('browse-file', async () => {
      if (!window.electronAPI) return;
      const filePath = await window.electronAPI.openAudioFile();
      if (!filePath) return;
      await this.audioEngine.resume();
      await this.fileLoader.loadFromPath(filePath);
      this.controls.showPlaybackControls();
      this.audioEngine.playFile();
      this.controls.setPlayButton(true);
    });

    this.controls.on('play-pause', () => {
      if (this.audioEngine.isPlaying) {
        this.audioEngine.pauseFile();
        this.controls.setPlayButton(false);
      } else {
        this.audioEngine.playFile();
        this.controls.setPlayButton(true);
      }
    });

    this.controls.on('seek', (fraction) => {
      const time = fraction * this.audioEngine.getDuration();
      this.audioEngine.seekFile(time);
    });

    this.controls.on('setting-change', (settings) => {
      this.uniformMapper.updateSettings(settings);
      this.glRenderer.setResolutionScale(settings.resolutionScale);
      this.navigator.setSpeed(settings.zoomSpeed);
    });

    this.controls.on('minimize', () => {
      if (window.electronAPI?.minimize) window.electronAPI.minimize();
    });
    this.controls.on('maximize', () => {
      if (window.electronAPI?.maximize) window.electronAPI.maximize();
    });
    this.controls.on('close', () => {
      if (window.electronAPI?.close) window.electronAPI.close();
    });
  }

  bindMouse(canvas) {
    canvas.addEventListener('wheel', (e) => {
      if (this.uniformMapper.settings.autoZoom) return;
      e.preventDefault();
      const zoomDelta = e.deltaY > 0 ? 0.9 : 1.1;
      this.uniformMapper.setZoom(this.uniformMapper.zoom * zoomDelta);
    }, { passive: false });

    canvas.addEventListener('mousedown', (e) => {
      if (this.uniformMapper.settings.autoZoom) return;
      this.mouseDown = true;
      this.lastMouse = [e.clientX, e.clientY];
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.mouseDown) return;
      const dx = (e.clientX - this.lastMouse[0]) / window.innerWidth;
      const dy = (e.clientY - this.lastMouse[1]) / window.innerHeight;
      const zoom = this.uniformMapper.zoom;
      this.uniformMapper.setCenter(
        this.uniformMapper.center[0] - dx / zoom,
        this.uniformMapper.center[1] + dy / zoom
      );
      this.lastMouse = [e.clientX, e.clientY];
    });

    window.addEventListener('mouseup', () => {
      this.mouseDown = false;
    });
  }

  loop(timestamp) {
    if (!this.isRunning) return;

    const now = timestamp / 1000;
    const dt = Math.min(now - this.lastTime, 0.1); // cap delta
    this.lastTime = now;

    // Audio analysis
    const audioFeatures = this.analyzer.analyze();
    const beatData = this.beatDetector.detect(audioFeatures.bands);

    // Update volume meter
    this.controls.updateVolumeMeter(audioFeatures.overallEnergy);

    // Update playback time
    if (this.audioEngine.sourceType === 'file' && this.audioEngine.isPlaying) {
      this.controls.updatePlaybackTime(
        this.audioEngine.getCurrentTime(),
        this.audioEngine.getDuration()
      );
    }

    // Navigate to interesting coordinates
    if (this.uniformMapper.settings.autoZoom) {
      const strongBeat = beatData.beats[0] || beatData.beats[1]; // kick or bass beat
      const center = this.navigator.update(dt, strongBeat);
      this.uniformMapper.setCenter(center[0], center[1]);
    }

    // Map audio to shader uniforms
    const uniforms = this.uniformMapper.update(audioFeatures, beatData, dt);

    // Render
    this.glRenderer.setUniforms(uniforms);
    this.glRenderer.render();

    // FPS counter
    this.fpsFrames++;
    this.fpsTime += dt;
    if (this.fpsTime >= 1.0) {
      this.controls.updateFps(Math.round(this.fpsFrames / this.fpsTime));
      this.fpsFrames = 0;
      this.fpsTime = 0;
    }

    requestAnimationFrame((t) => this.loop(t));
  }
}

// Boot
const app = new App();
app.init().catch(err => {
  console.error('Failed to initialize:', err);
  document.body.innerHTML = `<div style="color:#ff0033;padding:40px;font-family:monospace;">
    <h2>Initialization Error</h2>
    <p>${err.message}</p>
    <p>Make sure your browser supports WebGL 2.</p>
  </div>`;
});
```

- [ ] **Step 2: Run the full app**

Run: `npm start`
Expected: Window opens, Mandelbrot fractal renders, mic input drives visual changes. Control panel works.

- [ ] **Step 3: Commit**

```bash
git add src/renderer/app.js
git commit -m "feat: add app entry point wiring audio, renderer, and controls"
```

---

### Task 18: Add Window Control IPC Handlers

**Files:**
- Modify: `src/main.js`

Note: The preload.js already exposes minimize/maximize/close from Task 2.

- [ ] **Step 1: Add IPC handlers to main.js**

Add before `app.on('window-all-closed', ...)`:

```javascript
ipcMain.on('minimize', () => mainWindow.minimize());
ipcMain.on('maximize', () => {
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow.maximize();
  }
});
ipcMain.on('close', () => mainWindow.close());
```

- [ ] **Step 2: Commit**

```bash
git add src/main.js
git commit -m "feat: add window control IPC handlers"
```

---

### Task 19: Final Integration Test

- [ ] **Step 1: Run the app**

Run: `npm start`

- [ ] **Step 2: Test mic input**

Verify: Play music near the mic. Fractal should respond — zoom changes, colors cycle, beats cause visual pulses.

- [ ] **Step 3: Test file input**

Click Browse or drag an audio file. Verify playback controls appear, audio plays, fractal responds to the file's audio.

- [ ] **Step 4: Test controls**

Verify each control section works:
- Sensitivity slider changes responsiveness
- Iteration sliders affect detail level
- Auto-zoom toggle enables/disables manual pan/zoom
- Palette dropdown changes colors
- Resolution slider affects render quality
- FPS toggle shows counter
- Window buttons minimize/maximize/close

- [ ] **Step 5: Test seed behavior**

Stop all audio. Verify fractal shrinks to minimal glowing point. Start audio again — fractal grows.

- [ ] **Step 6: Final commit**

```bash
git add -A
git commit -m "feat: complete fractal sound visualizer v1"
```
