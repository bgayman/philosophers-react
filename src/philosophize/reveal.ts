import { link } from '../webgl';

// Port of PhilosophizeReveal.metal. Coordinates stay in CSS points, including at Retina scale.
// The texture contains premultiplied text over transparent padding, with the origin at top left.
const vertex = `
attribute vec2 corner;
varying vec2 uv;
void main() {
  uv = vec2(corner.x, -corner.y) * 0.5 + 0.5;
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

const fragment = `
precision highp float;
varying vec2 uv;
uniform sampler2D answer;
uniform vec2 size;
uniform vec3 liquid;
uniform float time, glow, ether, presence, fold, top, glowHeight;

vec4 sampleText(vec2 point) {
  return texture2D(answer, point / size);
}
void main() {
  vec2 position = uv * size;
  vec2 center = vec2(size.x * 0.5, top + glowHeight * 0.5);
  vec2 delta = (position - center) / max(vec2(size.x * 0.32, glowHeight * 0.8), vec2(1.0));
  vec4 glowColor = vec4(liquid, 1.0) * (glow * exp(-dot(delta, delta) * 1.8));
  if (presence <= 0.0) {
    gl_FragColor = glowColor;
    return;
  }

  vec2 source = vec2(position.x, top + (position.y - top) / max(fold, 0.05));
  float t = time * mix(1.0, 2.2, ether);
  source.x += ether * (6.0 * sin(source.y * 0.13 + t * 2.1) + 2.5 * sin(source.y * 0.31 - t * 3.4));
  source.y += ether * (3.0 * sin(source.x * 0.045 + t * 1.6) + 1.5 * sin(source.x * 0.12 - t * 2.3));

  // Nine soft-focus taps with separated color channels, plus an eight-sample halo.
  vec2 fringe = vec2(1.6 * ether, 0.0);
  vec4 sharp = vec4(0.0);
  float halo = 0.0;
  for (int i = 0; i < 9; i++) {
    float a = float(i) * 0.785398;
    vec2 direction = vec2(cos(a), sin(a));
    vec2 tap = i == 0 ? source : source + 5.0 * ether * direction;
    vec4 m = sampleText(tap);
    vec4 l = sampleText(tap - fringe);
    vec4 r = sampleText(tap + fringe);
    sharp += vec4(l.r, m.g, r.b, max(max(l.a, m.a), r.a));
    if (i < 8) halo += sampleText(source + 9.0 * direction).a;
  }
  sharp /= 9.0;
  sharp.rgb = mix(sharp.rgb, liquid * sharp.a, 0.7 * ether);
  vec4 haloColor = vec4(liquid, 1.0) * (halo / 8.0) * (0.35 * ether);
  vec4 text = (sharp + haloColor * (1.0 - sharp.a)) * presence;
  gl_FragColor = text + glowColor * (1.0 - text.a);
}`;

export const PADDING = 28;
export const PLACEHOLDER_LINES = 9;

function smoothstep(start: number, end: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

// The shader fold and the DOM row height run on the same clock as the SwiftUI original.
export function revealFrame(time: number, elapsed: number, lines: number) {
  const levels = Math.max(1, Math.ceil(Math.log2(Math.max(1, lines))));
  const splitDuration = Math.max(0.45 * (levels - 1), 0.3);
  const riseStart = 0.3 + splitDuration * 0.6;
  const total = riseStart + 2;
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.2);
  const glow = (0.25 + 0.25 * pulse) * (1 - smoothstep(0, 0.6, elapsed));
  const ether = 1 - smoothstep(riseStart, total, elapsed);
  const presence = 0.4 * smoothstep(0.05, 0.5, elapsed) + 0.6 * (1 - ether);
  const growth = smoothstep(0.3, 0.3 + splitDuration, elapsed);
  const height = PLACEHOLDER_LINES + (lines - PLACEHOLDER_LINES) * growth;
  return { time, glow, ether, presence, height, fold: lines ? height / lines : 1, done: elapsed >= total };
}

export function createReveal(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, depth: false, antialias: false });
  if (!gl) throw new Error('No WebGL context');
  const program = link(gl, vertex, fragment);
  const buffer = gl.createBuffer();
  const texture = gl.createTexture();
  const dispose = () => {
    gl.deleteTexture(texture);
    gl.deleteBuffer(buffer);
    gl.useProgram(null);
    gl.deleteProgram(program);
  };
  if (!buffer || !texture) {
    dispose();
    throw new Error('Cannot allocate reveal resources');
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const keys = ['time', 'glow', 'ether', 'presence', 'fold'] as const;
  const locations = keys.map(uniform);
  gl.uniform1f(uniform('top'), PADDING);

  return {
    dispose,
    setSource(image: HTMLCanvasElement, width: number, height: number, lineHeight: number, dark: boolean) {
      canvas.width = image.width;
      canvas.height = image.height;
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.uniform2f(uniform('size'), width, height);
      gl.uniform1f(uniform('glowHeight'), lineHeight * PLACEHOLDER_LINES);
      gl.uniform3fv(uniform('liquid'), dark ? [0.42, 0.47, 0.95] : [0.13, 0.16, 0.52]);
      if (gl.getError() !== gl.NO_ERROR) throw new Error('Cannot draw answer texture');
    },
    draw(frame: ReturnType<typeof revealFrame>) {
      keys.forEach((key, i) => gl.uniform1f(locations[i], frame[key]));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
