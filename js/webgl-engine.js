// Shared single-pipeline WebGL engine for Aarush Enterprises
// Stage canvas (#c): raymarched SDF procedural product models (0..3)
// Background canvas (#bg): procedural atmospheric scenes (0..4)

const FS = `precision highp float;
uniform vec2 R, vpOrigin, off;
uniform float yaw, pitch, dist, time, ex;
uniform int model, aa;

float hexP(vec2 p, float r){ p = abs(p); return max(p.x * 0.866025 + p.y * 0.5, p.y) - r; }
float cyl(vec3 p, float r, float h, float b){
  vec2 d = vec2(length(p.xz) - r + b, abs(p.y) - h + b);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - b;
}
float thread(vec3 p, float r, float h){
  float a = atan(p.z, p.x + 1e-6);
  float t = abs(fract(p.y * 8.2 - a / 6.2831853) - 0.5) * 2.0;
  float d = length(p.xz) - r + 0.042 * smoothstep(0.08, 0.92, t);
  float topChamfer = (p.y - (h - 0.12) + length(p.xz) - r * 0.72) * 0.707;
  return max(max(d, abs(p.y) - h), topChamfer) * 0.6;
}
float nut(vec3 p, float r, float h){
  float d = max(hexP(p.xz, r), abs(p.y) - h);
  d = max(d, (length(p.xz) - r * 1.12 + (abs(p.y) - h + 0.075)) * 0.707);
  return max(d, 0.21 - length(p.xz));
}
vec2 U(vec2 a, vec2 b){ return a.x < b.x ? a : b; }

vec2 map(vec3 p){
  vec2 s = vec2(1e5, 0.0);
  if(model == 0 || model == 1){
    float bm = model == 0 ? 2.0 : 1.0;
    float rim = (model == 0) ? 0.006 * sin(atan(p.z, p.x + 1e-6) * 32.0) * smoothstep(0.88, 1.0, length(p.xz)) : 0.0;
    float base = cyl(p - vec3(0.0, 0.095, 0.0), 1.02, 0.095, 0.042) + rim;
    base = max(base, -cyl(p - vec3(0.0, 0.0, 0.0), 0.72, 0.02, 0.005));
    s = U(s, vec2(base, bm));
    float y = p.y - 0.30 - ex * 0.35;
    float rr = mix(0.95, 0.55, clamp((y + 0.12) / 0.24, 0.0, 1.0));
    float groove = 0.012 * (1.0 - smoothstep(0.0, 0.04, abs(y + 0.02)));
    s = U(s, vec2((max(length(p.xz) - rr, abs(y) - 0.12) + groove) * 0.8, 1.0));
    s = U(s, vec2(cyl(p - vec3(0.0, 0.50 + ex * 0.60, 0.0), 0.34, 0.10, 0.04), 1.0));
    float hsh = max(hexP(p.xz, 0.36), abs(p.y - 0.72 - ex * 0.80) - 0.12) - 0.012;
    hsh = max(hsh, (length(p.xz) - 0.41 + (abs(p.y - 0.72 - ex * 0.80) - 0.07)) * 0.707);
    s = U(s, vec2(hsh, 1.0));
    s = U(s, vec2(thread(p - vec3(0.0, 1.85 + ex * 1.10, 0.0), 0.25, 1.05), 1.0));
    s = U(s, vec2(nut(p - vec3(0.0, 1.75 + ex * 2.20, 0.0), 0.43, 0.14), 1.0));
    s = U(s, vec2(max(cyl(p - vec3(0.0, 1.94 + ex * 2.55, 0.0), 0.49, 0.035, 0.015), 0.24 - length(p.xz)), 3.0));
  } else if(model == 2){
    float stud = thread(p - vec3(0.0, 1.72, 0.0), 0.27, 1.56);
    float tip = cyl(p - vec3(0.0, 0.14, 0.0), 0.24, 0.14, 0.02);
    tip = max(tip, (length(p.xz) - 0.25 + (0.20 - p.y)) * 0.707);
    s = U(s, vec2(min(stud, tip), 1.0));
    s = U(s, vec2(cyl(p - vec3(0.0, 1.45, 0.0), 0.285, 0.055, 0.01), 4.0));
    s = U(s, vec2(max(cyl(p - vec3(0.0, 2.22, 0.0), 0.58, 0.048, 0.016), 0.26 - length(p.xz)), 3.0));
    s = U(s, vec2(nut(p - vec3(0.0, 2.48, 0.0), 0.47, 0.21), 1.0));
  } else {
    float padBase = cyl(p - vec3(0.0, 0.18, 0.0), 1.08, 0.18, 0.08);
    float rib = 0.014 * (1.0 - smoothstep(0.0, 0.035, abs(p.y - 0.18)));
    s = U(s, vec2(padBase + rib, 2.0));
    float dome = cyl(p - vec3(0.0, 0.46, 0.0), 0.84, 0.13, 0.055);
    s = U(s, vec2(dome, 4.0));
    s = U(s, vec2(cyl(p - vec3(0.0, 0.61, 0.0), 0.52, 0.03, 0.012), 1.0));
    s = U(s, vec2(thread(p - vec3(0.0, 1.32, 0.0), 0.23, 0.74), 1.0));
    s = U(s, vec2(nut(p - vec3(0.0, 0.78, 0.0), 0.42, 0.15), 1.0));
  }
  return s;
}

vec3 nor(vec3 p){
  vec2 e = vec2(0.0022, -0.0022);
  return normalize(e.xyy*map(p+e.xyy).x + e.yyx*map(p+e.yyx).x + e.yxy*map(p+e.yxy).x + e.xxx*map(p+e.xxx).x);
}

float shadow(vec3 o, vec3 d){
  float r = 1.0, t = 0.03;
  for(int i = 0; i < 44; i++){
    float h = map(o + d * t).x;
    r = min(r, 7.5 * h / t);
    t += clamp(h, 0.02, 0.2);
    if(r < 0.001 || t > 7.0) break;
  }
  return clamp(r, 0.0, 1.0);
}

float ao(vec3 p, vec3 n){
  float o = 0.0, s = 1.0;
  for(int i = 1; i < 6; i++){
    float h = 0.055 * float(i);
    o += (h - map(p + n * h).x) * s;
    s *= 0.7;
  }
  return clamp(1.0 - 1.85 * o, 0.0, 1.0);
}

vec3 env(vec3 d){
  vec3 c = mix(vec3(0.08, 0.09, 0.12), vec3(0.56, 0.63, 0.74), smoothstep(-0.35, 0.72, d.y));
  c += vec3(1.85, 1.80, 1.72) * smoothstep(0.84, 0.975, dot(d, normalize(vec3(-0.78, 0.48, 0.52))));
  c += vec3(1.45, 0.68, 0.24) * smoothstep(0.80, 0.97, dot(d, normalize(vec3(0.92, 0.14, -0.22))));
  c += vec3(0.55, 0.80, 1.15) * smoothstep(0.86, 0.985, dot(d, normalize(vec3(0.25, 0.22, 1.0))));
  c += vec3(0.95) * smoothstep(0.76, 0.98, d.y);
  return c;
}

vec3 aces(vec3 x){
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

vec4 render(vec2 f){
  vec2 uv = (2.0 * f - R) / R.y - off;
  vec3 ta = vec3(0.0, 1.5 + ex * 1.2, 0.0);
  vec3 ro = ta + dist * vec3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch));
  vec3 w = normalize(ta - ro);
  vec3 u = normalize(cross(w, vec3(0.0, 1.0, 0.0)));
  vec3 v = cross(u, w);
  vec3 rd = normalize(uv.x * u + uv.y * v + 4.0 * w);

  float t = 0.0;
  vec2 h = vec2(0.0);
  bool hit = false;
  for(int i = 0; i < 240; i++){
    h = map(ro + rd * t);
    if(h.x < 0.0011){ hit = true; break; }
    t += h.x;
    if(t > 30.0) break;
  }

  if(hit){
    vec3 p = ro + rd * t;
    vec3 n = nor(p);
    vec3 r = reflect(rd, n);
    vec3 l = normalize(vec3(-0.55, 0.82, 0.55));
    float dif = max(dot(n, l), 0.0) * shadow(p + n * 0.01, l);
    float o = ao(p, n);
    float fr = pow(1.0 - max(dot(n, -rd), 0.0), 4.5);
    vec3 c;

    if(h.y == 1.0 || h.y == 3.0){
      float grain = 0.96 + 0.04 * sin(p.y * 95.0 + atan(p.z, p.x + 1e-6) * 2.0);
      vec3 base = (h.y == 1.0 ? vec3(0.80, 0.83, 0.88) : vec3(0.92, 0.72, 0.42)) * grain;
      float spec = pow(max(dot(r, l), 0.0), 42.0) * (0.45 + 0.55 * dif);
      c = base * env(r) * (0.42 + 0.58 * o) * 0.92 + base * dif * 0.22 + vec3(1.0) * spec * 0.35 + fr * 0.34;
    } else {
      vec3 base = h.y == 2.0 ? vec3(0.028, 0.031, 0.036) : vec3(0.90, 0.30, 0.04);
      float spec = pow(max(dot(r, l), 0.0), 28.0) * dif;
      c = base * (0.48 * o + 1.35 * dif) + env(r) * (0.04 + 0.48 * fr) * o + spec * 0.24;
    }
    c = aces(c * 0.92);
    return vec4(pow(c, vec3(0.4545)), 1.0);
  }

  if(rd.y < 0.0){
    float tf = -ro.y / rd.y;
    vec3 p = ro + rd * tf;
    float fall = 1.0 - smoothstep(0.9, 3.6, length(p.xz));
    if(fall > 0.0){
      vec3 l = normalize(vec3(-0.55, 0.82, 0.55));
      float a = (1.0 - shadow(p + vec3(0.0, 0.002, 0.0), l)) * 0.34 + (1.0 - ao(p, vec3(0.0, 1.0, 0.0))) * 0.72;
      return vec4(0.0, 0.0, 0.0, clamp(a * fall, 0.0, 0.78));
    }
  }
  return vec4(0.0);
}

void main(){
  vec4 s = vec4(0.0);
  vec2 fc = gl_FragCoord.xy - vpOrigin;
  for(int i = 0; i < 4; i++){
    if(i >= aa) break;
    vec2 o = aa == 1 ? vec2(0.0) : (aa == 2 ? vec2(float(i) * 0.5 - 0.25) : vec2(float(i / 2), float(i - 2 * (i / 2))) * 0.5 - 0.25);
    vec4 c = render(fc + o);
    s += vec4(c.rgb * c.a, c.a);
  }
  gl_FragColor = s / float(aa);
}`;

