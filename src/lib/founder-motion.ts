/**
 * Moves an illustrated founder between his two poses: thumbs-up and arms
 * crossed. At rest the original drawing is shown untouched. In between, the
 * figure is taken apart into a body and forearms: the body bends from one
 * stance to the other while the forearms swing around the elbows.
 *
 * Coordinates are pixels in the 1200px-tall thumbs-up drawing. The crossed-arms
 * drawing is lined up with it at the neck, CROSSED_X pixels to the left.
 */
export type FounderName = "red" | "black";

export const VIEW = { x: -60, y: -20, width: 512, height: 1240 };
export const CROSSED_X = -15;

const HEIGHT = 1200;
const THUMB_WIDTH = 392;
const CROSSED_WIDTH = 422;

type Box = readonly [number, number, number, number];
/** Where each cut-out forearm sits in the drawing it came from. */
const BOXES = {
  left: [0, 350, 122, 545],
  pocket: [266, 457, 392, 678],
  tucked: [255 + CROSSED_X, 385, 345 + CROSSED_X, 450],
  front: [114 + CROSSED_X, 425, 374 + CROSSED_X, 535],
} satisfies Record<string, Box>;

/**
 * Body outline, row by row, in both stances: y, then left edge, gap between the
 * legs (or the middle), right edge. Around the elbows (y 500-550) the shift is
 * kept close to the rows above so the sleeves bend without creasing.
 */
const OUTLINE: readonly (readonly [number, number, number, number, number, number, number, number, number, number])[] = [
  // thumbs-up: y, left, gap, gap, right | crossed: y, left, gap, gap, right
  [335, 82, 208, 208, 336, 335, 82, 208, 208, 336],
  [360, 63, 209, 209, 356, 360, 43, 203, 203, 363],
  [390, 50, 208, 208, 366, 390, 36, 201, 201, 366],
  [420, 36, 204, 204, 373, 420, 29, 198, 198, 366],
  [450, 16, 198, 198, 379, 450, 25, 193, 193, 361],
  [480, 3, 195, 195, 386, 480, 27, 189, 189, 350],
  [500, 2, 193, 193, 383, 500, 26, 186, 186, 352],
  [530, 11, 190, 190, 360, 530, 34, 184, 184, 332],
  [548, 14, 192, 192, 350, 548, 37, 186, 186, 326],
  [566, 95, 196, 196, 297, 565, 98, 191, 191, 291],
  [590, 88, 192, 192, 295, 585, 90, 191, 191, 293],
  [640, 104, 202, 202, 300, 628, 90, 192, 192, 294],
  [700, 104, 201, 201, 298, 700, 78, 191, 191, 304],
  [760, 109, 196, 212, 303, 760, 78, 185, 200, 311],
  [850, 120, 193, 231, 308, 850, 82, 176, 222, 320],
  [950, 126, 199, 246, 325, 950, 78, 172, 239, 342],
  [1050, 125, 208, 253, 337, 1050, 65, 163, 255, 362],
  [1085, 118, 205, 259, 344, 1085, 64, 162, 259, 360],
  [1110, 101, 204, 264, 349, 1110, 50, 158, 268, 361],
  [1150, 63, 206, 259, 380, 1150, -1, 163, 268, 391],
  [1200, 63, 206, 259, 388, 1200, -8, 163, 268, 405],
];

/** Where a point of the thumbs-up body ends up in the crossed-arms stance. */
function toCrossed(x: number, y: number): [number, number] {
  if (y <= OUTLINE[0][0]) return [x, y];
  const next = Math.max(1, OUTLINE.findIndex((row) => row[0] >= y));
  const a = OUTLINE[next - 1];
  const b = OUTLINE[next];
  const k = (y - a[0]) / (b[0] - a[0]);
  const row = a.map((value, i) => value + (b[i] - value) * k);
  const from = row.slice(1, 5);
  const to = row.slice(6, 10);
  if (x <= from[0]) return [x + to[0] - from[0], row[5]];
  if (x >= from[3]) return [x + to[3] - from[3], row[5]];
  const i = x < from[1] ? 0 : x > from[2] ? 2 : 1;
  const span = from[i + 1] - from[i];
  return [span < 1 ? to[i] : to[i] + ((x - from[i]) / span) * (to[i + 1] - to[i]), row[5]];
}

