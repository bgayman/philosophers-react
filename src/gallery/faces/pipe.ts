import { Group, Object3D, Sprite, SpriteMaterial, TextureLoader } from 'three';

// Sartre's SceneKit particle emitter sits just inside the pipe bowl. Keep the
// sprites facing the camera and let the smoke rise upright as the head turns.
export function pipeSmoke(emitter: Object3D) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const texture = new TextureLoader().load('/gallery/faces/smoke.png');
  const plume = new Group();
  const puffs = Array.from({ length: 12 }, () => {
    const puff = new Sprite(new SpriteMaterial({ map: texture, depthWrite: false, transparent: true }));
    plume.add(puff);
    return puff;
  });
  plume.visible = false;

  function update() {
    plume.visible = !motion.matches;
    if (!plume.visible) return;
    emitter.getWorldPosition(plume.position);
    // The original emitter runs at 7% speed, emitting 25 particles per simulated second.
    const time = performance.now() * .00007;
    puffs.forEach((puff, i) => {
      const age = (time + i / 25) % (puffs.length / 25);
      const drift = Math.sin(age * 26 - time * 7);
      puff.position.set(-.024 * age + drift * .01 * age, .07 * age + .4 * age * age, 0);
      puff.scale.setScalar(.018 + .045 * age);
      puff.material.opacity = .52 * (1 - age * 25 / puffs.length);
    });
  }

  return { plume, update, dispose() {
    plume.removeFromParent();
    puffs.forEach(puff => puff.material.dispose());
    texture.dispose();
  }};
}
