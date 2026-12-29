import { Box3, Matrix4, Mesh, Object3D, Quaternion, Vector3 } from 'three';

type Point = { x: number; y: number; z: number };
type Weights = Record<string, number>;

// The worker sends only the landmarks used to fit the mask, plus the head pose and expressions.
export interface Face {
  eyes: Point[];
  cheeks: [Point, Point];
  chin: Point;
  rotation: number[];
  weights: Weights;
}

// Convert the unmirrored camera image to the renderer's pixel coordinates, Y up.
// Landmark depth is relative to image width. Measuring in 3D keeps the mask from
// shrinking on a head turn. Both camera and mask are mirrored together for display.
export function fitFace(face: Face, width: number, height: number, head: Box3, fitScale = 1) {
  const pixel = (p: Point) => new Vector3(p.x * width, (1 - p.y) * height, -p.z * width);
  const eyes = new Vector3();
  face.eyes.forEach(p => eyes.add(pixel(p)));
  eyes.divideScalar(face.eyes.length);
  const breadth = pixel(face.cheeks[0]).distanceTo(pixel(face.cheeks[1]));
  const jaw = eyes.distanceTo(pixel(face.chin));
  const size = head.getSize(new Vector3());
  // Leave a margin at the temples and chin, without stretching the sculpture.
  const scale = fitScale * Math.max(breadth * 1.16 / size.x, jaw * 1.06 / (-head.min.y + 0.04 * size.y));
  const orientation = new Quaternion().setFromRotationMatrix(new Matrix4().fromArray(face.rotation)).normalize();
  const offset = Math.max(0, jaw * 1.06 + head.min.y * scale);
  eyes.add(new Vector3(0, -offset, 0).applyQuaternion(orientation));
  eyes.z = 0;
  return { position: eyes, orientation, scale };
}

// FaceMaskRig from VirtualFaceContent.swift, with the original SceneKit root scales
// applied to the travel distances. The exported pieces all rest upright, at unit scale.
export function createRig(model: Object3D, id: string) {
  const parts = new Map(model.children.map(node => [node.name, {
    node, rest: node.position.clone(), size: new Box3().setFromObject(node).getSize(new Vector3()),
  }]));
  const skull = parts.get('face')!.node;
  // Use the neutral vertices. A geometry bounding box also includes the puffed cheeks.
  const head = new Box3().setFromObject(skull, true);
  const fitScale: number = skull.userData.fitScale ?? 1;
  // Close-fitting hair needs a local cheek deformation. The original
  // SceneKit masks use the whole head's width for this expression.
  const cheeks = model.children.flatMap(node => {
    if (!(node instanceof Mesh)) return [];
    const index = node.morphTargetDictionary?.cheekPuff;
    return index !== undefined && node.morphTargetInfluences ? [{ weights: node.morphTargetInfluences, index }] : [];
  });
  const unit: number = skull.userData.metresPerUnit;
  const greek = id === 'socrates' || id === 'plato';
  const nietzsche = id === 'nietzsche';
  const browTravel = unit * (nietzsche ? .15 : greek ? .1 : .05);
  const shapes: Weights = {};

  function show(target: Weights | null) {
    // Ease from the previous frame. Reset immediately on tracking loss.
    for (const key of Object.keys(target || shapes)) {
      shapes[key] = target ? (shapes[key] ?? 0) * .4 + target[key] * .6 : 0;
    }
    const value = (key: string) => shapes[key] || 0;
    const horizontal = (value('eyeLookOutLeft') - value('eyeLookInLeft') + value('eyeLookInRight') - value('eyeLookOutRight')) / 2;
    const vertical = (value('eyeLookUpLeft') + value('eyeLookUpRight') - value('eyeLookDownLeft') - value('eyeLookDownRight')) / 2;
    const inner = value('browInnerUp');
    const lift = .6 * inner + .3 * (value('browOuterUpLeft') + value('browOuterUpRight'));
    for (const side of ['Left', 'Right']) {
      const eye = parts.get('eye' + side)!;
      eye.node.scale.y = Math.max(1 - value('eyeBlink' + side), .08) * (1 + .25 * value('eyeWide' + side));
      eye.node.position.x = eye.rest.x + horizontal * .18 * eye.size.x;
      eye.node.position.y = eye.rest.y + vertical * .15 * eye.size.y;

      const sign = side === 'Left' ? -1 : 1;
      const brow = parts.get('eyebrow' + side)!;
      const down = value('browDown' + side);
      const raise = Math.min(.6 * (inner + value('browOuterUp' + side)), 1) - .35 * down;
      brow.node.position.y = brow.rest.y + browTravel * raise;
      brow.node.rotation.z = sign * Math.PI / 10 * (down - .4 * inner);

      const half = parts.get('mustache' + side);
      if (half) half.node.rotation.z = sign * Math.PI / 8 * (value('mouthFrown' + side) - value('mouthSmile' + side));
      const nostril = parts.get('nostril' + side);
      if (nostril) nostril.node.position.y = nostril.rest.y + unit * (nietzsche ? .1 : .05) * value('noseSneer' + side);
    }
    for (const name of ['wrinkletop', 'wrinklebottom', 'chopLeft', 'chopRight']) {
      const part = parts.get(name);
      if (part) part.node.position.y = part.rest.y + .5 * browTravel * lift;
    }
    const jaw = value('jawOpen');
    const mouth = parts.get('mouth');
    if (mouth) {
      const smile = (value('mouthSmileLeft') + value('mouthSmileRight')) / 2;
      const frown = (value('mouthFrownLeft') + value('mouthFrownRight')) / 2;
      mouth.node.scale.y = 1 + 1.5 * jaw;
      mouth.node.scale.x = Math.max(1 + .3 * smile + .3 * value('mouthFunnel') - .5 * value('mouthPucker'), .4);
      mouth.node.position.y = mouth.rest.y + mouth.size.y * (.35 * (smile - frown) - .5 * jaw);
    }
    const stretch = 1 + (greek ? 0 : nietzsche ? .15 : .05) * jaw;
    const puff = value('cheekPuff');
    for (const cheek of cheeks) cheek.weights[cheek.index] = puff;
    if (!cheeks.length) skull.scale.x = 1 + (greek ? .1 : .2) * puff;
    skull.scale.y = stretch;
    for (const name of ['smileLine', 'sideburns']) {
      const part = parts.get(name);
      if (part) {
        part.node.position.y = part.rest.y * stretch;
        part.node.scale.y = stretch;
      }
    }
    const hair = parts.get('hairtop');
    if (hair) hair.node.scale.y = stretch;
    const beard = parts.get('beard');
    if (beard) beard.node.position.y = beard.rest.y - browTravel * (id === 'descartes' ? .75 : .5) * jaw;
  }

  return { model, head, fitScale, show };
}