const VERTEX = `#version 300 es
in vec2 a_from;
in vec2 a_to;
in vec2 a_uv;
uniform float u_mix, u_dip, u_tilt;
uniform vec4 u_view;
uniform mat3 u_move;
uniform bool u_limb;
out vec2 v_uv;
void main() {
  v_uv = a_uv;
  vec2 p = (u_move * vec3(mix(a_from, a_to, u_mix), 1.0)).xy;
  // A small dip of the knees and tilt of the head carry the movement.
  if (!u_limb) {
    float head = 1.0 - smoothstep(276.0, 334.0, a_from.y);
    float s = sin(u_tilt * head), c = cos(u_tilt * head);
    vec2 d = p - vec2(209.0, 303.0);
    p = vec2(209.0, 303.0) + vec2(c * d.x - s * d.y, s * d.x + c * d.y);
  }
  p.y += u_dip * (u_limb ? 1.0 : clamp((1085.0 - a_from.y) / 445.0, 0.0, 1.0));
  vec2 clip = (p - u_view.xy) / u_view.zw * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision mediump float;
in vec2 v_uv;
uniform sampler2D u_tex;
uniform float u_alpha;
out vec4 color;
void main() { color = texture(u_tex, v_uv) * u_alpha; }`;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ramp = (v: number, from: number, to: number) => clamp01((v - from) / (to - from));
const ease = (v: number) => (v < 0.5 ? 4 * v * v * v : 1 - (-2 * v + 2) ** 3 / 2);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const RAD = Math.PI / 180;

/** Column-major matrix: turn from `angle0` to `angle` about an elbow and stretch along the forearm. */
function swing(from: readonly [number, number], to: readonly [number, number], angle0: number, angle: number, stretch: number) {
  const c0 = Math.cos(angle0 * RAD), s0 = Math.sin(angle0 * RAD);
  const c = Math.cos(angle * RAD), s = Math.sin(angle * RAD);
  const a = c * stretch * c0 + s * s0;
  const b = s * stretch * c0 - c * s0;
  const d = c * stretch * s0 - s * c0;
  const e = s * stretch * s0 + c * c0;
  return [a, b, 0, d, e, 0, to[0] - a * from[0] - d * from[1], to[1] - b * from[0] - e * from[1], 1];
}
const STILL = [1, 0, 0, 0, 1, 0, 0, 0, 1];

