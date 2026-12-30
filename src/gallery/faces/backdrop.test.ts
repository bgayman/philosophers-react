import { Group, Mesh, MeshBasicMaterial, PerspectiveCamera, Vector3, WebGLRenderer } from 'three';
import { createBackdrop } from './backdrop';

const matchMedia = window.matchMedia;
afterEach(() => { window.matchMedia = matchMedia; });

function setup(reduceMotion = false, minZoom?: number) {
  window.matchMedia = jest.fn().mockReturnValue({ matches: reduceMotion });
  const plate = document.createElement('canvas');
  plate.width = 480;
  plate.height = 640;
  const set = new Group();
  if (minZoom) set.userData.minZoom = minZoom;
  const backdrop = createBackdrop(set, plate);
  const render = jest.fn();
  const renderer = { render, domElement: plate } as unknown as WebGLRenderer;
  backdrop.position(false, 0, 0);
  backdrop.draw(renderer);
  const camera: PerspectiveCamera = render.mock.calls[0][1];
  const person = camera.children[0] as Mesh;
  return { backdrop, plate, set, camera, person, renderer };
}

test('parallax shifts closer objects more and cancels the selfie mirror for the room only', () => {
  const { backdrop, set, camera, person } = setup();
  expect(person.visible).toBe(false);
  expect(set.scale.x).toBe(1);
  backdrop.position(true, .1, 0);
  expect(person.visible).toBe(true);
  expect(set.scale.x).toBe(-1);
  camera.updateMatrixWorld();
  const projected = (z: number) => new Vector3(0, 0, z).project(camera).x;
  expect(projected(-2)).toBeCloseTo(3 * projected(-6));
  expect(projected(-2)).toBeLessThan(0);
  const corner = person.localToWorld(new Vector3(.5, .5, 0)).project(camera);
  expect(corner.x).toBeCloseTo(1);
  expect(corner.y).toBeCloseTo(1);
  backdrop.dispose();
});

test('reduced motion fixes the viewpoint and rotating the camera frees the old texture', () => {
  const { backdrop, camera, person, plate, renderer } = setup(true);
  const dispose = jest.spyOn((person.material as MeshBasicMaterial).map!, 'dispose');
  backdrop.position(true, .2, .1);
  expect(camera.position.toArray()).toEqual([0, 0, 0]);
  backdrop.position(true, 0, 0);
  expect(dispose).not.toHaveBeenCalled();
  plate.width = 640;
  plate.height = 480;
  backdrop.position(true, 0, 0);
  backdrop.draw(renderer);
  expect(dispose).toHaveBeenCalledTimes(1);
  expect(camera.aspect).toBeCloseTo(4 / 3);
  backdrop.position(false, 0, 0);
  expect(dispose).toHaveBeenCalledTimes(2);
  expect(person.visible).toBe(false);
  backdrop.dispose();
});

test('wide viewfinders stay within the set while the live camera layer still fills the frame', () => {
  const { backdrop, plate, camera, person, renderer } = setup();
  expect(camera.zoom).toBeCloseTo(.9);
  plate.width = 570;
  plate.height = 200;
  backdrop.position(true, .275, -.13);
  backdrop.draw(renderer);
  camera.updateMatrixWorld();
  const left = new Vector3(-1, 0, 0).unproject(camera);
  const right = new Vector3(1, 0, 0).unproject(camera);
  expect((right.x - left.x) / -left.z).toBeCloseTo(1.25);
  const corner = person.localToWorld(new Vector3(.5, .5, 0)).project(camera);
  expect(corner.x).toBeCloseTo(1);
  expect(corner.y).toBeCloseTo(1);
  backdrop.dispose();
});

test('the set and the person can be drawn separately so only the set is graded', () => {
  const { backdrop, set, person, renderer } = setup();
  const render = jest.mocked(renderer.render);
  const drawn = () => render.mock.calls.length;
  backdrop.drawPerson(renderer);
  expect(drawn()).toBe(1);
  backdrop.position(true, 0, 0);
  render.mockImplementation(scene => {
    expect([set.visible, person.visible, !!(scene as any).background]).toEqual(expected);
  });
  let expected = [true, false, true];
  backdrop.drawSet(renderer);
  expected = [false, true, false];
  backdrop.drawPerson(renderer);
  expect(drawn()).toBe(3);
  expect([set.visible, person.visible]).toEqual([true, true]);
  backdrop.dispose();
});

test('a tall setting keeps the sides in view on a phone without changing the person layer', () => {
  const { backdrop, plate, camera, person, renderer } = setup(false, .43);
  plate.width = 390;
  plate.height = 844;
  backdrop.position(true, 0, 0);
  backdrop.draw(renderer);
  expect(camera.aspect / camera.zoom).toBeCloseTo(1);
  camera.updateMatrixWorld();
  const corner = person.localToWorld(new Vector3(.5, .5, 0)).project(camera);
  expect(corner.x).toBeCloseTo(1);
  expect(corner.y).toBeCloseTo(1);
  plate.height = 1200;
  backdrop.draw(renderer);
  expect(camera.zoom).toBe(.43);
  backdrop.dispose();
});
