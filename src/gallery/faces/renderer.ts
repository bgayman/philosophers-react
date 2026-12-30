import {
  Box3, DirectionalLight, Group, HemisphereLight, Mesh, Object3D, OrthographicCamera,
  PCFShadowMap, Scene, Vector3, WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { createRig, Face, fitFace } from './rig';
import type { Box } from './camera';
import { pipeSmoke } from './pipe';
import { createBackdrop } from './backdrop';
import { createLook } from './look';
import { createLookPass } from './lookPass';
import { createShoulder } from './shoulder';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

async function load(path: string, signal: AbortSignal) {
  const response = await fetch('/gallery/faces/' + path + '.glb', { signal });
  if (!response.ok) throw new Error('Model unavailable');
  const { scene } = await loader.parseAsync(await response.arrayBuffer(), '');
  return scene;
}

function release(model: Object3D) {
  model.traverse(part => {
    if (!(part instanceof Mesh)) return;
    part.geometry.dispose();
    for (const material of [part.material].flat()) material.dispose();
  });
}

export function createRenderer(canvas: HTMLCanvasElement, plate: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 5);
  camera.position.z = 2;
  const pivot = new Group();

  const key = new DirectionalLight(0xfff2df, 1.9);
  key.position.set(-.6, 1.1, 1.5);
  const rim = new DirectionalLight(0xe0ecff, 1.85);
  rim.position.set(.75, .45, -.6);
  const fill = new DirectionalLight(0xcadfff, .5);
  fill.position.set(1, .4, .4);
  scene.add(pivot, new HemisphereLight(0xe7ebff, 0xf3c5b9, 1.55), key, rim, fill);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  key.castShadow = true;
  key.shadow.mapSize.set(512, 512);
  Object.assign(key.shadow.camera, { left: -.32, right: .32, top: .32, bottom: -.32, near: 1, far: 2.6 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = .0009;
  key.shadow.radius = 4;
  key.shadow.intensity = .75;

  let rig: ReturnType<typeof createRig> | undefined;
  let bounds: Box3;
  let smoke: ReturnType<typeof pipeSmoke> | undefined;
  let tracking = false;
  let companion: Group | undefined;
  let shoulder: ReturnType<typeof createShoulder> | undefined;
  let side = 1;
  let drop = 0;
  const chin = new Vector3();
  const portrait = new Box3();
  const center = new Vector3();
  let backdrop: ReturnType<typeof createBackdrop> | undefined;

  // Grade the 3D layers to match the camera while it runs. ?look=off turns
  // this off and ?look=2 doubles it, to compare by eye on a device.
  const setting = new URLSearchParams(window.location.search).get('look');
  const strength = setting === 'off' ? 0 : Math.min(Math.abs(Number(setting ?? 1)) || 1, 4);
  const pass = strength ? createLookPass(renderer) : undefined;
  const look = createLook(strength);
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let graded = false;
  let seed = 0;

  function clearBackground() {
    if (!backdrop) return;
    release(backdrop.set);
    backdrop.dispose();
    backdrop = undefined;
  }

  async function background(id: string, signal: AbortSignal) {
    clearBackground();
    if (!id) return;
    const set = await load('backgrounds/' + id, signal);
    if (signal.aborted) return release(set);
    backdrop = createBackdrop(set, plate);
    tracking = false;
  }

  // The horse shares the lights and depth buffer, but has its own pivot.
  // Its eyes and muzzle must stay independent of the wearer's expressions.
  async function horse(show: boolean, signal: AbortSignal) {
    if (companion) {
      scene.remove(companion);
      release(companion);
      if (shoulder) {
        scene.remove(shoulder.shade);
        shoulder.dispose();
      }
      companion = shoulder = undefined;
    }
    if (!show) return;
    const model = await load('horse', signal);
    if (signal.aborted) return release(model);
    model.traverse(part => {
      if (part instanceof Mesh) part.castShadow = part.receiveShadow = true;
    });
    shoulder = createShoulder(model);
    scene.add(model, shoulder.shade);
    companion = model;
    tracking = false;
  }

  function beside(x: number, y: number, side: number, size: number, yaw: number) {
    if (!companion) return;
    companion.scale.setScalar(size);
    companion.position.set(x + side * (.064 + .066 * size), y + .042 * size, -.052);
    companion.rotation.set(.035, -.16 * side + yaw * .08, .125 * side, 'YXZ');
  }

  // Lower the horse until its chin rests on the wearer's shoulder. The reach is
  // limited, so in a close-up it stays beside the mask instead of leaving the picture.
  function rest(width: number, height: number, x: number, y: number, scale: number, size: number) {
    if (!companion || !shoulder) return;
    companion.updateMatrixWorld();
    chin.set(0, -.163, 0).applyMatrix4(companion.matrixWorld);
    const column = (x + chin.x * scale) / width, half = .035 * size * scale / width;
    const top = shoulder.ledge(column - half, column + half);
    const gap = top === undefined ? 0 : chin.y - ((1 - top) * height - y) / scale + .014 * size;
    const target = Math.max(0, Math.min(.17, gap));
    drop += (target - drop) * (tracking ? .25 : 1);
    companion.position.y -= drop;
    companion.updateMatrixWorld();
    shoulder.shade.visible = top !== undefined && Math.abs(gap - drop) < .03;
    shoulder.shade.scale.setScalar(size);
    shoulder.shade.position.set(chin.x, chin.y - drop - .004 * size, companion.position.z - .06 * size);
  }

  // Reuse one WebGL context. The room uses perspective, while the mask is
  // fitted to the face in pixels and needs its own depth buffer.
  function render(mask = true) {
    if (pass && graded) {
      const room = backdrop;
      if (room) {
        pass.layer(() => room.drawSet(renderer), true);
        renderer.autoClear = false;
        room.drawPerson(renderer);
        renderer.autoClear = true;
      }
      if (mask) pass.layer(() => renderer.render(scene, camera), !room);
      else if (!room) renderer.clear();
      return;
    }
    if (backdrop) {
      backdrop.draw(renderer);
      renderer.clearDepth();
      renderer.autoClear = false;
    }
    if (mask) renderer.render(scene, camera);
    else if (!backdrop) renderer.clear();
    renderer.autoClear = true;
  }

  // Move the view around the model so lighting and shadows stay in the same units
  // whether the face is at the edge of the picture or right up against the lens.
  function draw(width: number, height: number, x: number, y: number, scale: number) {
    if (canvas.width !== width || canvas.height !== height) renderer.setSize(width, height, false);
    camera.left = -x / scale;
    camera.right = (width - x) / scale;
    camera.bottom = -y / scale;
    camera.top = (height - y) / scale;
    camera.updateProjectionMatrix();
    render();
  }

  function preview(angle = -.22) {
    if (!rig) return;
    tracking = false;
    graded = false;
    look.reset();
    rig.show(null);
    if (smoke) smoke.plume.visible = false;
    bounds.getCenter(rig.model.position).negate();
    pivot.rotation.set(.045, angle, 0);
    const size = bounds.getSize(new Vector3());
    const aspect = backdrop && canvas.clientHeight ? canvas.clientWidth / canvas.clientHeight : 1;
    const width = Math.round(1024 * Math.min(1, aspect));
    const height = Math.round(1024 / Math.max(1, aspect));
    backdrop?.position(false, .2 * Math.sin(angle), 0);
    if (companion) {
      shoulder?.update(undefined, width, height);
      beside(0, 0, -1, .9, angle);
      const scale = Math.min(width, height) * (backdrop ? .76 : .85) / .31;
      draw(width, height, width / 2 + .056 * scale, height / 2 + .006 * scale, scale);
      return;
    }
    const span = (backdrop?.previewSpan ?? .793) * Math.min(width, height);
    draw(width, height, width / 2, height / 2, span / Math.max(size.x, size.y, size.z));
  }

  function track(face: Face | null, width: number, height: number, frame?: ImageBitmap, matte?: ImageBitmap) {
    if (pass && frame) {
      // Animate the grain once per camera frame, so a photo matches the viewfinder.
      if (!still) seed = (seed + 1) % 256;
      pass.set(look.update(frame, face), seed);
      graded = true;
    }
    if (!rig || !face) {
      tracking = false;
      rig?.show(null);
      if (width !== canvas.width || height !== canvas.height) renderer.setSize(width, height, false);
      backdrop?.position(true, 0, 0);
      render(false);
      return false;
    }
    const { position, orientation, scale } = fitFace(face, width, height, rig.head, rig.fitScale);
    rig.model.position.setScalar(0);
    pivot.quaternion.slerp(orientation, tracking ? .7 : 1);
    rig.show(face.weights);
    smoke?.update();
    backdrop?.position(true, (position.x / width - .5) * .55, (position.y / height - .5) * .26);
    portrait.copy(bounds);
    if (companion) {
      // Pick the roomier shoulder when the face appears, then hold that
      // side through head turns. Camera right is left in the mirrored photo.
      bounds.getCenter(center).applyQuaternion(pivot.quaternion);
      const left = position.x / scale + center.x;
      const right = width / scale - left;
      if (!tracking) side = right + .025 >= left ? 1 : -1;
      const room = side > 0 ? right : left;
      const size = Math.max(.4, Math.min(.9, (room - .064) / .175));
      beside(center.x, center.y, side, size, pivot.rotation.y);
      shoulder?.update(matte, width, height);
      if (matte) rest(width, height, position.x, position.y, scale, size);
      companion.updateMatrixWorld();
      // The body runs on past the bottom of the picture. Only the head has to fit.
      for (const part of companion.children) if (part.name !== 'Body') portrait.expandByObject(part);
    }
    draw(width, height, position.x, position.y, scale);
    tracking = true;
    // Suggest reframing if an edge of the mask is well outside the shot.
    // A small margin allows for head rotation and minor tracking jitter.
    const margin = .06 * (bounds.max.y - bounds.min.y);
    return portrait.min.x + margin < camera.left || portrait.max.x - margin > camera.right ||
      portrait.min.y + margin < camera.bottom || portrait.max.y - margin > camera.top;
  }

  async function select(id: string, signal: AbortSignal) {
    const model = await load(id, signal);
    if (signal.aborted) return release(model);
    const next = createRig(model, id);
    model.traverse(part => {
      if (part instanceof Mesh) part.castShadow = part.receiveShadow = true;
    });
    if (rig) release(rig.model);
    pivot.clear();
    bounds = new Box3().setFromObject(model, true);
    pivot.add(model);
    smoke?.dispose();
    const emitter = model.getObjectByName('pipeSmoke');
    smoke = emitter && pipeSmoke(emitter);
    if (smoke) scene.add(smoke.plume);
    rig = next;
    tracking = false;
  }

  return { select, background, horse, preview, track,
    /** Where the mask sits in the picture while tracking, as fractions of its width and height from the top left. */
    box(): Box | undefined {
      if (!tracking) return undefined;
      const w = camera.right - camera.left, h = camera.top - camera.bottom;
      return { left: (portrait.min.x - camera.left) / w, right: (portrait.max.x - camera.left) / w,
        top: (camera.top - portrait.max.y) / h, bottom: (camera.top - portrait.min.y) / h,
        companion: companion ? (side > 0 ? 'right' : 'left') : undefined };
    },
    capture() {
      // WebGL may have discarded the drawing buffer since the last frame.
      if (!tracking) return false;
      render();
      return true;
    },
    dispose() {
      if (rig) release(rig.model);
      if (companion) release(companion);
      shoulder?.dispose();
      clearBackground();
      smoke?.dispose();
      pass?.dispose();
      key.shadow.dispose();
      renderer.dispose();
    },
  };
}
