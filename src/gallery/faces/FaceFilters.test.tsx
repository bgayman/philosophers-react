import React, { act } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GalleryLinks } from '../Entry';
import { createRenderer } from './renderer';
import { startCamera } from './camera';
import type { Face } from './rig';
import FaceFilters from './FaceFilters';

jest.mock('./renderer', () => ({ createRenderer: jest.fn() }));
jest.mock('./camera', () => ({ startCamera: jest.fn() }));

const camera = jest.mocked(startCamera);
const stop = jest.fn();
const face: Face = {
  eyes: [], cheeks: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }], chin: { x: 0, y: 1, z: 0 }, rotation: [], weights: {},
};
const originalDevices = navigator.mediaDevices;
const browser = { Worker: window.Worker, OffscreenCanvas: window.OffscreenCanvas, createImageBitmap: window.createImageBitmap };

beforeEach(() => {
  Object.assign(window, { Worker: jest.fn(), OffscreenCanvas: jest.fn(), createImageBitmap: jest.fn() });
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: jest.fn() } });
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: jest.fn(),
  } as unknown as ReturnType<HTMLCanvasElement['getContext']>);
  jest.mocked(createRenderer).mockReturnValue({
    background: jest.fn().mockResolvedValue(undefined),
    select: jest.fn().mockResolvedValue(undefined), preview: jest.fn(), track: jest.fn(), capture: jest.fn(), dispose: jest.fn(),
  });
  camera.mockReturnValue(stop);
});

afterEach(() => {
  Object.assign(window, browser);
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: originalDevices });
  jest.restoreAllMocks();
});

function page(covered = false) {
  return <MemoryRouter initialEntries={['/profile/@overman']}>
    <Routes>
      <Route path="/profile/:username" element={<GalleryLinks username="@overman" />} />
      <Route path="/gallery/face-filters" element={<FaceFilters covered={covered} />} />
    </Routes>
  </MemoryRouter>;
}

async function open() {
  const view = render(page());
  fireEvent.click(screen.getByRole('link', { name: 'Try face filter' }));
  await screen.findByRole('slider', { name: /Nietzsche/ });
  return view;
}

test('a profile opens its own mask and keyboard navigation never requests the camera', async () => {
  await open();
  expect(screen.getAllByRole('radio')).toHaveLength(13);
  const choice = screen.getByRole('radio', { name: 'Friedrich Nietzsche', checked: true });
  choice.focus();
  fireEvent.keyDown(choice, { key: 'Home' });
  expect(await screen.findByRole('slider', { name: /Socrates/ })).toBeVisible();
  expect(screen.getByRole('radio', { name: 'Socrates', checked: true })).toHaveFocus();
  expect(camera).not.toHaveBeenCalled();
});

test('live switching uses a single session and opening a modal stops the camera', async () => {
  const { rerender } = await open();
  fireEvent.click(screen.getByRole('button', { name: 'Start camera' }));
  const events = camera.mock.calls[0][1];
  const frame = { width: 640, height: 480 } as ImageBitmap;
  act(() => events.onFrame(frame, null));
  expect(screen.getByRole('button', { name: 'Take photo' })).toBeDisabled();
  act(() => events.onFrame(frame, face));
  fireEvent.click(screen.getByRole('button', { name: 'Next filter' }));
  await screen.findByText('Updating filter…');
  expect(screen.getByRole('radio', { name: 'Simone de Beauvoir', checked: true })).toBeVisible();
  const shutter = screen.getByRole('button', { name: 'Take photo' });
  expect(shutter).toBeDisabled();
  act(() => events.onFrame(frame, face));
  expect(shutter).toBeEnabled();
  expect(camera).toHaveBeenCalledTimes(1);
  expect(stop).not.toHaveBeenCalled();
  rerender(page(true));
  expect(stop).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Start camera' })).toBeVisible();
});

test('background is opt-in, follows the selected philosopher and previews without camera access', async () => {
  await open();
  const scene = jest.mocked(createRenderer).mock.results[0].value.background;
  const toggle = screen.getByRole('switch', { name: 'Background', checked: false });
  expect(scene).not.toHaveBeenCalled();
  fireEvent.click(toggle);
  await screen.findByRole('slider', { name: /Nietzsche/ });
  expect(scene).toHaveBeenCalledWith('alps', expect.anything());
  fireEvent.click(screen.getByRole('radio', { name: /Descartes/ }));
  await screen.findByRole('slider', { name: /Descartes/ });
  expect(scene).toHaveBeenLastCalledWith('fireside', expect.anything());
  expect(toggle).toHaveAttribute('aria-checked', 'true');
  expect(toggle).toHaveAccessibleDescription('By the fire');
  fireEvent.click(toggle);
  await screen.findByRole('slider', { name: /Descartes/ });
  expect(scene).toHaveBeenLastCalledWith('', expect.anything());
  expect(camera).not.toHaveBeenCalled();
});

test('a live background switch waits for the cutout without restarting the stream', async () => {
  await open();
  const renderer = jest.mocked(createRenderer).mock.results[0].value;
  let finishLoading!: () => void;
  const loading = new Promise<void>(resolve => { finishLoading = resolve; });
  renderer.background.mockReturnValueOnce(loading);
  fireEvent.click(screen.getByRole('button', { name: 'Start camera' }));
  const events = camera.mock.calls[0][1];
  const frame = { width: 640, height: 480 } as ImageBitmap;
  act(() => events.onFrame(frame, null));
  const toggle = screen.getByRole('switch');
  expect(events.useBackground()).toBe(false);
  fireEvent.click(toggle);
  await waitFor(() => expect(events.useBackground()).toBe(true));
  const shutter = screen.getByRole('button', { name: 'Take photo' });
  expect(shutter).toBeDisabled();
  const matte = { width: 256, height: 256 } as ImageBitmap;
  act(() => events.onFrame(frame, face, matte));
  expect(renderer.track).toHaveBeenCalledTimes(1);
  await act(async () => finishLoading());
  expect(shutter).toBeDisabled();
  act(() => events.onFrame(frame, face, matte));
  expect(shutter).toBeEnabled();
  // The unmatted frame is what the camera look is measured from.
  expect(renderer.track).toHaveBeenLastCalledWith(face, 640, 480, frame);
  const plate = jest.mocked(createRenderer).mock.calls[0][1];
  expect(plate.hidden).toBe(true);
  expect(plate.getContext('2d')!.drawImage).toHaveBeenLastCalledWith(matte, 0, 0, 640, 480);
  fireEvent.click(toggle);
  expect(shutter).toBeDisabled();
  await waitFor(() => expect(events.useBackground()).toBe(false));
  expect(camera).toHaveBeenCalledTimes(1);
  expect(stop).not.toHaveBeenCalled();
});

test('missing scene cancels live capture and lets the user retry without the background', async () => {
  await open();
  fireEvent.click(screen.getByRole('button', { name: 'Start camera' }));
  const scene = jest.mocked(createRenderer).mock.results[0].value.background;
  scene.mockRejectedValueOnce(new Error('offline'));
  fireEvent.click(screen.getByRole('switch'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load this background');
  expect(stop).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'false');
  expect(screen.getByRole('button', { name: 'Start camera' })).toBeEnabled();
});
