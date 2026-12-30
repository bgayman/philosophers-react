import React, { act } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GalleryLinks } from '../Entry';
import { createRenderer } from './renderer';
import { selfie, startCamera } from './camera';
import { compose, pace } from './styles';
import { cards } from './postcards';
import { masks } from './masks';
import type { Face } from './rig';
import FaceFilters from './FaceFilters';

jest.mock('./renderer', () => ({ createRenderer: jest.fn() }));
const mockQuery = jest.fn();
const query = mockQuery;
jest.mock('@apollo/client', () => ({ ...jest.requireActual('@apollo/client'), useApolloClient: () => ({ query: mockQuery }) }));
jest.mock('./camera', () => ({ ...jest.requireActual('./camera'), startCamera: jest.fn(), selfie: jest.fn() }));
jest.mock('./styles', () => ({ ...jest.requireActual('./styles'), compose: jest.fn() }));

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
    background: jest.fn().mockResolvedValue(undefined), horse: jest.fn().mockResolvedValue(undefined),
    select: jest.fn().mockResolvedValue(undefined), preview: jest.fn(), track: jest.fn(), box: jest.fn(), capture: jest.fn(), dispose: jest.fn(),
  });
  camera.mockReturnValue(stop);
  jest.mocked(selfie).mockImplementation(async () => new Blob(['shot']));
  jest.mocked(compose).mockImplementation(async () => new Blob(['styled']));
  URL.createObjectURL = jest.fn(() => 'blob:photo');
  URL.revokeObjectURL = jest.fn();
  pace.beat = 0;
});

afterEach(() => {
  Object.assign(window, browser);
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: originalDevices });
  jest.restoreAllMocks();
});

function page(covered = false, handle = '@overman') {
  return <MemoryRouter initialEntries={['/profile/' + handle]}>
    <Routes>
      <Route path="/profile/:username" element={<GalleryLinks username={handle} />} />
      <Route path="/face-filters" element={<FaceFilters covered={covered} />} />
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
  expect(screen.getAllByRole('radio')).toHaveLength(17);
  const choice = screen.getByRole('radio', { name: 'Friedrich Nietzsche', checked: true });
  choice.focus();
  fireEvent.keyDown(choice, { key: 'Home' });
  expect(await screen.findByRole('slider', { name: /Socrates/ })).toBeVisible();
  expect(screen.getByRole('radio', { name: 'Socrates', checked: true })).toHaveFocus();
  expect(camera).not.toHaveBeenCalled();
});

test('Rousseau’s profile offers both the gallery bust and the mask with its island setting', async () => {
  render(page(false, '@JJRousseau'));
  expect(screen.getByRole('link', { name: 'Portrait in 3D' })).toHaveAttribute('href', '/gallery/rousseau-portrait');
  const link = screen.getByRole('link', { name: 'Try face filter' });
  expect(link).toHaveAttribute('href', '/face-filters?mask=rousseau');
  fireEvent.click(link);
  const choice = await screen.findByRole('radio', { name: 'Jean-Jacques Rousseau', checked: true });
  expect(screen.getByRole('switch', { name: 'Background', checked: false })).toHaveAccessibleDescription('Île Saint-Pierre');
  choice.focus();
  fireEvent.keyDown(choice, { key: 'ArrowRight' });
  const hegel = await screen.findByRole('radio', { name: 'Georg Wilhelm Friedrich Hegel', checked: true });
  expect(hegel).toHaveFocus();
  fireEvent.keyDown(hegel, { key: 'ArrowRight' });
  expect(await screen.findByRole('radio', { name: 'Socrates', checked: true })).toHaveFocus();
  expect(camera).not.toHaveBeenCalled();
});

