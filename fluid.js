/* XMZF vAI — native black-glass fluid scene. No dependencies. */
(function (global) {
  'use strict';

  const THEMES = {
    main:     { a: [1.22, 0.34, 0.085], b: [0.16, 0.55, 1.08], n: [0.68, 0.73, 0.80] },
    clerkbox: { a: [0.82, 0.85, 0.91],  b: [0.48, 0.31, 0.72],  n: [0.79, 0.80, 0.86] },
    joule:    { a: [1.18, 0.49, 0.10],  b: [0.92, 0.76, 0.52],  n: [0.83, 0.78, 0.69] },
    learn:    { a: [0.12, 0.57, 1.16],  b: [0.25, 0.13, 0.43],  n: [0.59, 0.69, 0.80] }
  };

  const VERT = `#version 300 es
  precision highp float;
  const vec2 POSITIONS[3] = vec2[3](vec2(-1.0,-1.0), vec2(3.0,-1.0), vec2(-1.0,3.0));
  void main() { gl_Position = vec4(POSITIONS[gl_VertexID], 0.0, 1.0); }`;

  const FRAG = `#version 300 es
  precision highp float;
  out vec4 outColor;
  uniform vec2 uResolution;
  uniform vec2 uPointer;
  uniform vec2 uOffset;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorN;
  uniform float uTime;
  uniform float uProgress;
  uniform float uScale;

  #define MAX_STEPS __MAX_STEPS__
  #define PI 3.14159265359

  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c,-s,s,c); }
  float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b-a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0-h);
  }
  float sdEllipsoid(vec3 p, vec3 r) {
    float k0 = length(p/r);
    float k1 = length(p/(r*r));
    return k0 * (k0-1.0) / max(k1, 0.0001);
  }

  float mapScene(vec3 p) {
    float pr = uProgress;
    float tm = uTime;
    p -= vec3(mix(-0.075,0.095,pr), mix(0.085,-0.055,pr), 0.0);
    p.xz = rot(mix(-0.16,0.13,pr) + uPointer.x*0.19 + sin(tm*0.19)*0.055) * p.xz;
    p.yz = rot(-0.10 + uPointer.y*0.12 + sin(tm*0.13)*0.035) * p.yz;

    vec3 q = p;
    q.x /= mix(0.76, 1.0, pr);
    q.y /= mix(1.22, 1.0, pr);
    q.z /= mix(0.86, 1.0, pr);
    q.x += 0.052*sin(q.y*2.35 + q.z*1.4 + tm*0.23);
    q.z += 0.105*sin(q.y*1.65 - q.x*1.25 + tm*0.18);
    q.y += 0.032*sin(q.x*3.1 + q.z*2.0 - tm*0.16);

    float a = atan(q.y, q.x);
    float ring = mix(0.78,0.89,pr) + 0.057*sin(a*3.0+0.55) + 0.025*sin(a*5.0-1.15+tm*0.10);
    float tube = mix(0.265,0.345,pr) + 0.036*sin(a*2.0-0.5) + 0.018*cos(a*5.0+0.4);
    float d = length(vec2(length(q.xy)-ring, q.z)) - tube;

    vec3 p1 = q - vec3(-0.49,-0.52,0.025);
    p1.xy = rot(-0.38) * p1.xy;
    float d1 = sdEllipsoid(p1, vec3(0.43,0.60,0.335));
    d = smin(d, d1, 0.19);

    vec3 p2 = q - vec3(0.47,0.50,-0.035);
    p2.xy = rot(-0.42) * p2.xy;
    float d2 = sdEllipsoid(p2, vec3(0.38,0.54,0.305));
    d = smin(d, d2, 0.18);

    vec3 p3 = q - vec3(-0.55,0.36,-0.08);
    float d3 = sdEllipsoid(p3, vec3(0.31,0.43,0.27));
    d = smin(d, d3, 0.15);

    float ripple = sin(q.x*5.2 + q.y*1.7) * sin(q.y*4.1-q.z*2.4) * sin(q.z*4.6+q.x*1.3);
    d += 0.009 * ripple;
    return d * 0.72;
  }

  vec3 getNormal(vec3 p) {
    vec2 e = vec2(1.0,-1.0) * 0.0018;
    return normalize(
      e.xyy*mapScene(p+e.xyy) + e.yyx*mapScene(p+e.yyx) +
      e.yxy*mapScene(p+e.yxy) + e.xxx*mapScene(p+e.xxx)
    );
  }

  float getAO(vec3 p, vec3 n) {
    float occ = 0.0, weight = 1.0;
    for (int i=1; i<=3; i++) {
      float h = 0.045 * float(i);
      float d = mapScene(p+n*h);
      occ += (h-d) * weight;
      weight *= 0.55;
    }
    return clamp(1.0-occ*1.25, 0.52, 1.0);
  }

  float softBox(vec3 r, vec3 dir, vec2 size, float soft) {
    float z = dot(r,dir);
    if (z <= 0.001) return 0.0;
    vec3 up = abs(dir.y) > 0.88 ? vec3(1.0,0.0,0.0) : vec3(0.0,1.0,0.0);
    vec3 x = normalize(cross(up,dir));
    vec3 y = cross(dir,x);
    vec2 q = vec2(dot(r,x),dot(r,y)) / z;
    float d = max(abs(q.x)-size.x, abs(q.y)-size.y);
    return (1.0-smoothstep(-soft,soft,d)) * smoothstep(0.0,0.18,z);
  }

  vec3 environment(vec3 r) {
    float horizon = pow(clamp(r.y*0.5+0.5,0.0,1.0),2.0);
    vec3 col = vec3(0.0012,0.0014,0.0018) + vec3(0.006,0.007,0.009)*horizon;
    float ceiling = softBox(r,normalize(vec3(-0.32,0.78,0.54)),vec2(0.62,0.105),0.11);
    float warm = softBox(r,normalize(vec3(-0.78,0.06,0.63)),vec2(0.065,0.53),0.075);
    float cool = softBox(r,normalize(vec3(0.79,-0.05,0.61)),vec2(0.060,0.48),0.070);
    float low = softBox(r,normalize(vec3(0.12,-0.79,0.60)),vec2(0.36,0.045),0.065);
    float back = softBox(r,normalize(vec3(-0.30,0.20,-0.93)),vec2(0.40,0.055),0.10);
    col += ceiling*uColorN*0.62;
    col += warm*uColorA*1.12;
    col += cool*uColorB*1.04;
    col += low*uColorN*0.24;
    col += back*mix(uColorA,uColorB,0.55)*0.38;
    return col;
  }

  vec3 shade(vec3 p, vec3 rd) {
    vec3 n = getNormal(p);
    vec3 view = -rd;
    float ndv = clamp(dot(n,view),0.0,1.0);
    float fresnel = 0.035 + 0.965*pow(1.0-ndv,5.0);
    vec3 r = reflect(rd,n);
    vec3 env = environment(r);

    float ao = getAO(p,n);
    float top = pow(max(dot(n,normalize(vec3(-0.35,0.78,0.50))),0.0),3.0);
    vec3 col = vec3(0.0014,0.0016,0.0020) + uColorN*top*0.006;
    col += env * mix(0.23,1.18,fresnel);

    vec3 innerR = reflect(rd,normalize(n+vec3(0.0,0.16,-0.12)));
    col += environment(innerR) * 0.055 * (1.0-fresnel);

    float edge = pow(1.0-ndv,3.2);
    vec3 edgeColor = mix(uColorA,uColorB,smoothstep(-0.55,0.55,n.x));
    col += edgeColor * edge * 0.023;
    col *= ao;
    col = col/(vec3(1.0)+col);
    return pow(max(col,0.0),vec3(0.86));
  }

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx)*0.1031);
    p3 += dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }

  void main() {
    vec2 uv = (2.0*gl_FragCoord.xy-uResolution.xy)/uResolution.y;
    uv = (uv-uOffset)/max(uScale,0.1);
    vec3 ro = vec3(uPointer.x*0.075,uPointer.y*0.050,4.2);
    vec3 rd = normalize(vec3(uv-uPointer*0.018,-2.0));

    float b = dot(ro,rd);
    float c = dot(ro,ro)-5.29;
    float h = b*b-c;
    if (h < 0.0) { outColor = vec4(0.0,0.0,0.0,1.0); return; }
    h = sqrt(h);
    float t = max(-b-h,0.0);
    float farT = -b+h;
    float minD = 1000.0;
    vec3 p = ro+rd*t;
    vec3 nearest = p;
    bool hit = false;

    for (int i=0; i<MAX_STEPS; i++) {
      p = ro+rd*t;
      float d = mapScene(p);
      if (d < minD) { minD = d; nearest = p; }
      if (d < 0.00125*(1.0+t*0.08)) { hit = true; nearest = p; break; }
      t += max(d*0.88,0.00035);
      if (t > farT) break;
    }

    float coverage = hit ? 1.0 : 1.0-smoothstep(0.0025,0.027,minD);
    if (coverage <= 0.0) { outColor = vec4(0.0,0.0,0.0,1.0); return; }
    vec3 col = shade(nearest,rd) * 4.5;
    col *= coverage;
    col += (hash12(gl_FragCoord.xy)-0.5) * (0.65/255.0) * coverage;
    outColor = vec4(max(col,0.0),1.0);
  }`;

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function copyColor(c) { return [c[0],c[1],c[2]]; }
  function cssColor(c) {
    return '#' + c.map(function (v) {
      return Math.round(clamp(Math.pow(clamp(v,0,1),0.75),0,1)*255).toString(16).padStart(2,'0');
    }).join('');
  }

  class FluidScene {
    constructor(canvas, options) {
      if (!(canvas instanceof HTMLCanvasElement)) throw new TypeError('FluidScene needs a canvas element.');
      this.canvas = canvas;
      this.options = Object.assign({
        progress: 0.42, theme: 'main', autoStart: true, quality: 'auto',
        maxDPR: 1.5, maxPixels: 1050000, renderScale: 1, maxFPS: 60,
        offset: [0,0], scale: 1, timeScale: 1, forceFallback: false
      }, options || {});
      this.gl = null;
      this.program = null;
      this.vao = null;
      this._started = false;
      this._destroyed = false;
      this._contextLost = false;
      this._raf = 0;
      this._lastFrame = 0;
      this._time = 0;
      this._progress = clamp(Number(this.options.progress) || 0,0,1);
      this._progressTarget = this._progress;
      this._pointer = [0,0];
      this._pointerTarget = [0,0];
      this._themeName = THEMES[this.options.theme] ? this.options.theme : 'main';
      const initial = THEMES[this._themeName];
      this._colors = { a:copyColor(initial.a), b:copyColor(initial.b), n:copyColor(initial.n) };
      this._colorTargets = { a:copyColor(initial.a), b:copyColor(initial.b), n:copyColor(initial.n) };
      this._motionQuery = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : { matches:false };
      this._reduced = !!this._motionQuery.matches;
      this._isCompact = !!(global.matchMedia && global.matchMedia('(pointer: coarse)').matches) || Math.min(global.innerWidth,global.innerHeight) < 700;
      this._maxFPS = this._isCompact ? Math.min(45,this.options.maxFPS) : this.options.maxFPS;
      this._maxDPR = Math.min(this.options.maxDPR,this._isCompact ? 1.25 : 1.5);
      this._steps = this._resolveSteps(this.options.quality);

      this._onResize = this._resize.bind(this);
      this._onVisibility = this._handleVisibility.bind(this);
      this._onMotion = this._handleMotion.bind(this);
      this._onLost = this._handleContextLost.bind(this);
      this._onRestored = this._handleContextRestored.bind(this);
      this._tick = this._tick.bind(this);

      canvas.addEventListener('webglcontextlost',this._onLost,false);
      canvas.addEventListener('webglcontextrestored',this._onRestored,false);
      document.addEventListener('visibilitychange',this._onVisibility,false);
      if (this._motionQuery.addEventListener) this._motionQuery.addEventListener('change',this._onMotion);
      else if (this._motionQuery.addListener) this._motionQuery.addListener(this._onMotion);
      if (global.ResizeObserver) {
        this._resizeObserver = new ResizeObserver(this._onResize);
        this._resizeObserver.observe(canvas);
      } else global.addEventListener('resize',this._onResize,{ passive:true });

      if (!this.options.forceFallback) this._initGL();
      if (!this.gl) this._showFallback();
      this._resize();
      if (this.options.autoStart !== false) this.start();
    }

    _resolveSteps(quality) {
      if (typeof quality === 'number') return Math.round(clamp(quality,32,96));
      if (quality === 'low') return 48;
      if (quality === 'high') return 80;
      return this._isCompact ? 52 : 72;
    }

    _compile(type, source) {
      const gl = this.gl;
      const shader = gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
        const message = gl.getShaderInfoLog(shader);
        gl.deleteShader(shader);
        throw new Error('FluidScene shader: ' + message);
      }
      return shader;
    }

    _initGL() {
      try {
        const gl = canvasGetWebGL2(this.canvas);
        if (!gl) return;
        this.gl = gl;
        const vs = this._compile(gl.VERTEX_SHADER,VERT);
        const fs = this._compile(gl.FRAGMENT_SHADER,FRAG.replace('__MAX_STEPS__',String(this._steps)));
        const program = gl.createProgram();
        gl.attachShader(program,vs);
        gl.attachShader(program,fs);
        gl.linkProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
        this.program = program;
        this.vao = gl.createVertexArray();
        gl.bindVertexArray(this.vao);
        gl.useProgram(program);
        this.uniforms = {};
        ['uResolution','uPointer','uOffset','uColorA','uColorB','uColorN','uTime','uProgress','uScale'].forEach((name) => {
          this.uniforms[name] = gl.getUniformLocation(program,name);
        });
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        this._contextLost = false;
        this.canvas.dataset.renderer = 'webgl2';
        this._clearFallback();
      } catch (error) {
        if (this.gl && this.program) this.gl.deleteProgram(this.program);
        this.program = null;
        this.gl = null;
        if (global.console && console.warn) console.warn('[FluidScene] WebGL2 unavailable; using static fallback.',error);
      }
    }

    _resize() {
      if (this._destroyed) return;
      const rect = this.canvas.getBoundingClientRect();
      const cssW = Math.max(1,Math.round(rect.width || this.canvas.clientWidth || global.innerWidth || 1));
      const cssH = Math.max(1,Math.round(rect.height || this.canvas.clientHeight || global.innerHeight || 1));
      const requested = Math.min(global.devicePixelRatio || 1,this._maxDPR) * clamp(Number(this.options.renderScale) || 1,0.35,2);
      const pixelCap = Math.sqrt(this.options.maxPixels/(cssW*cssH));
      const ratio = Math.max(0.35,Math.min(requested,pixelCap));
      const w = Math.max(1,Math.round(cssW*ratio));
      const h = Math.max(1,Math.round(cssH*ratio));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
        if (this.gl) this.gl.viewport(0,0,w,h);
      }
      this.canvas.dataset.resolution = w + '×' + h;
      if (this._reduced || !this._started) this._render();
    }

    _render() {
      const gl = this.gl;
      if (!gl || !this.program || this._contextLost || document.hidden || this._destroyed) return;
      const u = this.uniforms;
      gl.viewport(0,0,this.canvas.width,this.canvas.height);
      gl.useProgram(this.program);
      gl.bindVertexArray(this.vao);
      gl.uniform2f(u.uResolution,this.canvas.width,this.canvas.height);
      gl.uniform2f(u.uPointer,this._pointer[0],this._pointer[1]);
      gl.uniform2f(u.uOffset,this.options.offset[0] || 0,this.options.offset[1] || 0);
      gl.uniform3fv(u.uColorA,this._colors.a);
      gl.uniform3fv(u.uColorB,this._colors.b);
      gl.uniform3fv(u.uColorN,this._colors.n);
      gl.uniform1f(u.uTime,this._reduced ? 0 : this._time);
      gl.uniform1f(u.uProgress,this._progress);
      gl.uniform1f(u.uScale,clamp(Number(this.options.scale) || 1,0.4,2.5));
      gl.drawArrays(gl.TRIANGLES,0,3);
    }

    _update(dt, immediate) {
      const kP = immediate ? 1 : 1-Math.exp(-dt*4.4);
      const kPointer = immediate ? 1 : 1-Math.exp(-dt*5.5);
      const kColor = immediate ? 1 : 1-Math.exp(-dt*3.4);
      this._progress += (this._progressTarget-this._progress)*kP;
      for (let i=0;i<2;i++) this._pointer[i] += (this._pointerTarget[i]-this._pointer[i])*kPointer;
      ['a','b','n'].forEach((key) => {
        for (let i=0;i<3;i++) this._colors[key][i] += (this._colorTargets[key][i]-this._colors[key][i])*kColor;
      });
    }

    _queue() {
      if (this.gl && !this._raf && this._started && !this._reduced && !document.hidden && !this._destroyed) this._raf = requestAnimationFrame(this._tick);
    }

    _tick(now) {
      this._raf = 0;
      if (!this._started || this._reduced || document.hidden || this._destroyed) return;
      const interval = 1000/this._maxFPS;
      if (this._lastFrame && now-this._lastFrame < interval-0.75) { this._queue(); return; }
      const dt = this._lastFrame ? Math.min((now-this._lastFrame)/1000,0.05) : 1/60;
      this._lastFrame = now;
      this._time += dt * clamp(Number(this.options.timeScale) || 1,0,3);
      this._update(dt,false);
      this._render();
      this._queue();
    }

    setProgress(value) {
      this._progressTarget = clamp(Number(value) || 0,0,1);
      if (this._reduced) { this._update(1,true); this._render(); }
      return this;
    }

    setPointer(normalizedX, normalizedY) {
      this._pointerTarget[0] = clamp(Number(normalizedX) || 0,-1,1);
      this._pointerTarget[1] = clamp(Number(normalizedY) || 0,-1,1);
      if (this._reduced) { this._update(1,true); this._render(); }
      return this;
    }

    setTheme(name) {
      if (!THEMES[name]) return this;
      this._themeName = name;
      const theme = THEMES[name];
      this._colorTargets = { a:copyColor(theme.a), b:copyColor(theme.b), n:copyColor(theme.n) };
      if (!this.gl) this._setFallbackBackground();
      if (this._reduced) { this._update(1,true); this._render(); }
      return this;
    }

    start() {
      if (this._destroyed) return this;
      this._started = true;
      this._lastFrame = 0;
      if (this._reduced) { this._update(1,true); this._render(); }
      else this._queue();
      return this;
    }

    stop() {
      this._started = false;
      if (this._raf) cancelAnimationFrame(this._raf);
      this._raf = 0;
      this._lastFrame = 0;
      return this;
    }

    _handleVisibility() {
      if (document.hidden) {
        if (this._raf) cancelAnimationFrame(this._raf);
        this._raf = 0;
        this._lastFrame = 0;
      } else {
        this._lastFrame = 0;
        if (this._reduced && this._started) this._render();
        else this._queue();
      }
    }

    _handleMotion(event) {
      this._reduced = !!event.matches;
      if (this._raf) cancelAnimationFrame(this._raf);
      this._raf = 0;
      this._lastFrame = 0;
      if (this._reduced) {
        this._time = 0;
        this._update(1,true);
        this._render();
      } else this._queue();
    }

    _handleContextLost(event) {
      event.preventDefault();
      this._contextLost = true;
      if (this._raf) cancelAnimationFrame(this._raf);
      this._raf = 0;
      this.gl = null;
      this._showFallback();
    }

    _handleContextRestored() {
      if (this._destroyed) return;
      this._initGL();
      this._resize();
      if (this._started) this._reduced ? this._render() : this._queue();
    }

    _fallbackSVG() {
      const a = cssColor(this._colorTargets.a), b = cssColor(this._colorTargets.b), n = cssColor(this._colorTargets.n);
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
      <defs>
        <linearGradient id="body" x1=".15" y1=".1" x2=".85" y2=".9"><stop stop-color="#17191d"/><stop offset=".26" stop-color="#030405"/><stop offset=".55" stop-color="#111317"/><stop offset=".8" stop-color="#010202"/><stop offset="1" stop-color="#17191b"/></linearGradient>
        <linearGradient id="warm" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}" stop-opacity="0"/><stop offset=".48" stop-color="${a}" stop-opacity=".85"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></linearGradient>
        <linearGradient id="cool" x1="1" y1="0" x2="0" y2="1"><stop stop-color="${b}" stop-opacity="0"/><stop offset=".52" stop-color="${b}" stop-opacity=".8"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></linearGradient>
        <radialGradient id="sheen" cx="35%" cy="20%" r="75%"><stop stop-color="${n}" stop-opacity=".28"/><stop offset=".4" stop-color="${n}" stop-opacity=".025"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
        <filter id="blur"><feGaussianBlur stdDeviation="7"/></filter>
        <filter id="soft"><feGaussianBlur stdDeviation="18"/></filter>
        <path id="shape" fill-rule="evenodd" d="M505 94C665 72 805 182 824 338C843 493 752 563 742 695C731 836 603 908 448 879C286 849 183 743 191 599C198 474 258 414 238 304C214 174 351 113 505 94ZM506 291C425 296 365 348 374 424C382 492 351 537 369 602C390 677 477 707 548 672C616 639 622 576 640 512C663 429 664 353 605 313C578 295 543 288 506 291Z"/>
        <clipPath id="clip"><use href="#shape" clip-rule="evenodd"/></clipPath>
      </defs>
      <rect width="1000" height="1000" fill="#000"/>
      <use href="#shape" fill="#000" stroke="#11151a" stroke-width="20" filter="url(#soft)"/>
      <use href="#shape" fill="url(#body)"/>
      <g clip-path="url(#clip)">
        <ellipse cx="390" cy="250" rx="240" ry="390" fill="url(#sheen)" transform="rotate(28 390 250)"/>
        <path d="M290 160C172 346 340 438 260 616C221 705 303 802 403 842" fill="none" stroke="url(#warm)" stroke-width="25" filter="url(#blur)"/>
        <path d="M707 161C866 329 689 464 737 617C761 693 687 805 617 839" fill="none" stroke="url(#cool)" stroke-width="20" filter="url(#blur)"/>
        <path d="M319 191C440 94 616 112 710 206" fill="none" stroke="${n}" stroke-opacity=".24" stroke-width="12" filter="url(#blur)"/>
        <path d="M395 346C475 265 579 290 623 362" fill="none" stroke="${n}" stroke-opacity=".13" stroke-width="16" filter="url(#blur)"/>
      </g>
      <use href="#shape" fill="none" stroke="#a7b0bd" stroke-opacity=".075" stroke-width="2"/>
      </svg>`;
    }

    _setFallbackBackground() {
      const svg = this._fallbackSVG();
      this.canvas.style.backgroundColor = '#000';
      this.canvas.style.backgroundImage = 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '")';
      this.canvas.style.backgroundRepeat = 'no-repeat';
      this.canvas.style.backgroundPosition = 'center';
      this.canvas.style.backgroundSize = 'contain';
    }

    _showFallback() {
      this.canvas.dataset.renderer = 'fallback';
      this._setFallbackBackground();
    }

    _clearFallback() {
      this.canvas.style.backgroundImage = '';
      this.canvas.style.backgroundColor = '';
    }

    destroy() {
      if (this._destroyed) return;
      this.stop();
      this._destroyed = true;
      if (this._resizeObserver) this._resizeObserver.disconnect();
      else global.removeEventListener('resize',this._onResize);
      document.removeEventListener('visibilitychange',this._onVisibility);
      if (this._motionQuery.removeEventListener) this._motionQuery.removeEventListener('change',this._onMotion);
      else if (this._motionQuery.removeListener) this._motionQuery.removeListener(this._onMotion);
      this.canvas.removeEventListener('webglcontextlost',this._onLost);
      this.canvas.removeEventListener('webglcontextrestored',this._onRestored);
      if (this.gl) {
        if (this.vao) this.gl.deleteVertexArray(this.vao);
        if (this.program) this.gl.deleteProgram(this.program);
      }
      this.gl = null;
      this.program = null;
      this.vao = null;
    }
  }

  function canvasGetWebGL2(canvas) {
    return canvas.getContext('webgl2',{
      alpha:false, antialias:false, depth:false, stencil:false,
      powerPreference:'high-performance', preserveDrawingBuffer:false
    });
  }

  FluidScene.themes = Object.keys(THEMES);
  global.FluidScene = FluidScene;
})(window);
