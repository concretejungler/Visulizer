export class AudioEngine {
  constructor() {
    this.context = null;
    this.analyser = null;
    this.sourceNode = null;
    this.sourceType = 'mic';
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
