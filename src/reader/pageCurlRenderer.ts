/**
 * WebGL renderer for the reader's page curl (the classic iOS page-turn).
 *
 * The turning page is a grid mesh wrapped around a cylinder in the vertex shader. Everything is in CSS
 * pixels with the origin at the canvas's top-left. The turning page's own coordinates run from the
 * spine outwards: x = 0 at the spine (the left edge of a single page), x = pageWidth at the free edge.
 *
 * For a fold line with unit normal n, offset a and radius r, a point q on the page is left alone when
 * t = q·n − a ≤ 0, wraps around the cylinder while 0 < t < πr, and beyond that lies flat again on top,
 * travelling back the other way, showing its reverse side.
 */

export interface CurlPose {
  /** Unit normal of the fold line, in page coordinates (x from the spine outwards, y down). */
  nx: number;
  ny: number;
  /** Offset of the fold line along the normal. */
  a: number;
  /** Cylinder radius. */
  r: number;
}

export interface CurlScene {
  /** True when two pages show side by side; the canvas is then two pages wide with the spine mid-way. */
  isSpread: boolean;
  pageWidth: number;
  pageHeight: number;
  /** Page lying on the left of the spine throughout the turn (spreads only). */
  underLeft: TexImageSource | null;
  /** Page revealed beneath the turning page. */
  underRight: TexImageSource;
  /** Face of the turning page that starts out visible. */
  front: TexImageSource;
  /** Reverse of the turning page. Null shows the front faintly through the paper instead. */
  back: TexImageSource | null;
  /** Paper colour as [r, g, b] in 0–1, used for the see-through reverse. */
  paper: [number, number, number];
  /** Strength of the cast shadows, 0–1. Dark themes need less. */
  shadowStrength: number;
  /** Brightness added to the reverse of the turning page, so it stands off a dark page beneath it. */
  backLift: number;
}

const GRID_X = 64;
const GRID_Y = 40;