const BG = `precision highp float;
uniform vec2 R, at;
uniform float T, P;

float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for(int i = 0; i < 5; i++){ v += a * n(p); p = p * 2.03 + 7.1; a *= 0.5; }
  return v;
}
float line(float x, float w){ return 1.0 - smoothstep(0.0, w, abs(fract(x - 0.5) - 0.5)); }

vec3 scene(int k, vec2 u){
  vec3 c = vec3(0.0);
  float hz = at.y + 0.22;
  if(k == 0){
    vec3 warm = vec3(1.0, 0.42, 0.08);
    c = mix(vec3(0.02, 0.03, 0.055), vec3(0.085, 0.11, 0.175), 1.0 - smoothstep(hz, 1.0, u.y));
    c += warm * 0.42 * exp(-abs(u.y - hz) * 4.8);
    if(u.y > hz){
      float x = u.x * 3.0;
      float col = floor(x);
      float top = hz + 0.08 + 0.34 * h(vec2(col, 3.0));
      if(u.y < top){
        c *= 0.46;
        c += warm * 0.45 * step(0.84, h(floor(vec2(u.x * 40.0, u.y * 28.0)))) * step(0.42, fract(u.x * 40.0)) * step(0.52, fract(u.y * 28.0)) * 0.45;
      }
      for(int i = 0; i < 3; i++){
        float fi = float(i);
        float bx = u.x - (-1.2 + fi * 1.2) - (1.0 - u.y) * (0.35 + 0.1 * sin(T * 0.3 + fi));
        c += vec3(0.52, 0.65, 0.92) * 0.085 * exp(-bx * bx * 26.0) * smoothstep(hz, 1.0, u.y);
      }
    } else {
      float z = 0.35 / (hz - u.y + 0.001);
      float x = u.x * z;
      float g = max(line(x * 2.5, 0.03 * z), line(z * 2.5 - T * 0.25, 0.05 * z));
      c = vec3(0.02, 0.026, 0.04) + warm * g * 0.48 * exp(-z * 0.58);
      c += warm * 0.22 * exp(-(hz - u.y) * 9.0);
    }
    for(int i = 0; i < 3; i++){
      float s = 9.0 + float(i) * 7.0;
      vec2 q = u * s + vec2(sin(T * 0.4 + float(i)) * 0.6, -T * (0.7 + float(i) * 0.4));
      vec2 id = floor(q);
      vec2 f = fract(q) - 0.5 - 0.35 * (vec2(h(id), h(id + 5.0)) - 0.5);
      c += warm * step(0.86, h(id + float(i) * 9.0)) * 0.011 / (dot(f, f) * 14.0 + 0.02) * 0.18;
    }
  } else if(k == 1){
    c = mix(vec3(0.012, 0.075, 0.18), vec3(0.02, 0.18, 0.38), exp(-length(u - at) * 0.85));
    vec2 q = u + vec2(T * 0.012, 0.0);
    c += vec3(0.35, 0.72, 1.0) * (max(line(q.x * 12.0, 0.04), line(q.y * 12.0, 0.04)) * 0.07 + max(line(q.x * 2.4, 0.012), line(q.y * 2.4, 0.012)) * 0.18);
    float r = length(u - at - vec2(0.0, 0.5));
    for(int i = 0; i < 3; i++){
      float rr = 0.55 + float(i) * 0.22;
      float a = atan(u.y - at.y - 0.5, u.x - at.x);
      c += vec3(0.5, 0.85, 1.0) * (1.0 - smoothstep(0.0, 0.004, abs(r - rr))) * step(0.45, fract(a * (4.0 + float(i) * 3.0) / 6.283 + T * 0.04 * (float(i) - 1.0))) * 0.5;
    }
    c += vec3(0.6, 0.9, 1.0) * 0.22 * exp(-abs(u.y - (fract(T * 0.13) * 2.4 - 1.2)) * 60.0);
  } else if(k == 2){
    vec2 q = u * 1.25;
    float a = fbm(q + vec2(T * 0.045, 0.0));
    float b = fbm(q * 1.2 + a * 2.5 - vec2(0.0, T * 0.065));
    float v = fbm(q + b * 3.0);
    c = mix(vec3(0.02, 0.03, 0.05), vec3(0.20, 0.28, 0.38), v);
    c += vec3(0.85, 0.92, 1.0) * pow(max(0.0, sin(v * 17.0 + b * 6.0)), 14.0) * 0.38;
    c += vec3(1.0, 0.5, 0.15) * pow(b, 4.0) * 0.95;
    c *= 1.0 - 0.35 * length(u - at) * 0.5;
  } else if(k == 3){
    float g = fbm(u * 3.0) * 0.6 + fbm(u * 22.0) * 0.4;
    c = vec3(0.28, 0.27, 0.26) * (0.42 + g * 0.78);
    c -= 0.12 * step(0.965, n(u * 60.0));
    c *= 1.0 - 0.32 * max(line(u.x * 1.1, 0.006), line(u.y * 1.4 + 0.2, 0.006));
    vec2 d = u - at - vec2(0.0, 0.45);
    c *= 0.25 + 1.12 * exp(-dot(d, d) * 1.1);
    c *= vec3(1.08, 1.0, 0.92);
    float s = u.x * 0.8 - u.y + 0.3;
    c += vec3(1.0, 0.75, 0.45) * 0.09 * (1.0 - smoothstep(0.0, 0.12, abs(fract(s * 1.6 - T * 0.03) - 0.5) - 0.12));
  } else {
    c = mix(vec3(0.09, 0.02, 0.08), vec3(0.012, 0.02, 0.05), length(u - at) * 0.62);
    vec2 d = u - at; d.y *= 2.6;
    float r = length(d);
    c += vec3(1.0, 0.42, 0.08) * pow(max(0.0, sin(r * 22.0 - T * 3.8)), 10.0) * exp(-r * 1.15) * 0.85;
    for(int i = 0; i < 5; i++){
      float fi = float(i);
      float y = 0.45 + 0.09 * fi + sin(u.x * (5.0 + fi) + T * (2.0 + fi * 0.4)) * 0.065 * exp(-abs(u.x - at.x) * 0.4) * (1.0 - fi * 0.12);
      c += mix(vec3(0.15, 0.78, 1.0), vec3(1.0, 0.35, 0.45), fi / 4.0) * 0.0022 / (abs(u.y - y) + 0.0045);
    }
  }
  return c;
}

void main(){
  vec2 u = (2.0 * gl_FragCoord.xy - R) / R.y;
  int i = int(floor(P));
  float f = smoothstep(0.15, 0.85, fract(P));
  vec3 c = vec3(0.0);
  for(int k = 0; k < 5; k++){
    float w = 0.0;
    if(k == i) w += 1.0 - f;
    if(k == i + 1) w += f;
    if(w > 0.001) c += scene(k, u) * w;
  }
  vec2 d = u - at; d.y *= 3.4;
  float r = length(d);
  c *= 1.0 - 0.52 * exp(-r * r * 14.0);
  c += vec3(1.0, 0.52, 0.14) * (0.0042 / (abs(r - 0.50) + 0.006) + 0.0016 / (abs(r - 0.66) + 0.006) * (0.6 + 0.4 * sin(atan(d.y, d.x) * 3.0 - T * 1.5)));
  c *= 1.0 - 0.14 * dot(u * 0.5, u * 0.5);
  c += (h(u * 500.0 + fract(T)) - 0.5) * 0.022;
  gl_FragColor = vec4(c, 1.0);
}`;