test.each([
  ['@MachSpeed', 'machiavelli', 'Niccolò Machiavelli', 'Florentine terrace'],
  ['@veil_of_ignorance', 'rawls', 'John Rawls', 'Harvard Yard'],
  ['@GWFHegel', 'hegel', 'Georg Wilhelm Friedrich Hegel', 'Berlin at dusk'],
])('%s opens a face filter directly, even without a gallery portrait', async (handle, id, name, place) => {
  render(page(false, handle));
  const link = screen.getByRole('link', { name: 'Try face filter' });
  expect(link).toHaveAttribute('href', '/face-filters?mask=' + id);
  fireEvent.click(link);
  expect(await screen.findByRole('radio', { name, checked: true })).toBeVisible();
  expect(screen.getByRole('switch', { name: 'Background' })).toHaveAccessibleDescription(place);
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

test('the large view covers the page, keeps the camera running and closes with Escape', async () => {
  const { container, rerender } = await open();
  const section = container.querySelector('.face-filters')!;
  fireEvent.click(screen.getByRole('button', { name: 'Start camera' }));
  fireEvent.click(screen.getByRole('button', { name: 'Enlarge view' }));
  expect(section).toHaveClass('is-wide');
  expect(screen.getByRole('dialog', { name: 'Face filters' })).toBe(section);
  expect(stop).not.toHaveBeenCalled();
  expect(camera).toHaveBeenCalledTimes(1);
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(section).not.toHaveClass('is-wide');
  expect(screen.getByRole('button', { name: 'Enlarge view' })).toHaveFocus();
  fireEvent.click(screen.getByRole('button', { name: 'Enlarge view' }));
  fireEvent.click(screen.getByRole('button', { name: 'Close large view' }));
  expect(section).not.toHaveClass('is-wide');
  fireEvent.click(screen.getByRole('button', { name: 'Enlarge view' }));
  rerender(page(true));
  expect(section).not.toHaveClass('is-wide');
});

async function live() {
  await open();
  fireEvent.click(screen.getByRole('button', { name: 'Start camera' }));
  const events = camera.mock.calls[camera.mock.calls.length - 1][1];
  jest.mocked(createRenderer).mock.results[0].value.capture.mockReturnValue(true);
  act(() => events.onFrame({ width: 640, height: 480 } as ImageBitmap, face));
  return events;
}

test('a photo can be restyled, and a postcard starts from the philosopher’s note', async () => {
  await live();
  fireEvent.click(screen.getByRole('button', { name: 'Take photo' }));
  expect(await screen.findByRole('radio', { name: 'Original', checked: true })).toBeVisible();
  expect(await screen.findByRole('link', { name: 'Save photo' })).toHaveAttribute('download', 'nietzsche-selfie.jpg');
  expect(compose).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('radio', { name: 'Polaroid' }));
  await waitFor(() => expect(screen.getByRole('link', { name: 'Save photo' })).toHaveAttribute('download', 'nietzsche-polaroid.jpg'));
  fireEvent.click(screen.getByRole('radio', { name: 'Postcard' }));
  const note = screen.getByRole('textbox', { name: 'Your message' });
  expect(note).toHaveValue(cards.nietzsche.message);
  await waitFor(() => expect(compose).toHaveBeenLastCalledWith('postcard', expect.any(Array), masks.find(mask => mask.id === 'nietzsche'), cards.nietzsche.message));
  fireEvent.change(note, { target: { value: 'Back on Tuesday.' } });
  await waitFor(() => expect(jest.mocked(compose).mock.calls[jest.mocked(compose).mock.calls.length - 1][3]).toBe('Back on Tuesday.'));
  fireEvent.click(screen.getByRole('button', { name: 'Use starter' }));
  expect(note).toHaveValue(cards.nietzsche.message);
});

test('with the horse in the photo, Nietzsche’s starter note mentions it', async () => {
  await live();
  jest.mocked(createRenderer).mock.results[0].value.box
    .mockReturnValue({ left: .1, right: .8, top: 0, bottom: 1, companion: 'right' });
  fireEvent.click(screen.getByRole('button', { name: 'Take photo' }));
  fireEvent.click(await screen.findByRole('radio', { name: 'Postcard' }));
  const note = screen.getByRole('textbox', { name: 'Your message' });
  expect(note).toHaveValue(cards.nietzsche.together);
  fireEvent.change(note, { target: { value: 'Back on Tuesday.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Use starter' }));
  expect(note).toHaveValue(cards.nietzsche.together);
});

test('a postcard message can be philosophized and the change undone', async () => {
  await live();
  fireEvent.click(screen.getByRole('button', { name: 'Take photo' }));
  fireEvent.click(await screen.findByRole('radio', { name: 'Postcard' }));
  const note = screen.getByRole('textbox', { name: 'Your message' });
  fireEvent.change(note, { target: { value: 'Back on Tuesday.' } });
  query.mockResolvedValueOnce({ data: { philosophize: [{ philosopherName: 'Friedrich Nietzsche', text: 'Tuesday returns, eternally. ' + 'So do I. '.repeat(80) }] } });
  fireEvent.click(screen.getByRole('button', { name: 'Philosophize' }));
  await waitFor(() => expect(note).toHaveDisplayValue(/^Tuesday returns, eternally\./));
  expect(query.mock.calls[0][0].variables).toEqual({ text: 'Back on Tuesday.', philosopherNames: ['Friedrich Nietzsche'], provider: 'claude' });
  expect((note as HTMLTextAreaElement).value.length).toBeLessThanOrEqual(440);
  expect((note as HTMLTextAreaElement).value).toMatch(/So do I\.$/);
  fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
  expect(note).toHaveValue('Back on Tuesday.');
  query.mockRejectedValueOnce(new Error('offline'));
  fireEvent.click(screen.getByRole('button', { name: 'Philosophize' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t philosophize your message');
  expect(note).toHaveValue('Back on Tuesday.');
});

test('the photo booth takes four photos, and choosing it after one photo goes back for four', async () => {
  await live();
  fireEvent.click(screen.getByRole('button', { name: 'Photo booth' }));
  expect(await screen.findByRole('radio', { name: 'Photo booth', checked: true })).toBeVisible();
  expect(selfie).toHaveBeenCalledTimes(5);
  expect(stop).toHaveBeenCalledTimes(1);
  await waitFor(() => expect(compose).toHaveBeenCalledWith('booth', expect.objectContaining({ length: 4 }), expect.anything(), expect.any(String)));
  // Retake a single photo, then ask for the strip from the photo screen.
  fireEvent.click(screen.getByRole('button', { name: 'Retake' }));
  let events = camera.mock.calls[camera.mock.calls.length - 1][1];
  act(() => events.onFrame({ width: 640, height: 480 } as ImageBitmap, face));
  fireEvent.click(screen.getByRole('button', { name: 'Take photo' }));
  fireEvent.click(await screen.findByRole('radio', { name: 'Photo booth' }));
  expect(camera).toHaveBeenCalledTimes(3);
  events = camera.mock.calls[2][1];
  act(() => events.onFrame({ width: 640, height: 480 } as ImageBitmap, face));
  expect(await screen.findByRole('radio', { name: 'Photo booth', checked: true })).toBeVisible();
  expect(selfie).toHaveBeenCalledTimes(12);
});

test('every mask has a postcard', () => {
  for (const mask of masks) expect(cards[mask.id].address.length).toBeLessThanOrEqual(4);
});

test('Nietzsche’s horse is optional, independent of the background and confined to his mask', async () => {
  await open();
  const { horse, background } = jest.mocked(createRenderer).mock.results[0].value;
  expect(horse).not.toHaveBeenCalled();
  const toggle = screen.getByRole('switch', { name: 'Horse', checked: false });
  fireEvent.click(toggle);
  await screen.findByRole('slider', { name: /Nietzsche/ });
  expect(toggle).toBeChecked();
  expect(horse).toHaveBeenLastCalledWith(true, expect.anything());
  expect(background).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('switch', { name: 'Background' }));
  await screen.findByRole('slider', { name: /Nietzsche/ });
  expect(toggle).toBeChecked();
  fireEvent.click(screen.getByRole('radio', { name: /Hegel/ }));
  await screen.findByRole('slider', { name: /Hegel/ });
  expect(screen.queryByRole('switch', { name: 'Horse' })).toBeNull();
  expect(horse).toHaveBeenLastCalledWith(false, expect.anything());
  expect(background).toHaveBeenLastCalledWith('berlin', expect.anything());
  expect(camera).not.toHaveBeenCalled();
});

test('a live horse switch waits for the new frame and cancels a stale request', async () => {
  const events = await live();
  const { horse } = jest.mocked(createRenderer).mock.results[0].value;
  let finish!: () => void;
  horse.mockReturnValueOnce(new Promise<void>(resolve => { finish = resolve; }));
  const toggle = screen.getByRole('switch', { name: 'Horse' });
  const shutter = screen.getByRole('button', { name: 'Take photo' });
  expect(events.useCutout()).toBe('');
  fireEvent.click(toggle);
  // It stands behind the wearer, so it needs their outline.
  expect(events.useCutout()).toBe('Horse');
  expect(shutter).toBeDisabled();
  const signal = horse.mock.calls[0][1];
  fireEvent.click(toggle);
  expect(signal.aborted).toBe(true);
  await act(async () => finish());
  expect(toggle).not.toBeChecked();
  expect(shutter).toBeDisabled();
  act(() => events.onFrame({ width: 640, height: 480 } as ImageBitmap, face));
  expect(shutter).toBeEnabled();
  expect(camera).toHaveBeenCalledTimes(1);
  expect(stop).not.toHaveBeenCalled();
});

test('a missing horse can be retried with the original Nietzsche preview still available', async () => {
  await open();
  const { horse } = jest.mocked(createRenderer).mock.results[0].value;
  horse.mockRejectedValueOnce(new Error('offline'));
  const toggle = screen.getByRole('switch', { name: 'Horse' });
  fireEvent.click(toggle);
  expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load the horse');
  expect(toggle).not.toBeChecked();
  expect(screen.getByRole('slider', { name: /Nietzsche/ })).toBeVisible();
  fireEvent.click(toggle);
  await screen.findByRole('slider', { name: /Nietzsche/ });
  expect(toggle).toBeChecked();
  expect(screen.queryByRole('alert')).toBeNull();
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
  const toggle = screen.getByRole('switch', { name: 'Background' });
  expect(events.useCutout()).toBe('');
  fireEvent.click(toggle);
  await waitFor(() => expect(events.useCutout()).toBe('Background'));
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
  expect(renderer.track).toHaveBeenLastCalledWith(face, 640, 480, frame, matte);
  const plate = jest.mocked(createRenderer).mock.calls[0][1];
  expect(plate.hidden).toBe(true);
  expect(plate.getContext('2d')!.drawImage).toHaveBeenLastCalledWith(matte, 0, 0, 640, 480);
  fireEvent.click(toggle);
  expect(shutter).toBeDisabled();
  await waitFor(() => expect(events.useCutout()).toBe(''));
  expect(camera).toHaveBeenCalledTimes(1);
  expect(stop).not.toHaveBeenCalled();
});

test('missing scene cancels live capture and lets the user retry without the background', async () => {
  await open();
  fireEvent.click(screen.getByRole('button', { name: 'Start camera' }));
  const scene = jest.mocked(createRenderer).mock.results[0].value.background;
  scene.mockRejectedValueOnce(new Error('offline'));
  fireEvent.click(screen.getByRole('switch', { name: 'Background' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load this background');
  expect(stop).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('switch', { name: 'Background' })).toHaveAttribute('aria-checked', 'false');
  expect(screen.getByRole('button', { name: 'Start camera' })).toBeEnabled();
});

test('the page says what it is and answers a visitor’s questions, until there is a photo', async () => {
  await live();
  expect(screen.getByRole('heading', { name: 'What you can make' })).toBeVisible();
  expect(screen.getByText('Is my camera or photo uploaded?')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Take photo' }));
  await screen.findByRole('radio', { name: 'Original' });
  expect(screen.queryByRole('heading', { name: 'What you can make' })).toBeNull();
});

test('before the camera starts, the page says it is free and private', async () => {
  open();
  expect(await screen.findByText('Free, no sign-up. Your camera video stays on this device.')).toBeVisible();
});
