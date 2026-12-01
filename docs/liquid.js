/**
 * KOFFEY liquid backgrounds: contour bands that slowly travel and morph behind a section (WebGL).
 * Look and numbers follow the "Contours" generative background studied on the reference site
 * (scale 98, complexity 1, 9 steps, travel 20 at 260, morph 15); the code below is our own.
 * Usage: <div class="liquid" data-start="#d9cdbb" data-end="#f2ebe0" data-seed="4"></div> as the first child of a section.
 * The noise function is classic Perlin noise by Stefan Gustavson (MIT licence, https://github.com/ashima/webgl-noise).
 */
(function () {
  var DEFAULTS = { scale: 98, complexity: 1, steps: 9, seed: 4, speedTravel: 20, speedMorph: 15, travelDirection: 260, cutoff: 0 };
  var RENDER_SCALE = 0.5; // the shapes are very soft, so half resolution looks identical and stays cheap
  var FRAME_MS = 1000 / 60;

  var VERT = "attribute vec2 aPosition; varying vec2 vUv; void main() { gl_Position = vec4(aPosition, 0.0, 1.0); vUv = aPosition * 0.5 + 0.5; }";

  var FRAG = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH", "precision highp float;", "#else", "precision mediump float;", "#endif",
    "#define PI 3.141592653589793",
    "vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }",
    "vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }",
    "vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }",
    "vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }",
    "vec3 fade(vec3 t) { return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }",
    "float cnoise(vec3 P) {",
    "  vec3 Pi0 = floor(P); vec3 Pi1 = Pi0 + vec3(1.0);",
    "  Pi0 = mod289(Pi0); Pi1 = mod289(Pi1);",
    "  vec3 Pf0 = fract(P); vec3 Pf1 = Pf0 - vec3(1.0);",
    "  vec4 ix = vec4(Pi0.x, Pi1.x, Pi0.x, Pi1.x);",
    "  vec4 iy = vec4(Pi0.yy, Pi1.yy);",
    "  vec4 iz0 = Pi0.zzzz; vec4 iz1 = Pi1.zzzz;",
    "  vec4 ixy = permute(permute(ix) + iy);",
    "  vec4 ixy0 = permute(ixy + iz0); vec4 ixy1 = permute(ixy + iz1);",
    "  vec4 gx0 = ixy0 * (1.0 / 7.0); vec4 gy0 = fract(floor(gx0) * (1.0 / 7.0)) - 0.5;",
    "  gx0 = fract(gx0); vec4 gz0 = vec4(0.5) - abs(gx0) - abs(gy0); vec4 sz0 = step(gz0, vec4(0.0));",
    "  gx0 -= sz0 * (step(0.0, gx0) - 0.5); gy0 -= sz0 * (step(0.0, gy0) - 0.5);",
    "  vec4 gx1 = ixy1 * (1.0 / 7.0); vec4 gy1 = fract(floor(gx1) * (1.0 / 7.0)) - 0.5;",
    "  gx1 = fract(gx1); vec4 gz1 = vec4(0.5) - abs(gx1) - abs(gy1); vec4 sz1 = step(gz1, vec4(0.0));",
    "  gx1 -= sz1 * (step(0.0, gx1) - 0.5); gy1 -= sz1 * (step(0.0, gy1) - 0.5);",
    "  vec3 g000 = vec3(gx0.x, gy0.x, gz0.x); vec3 g100 = vec3(gx0.y, gy0.y, gz0.y);",
    "  vec3 g010 = vec3(gx0.z, gy0.z, gz0.z); vec3 g110 = vec3(gx0.w, gy0.w, gz0.w);",
    "  vec3 g001 = vec3(gx1.x, gy1.x, gz1.x); vec3 g101 = vec3(gx1.y, gy1.y, gz1.y);",
    "  vec3 g011 = vec3(gx1.z, gy1.z, gz1.z); vec3 g111 = vec3(gx1.w, gy1.w, gz1.w);",
    "  vec4 norm0 = taylorInvSqrt(vec4(dot(g000, g000), dot(g010, g010), dot(g100, g100), dot(g110, g110)));",
    "  g000 *= norm0.x; g010 *= norm0.y; g100 *= norm0.z; g110 *= norm0.w;",
    "  vec4 norm1 = taylorInvSqrt(vec4(dot(g001, g001), dot(g011, g011), dot(g101, g101), dot(g111, g111)));",
    "  g001 *= norm1.x; g011 *= norm1.y; g101 *= norm1.z; g111 *= norm1.w;",
    "  float n000 = dot(g000, Pf0); float n100 = dot(g100, vec3(Pf1.x, Pf0.yz));",
    "  float n010 = dot(g010, vec3(Pf0.x, Pf1.y, Pf0.z)); float n110 = dot(g110, vec3(Pf1.xy, Pf0.z));",
    "  float n001 = dot(g001, vec3(Pf0.xy, Pf1.z)); float n101 = dot(g101, vec3(Pf1.x, Pf0.y, Pf1.z));",
    "  float n011 = dot(g011, vec3(Pf0.x, Pf1.yz)); float n111 = dot(g111, Pf1);",
    "  vec3 f = fade(Pf0);",
    "  vec4 n_z = mix(vec4(n000, n100, n010, n110), vec4(n001, n101, n011, n111), f.z);",
    "  vec2 n_yz = mix(n_z.xy, n_z.zw, f.y);",
    "  return 2.2 * mix(n_yz.x, n_yz.y, f.x);",
    "}",
    "uniform float uAspect, uComplexity, uCutOff, uMorphTime, uScale, uSeed, uSteps;",
    "uniform vec2 uTravel;",
    "uniform vec3 uColorStart, uColorEnd;",
    "varying vec2 vUv;",
    "float ease(float t) { return -0.5 * (cos(PI * t) - 1.0); }",
    "float getNoise(vec2 uv, float t) {",
    "  return (cnoise(vec3(uv * uScale - uTravel + uSeed, t)) + cnoise(vec3(uv * uComplexity - uTravel + uSeed, t)) * 0.1) * 0.5 + 0.5;",
    "}",
    "void main() {",
    "  vec2 uv = vUv - 0.5; uv.x *= uAspect;",
    "  float depth = max(0.0, ease(getNoise(uv, uMorphTime + uSeed)) - uCutOff) / (1.0 - uCutOff);",
    "  float band = floor(depth * uSteps + 0.5) / uSteps;",
    "  gl_FragColor = vec4(mix(uColorStart, uColorEnd, band), 1.0);",
    "}"
  ].join("\n");

  function hexToRgb(hex) {
    var h = hex.replace("#", "");
    if (h.length === 3) { h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2); }
    return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
  }

  function compile(gl, type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  }

  function Liquid(node) {
    var d = node.dataset;
    this.node = node;
    this.p = {
      scale: DEFAULTS.scale, complexity: DEFAULTS.complexity, steps: DEFAULTS.steps, cutoff: DEFAULTS.cutoff,
      seed: d.seed ? parseFloat(d.seed) : DEFAULTS.seed,
      speedTravel: d.travel ? parseFloat(d.travel) : DEFAULTS.speedTravel,
      speedMorph: d.morph ? parseFloat(d.morph) : DEFAULTS.speedMorph,
      travelDirection: d.direction ? parseFloat(d.direction) : DEFAULTS.travelDirection
    };
    this.start = hexToRgb(d.start || "#ffffff");
    this.end = hexToRgb(d.end || "#000000");
    this.morph = 0; this.travel = [0, 0]; this.last = 0; this.raf = 0; this.visible = false;
    this.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!this.setup()) { return; }
    node.classList.add("is-gl");
    this.resize();
    this.draw();
    if ("ResizeObserver" in window) { new ResizeObserver(this.resize.bind(this)).observe(node); }
    var self = this;
    new IntersectionObserver(function (entries) {
      self.visible = entries[0].isIntersecting;
      if (self.visible && !self.reduce) { self.last = 0; self.loop(performance.now()); }
    }, { rootMargin: "10% 0px" }).observe(node);
  }

  Liquid.prototype.setup = function () {
    var canvas = document.createElement("canvas");
    var gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) { return false; }
    var vs = compile(gl, gl.VERTEX_SHADER, VERT), fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) { return false; }
    var prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { return false; }
    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); // one big triangle
    var loc = gl.getAttribLocation(prog, "aPosition");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var names = ["uAspect", "uComplexity", "uCutOff", "uMorphTime", "uScale", "uSeed", "uSteps", "uTravel", "uColorStart", "uColorEnd"];
    this.u = {};
    for (var i = 0; i < names.length; i++) { this.u[names[i]] = gl.getUniformLocation(prog, names[i]); }
    gl.uniform1f(this.u.uComplexity, this.p.complexity);
    gl.uniform1f(this.u.uCutOff, 0.01 * Math.min(this.p.cutoff, 99.99));
    gl.uniform1f(this.u.uScale, 0.2 * Math.max(1, 100 - this.p.scale));
    gl.uniform1f(this.u.uSeed, 0.1 * this.p.seed);
    gl.uniform1f(this.u.uSteps, this.p.steps);
    gl.uniform3fv(this.u.uColorStart, this.start);
    gl.uniform3fv(this.u.uColorEnd, this.end);
    var a = this.p.travelDirection; // used as radians, like the reference
    this.dir = [Math.cos(a), Math.sin(a)];
    this.gl = gl; this.canvas = canvas;
    this.node.appendChild(canvas);
    return true;
  };

  Liquid.prototype.resize = function () {
    var w = Math.max(2, Math.round(this.node.clientWidth * RENDER_SCALE));
    var h = Math.max(2, Math.round(this.node.clientHeight * RENDER_SCALE));
    this.canvas.width = w; this.canvas.height = h;
    this.gl.viewport(0, 0, w, h);
    this.gl.uniform1f(this.u.uAspect, w / h);
    this.draw();
  };

  Liquid.prototype.draw = function () {
    this.gl.uniform1f(this.u.uMorphTime, this.morph);
    this.gl.uniform2f(this.u.uTravel, this.travel[0], this.travel[1]);
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
  };

  // Same per-frame steps as the reference (travel 25e-6 x speed, morph 1e-5 x speed), scaled to real time
  Liquid.prototype.loop = function (now) {
    var self = this;
    cancelAnimationFrame(this.raf);
    if (!this.visible || document.hidden) { return; }
    var frames = this.last ? Math.min((now - this.last) / FRAME_MS, 4) : 1;
    this.last = now;
    this.morph += 1e-5 * this.p.speedMorph * frames;
    var step = 25e-6 * this.p.speedTravel * frames;
    this.travel[0] += step * this.dir[0];
    this.travel[1] += step * this.dir[1];
    this.draw();
    this.raf = requestAnimationFrame(function (t) { self.loop(t); });
  };

  var nodes = document.querySelectorAll(".liquid");
  for (var i = 0; i < nodes.length; i++) { new Liquid(nodes[i]); }
})();