function compileProgram(gl, fragSrc) {
  const prog = gl.createProgram();
  for (const [type, src] of [
    [gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'],
    [gl.FRAGMENT_SHADER, fragSrc]
  ]) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh) || 'Shader compile error');
    }
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(prog) || 'Program link error');
  }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return prog;
}

export function createWebGLEngine(stageCanvas, bgCanvas) {
  let stageCtx = null;
  let bgCtx = null;
  let stageDraw = null;
  let bgDraw = null;
  let webglFailed = false;
  let currentScale = 1;

  try {
    stageCtx = stageCanvas.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true, alpha: true });
    if (!stageCtx) throw new Error('WebGL not available');
    const prog = compileProgram(stageCtx, FS);
    const U = name => stageCtx.getUniformLocation(prog, name);
    const uR = U('R');
    const uVp = U('vpOrigin');
    const uY = U('yaw');
    const uPi = U('pitch');
    const uD = U('dist');
    const uM = U('model');
    const uAA = U('aa');
    const uEx = U('ex');
    const uOff = U('off');
    const uT = U('time');

    stageDraw = ({ model, yaw, pitch, dist, aa, ex, offX, offY, time, viewport, clipRect }) => {
      const g = stageCtx;
      if (viewport) {
        // Scissored sub-viewport in canvas device pixels (for Act 3 detail slot)
        const dpr = stageCanvas.width / Math.max(1, window.innerWidth);
        const vx = Math.round(viewport.x * dpr);
        const vy = Math.round((window.innerHeight - (viewport.y + viewport.h)) * dpr);
        const vw = Math.max(1, Math.round(viewport.w * dpr));
        const vh = Math.max(1, Math.round(viewport.h * dpr));
        g.disable(g.SCISSOR_TEST);
        g.clearColor(0, 0, 0, 0);
        g.clear(g.COLOR_BUFFER_BIT);
        g.enable(g.SCISSOR_TEST);
        if (clipRect) {
          const sx0 = Math.round(Math.max(viewport.x, clipRect.left) * dpr);
          const sx1 = Math.round(Math.min(viewport.x + viewport.w, clipRect.right) * dpr);
          const syTop = Math.max(viewport.y, clipRect.top);
          const syBot = Math.min(viewport.y + viewport.h, clipRect.bottom);
          const sy0 = Math.round((window.innerHeight - syBot) * dpr);
          const sw = Math.max(0, sx1 - sx0);
          const sh = Math.max(0, Math.round((syBot - syTop) * dpr));
          g.scissor(sx0, sy0, sw, sh);
        } else {
          g.scissor(vx, vy, vw, vh);
        }
        g.viewport(vx, vy, vw, vh);
        g.uniform2f(uR, vw, vh);
        g.uniform2f(uVp, vx, vy);
      } else {
        g.disable(g.SCISSOR_TEST);
        g.viewport(0, 0, stageCanvas.width, stageCanvas.height);
        g.uniform2f(uR, stageCanvas.width, stageCanvas.height);
        g.uniform2f(uVp, 0, 0);
      }
      g.uniform1f(uY, yaw);
      g.uniform1f(uPi, pitch);
      g.uniform1f(uD, dist);
      g.uniform1i(uM, model);
      g.uniform1i(uAA, aa);
      g.uniform1f(uEx, ex || 0);
      g.uniform2f(uOff, offX || 0, offY || 0);
      g.uniform1f(uT, time || 0);
      g.drawArrays(g.TRIANGLES, 0, 3);
    };
  } catch (err) {
    webglFailed = true;
  }

  try {
    bgCtx = bgCanvas.getContext('webgl', { preserveDrawingBuffer: true });
    if (bgCtx) {
      const pr = compileProgram(bgCtx, BG);
      const U = k => bgCtx.getUniformLocation(pr, k);
      const uR = U('R'), uA = U('at'), uT = U('T'), uP = U('P');
      bgDraw = (atX, atY, p, time) => {
        const k = Math.min(1, 1200 / Math.max(innerWidth, innerHeight));
        const w = Math.max(1, (innerWidth * k) | 0);
        const h = Math.max(1, (innerHeight * k) | 0);
        if (bgCanvas.width !== w || bgCanvas.height !== h) {
          bgCanvas.width = w;
          bgCanvas.height = h;
        }
        bgCtx.viewport(0, 0, w, h);
        bgCtx.uniform2f(uR, w, h);
        bgCtx.uniform2f(uA, atX, atY);
        bgCtx.uniform1f(uT, time);
        bgCtx.uniform1f(uP, Math.max(0, Math.min(p, 3.999)));
        bgCtx.drawArrays(bgCtx.TRIANGLES, 0, 3);
      };
    }
  } catch (err) {
    // Background canvas falls back to solid --bg
  }

  function resize(resScale = 1) {
    currentScale = resScale;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const k = Math.min(dpr, 1280 / Math.max(innerWidth, innerHeight)) * resScale;
    const w = Math.max(1, (innerWidth * k) | 0);
    const h = Math.max(1, (innerHeight * k) | 0);
    if (stageCanvas.width !== w || stageCanvas.height !== h) {
      stageCanvas.width = w;
      stageCanvas.height = h;
    }
  }

  // Project 3D point onto screen coordinates matching the shader camera & viewport
  function project3D(yPos, rOffset, yaw, pitch, dist, ex, offX, offY, angleOffset = 0, viewport = null) {
    const vx = viewport ? viewport.x : 0;
    const vy = viewport ? viewport.y : 0;
    const vw = viewport ? viewport.w : innerWidth;
    const vh = viewport ? viewport.h : innerHeight;

    const ta = [0, 1.5 + ex * 1.2, 0];
    const ro = [
      ta[0] + dist * Math.sin(yaw) * Math.cos(pitch),
      ta[1] + dist * Math.sin(pitch),
      ta[2] + dist * Math.cos(yaw) * Math.cos(pitch)
    ];
    const norm = v => {
      const l = Math.hypot(v[0], v[1], v[2]) || 1;
      return [v[0] / l, v[1] / l, v[2] / l];
    };
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross = (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
    const w = norm([ta[0] - ro[0], ta[1] - ro[1], ta[2] - ro[2]]);
    const u = norm(cross(w, [0, 1, 0]));
    const v = cross(u, w);

    // Offset along camera horizontal axis + slight depth/forward offset if angleOffset given
    const pt = [
      u[0] * rOffset + w[0] * angleOffset,
      yPos,
      u[2] * rOffset + w[2] * angleOffset
    ];
    const rel = [pt[0] - ro[0], pt[1] - ro[1], pt[2] - ro[2]];
    const z = dot(rel, w);
    if (z <= 0.1) return null;

    const uvX = 4.0 * dot(rel, u) / z + offX;
    const uvY = 4.0 * dot(rel, v) / z + offY;
    const sx = vx + (uvX * vh + vw) * 0.5;
    const sy = vy + (vh - (uvY * vh + vh) * 0.5);
    return [sx, sy];
  }

  return {
    webglFailed,
    resize,
    getScale: () => currentScale,
    renderStage: params => stageDraw && stageDraw(params),
    clearStage: () => {
      if (!stageCtx) return;
      stageCtx.disable(stageCtx.SCISSOR_TEST);
      stageCtx.clearColor(0, 0, 0, 0);
      stageCtx.clear(stageCtx.COLOR_BUFFER_BIT);
    },
    renderBg: (atX, atY, p, time) => bgDraw && bgDraw(atX, atY, p, time),
    project3D
  };
}
