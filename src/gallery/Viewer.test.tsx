import React, { act } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Viewer from './Viewer';
import catalog from './catalog.json';

class ModelViewer extends HTMLElement {
  availableAnimations: string[] = [];
  cameraOrbit = '';
  cameraTarget = '';
  paused = true;
  jumpCameraToGoal() {}
  play() {
    this.paused = false;
    this.dispatchEvent(new Event('play'));
  }
  pause() {
    this.paused = true;
    this.dispatchEvent(new Event('pause'));
  }
}
customElements.define('model-viewer', ModelViewer);

const matchMedia = window.matchMedia;
const webgl = jest.spyOn(HTMLCanvasElement.prototype, 'getContext');
beforeEach(() => {
  webgl.mockReturnValue({ getExtension: () => null } as unknown as ReturnType<HTMLCanvasElement['getContext']>);
});
afterEach(() => { window.matchMedia = matchMedia; });

test('without WebGL the viewer explains instead of starting the 3D renderer', async () => {
  webgl.mockReturnValue(null);
  render(<Viewer item={catalog[0]} />);
  expect(await screen.findByRole('alert')).toHaveTextContent('3D rendering is unavailable');
  expect(document.querySelector('model-viewer')).toBeNull();
  expect(screen.getByAltText(catalog[0].title)).toBeVisible();
});

async function loadScene(animated: boolean, reduce = false, slug = animated ? 'the-cave' : 'leviathan') {
  const motion = Object.assign(new EventTarget(), { matches: reduce });
  window.matchMedia = jest.fn().mockReturnValue(motion);
  const item = catalog.find(piece => piece.slug === slug)!;
  const {container, unmount} = render(<Viewer item={item} />);
  // The poster can share the exhibit’s alt text with the interactive element.
  await waitFor(() => expect(container.querySelector('model-viewer')).toBeInTheDocument());
  const model = container.querySelector<ModelViewer>('model-viewer')!;
  if (animated) model.availableAnimations = ['Firelight'];
  fireEvent.load(model);
  return {model, motion, unmount};
}

const control = (name: string) => screen.getByRole('button', {name});

test('only animated sculptures have a playback control', async () => {
  const {model} = await loadScene(false);
  expect(control('Reset view')).toBeVisible();
  expect(screen.queryByRole('button', {name: /animation/i})).toBeNull();
  expect(model.paused).toBe(true);
});

test('animation starts on load and remains paused through camera changes', async () => {
  const {model, unmount} = await loadScene(true);
  expect(model.paused).toBe(false);
  fireEvent.click(control('Pause animation'));
  fireEvent.click(control('The fire'));
  fireEvent.click(control('Enlarge model'));
  fireEvent.click(control('Reset view'));
  expect(model.paused).toBe(true);
  fireEvent.click(control('Play animation'));
  expect(model.paused).toBe(false);
  unmount();
  expect(model.paused).toBe(true);
});

test('reduced motion prevents autoplay and still allows explicit playback', async () => {
  const {model} = await loadScene(true, true);
  expect(model.paused).toBe(true);
  fireEvent.click(control('Play animation'));
  expect(model.paused).toBe(false);
});

test('turning on reduced motion pauses a playing model', async () => {
  const {model, motion} = await loadScene(true);
  motion.matches = true;
  act(() => { motion.dispatchEvent(new Event('change')); });
  expect(model.paused).toBe(true);
  expect(control('Play animation')).toBeVisible();
});

test.each([false, true])('the tree returns to its sightline with reduced motion %s', async reduce => {
  const {model} = await loadScene(false, reduce, 'berkeleys-tree');
  const jump = jest.spyOn(model, 'jumpCameraToGoal');
  expect(model.cameraOrbit).toBe('0deg 75deg 0.62m');
  expect(model.cameraTarget).toBe('0m 0.12m 0m');
  expect(screen.queryByRole('button', {name: /animation/i})).toBeNull();
  fireEvent.click(control('Step aside'));
  expect(model.cameraOrbit).toBe('90deg 75deg 0.62m');
  expect(jump).toHaveBeenCalledTimes(reduce ? 1 : 0);
  fireEvent.click(control('Berkeley'));
  fireEvent.click(control('Reset view'));
  expect(model.cameraOrbit).toBe('0deg 75deg 0.62m');
  expect(model.cameraTarget).toBe('0m 0.12m 0m');
  expect(control('The tree')).toHaveAttribute('aria-pressed', 'true');
});

test('the Panopticon still cuts directly to and from the cell', async () => {
  const {model} = await loadScene(false, false, 'panopticon');
  const jump = jest.spyOn(model, 'jumpCameraToGoal');
  fireEvent.click(control('From a cell'));
  fireEvent.click(control('From above'));
  fireEvent.click(control('Overview'));
  expect(jump).toHaveBeenCalledTimes(2);
});
