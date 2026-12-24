import {
  Camera, CustomBlending, HalfFloatType, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Scene,
  ShaderMaterial, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
} from 'three';
import type { Look } from './look';

const vertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0., 1.);
}`;

const fragmentShader = `
uniform sampler2D map;
uniform vec2 texel;
uniform vec3 gain;
uniform float blur, black, white, grain, chroma, size, seed;
varying vec2 vUv;

vec3 encode(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
}

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec3 cell(vec2 p) {
  p += seed * vec2(13., 7.);
  return vec3(hash(p), hash(p + 19.19), hash(p + 47.7)) - .5;
}

// Unit-variance noise. Blend from per-pixel grain towards two-pixel blotches.
vec3 noise(vec2 p) {
  vec2 q = p / 2. - .5;
  vec2 i = floor(q), f = fract(q);
  vec3 coarse = mix(mix(cell(i + 300.), cell(i + vec2(301., 300.)), f.x),
    mix(cell(i + vec2(300., 301.)), cell(i + 301.), f.x), f.y) * 1.5;
  float k = clamp(size - 1., 0., 1.);
  return 3.464 * mix(cell(floor(p)), coarse, k) / sqrt(k * k + (1. - k) * (1. - k));
}

void main() {
  vec2 o = texel * blur;
  vec4 c = texture2D(map, vUv) * .25 +
    (texture2D(map, vUv + vec2(o.x, 0.)) + texture2D(map, vUv - vec2(o.x, 0.)) +
      texture2D(map, vUv + vec2(0., o.y)) + texture2D(map, vUv - vec2(0., o.y))) * .125 +
    (texture2D(map, vUv + o) + texture2D(map, vUv - o) +
      texture2D(map, vUv + vec2(o.x, -o.y)) + texture2D(map, vUv - vec2(o.x, -o.y))) * .0625;
  float a = clamp(c.a, 0., 1.);
  if (a <= 0.) {
    gl_FragColor = vec4(0.);
    return;
  }
  // The layer is premultiplied. Grade its colour, then weight it again.
  vec3 rgb = encode(clamp(c.rgb / c.a * gain, 0., 1.));
  rgb = black + rgb * (white - black);
  vec3 n = noise(gl_FragCoord.xy);
  vec3 tint = vec3(n.y, 0., n.z);
  tint -= dot(tint, vec3(.299, .587, .114));
  // Sensor noise shows most in the shadows once the picture is gamma encoded.
  float level = mix(1.25, .6, dot(rgb, vec3(.299, .587, .114)));
  rgb += level * (grain * n.x + chroma * tint);
  gl_FragColor = vec4(clamp(rgb, 0., 1.) * a, a);
}`;

// Draws a 3D layer off screen, then copies it to the canvas with the camera's
// exposure, softness and grain. The person's own pixels never pass through it.
export function createLookPass(renderer: WebGLRenderer) {
  // Linear light needs more than 8 bits to keep the shadows from banding.
  if (!renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float')) return;
  const target = new WebGLRenderTarget(1, 1, { samples: 4, type: HalfFloatType });
  const uniforms = {
    map: { value: target.texture },
    texel: { value: new Vector2() },
    gain: { value: new Vector3(1, 1, 1) },
    blur: { value: 0 }, black: { value: 0 }, white: { value: 1 },
    grain: { value: 0 }, chroma: { value: 0 }, size: { value: 1 }, seed: { value: 0 },
  };
  const material = new ShaderMaterial({
    uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false, transparent: true,
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const scene = new Scene().add(quad);
  const camera = new Camera();

  return {
    set(look: Look, seed: number) {
      uniforms.gain.value.fromArray(look.tint).multiplyScalar(look.gain);
      uniforms.blur.value = look.blur;
      uniforms.black.value = look.black;
      uniforms.white.value = look.white;
      uniforms.grain.value = look.grain;
      uniforms.chroma.value = look.chroma;
      uniforms.size.value = look.size;
      uniforms.seed.value = seed;
    },
    // Composite over what is already on the canvas unless asked to clear it.
    layer(draw: () => void, clear: boolean) {
      const { width, height } = renderer.domElement;
      if (target.width !== width || target.height !== height) target.setSize(width, height);
      uniforms.texel.value.set(1 / width, 1 / height);
      renderer.setRenderTarget(target);
      draw();
      renderer.setRenderTarget(null);
      renderer.autoClear = clear;
      renderer.render(scene, camera);
      renderer.autoClear = true;
    },
    dispose() {
      target.dispose();
      material.dispose();
      quad.geometry.dispose();
    },
  };
}