const QUAD_VS = `
attribute vec2 a_corner;
uniform vec4 u_rect;
uniform vec2 u_resolution;
varying vec2 v_uv;
varying vec2 v_world;
void main() {
  v_uv = a_corner;
  v_world = u_rect.xy + a_corner * u_rect.zw;
  vec2 clip = v_world / u_resolution * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

const QUAD_FS = `
precision mediump float;
uniform sampler2D u_tex;
uniform float u_spine;
uniform vec2 u_n;
uniform float u_a;
uniform float u_r;
uniform float u_shadow;
varying vec2 v_uv;
varying vec2 v_world;
void main() {
  vec3 color = texture2D(u_tex, v_uv).rgb;
  // Shadow the lifted paper throws onto the page being revealed, strongest right at the fold.
  float d = dot(vec2(v_world.x - u_spine, v_world.y), u_n) - u_a;
  float reach = u_r * 1.6 + 10.0;
  float shade = d > 0.0 ? u_shadow * exp(-d / reach) : 0.0;
  gl_FragColor = vec4(color * (1.0 - shade), 1.0);
}`;

const CURL_VS = `
attribute vec2 a_uv;
uniform vec2 u_page;
uniform float u_spine;
uniform vec2 u_resolution;
uniform vec2 u_n;
uniform float u_a;
uniform float u_r;
uniform vec2 u_offset;
varying vec2 v_uv;
varying float v_phi;
varying float v_lift;
const float PI = 3.141592653589793;
void main() {
  vec2 q = a_uv * u_page;
  float t = dot(q, u_n) - u_a;
  vec2 pos = q;
  float phi = 0.0;
  float lift = 0.0;
  if (t > 0.0) {
    float arc = PI * u_r;
    if (t < arc) {
      phi = t / u_r;
      pos = q - u_n * t + u_n * (u_r * sin(phi));
      lift = u_r * (1.0 - cos(phi));
    } else {
      phi = PI;
      pos = q - u_n * t - u_n * (t - arc);
      lift = 2.0 * u_r;
    }
  }
  v_uv = a_uv;
  v_phi = phi;
  v_lift = lift;
  vec2 world = vec2(u_spine + pos.x, pos.y) + u_offset;
  vec2 clip = world / u_resolution * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

const CURL_FS = `
precision mediump float;
uniform sampler2D u_front;
uniform sampler2D u_back;
uniform int u_pass;        // 0: the side still facing up, 1: the reverse side, 2: the reverse side's shadow
uniform int u_ghostBack;   // 1: no reverse texture, show the front faintly through the paper
uniform vec3 u_paper;
uniform float u_alpha;
uniform float u_backLift;
varying vec2 v_uv;
varying float v_phi;
varying float v_lift;
const float HALF_PI = 1.5707963267948966;
const float PI = 3.141592653589793;
void main() {
  bool reverse = v_phi > HALF_PI;
  if (u_pass == 0) {
    if (reverse) discard;
    vec3 color = texture2D(u_front, v_uv).rgb;
    // The paper darkens as it turns up and away from the light.
    float shade = 1.0 - 0.28 * sin(v_phi);
    gl_FragColor = vec4(color * shade, 1.0);
  } else if (u_pass == 1) {
    if (!reverse) discard;
    vec3 color = u_ghostBack == 1
      ? mix(texture2D(u_front, v_uv).rgb, u_paper, 0.86)
      : texture2D(u_back, vec2(1.0 - v_uv.x, v_uv.y)).rgb;
    // Around the curl: dark at the rim, brightening over the top, with a soft sheen just past the crest.
    float around = smoothstep(HALF_PI, PI, v_phi);
    float shade = 0.74 + 0.26 * around;
    // The sheen is light added to the paper, so it scales with how bright the paper is:
    // full strength on white, barely there on a dark page.
    float paperLight = dot(u_paper, vec3(0.299, 0.587, 0.114));
    float sheen = 0.07 * paperLight * exp(-pow((v_phi - 0.78 * PI) / 0.3, 2.0));
    // On dark paper only the curved part is lifted, so the flat reverse keeps the page's own colour.
    float curved = 1.0 - smoothstep(0.82 * PI, PI, v_phi);
    gl_FragColor = vec4(color * shade + sheen + u_backLift * curved * around, 1.0);
  } else {
    if (!reverse) discard;
    gl_FragColor = vec4(0.0, 0.0, 0.0, u_alpha);
  }
}`;

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Could not create shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Shader failed to compile: ${log}`);
  }
  return shader;
}

function link(gl: WebGLRenderingContext, vs: string, fs: string): WebGLProgram {
  const program = gl.createProgram();
  if (!program) throw new Error('Could not create program');
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`Program failed to link: ${gl.getProgramInfoLog(program)}`);
  }
  return program;
}

type TextureSlot = 'underLeft' | 'underRight' | 'front' | 'back';

export class PageCurlRenderer {
  private gl: WebGLRenderingContext;
  private quadProgram: WebGLProgram;
  private curlProgram: WebGLProgram;
  private quadBuffer: WebGLBuffer;
  private gridBuffer: WebGLBuffer;
  private gridIndexBuffer: WebGLBuffer;
  private gridIndexCount: number;
  private textures: Record<TextureSlot, WebGLTexture>;
  private scene: CurlScene | null = null;
  private lost = false;
  private uniformCache = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: true,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
    });
    if (!gl) throw new Error('WebGL is not available');
    this.gl = gl;
    canvas.addEventListener('webglcontextlost', this.handleContextLost);

    this.quadProgram = link(gl, QUAD_VS, QUAD_FS);
    this.curlProgram = link(gl, CURL_VS, CURL_FS);

    this.quadBuffer = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);

    const vertices = new Float32Array((GRID_X + 1) * (GRID_Y + 1) * 2);
    let v = 0;
    for (let y = 0; y <= GRID_Y; y++) {
      for (let x = 0; x <= GRID_X; x++) {
        vertices[v++] = x / GRID_X;
        vertices[v++] = y / GRID_Y;
      }
    }
    const indices = new Uint16Array(GRID_X * GRID_Y * 6);
    let i = 0;
    for (let y = 0; y < GRID_Y; y++) {
      for (let x = 0; x < GRID_X; x++) {
        const tl = y * (GRID_X + 1) + x;
        const bl = tl + GRID_X + 1;
        indices[i++] = tl;
        indices[i++] = bl;
        indices[i++] = tl + 1;
        indices[i++] = tl + 1;
        indices[i++] = bl;
        indices[i++] = bl + 1;
      }
    }
    this.gridIndexCount = indices.length;
    this.gridBuffer = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.gridBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    this.gridIndexBuffer = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.gridIndexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    this.textures = {
      underLeft: this.createTexture(),
      underRight: this.createTexture(),
      front: this.createTexture(),
      back: this.createTexture(),
    };
  }

  /** False once the GPU context has been lost; the caller should stop using this renderer. */
  get isUsable(): boolean {
    return !this.lost;
  }

  private handleContextLost = (event: Event) => {
    event.preventDefault();
    this.lost = true;
  };

  private createTexture(): WebGLTexture {
    const gl = this.gl;
    const texture = gl.createTexture() as WebGLTexture;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return texture;
  }

  private upload(slot: TextureSlot, source: TexImageSource) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.textures[slot]);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  }

  private uniform(program: WebGLProgram, name: string): WebGLUniformLocation | null {
    let cache = this.uniformCache.get(program);
    if (!cache) {
      cache = new Map();
      this.uniformCache.set(program, cache);
    }
    if (!cache.has(name)) cache.set(name, this.gl.getUniformLocation(program, name));
    return cache.get(name) ?? null;
  }

  /** Sizes the drawing buffer and uploads the pages for a turn. Throws if a page can't be used as a texture. */
  setScene(scene: CurlScene, pixelRatio: number) {
    const cssWidth = scene.isSpread ? scene.pageWidth * 2 : scene.pageWidth;
    const width = Math.max(1, Math.round(cssWidth * pixelRatio));
    const height = Math.max(1, Math.round(scene.pageHeight * pixelRatio));
    if (this.canvas.width !== width) this.canvas.width = width;
    if (this.canvas.height !== height) this.canvas.height = height;
    this.gl.viewport(0, 0, width, height);

    if (scene.underLeft) this.upload('underLeft', scene.underLeft);
    this.upload('underRight', scene.underRight);
    this.upload('front', scene.front);
    if (scene.back) this.upload('back', scene.back);
    this.scene = scene;
  }

  draw(pose: CurlPose) {
    const scene = this.scene;
    if (!scene || this.lost) return;
    const gl = this.gl;
    const { pageWidth: W, pageHeight: H } = scene;
    const spine = scene.isSpread ? W : 0;
    const resolution: [number, number] = [scene.isSpread ? W * 2 : W, H];

    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.clearColor(scene.paper[0], scene.paper[1], scene.paper[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    // --- The pages lying flat beneath the turn
    gl.useProgram(this.quadProgram);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    const corner = gl.getAttribLocation(this.quadProgram, 'a_corner');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(this.uniform(this.quadProgram, 'u_resolution'), resolution[0], resolution[1]);
    gl.uniform1f(this.uniform(this.quadProgram, 'u_spine'), spine);
    gl.uniform2f(this.uniform(this.quadProgram, 'u_n'), pose.nx, pose.ny);
    gl.uniform1f(this.uniform(this.quadProgram, 'u_a'), pose.a);
    gl.uniform1f(this.uniform(this.quadProgram, 'u_r'), pose.r);
    gl.uniform1i(this.uniform(this.quadProgram, 'u_tex'), 0);
    gl.activeTexture(gl.TEXTURE0);

    if (scene.isSpread && scene.underLeft) {
      gl.bindTexture(gl.TEXTURE_2D, this.textures.underLeft);
      gl.uniform4f(this.uniform(this.quadProgram, 'u_rect'), 0, 0, W, H);
      gl.uniform1f(this.uniform(this.quadProgram, 'u_shadow'), 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.bindTexture(gl.TEXTURE_2D, this.textures.underRight);
    gl.uniform4f(this.uniform(this.quadProgram, 'u_rect'), spine, 0, W, H);
    // The fold shadow fades in as the page lifts, so a page at rest shows none.
    const lifted = Math.min(1, pose.r / 12);
    gl.uniform1f(this.uniform(this.quadProgram, 'u_shadow'), 0.42 * scene.shadowStrength * lifted);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // --- The turning page
    gl.useProgram(this.curlProgram);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.gridBuffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.gridIndexBuffer);
    const uv = gl.getAttribLocation(this.curlProgram, 'a_uv');
    gl.enableVertexAttribArray(uv);
    gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(this.uniform(this.curlProgram, 'u_page'), W, H);
    gl.uniform1f(this.uniform(this.curlProgram, 'u_spine'), spine);
    gl.uniform2f(this.uniform(this.curlProgram, 'u_resolution'), resolution[0], resolution[1]);
    gl.uniform2f(this.uniform(this.curlProgram, 'u_n'), pose.nx, pose.ny);
    gl.uniform1f(this.uniform(this.curlProgram, 'u_a'), pose.a);
    gl.uniform1f(this.uniform(this.curlProgram, 'u_r'), pose.r);
    gl.uniform3f(this.uniform(this.curlProgram, 'u_paper'), scene.paper[0], scene.paper[1], scene.paper[2]);
    gl.uniform1i(this.uniform(this.curlProgram, 'u_ghostBack'), scene.back ? 0 : 1);
    gl.uniform1f(this.uniform(this.curlProgram, 'u_backLift'), scene.backLift);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.textures.front);
    gl.uniform1i(this.uniform(this.curlProgram, 'u_front'), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, scene.back ? this.textures.back : this.textures.front);
    gl.uniform1i(this.uniform(this.curlProgram, 'u_back'), 1);

    const drawGrid = () => gl.drawElements(gl.TRIANGLES, this.gridIndexCount, gl.UNSIGNED_SHORT, 0);

    // The side still facing up.
    gl.uniform1i(this.uniform(this.curlProgram, 'u_pass'), 0);
    gl.uniform2f(this.uniform(this.curlProgram, 'u_offset'), 0, 0);
    drawGrid();

    // Shadow of the turned-over part, falling on whatever lies under it: a run of faint offset
    // copies stands in for a blur. It reaches further the higher the paper is lifted.
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1i(this.uniform(this.curlProgram, 'u_pass'), 2);
    const reach = Math.min(1, pose.r / 18);
    const dir = pose.nx >= 0 ? -1 : 1;
    const SHADOW_COPIES = 12;
    for (let copy = 1; copy <= SHADOW_COPIES; copy++) {
      const step = copy / SHADOW_COPIES;
      gl.uniform2f(
        this.uniform(this.curlProgram, 'u_offset'),
        dir * step * 14 * reach,
        step * 7 * reach
      );
      gl.uniform1f(this.uniform(this.curlProgram, 'u_alpha'), 0.028 * scene.shadowStrength * reach);
      drawGrid();
    }
    gl.disable(gl.BLEND);

    // The reverse side, on top of everything.
    gl.uniform1i(this.uniform(this.curlProgram, 'u_pass'), 1);
    gl.uniform2f(this.uniform(this.curlProgram, 'u_offset'), 0, 0);
    drawGrid();
    gl.activeTexture(gl.TEXTURE0);
  }

  dispose() {
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    const gl = this.gl;
    if (this.lost) return;
    Object.values(this.textures).forEach((t) => gl.deleteTexture(t));
    gl.deleteBuffer(this.quadBuffer);
    gl.deleteBuffer(this.gridBuffer);
    gl.deleteBuffer(this.gridIndexBuffer);
    gl.deleteProgram(this.quadProgram);
    gl.deleteProgram(this.curlProgram);
  }
}

/**
 * The fold for a turn that is `progress` of the way through (0 = page flat where it started,
 * 1 = fully turned over) and that leads with a corner: `tilt` is the fold's lean in radians,
 * positive when the bottom corner comes up first.
 */
export function curlPose(progress: number, tilt: number, pageWidth: number, pageHeight: number): CurlPose {
  const p = Math.min(1, Math.max(0, progress));
  // The fold straightens as the page comes over, so it always lands square on the spine.
  const theta = tilt * (1 - p) * (1 - p);
  const nx = Math.cos(theta);
  const ny = Math.sin(theta);
  // Furthest any point of the page reaches along the normal. The fold starts just off that corner
  // (nothing curled) and ends on the spine (everything turned over).
  const reach = pageWidth * nx + Math.max(0, pageHeight * ny);
  const a = reach * (1 - p);
  const maxRadius = Math.min(pageWidth * 0.1, 64);
  const r = Math.max(0.75, maxRadius * Math.pow(Math.sin(Math.PI * p), 0.6));
  return { nx, ny, a, r };
}
