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
    this.cameraStream = null;
  }

  async init() {
    const canvas = document.getElementById('gl-canvas');
    this.glRenderer = new GLRenderer(canvas);
    await this.glRenderer.init();

    await this.audioEngine.init();
    this.analyzer = new Analyzer(this.audioEngine.getAnalyser());
    this.fileLoader = new FileLoader(this.audioEngine);

    const settings = this.controls.init();
    this.uniformMapper.updateSettings(settings);

    this.bindControls();
    this.bindMouse(canvas);

    try {
      await this.audioEngine.connectMic();
    } catch (e) {
      console.warn('Mic unavailable, waiting for file input');
    }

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
      this.uniformMapper.setSmoothing(settings.attackDecay);
      this.beatDetector.setThreshold(settings.beatThreshold);
      this.glRenderer.setResolutionScale(settings.resolutionScale);
      this.navigator.setSpeed(settings.zoomSpeed);
    });

    this.controls.on('theme-change', (theme) => {
      this.glRenderer.switchProgram(theme);
    });

    this.controls.on('camera-test', async () => {
      const preview = document.getElementById('camera-preview');
      const previewVideo = document.getElementById('camera-preview-video');
      const status = document.getElementById('camera-status');
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        previewVideo.srcObject = stream;
        preview.classList.remove('hidden');
        status.textContent = 'Camera OK';
        status.classList.remove('error');
        // Store stream for reuse if user toggles overlay
        this.cameraStream = stream;
      } catch (e) {
        preview.classList.remove('hidden');
        status.textContent = 'Camera Error: ' + e.message;
        status.classList.add('error');
        console.error('Camera test failed:', e);
      }
    });

    this.controls.on('camera-toggle', async (enabled) => {
      const video = document.getElementById('camera-feed');
      if (enabled) {
        try {
          // Reuse test stream or get new one
          if (!this.cameraStream || !this.cameraStream.active) {
            this.cameraStream = await navigator.mediaDevices.getUserMedia({ video: true });
          }
          video.srcObject = this.cameraStream;
          video.classList.add('active');
          video.style.opacity = '0.3';
        } catch (e) {
          console.error('Camera access denied:', e);
        }
      } else {
        video.classList.remove('active');
        video.srcObject = null;
        // Don't stop stream — keep preview alive
      }
    });

    this.controls.on('camera-opacity', (opacity) => {
      const video = document.getElementById('camera-feed');
      video.style.opacity = opacity.toString();
    });

    this.controls.on('camera-blend', (mode) => {
      const video = document.getElementById('camera-feed');
      video.style.mixBlendMode = mode;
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
    const dt = Math.min(now - this.lastTime, 0.1);
    this.lastTime = now;

    const audioFeatures = this.analyzer.analyze();
    const beatData = this.beatDetector.detect(audioFeatures.bands);

    this.controls.updateVolumeMeter(audioFeatures.overallEnergy);

    if (this.audioEngine.sourceType === 'file' && this.audioEngine.isPlaying) {
      this.controls.updatePlaybackTime(
        this.audioEngine.getCurrentTime(),
        this.audioEngine.getDuration()
      );
    }

    if (this.uniformMapper.settings.autoZoom) {
      const strongBeat = beatData.beats[0] || beatData.beats[1];
      const center = this.navigator.update(dt, strongBeat);
      this.uniformMapper.setCenter(center[0], center[1]);
    }

    const uniforms = this.uniformMapper.update(audioFeatures, beatData, dt);

    this.glRenderer.setUniforms(uniforms);
    this.glRenderer.render();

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

const app = new App();
app.init().catch(err => {
  console.error('Failed to initialize:', err);
  document.body.innerHTML = `<div style="color:#ff0033;padding:40px;font-family:monospace;">
    <h2>Initialization Error</h2>
    <p>${err.message}</p>
    <p>Make sure your browser supports WebGL 2.</p>
  </div>`;
});
