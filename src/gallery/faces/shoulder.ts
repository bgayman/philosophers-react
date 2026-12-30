import { CanvasTexture, LinearFilter, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry, ShaderMaterial, Vector2 } from 'three';

const size = 256;
// The parts of the horse that stand behind the wearer. Its head stays in front.
const behind = ['Neck', 'Mane', 'Body'];

/** How far down the picture the wearer's shoulder is between two columns, as a fraction of its height.
 *  Follows the silhouette up from the bottom edge. Undefined if the wearer doesn't reach it there. */
export function ledge(pixels: ArrayLike<number>, columns: number, rows: number) {
  let total = 0, found = 0;
  for (let x = 0; x < columns; x++) {
    let y = rows;
    while (y > 0 && pixels[((y - 1) * columns + x) * 4 + 3] > 127) y--;
    if (y === rows) continue;
    total += y / rows;
    found++;
  }
  return found * 2 > columns ? total / found : undefined;
}

/** Tucks the horse behind the wearer: their cutout hides its neck and body, and its chin casts a soft shadow on them. */
export function createShoulder(horse: Object3D) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const image = new CanvasTexture(canvas);
  image.generateMipmaps = false;
  image.minFilter = LinearFilter;
  const uniforms = { matte: { value: image }, view: { value: new Vector2(1, 1) }, cut: { value: 0 } };

  const body = horse.getObjectByName('Body');
  for (const name of behind) {
    horse.getObjectByName(name)?.traverse(part => {
      if (!(part instanceof Mesh)) return;
      const material = (part.material as MeshStandardMaterial).clone();
      material.transparent = true;
      material.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, uniforms);
        shader.fragmentShader = 'uniform sampler2D matte; uniform vec2 view; uniform float cut;\n' +
          shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          diffuseColor.a *= 1. - cut * texture2D(matte, gl_FragCoord.xy / view).a;
          if (diffuseColor.a < .01) discard;`);
      };
      part.material = material;
    });
  }
  if (body) body.visible = false;

  const shade = new Mesh(new PlaneGeometry(.17, .075), new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 at; void main() { at = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D matte; uniform vec2 view; varying vec2 at;
      void main() {
        float a = .5 * smoothstep(1., .1, length(at)) * texture2D(matte, gl_FragCoord.xy / view).a;
        gl_FragColor = vec4(0., 0., 0., a);
      }`,
  }));
  shade.renderOrder = -1;
  shade.visible = false;

  return {
    shade,
    /** Take the cutout for this frame, or none for the camera-free preview. */
    update(matte: ImageBitmap | undefined, width: number, height: number) {
      uniforms.cut.value = matte ? 1 : 0;
      if (body) body.visible = !!matte;
      shade.visible = false;
      if (!matte) return;
      uniforms.view.value.set(width, height);
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(matte, 0, 0, size, size);
      image.needsUpdate = true;
    },
    /** The height of the shoulder between two fractions of the picture's width. */
    ledge(from: number, to: number) {
      const left = Math.max(0, Math.floor(from * size)), right = Math.min(size, Math.ceil(to * size));
      return right > left ? ledge(ctx.getImageData(left, 0, right - left, size).data, right - left, size) : undefined;
    },
    dispose() {
      image.dispose();
      shade.geometry.dispose();
      shade.material.dispose();
    },
  };
}
