export class GLRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: true,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false
    });

    if (!this.gl) {
      throw new Error('WebGL 2 not supported');
    }

    this.programs = {};
    this.uniformCaches = {};
    this.activeProgram = null;
    this.activeProgramName = null;
    this.resolutionScale = 1.0;
    this.quadBuffer = null;

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  async init() {
    const vertSrc = await this.loadShader('gl/shaders/quad.vert');

    // Load all fragment shaders
    const shaderNames = ['mandelbrot', 'pulse'];
    for (const name of shaderNames) {
      const fragSrc = await this.loadShader(`gl/shaders/${name}.frag`);
      this.programs[name] = this.createProgram(vertSrc, fragSrc);
      this.uniformCaches[name] = this.cacheUniformLocations(this.programs[name]);
    }

    this.setupQuad();
    this.switchProgram('mandelbrot');
  }

  switchProgram(name) {
    if (!this.programs[name]) return;
    this.activeProgramName = name;
    this.activeProgram = this.programs[name];
    this.gl.useProgram(this.activeProgram);

    // Re-bind quad vertex attribute for this program
    const posLoc = this.gl.getAttribLocation(this.activeProgram, 'a_position');
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.quadBuffer);
    this.gl.enableVertexAttribArray(posLoc);
    this.gl.vertexAttribPointer(posLoc, 2, this.gl.FLOAT, false, 0, 0);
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

    this.quadBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  }

  cacheUniformLocations(program) {
    const gl = this.gl;
    const cache = {};
    const names = [
      'u_energy', 'u_spectralCentroid', 'u_onsetStrength',
      'u_center', 'u_zoom', 'u_rotation',
      'u_iterMin', 'u_iterMax', 'u_escapeRadius',
      'u_time', 'u_resolution',
      'u_paletteSize', 'u_colorSpeed', 'u_colorOffset',
      'u_glowIntensity', 'u_bgDarkness'
    ];

    for (const name of names) {
      cache[name] = gl.getUniformLocation(program, name);
    }

    for (let i = 0; i < 7; i++) {
      cache[`u_bands[${i}]`] = gl.getUniformLocation(program, `u_bands[${i}]`);
      cache[`u_beatHold[${i}]`] = gl.getUniformLocation(program, `u_beatHold[${i}]`);
    }
    for (let i = 0; i < 8; i++) {
      cache[`u_palette[${i}]`] = gl.getUniformLocation(program, `u_palette[${i}]`);
    }

    return cache;
  }

  setUniforms(uniforms) {
    const gl = this.gl;
    const loc = this.uniformCaches[this.activeProgramName];
    gl.useProgram(this.activeProgram);

    gl.uniform1f(loc.u_energy, uniforms.energy);
    gl.uniform1f(loc.u_spectralCentroid, uniforms.spectralCentroid);
    gl.uniform1f(loc.u_onsetStrength, uniforms.onsetStrength);
    gl.uniform2f(loc.u_center, uniforms.center[0], uniforms.center[1]);
    gl.uniform1f(loc.u_zoom, uniforms.zoom);
    gl.uniform1f(loc.u_rotation, uniforms.rotation);
    gl.uniform1f(loc.u_iterMin, uniforms.iterMin);
    gl.uniform1f(loc.u_iterMax, uniforms.iterMax);
    gl.uniform1f(loc.u_escapeRadius, uniforms.escapeRadius);
    gl.uniform1f(loc.u_time, uniforms.time);
    gl.uniform2f(loc.u_resolution, this.canvas.width, this.canvas.height);
    gl.uniform1i(loc.u_paletteSize, uniforms.paletteSize);
    gl.uniform1f(loc.u_colorSpeed, uniforms.colorSpeed);
    gl.uniform1f(loc.u_colorOffset, uniforms.colorOffset);
    gl.uniform1f(loc.u_glowIntensity, uniforms.glowIntensity);
    gl.uniform1f(loc.u_bgDarkness, uniforms.bgDarkness);

    for (let i = 0; i < 7; i++) {
      gl.uniform1f(loc[`u_bands[${i}]`], uniforms.bands[i]);
      gl.uniform1f(loc[`u_beatHold[${i}]`], uniforms.beatHold[i]);
    }
    for (let i = 0; i < uniforms.paletteSize; i++) {
      const c = uniforms.palette[i];
      gl.uniform3f(loc[`u_palette[${i}]`], c[0], c[1], c[2]);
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

  getAvailablePrograms() {
    return Object.keys(this.programs);
  }
}
