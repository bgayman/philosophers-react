import React, { act } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GalleryLinks } from '../Entry';
import { createRenderer } from './renderer';
import { startCamera } from './camera';
import FaceFilters from './FaceFilters';

jest.mock('./renderer', () => ({ createRenderer: jest.fn() }));
jest.mock('./camera', () => ({ startCamera: jest.fn() }));

const camera = jest.mocked(startCamera);
const stop = jest.fn();
const originalDevices = navigator.mediaDevices;
const browser = { Worker: window.Worker, OffscreenCanvas: window.OffscreenCanvas, createImageBitmap: window.createImageBitmap };

beforeEach(() => {
  Object.assign(window, { Worker: jest.fn(), OffscreenCanvas: jest.fn(), createImageBitmap: jest.fn() });
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: jest.fn() } });
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: jest.fn(),
  } as unknown as ReturnType<HTMLCanvasElement['getContext']>);
  jest.mocked(createRenderer).mockReturnValue({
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
  act(() => events.onFrame(frame, { eyes: [], cheeks: [{x:0,y:0,z:0}, {x:1,y:0,z:0}], chin: {x:0,y:1,z:0}, rotation: [], weights: {} }));
  fireEvent.click(screen.getByRole('button', { name: 'Next filter' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Take photo' })).toBeEnabled());
  expect(camera).toHaveBeenCalledTimes(1);
  expect(stop).not.toHaveBeenCalled();
  rerender(page(true));
  expect(stop).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Start camera' })).toBeVisible();
});
