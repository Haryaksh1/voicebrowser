// The light in the room. One soft picture behind the whole page, drawn on the graphics chip.
// It drifts like sun through a curtain, follows the pointer a little and swells when something is said.
// Everything in it is blurry, so it is drawn small and stretched, which keeps it cheap on any device.
// makeLight returns null where the browser cannot draw it, and the page keeps its still pictures.
function makeLight() {
  const canvas = document.createElement("canvas");
  canvas.className = "light";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return null;

  const frag = `
  precision highp float;
  uniform sampler2D room, wall;
  uniform vec2 res, at, eye, hand;
  uniform vec3 base;
  uniform float time, turn, glow, push, wave, open, day;

  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6. - 15.) + 10.);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  vec2 cover(vec2 p) {
    float r = res.x / res.y, k = 16. / 9.;
    return r > k ? vec2(p.x, (p.y - .5) * k / r + .5) : vec2((p.x - .5) * r / k + .5, p.y);
  }
  float blob(vec2 p, vec2 c, float size) { vec2 d = (p - c) * vec2(res.x / res.y, 1.) / size; return exp(-dot(d, d)); }

  void main() {
    vec2 uv = gl_FragCoord.xy / res;
    vec2 p = (uv - eye) / (1. + push * 1.6) + eye;
    vec2 drift = vec2(noise(p * 2.2 + time * .13), noise(p * 2.2 + 9. - time * .11)) - .5;
    p += drift * .11 + (hand - .5) * .025;

    float d = length((uv - at) * vec2(res.x / res.y, 1.));
    float said = exp(-pow((d - wave * 1.7) / .22, 2.)) * smoothstep(0., .12, wave) * (1. - wave);
    float curtain = 1. - smoothstep(open * 1.25 - .4, open * 1.25, abs(uv.x - .56));
    float near = blob(uv, hand, .34);

    vec3 night = mix(texture2D(room, cover(p)).rgb, texture2D(wall, cover(p)).rgb * smoothstep(-.02, .42, uv.y) * (1. - smoothstep(.8, 1.02, uv.y)), turn) * glow;
    night += vec3(1., .62, .24) * (blob(p, at, .34) * .3 * glow * (1. - turn * .75) + near * .07 + said * .34);
    night = base + night * curtain * (1. - base);

    float sun = min(1., (blob(p, at, .5) * .78 + said * .5) * glow + near * .12) * curtain;
    float leaf = blob(p, vec2(.82, .7), .5) * .5 * glow * (1. - turn * .8) * curtain;
    vec3 noon = mix(mix(base, vec3(.95, .82, .58), glow * .5 * (1. - uv.y)), vec3(1., .72, .33), sun);
    noon = mix(noon, vec3(.87, .94, .4), leaf);

    gl_FragColor = vec4(mix(night, noon, day), 1.);
  }`;

  const program = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, "attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }"], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, code);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(program)); return null; }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const u = (name) => gl.getUniformLocation(program, name);
  const at = Object.fromEntries(["res", "at", "eye", "hand", "base", "time", "turn", "glow", "push", "wave", "open", "day"].map((n) => [n, u(n)]));

  const picture = (src, unit) => new Promise((done, fail) => {
    const img = new Image();
    img.onload = () => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.uniform1i(u(["room", "wall"][unit]), unit);
      done();
    };
    img.onerror = fail;
    img.src = src;
  });

  // turn mixes the hero light into the story light, push moves the camera in, wave is one spoken line passing
  const now = { turn: 0, glow: 1, push: 0, wave: 1, open: 0, x: 0.32, y: 0.38, eyeX: 0.57, eyeY: 0.35, handX: 0.5, handY: 0.5 };
  const size = () => {
    canvas.width = innerWidth > innerHeight ? 640 : 360;
    canvas.height = Math.round((canvas.width * innerHeight) / innerWidth);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(at.res, canvas.width, canvas.height);
  };
  const light = matchMedia("(prefers-color-scheme: light)");
  const theme = () => {
    const c = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim().match(/\w\w/g).map((h) => parseInt(h, 16) / 255);
    gl.uniform3f(at.base, ...c);
    gl.uniform1f(at.day, light.matches ? 1 : 0);
  };
  light.addEventListener("change", theme);
  addEventListener("resize", size);
  size();
  theme();

  canvas.addEventListener("webglcontextlost", () => document.documentElement.classList.remove("lit"));
  return {
    now,
    ready: Promise.all([picture("assets/room.jpg", 0), picture("assets/bokeh.jpg", 1)]).then(() => {
      document.body.prepend(canvas);
      document.documentElement.classList.add("lit");
    }),
    draw(time) {
      for (const k of ["turn", "glow", "push", "wave", "open"]) gl.uniform1f(at[k], now[k]);
      gl.uniform2f(at.at, now.x, now.y);
      gl.uniform2f(at.eye, now.eyeX, now.eyeY);
      gl.uniform2f(at.hand, now.handX, now.handY);
      gl.uniform1f(at.time, time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
