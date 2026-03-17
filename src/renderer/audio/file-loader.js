export class FileLoader {
  constructor(audioEngine) {
    this.engine = audioEngine;
  }

  async loadFromPath(filePath) {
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
