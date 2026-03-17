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
