import { getPalette } from './palette.js';

export class Controls {
  constructor() {
    this.callbacks = {};
    this.elements = {};
    this.isPanelOpen = true;
  }

  init() {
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
      themeSelect: document.getElementById('theme-select'),
      cameraToggle: document.getElementById('camera-toggle'),
      cameraOpacity: document.getElementById('camera-opacity'),
      cameraBlend: document.getElementById('camera-blend'),
      cameraFeed: document.getElementById('camera-feed'),
      btnCameraTest: document.getElementById('btn-camera-test'),
      cameraPreview: document.getElementById('camera-preview'),
      cameraPreviewVideo: document.getElementById('camera-preview-video'),
      cameraStatus: document.getElementById('camera-status'),
      btnMinimize: document.getElementById('btn-minimize'),
      btnMaximize: document.getElementById('btn-maximize'),
      btnClose: document.getElementById('btn-close'),
    };

    this.bindEvents();
    return this.getCurrentSettings();
  }

  bindEvents() {
    const el = this.elements;

    el.panelToggle.addEventListener('click', () => {
      this.isPanelOpen = !this.isPanelOpen;
      el.panel.classList.toggle('panel-open', this.isPanelOpen);
    });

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

    el.btnPlayPause.addEventListener('click', () => {
      this.emit('play-pause');
    });

    el.seekBar.addEventListener('input', () => {
      this.emit('seek', parseFloat(el.seekBar.value) / 10000);
    });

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

    for (let i = 0; i < 7; i++) {
      const bandEl = document.getElementById(`band-${i}`);
      if (bandEl) {
        bandEl.addEventListener('input', () => {
          this.emit('setting-change', this.getCurrentSettings());
        });
      }
    }

    el.autoZoom.addEventListener('change', () => {
      this.emit('setting-change', this.getCurrentSettings());
    });

    el.showFps.addEventListener('change', () => {
      el.fpsCounter.classList.toggle('hidden', !el.showFps.checked);
    });

    el.paletteSelect.addEventListener('change', () => {
      this.emit('setting-change', this.getCurrentSettings());
    });

    el.themeSelect.addEventListener('change', () => {
      this.emit('theme-change', el.themeSelect.value);
    });

    el.btnCameraTest.addEventListener('click', () => {
      this.emit('camera-test');
    });

    el.cameraToggle.addEventListener('change', () => {
      this.emit('camera-toggle', el.cameraToggle.checked);
    });

    el.cameraOpacity.addEventListener('input', () => {
      this.emit('camera-opacity', parseFloat(el.cameraOpacity.value) / 100);
    });

    el.cameraBlend.addEventListener('change', () => {
      this.emit('camera-blend', el.cameraBlend.value);
    });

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
      attackDecay: parseFloat(el.sensitivityDecay.value) / 100,
      beatThreshold: parseFloat(el.sensitivityBeat.value) / 100,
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