function shaderOf(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

async function load(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

export type FounderMotion = {
  /** 0 = thumbs-up, 1 = arms crossed, anything between = on the way. */
  draw: (progress: number) => void;
  dispose: () => void;
};

/** Rejects when WebGL2 or an image is unavailable, or when aborted while loading. */
export async function createFounderMotion(
  canvas: HTMLCanvasElement,
  name: FounderName,
  signal: AbortSignal,
): Promise<FounderMotion> {
  const red = name === "red";
  const images = await Promise.all([
    load(`/team/founder-${name}${red ? "" : "-swapped"}.webp`),
    load(`/team/founder-${name}${red ? "-swapped" : ""}.webp`),
    load(`/team/founder-${name}-body.webp`),
    load(`/team/founder-${name}-arm-left.webp`),
    load(`/team/founder-${name}-arm-pocket.webp`),
    load(`/team/founder-${name}-arm-tucked.webp`),
    load(`/team/founder-${name}-arm-front.webp`),
  ]);
  signal.throwIfAborted();

  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) throw new Error("WebGL2 is unavailable");
  const program = gl.createProgram()!;
  gl.attachShader(program, shaderOf(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, shaderOf(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "Link failed");
  gl.useProgram(program);

  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const [thumb, crossed, body, left, pocket, tucked, front] = images.map((image) => {
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  });

  const mesh = (box: Box, cols: number, rows: number, target?: (x: number, y: number) => [number, number]) => {
    const data: number[] = [];
    const point = (c: number, r: number) => {
      const u = c / cols, v = r / rows;
      const x = lerp(box[0], box[2], u), y = lerp(box[1], box[3], v);
      data.push(x, y, ...(target ? target(x, y) : [x, y]), u, v);
    };
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        point(c, r); point(c + 1, r); point(c, r + 1);
        point(c + 1, r); point(c + 1, r + 1); point(c, r + 1);
      }
    }
    const vao = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    ["a_from", "a_to", "a_uv"].forEach((attribute, i) => {
      const location = gl.getAttribLocation(program, attribute);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, 2, gl.FLOAT, false, 24, i * 8);
    });
    return { vao, buffer, count: data.length / 6 };
  };
  const meshes = {
    thumb: mesh([0, 0, THUMB_WIDTH, HEIGHT], 4, 60),
    crossed: mesh([CROSSED_X, 0, CROSSED_WIDTH + CROSSED_X, HEIGHT], 4, 60),
    body: mesh([0, 0, THUMB_WIDTH, HEIGHT], 56, 120, toCrossed),
    left: mesh(BOXES.left, 1, 1),
    pocket: mesh(BOXES.pocket, 1, 1),
    tucked: mesh(BOXES.tucked, 1, 1),
    front: mesh(BOXES.front, 1, 1),
  };
  const uniform = Object.fromEntries(
    ["u_mix", "u_dip", "u_tilt", "u_view", "u_move", "u_limb", "u_alpha"].map((key) => [key, gl.getUniformLocation(program, key)]),
  );
  gl.uniform4f(uniform.u_view, VIEW.x, VIEW.y, VIEW.width, VIEW.height);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const paint = (texture: WebGLTexture, { vao, count }: { vao: WebGLVertexArrayObject; count: number }, alpha: number, move = STILL, limb = false) => {
    if (alpha <= 0) return;
    gl.uniform1f(uniform.u_alpha, alpha);
    gl.uniformMatrix3fv(uniform.u_move, false, move);
    gl.uniform1i(uniform.u_limb, limb ? 1 : 0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, count);
  };

  return {
    draw(progress) {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(canvas.clientWidth * ratio);
      const height = Math.round(canvas.clientHeight * ratio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const p = clamp01(progress);
      const arc = Math.sin(Math.PI * p);
      gl.uniform1f(uniform.u_dip, 20 * arc);
      gl.uniform1f(uniform.u_tilt, 0.09 * arc);
      gl.uniform1f(uniform.u_mix, 0);
      if (p === 0) return paint(thumb, meshes.thumb, 1);

      if (p < 1) {
        const stance = ease(ramp(p, 0.04, 0.86));
        const fold = ease(ramp(p, 0, 0.72));
        const cross = ease(ramp(p, 0.1, 0.88));
        const puppet = 1 - ramp(p, 0.95, 1);
        gl.uniform1f(uniform.u_mix, stance);
        paint(body, meshes.body, puppet);
        gl.uniform1f(uniform.u_mix, 0);
        // The thumbs-up forearm swings down and in, out of sight behind the other one.
        const elbowL: [number, number] = [lerp(36, 57, stance), lerp(516, 511, stance)];
        paint(left, meshes.left, puppet, swing([36, 516], elbowL, -63, lerp(-63, -10, fold), lerp(1, 1.6, fold ** 3)), true);
        // Its hand comes to rest on the opposite arm, rising from behind the front one.
        const tuck = 1 - ease(ramp(p, 0.58, 0.9));
        paint(tucked, meshes.tucked, puppet * ramp(p, 0.58, 0.62), [1, 0, 0, 0, 1, 0, -34 * tuck, 62 * tuck, 1], true);
        // The other hand leaves the pocket and sweeps up across the chest.
        const elbowR: [number, number] = [lerp(372, 341, stance), lerp(486, 484, stance)];
        const angle = lerp(119, 187.5, cross);
        paint(front, meshes.front, puppet * ramp(p, 0, 0.1), swing([341, 484], elbowR, 187.5, angle, lerp(0.65, 1, cross)), true);
        paint(pocket, meshes.pocket, puppet * (1 - ramp(p, 0.08, 0.2)), swing([372, 486], elbowR, 119, angle, lerp(1, 1.5, cross)), true);
      }
      paint(crossed, meshes.crossed, ramp(p, 0.87, 0.95));
    },
    dispose() {
      [thumb, crossed, body, left, pocket, tucked, front].forEach((texture) => gl.deleteTexture(texture));
      Object.values(meshes).forEach(({ vao, buffer }) => {
        gl.deleteVertexArray(vao);
        gl.deleteBuffer(buffer);
      });
      gl.deleteProgram(program);
    },
  };
}
