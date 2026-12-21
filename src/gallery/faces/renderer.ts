import {
  Box3, DirectionalLight, Group, HemisphereLight, Mesh, Object3D, OrthographicCamera,
  PCFShadowMap, Scene, Vector3, WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { createRig, Face, fitFace } from './rig';
import { pipeSmoke } from './pipe';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

function release(model: Object3D) {
  model.traverse(part => {
    if (!(part instanceof Mesh)) return;
    part.geometry.dispose();
    for (const material of [part.material].flat()) material.dispose();
  });
}

export function createRenderer(canvas: HTMLCanvasElement) {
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

  // Move the view around the model so lighting and shadows stay in the same units
  // whether the face is at the edge of the picture or right up against the lens.
  function draw(width: number, height: number, x: number, y: number, scale: number) {
    if (canvas.width !== width || canvas.height !== height) renderer.setSize(width, height, false);
    camera.left = -x / scale;
    camera.right = (width - x) / scale;
    camera.bottom = -y / scale;
    camera.top = (height - y) / scale;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  function preview(angle = -.22) {
    if (!rig) return;
    tracking = false;
    rig.show(null);
    if (smoke) smoke.plume.visible = false;
    bounds.getCenter(rig.model.position).negate();
    pivot.rotation.set(.045, angle, 0);
    const size = bounds.getSize(new Vector3());
    draw(1024, 1024, 512, 512, 812 / Math.max(size.x, size.y, size.z));
  }

  function track(face: Face | null, width: number, height: number) {
    if (!rig || !face) {
      tracking = false;
      rig?.show(null);
      renderer.clear();
      return false;
    }
    const { position, orientation, scale } = fitFace(face, width, height, rig.head);
    rig.model.position.setScalar(0);
    pivot.quaternion.slerp(orientation, tracking ? .7 : 1);
    rig.show(face.weights);
    smoke?.update();
    draw(width, height, position.x, position.y, scale);
    tracking = true;
    // Suggest reframing if an edge of the mask is well outside the shot.
    // A small margin allows for head rotation and minor tracking jitter.
    const margin = .06 * (bounds.max.y - bounds.min.y);
    return bounds.min.x + margin < camera.left || bounds.max.x - margin > camera.right ||
      bounds.min.y + margin < camera.bottom || bounds.max.y - margin > camera.top;
  }

  async function select(id: string, signal: AbortSignal) {
    const response = await fetch('/gallery/faces/' + id + '.glb', { signal });
    if (!response.ok) throw new Error('Mask unavailable');
    const { scene: model } = await loader.parseAsync(await response.arrayBuffer(), '');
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

  return { select, preview, track,
    capture() {
      // WebGL may have discarded the drawing buffer since the last frame.
      if (!tracking) return false;
      renderer.render(scene, camera);
      return true;
    },
    dispose() {
      if (rig) release(rig.model);
      smoke?.dispose();
      key.shadow.dispose();
      renderer.dispose();
    },
  };
}
