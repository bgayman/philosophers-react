import { createHash } from 'crypto';
import { readdirSync, readFileSync } from 'fs';
import { Box3, BoxGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, Vector3 } from 'three';
import { masks } from './masks';
import { createRig, Face, fitFace } from './rig';

test('every profile has a preview and named, eye-centered mask parts', () => {
  expect(new Set(masks.map(m => m.handle)).size).toBe(masks.length);
  for (const mask of masks) {
    expect(readFileSync('public' + mask.thumbnail).toString('ascii', 8, 12)).toBe('WEBP');
    const glb = readFileSync('public/gallery/faces/' + mask.id + '.glb');
    expect(glb.toString('ascii', 0, 4)).toBe('glTF');
    const { nodes, meshes } = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
    const parts = Object.fromEntries(nodes.map((node: { name: string }) => [node.name, node]));
    expect(Object.keys(parts)).toEqual(expect.arrayContaining(['face', 'eyeLeft', 'eyeRight', 'eyebrowLeft', 'eyebrowRight']));
    expect(parts.face.extras.metresPerUnit).toBeGreaterThan(0);
    expect(parts.eyeLeft.translation[0]).toBeGreaterThan(0);
    expect(parts.eyeLeft.translation[0]).toBeCloseTo(-parts.eyeRight.translation[0], 5);
    if (mask.id === 'rousseau') {
      expect(Object.keys(parts)).toEqual(expect.arrayContaining([
        'wrinkletop', 'wrinklebottom', 'hairtop', 'nostrilLeft', 'nostrilRight', 'mouth',
      ]));
      expect(parts.wrinkletop.translation[1]).toBeGreaterThan(parts.wrinklebottom.translation[1]);
    }
    if (mask.id === 'hegel') {
      expect(Object.keys(parts)).toEqual(expect.arrayContaining([
        'hairtop', 'sideburns', 'mouth', 'nose', 'nostrilLeft', 'nostrilRight',
      ]));
    }
    if (['machiavelli', 'rawls', 'rousseau', 'hegel'].includes(mask.id)) {
      expect(parts.face.extras.fitScale).toBeGreaterThan(1);
      const attached = mask.id === 'rawls' ? ['smileLine'] : mask.id === 'hegel' ? ['sideburns'] : [];
      for (const name of ['face', ...attached]) {
        const mesh = meshes[parts[name].mesh];
        expect(mesh.extras.targetNames).toEqual(['cheekPuff']);
        expect(mesh.weights?.[0] ?? 0).toBe(0);
      }
    }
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
  const fitted = fitFace(face, 800, 600, head, 1.12);
  expect(fitted.scale).toBeCloseTo(1.12 * pose.scale);
  expect(fitted.position).toEqual(pose.position);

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
  expect(rig.fitScale).toBe(1);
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

test.each([['rawls', 'smileLine'], ['hegel', 'sideburns']])(
  '%s keeps the %s fitted when puffing cheeks and opening the jaw', (id, attachment) => {
    const model = new Group();
    const geometry = new BoxGeometry(.16, .24, .15);
    const delta = new Float32BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3);
    delta.name = 'cheekPuff';
    delta.setX(0, .02);
    geometry.morphAttributes.position = [delta];
    geometry.morphTargetsRelative = true;
    const head = new Mesh(geometry);
    head.name = 'face';
    head.userData = { metresPerUnit: .26, fitScale: 1.065 };
    const line = new Mesh(geometry);
    line.name = attachment;
    line.position.y = -.066;
    model.add(head, line);
    for (const name of ['eyeLeft', 'eyeRight', 'eyebrowLeft', 'eyebrowRight']) {
      const part = new Mesh(new BoxGeometry(.01, .01, .01));
      part.name = name;
      model.add(part);
    }
    const rig = createRig(model, id);
    expect(rig.head.getSize(new Vector3()).x).toBeCloseTo(.16);
    expect(rig.fitScale).toBe(1.065);
    rig.show({ cheekPuff: 1, jawOpen: 1 });
    expect(head.scale.x).toBe(1);
    expect(head.morphTargetInfluences![0]).toBeGreaterThan(0);
    expect(line.morphTargetInfluences).toEqual(head.morphTargetInfluences);
    expect(line.scale.y).toBe(head.scale.y);
    expect(line.position.y).toBeCloseTo(-.066 * head.scale.y, 5);
    rig.show(null);
    expect(head.morphTargetInfluences).toEqual([0]);
    expect(line.morphTargetInfluences).toEqual([0]);
    expect(line.position.y).toBe(-.066);
  },
);

test('each mask has a unique setting, thumbnail and self-contained 3D scene', () => {
  const byId = Object.fromEntries(masks.map(m => [m.id, m.background]));
  expect(byId).toEqual({
    socrates: 'athens', plato: 'academy', sartre: 'cafe', debeauvoir: 'salon',
    hobbes: 'leviathan', goldman: 'tenements', descartes: 'fireside', foucault: 'lecture',
    bentham: 'garden', nietzsche: 'alps', fanon: 'martinique', mill: 'westminster', heidegger: 'forest',
    machiavelli: 'florence', rawls: 'harvard', rousseau: 'saintpierre', hegel: 'berlin',
  });
  const names = Object.values(byId);
  expect(new Set(names).size).toBe(masks.length);
  const directory = 'public/gallery/faces/backgrounds/';
  const assets = readdirSync(directory).filter(file => /\.(glb|webp)$/.test(file));
  expect(assets.sort()).toEqual(names.flatMap(name => [name + '.glb', name + '.webp']).sort());
  const fingerprints = new Set<string>();
  for (const name of names) {
    const path = directory + name;
    const thumbnail = readFileSync(path + '.webp');
    expect(thumbnail.toString('ascii', 8, 12)).toBe('WEBP');
    const glb = readFileSync(path + '.glb');
    for (const file of [thumbnail, glb]) {
      fingerprints.add(createHash('sha256').update(file).digest('hex'));
    }
    const json = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
    expect(json.extensionsUsed).toContain('KHR_materials_unlit');
    if (name === 'berlin') {
      const framing = json.scenes[json.scene].extras;
      expect(framing.minZoom).toBeCloseTo(.43);
      expect(framing.previewSpan).toBeCloseTo(.61);
    }
    expect(json.images).toBeUndefined();
    const { POSITION, COLOR_0 } = json.meshes[0].primitives[0].attributes;
    const points = json.accessors[POSITION];
    expect(json.accessors[COLOR_0].count).toBe(points.count);
    expect(points.max[2]).toBeGreaterThan(points.min[2]);
  }
  expect(fingerprints.size).toBe(assets.length);
});

test('the horse is a separate 3D accessory with a small picker image', () => {
  const path = 'public/gallery/faces/horse';
  expect(readFileSync(path + '.webp').toString('ascii', 8, 12)).toBe('WEBP');
  const glb = readFileSync(path + '.glb');
  const json = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  expect(json.images).toBeUndefined();
  // The renderer finds the parts that stand behind the wearer by name.
  expect(json.nodes.map((node: { name: string }) => node.name)).toEqual(expect.arrayContaining(['Neck', 'Mane', 'Body', 'face']));
  expect(json.materials.length).toBeGreaterThanOrEqual(4);
  expect(json.extensionsUsed).toContain('EXT_meshopt_compression');
  expect(masks.some(mask => mask.id === 'horse')).toBe(false);
});
