import { readFileSync } from 'fs';
import { Box3, BoxGeometry, Group, Matrix4, Mesh, Vector3 } from 'three';
import { masks } from './masks';
import { createRig, Face, fitFace } from './rig';

test('all thirteen profiles have a preview and named, eye-centered mask parts', () => {
  expect(new Set(masks.map(m => m.handle)).size).toBe(13);
  for (const mask of masks) {
    expect(readFileSync('public' + mask.thumbnail).toString('ascii', 8, 12)).toBe('WEBP');
    const glb = readFileSync('public/gallery/faces/' + mask.id + '.glb');
    expect(glb.toString('ascii', 0, 4)).toBe('glTF');
    const { nodes } = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
    const parts = Object.fromEntries(nodes.map((node: { name: string }) => [node.name, node]));
    expect(Object.keys(parts)).toEqual(expect.arrayContaining(['face', 'eyeLeft', 'eyeRight', 'eyebrowLeft', 'eyebrowRight']));
    expect(parts.face.extras.metresPerUnit).toBeGreaterThan(0);
    expect(parts.eyeLeft.translation[0]).toBeGreaterThan(0);
    expect(parts.eyeLeft.translation[0]).toBeCloseTo(-parts.eyeRight.translation[0], 5);
  }
});

test('the unmirrored camera pose scales with resolution and preserves depth through a turn', () => {
  const head = new Box3(new Vector3(-.08, -.12, -.1), new Vector3(.08, .12, .02));
  const face: Face = {
    eyes: [{ x: .2, y: .4, z: 0 }, { x: .4, y: .4, z: 0 }],
    cheeks: [{ x: .2, y: .4, z: 0 }, { x: .4, y: .4, z: 0 }],
    chin: { x: .3, y: .55, z: 0 }, rotation: new Matrix4().toArray(), weights: {},
  };
  const pose = fitFace(face, 800, 600, head);
  expect(pose.position.x).toBeCloseTo(240);
  expect(pose.position.y).toBeCloseTo(360);
  expect(fitFace(face, 1600, 1200, head).scale).toBeCloseTo(2 * pose.scale);

  face.cheeks[1] = { x: .32, y: .4, z: .16 };
  face.rotation = new Matrix4().makeRotationY(.5).toArray();
  const tilted = fitFace(face, 800, 600, head);
  expect(tilted.scale).toBeCloseTo(pose.scale);
  expect(tilted.orientation.y).toBeCloseTo(Math.sin(.25));
});

test('a wink, smile and raised brow move independently and reset without drifting', () => {
  const model = new Group();
  function part(name: string) {
    const mesh = new Mesh(new BoxGeometry(.015, .015, .015));
    mesh.name = name;
    model.add(mesh);
    return mesh;
  }
  const left = part('eyeLeft'), right = part('eyeRight');
  const brow = part('eyebrowLeft'), otherBrow = part('eyebrowRight');
  const mouth = part('mouth'), beard = part('beard'), head = part('face');
  head.userData.metresPerUnit = .36;
  const rig = createRig(model, 'socrates');
  const smile = { eyeBlinkLeft: 1, mouthSmileLeft: 1, mouthSmileRight: 1, browOuterUpLeft: 1, jawOpen: .8, cheekPuff: .7 };
  for (let i = 0; i < 10; i++) rig.show(smile);
  expect(left.scale.y).toBeCloseTo(.08);
  expect(right.scale.y).toBe(1);
  expect(brow.position.y).toBeGreaterThan(0);
  expect(otherBrow.position.y).toBe(0);
  expect(mouth.scale.x).toBeCloseTo(1.3);
  expect(mouth.scale.y).toBeCloseTo(2.2);
  expect(head.scale.x).toBeCloseTo(1.07);
  expect(beard.position.y).toBeLessThan(0);
  rig.show(null);
  for (const part of model.children) {
    expect(part.position.length()).toBe(0);
    expect(part.scale.toArray()).toEqual([1, 1, 1]);
  }
});

test('each setting has a thumbnail and a self-contained 3D scene with baked colors', () => {
  const byId = Object.fromEntries(masks.map(m => [m.id, m.background]));
  expect(byId).toMatchObject({
    socrates: 'athens', plato: 'athens', sartre: 'salon', debeauvoir: 'salon',
    hobbes: 'shire', goldman: 'tenements', descartes: 'fireside',
  });
  for (const name of Array.from(new Set(Object.values(byId)))) {
    const path = 'public/gallery/faces/backgrounds/' + name;
    expect(readFileSync(path + '.webp').toString('ascii', 8, 12)).toBe('WEBP');
    const glb = readFileSync(path + '.glb');
    const json = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
    expect(json.extensionsUsed).toContain('KHR_materials_unlit');
    expect(json.images).toBeUndefined();
    const { POSITION, COLOR_0 } = json.meshes[0].primitives[0].attributes;
    const points = json.accessors[POSITION];
    expect(json.accessors[COLOR_0].count).toBe(points.count);
    expect(points.max[2]).toBeGreaterThan(points.min[2]);
  }
});
