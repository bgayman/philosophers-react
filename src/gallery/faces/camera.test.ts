import { waitFor } from '@testing-library/react';
import { framed, selfie, startCamera } from './camera';

const media = navigator.mediaDevices;
const worker = window.Worker;
const bitmap = window.createImageBitmap;

afterEach(() => {
  jest.restoreAllMocks();
  window.Worker = worker;
  window.createImageBitmap = bitmap;
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: media });
});

function setup() {
  const track = { stop: jest.fn(), onended: jest.fn() };
  const stream = { getTracks: () => [track], getVideoTracks: () => [track] };
  const getUserMedia = jest.fn().mockResolvedValue(stream);
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } });
  const video = document.createElement('video');
  video.play = jest.fn().mockResolvedValue(undefined);
  const viewfinder = document.createElement('div');
  Object.defineProperties(viewfinder, { clientWidth: { value: 300 }, clientHeight: { value: 400 } });
  const callbacks = { viewfinder, useBackground: jest.fn(() => false), onAccess: jest.fn(), onStop: jest.fn(), onFrame: jest.fn() };
  const terminate = jest.fn();
  const tracker = { terminate, onmessage: jest.fn(), postMessage: jest.fn() };
  window.Worker = jest.fn().mockReturnValue(tracker);
  return { video, callbacks, getUserMedia, stream, track, tracker };
}

test('cancelling a pending permission request releases a late stream without starting tracking', async () => {
  const { video, callbacks, track, getUserMedia } = setup();
  const stop = startCamera(video, callbacks);
  expect(getUserMedia).toHaveBeenCalledWith(expect.objectContaining({ audio: false, video: expect.objectContaining({ facingMode: 'user' }) }));
  stop();
  await waitFor(() => expect(track.stop).toHaveBeenCalledTimes(1));
  expect(video.play).not.toHaveBeenCalled();
  expect(window.Worker).not.toHaveBeenCalled();
});

test.each(['pagehide', 'camera ended', 'tracking failed'])('%s releases the stream and worker exactly once', async reason => {
  const { video, callbacks, track, tracker, stream } = setup();
  const stop = startCamera(video, callbacks);
  await waitFor(() => expect(window.Worker).toHaveBeenCalledTimes(1));
  expect(video.srcObject).toBe(stream);
  if (reason === 'pagehide') window.dispatchEvent(new Event('pagehide'));
  if (reason === 'camera ended') track.onended();
  if (reason === 'tracking failed') tracker.onmessage({ data: { error: true } });
  expect(callbacks.onStop).toHaveBeenCalledTimes(1);
  expect(video.srcObject).toBeNull();
  stop();
  expect(track.stop).toHaveBeenCalledTimes(1);
  expect(tracker.terminate).toHaveBeenCalledTimes(1);
});

test('permission denial leaves the camera off and explains how to retry', async () => {
  const { video, callbacks, getUserMedia } = setup();
  getUserMedia.mockRejectedValueOnce(new DOMException('denied', 'NotAllowedError'));
  startCamera(video, callbacks);
  await waitFor(() => expect(callbacks.onStop).toHaveBeenCalledWith(expect.stringMatching(/site settings/i)));
  expect(callbacks.onAccess).not.toHaveBeenCalled();
  expect(window.Worker).not.toHaveBeenCalled();
});

test('tracking sees only the viewfinder and waits for the matching frame before reading another', async () => {
  const { video, callbacks, tracker } = setup();
  Object.defineProperties(video, { videoWidth: { value: 1280 }, videoHeight: { value: 720 }, readyState: { value: 4 } });
  const request = jest.fn();
  video.requestVideoFrameCallback = request;
  video.cancelVideoFrameCallback = jest.fn();
  const frame = { close: jest.fn() };
  window.createImageBitmap = jest.fn().mockResolvedValue(frame);
  const stop = startCamera(video, callbacks);
  await waitFor(() => expect(window.Worker).toHaveBeenCalledTimes(1));
  tracker.onmessage({ data: { ready: true } });
  await request.mock.calls[0][0](100);
  expect(window.createImageBitmap).toHaveBeenCalledWith(video, 370, 0, 540, 720);
  expect(tracker.postMessage).toHaveBeenCalledWith({ frame, time: 100, background: false }, [frame]);
  expect(request).toHaveBeenCalledTimes(1);
  tracker.onmessage({ data: { frame, face: null } });
  expect(callbacks.onFrame).toHaveBeenCalledWith(frame, null, undefined);
  expect(frame.close).toHaveBeenCalledTimes(1);
  expect(request).toHaveBeenCalledTimes(2);
  stop();
});

test('capture mirrors both layers and crops out everything outside the viewfinder', async () => {
  const background = document.createElement('canvas'), overlay = document.createElement('canvas');
  overlay.width = 1200;
  overlay.height = 800;
  Object.defineProperties(overlay, { clientWidth: { value: 300 }, clientHeight: { value: 400 } });
  const ctx = { setTransform: jest.fn(), drawImage: jest.fn() };
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as ReturnType<HTMLCanvasElement['getContext']>);
  const toBlob = jest.spyOn(HTMLCanvasElement.prototype, 'toBlob')
    .mockImplementation(cb => cb(new Blob([], { type: 'image/jpeg' })));
  const image = await selfie(overlay, background);
  expect(image.type).toBe('image/jpeg');
  expect(toBlob.mock.instances[0]).toMatchObject({ width: 600, height: 800 });
  expect(ctx.setTransform).toHaveBeenCalledWith(-1, 0, 0, 1, 600, 0);
  for (const layer of [background, overlay]) {
    expect(ctx.drawImage).toHaveBeenCalledWith(layer, 300, 0, 600, 800, 0, 0, 600, 800);
  }
  ctx.drawImage.mockClear();
  await selfie(overlay);
  expect(ctx.drawImage).toHaveBeenCalledTimes(1);
  expect(ctx.drawImage).toHaveBeenCalledWith(overlay, 300, 0, 600, 800, 0, 0, 600, 800);
});

test('only shows frames in the requested background mode and releases every bitmap', async () => {
  const { video, callbacks, tracker } = setup();
  video.requestVideoFrameCallback = jest.fn();
  video.cancelVideoFrameCallback = jest.fn();
  const stop = startCamera(video, callbacks);
  await waitFor(() => expect(window.Worker).toHaveBeenCalledTimes(1));
  const frame = { close: jest.fn() };
  const matte = { close: jest.fn() };
  callbacks.useBackground.mockReturnValue(true);
  tracker.onmessage({ data: { frame, face: null } });
  expect(callbacks.onFrame).not.toHaveBeenCalled();
  tracker.onmessage({ data: { frame, face: null, matte } });
  expect(callbacks.onFrame).toHaveBeenCalledWith(frame, null, matte);
  callbacks.useBackground.mockReturnValue(false);
  tracker.onmessage({ data: { frame, face: null, matte } });
  tracker.onmessage({ data: { error: 'background' } });
  expect(callbacks.onStop).not.toHaveBeenCalled();
  expect(callbacks.onFrame).toHaveBeenCalledTimes(1);
  expect(frame.close).toHaveBeenCalledTimes(3);
  expect(matte.close).toHaveBeenCalledTimes(2);
  stop();
});

test('a segmentation error stops the camera before showing the surroundings', async () => {
  const { video, callbacks, tracker, track } = setup();
  callbacks.useBackground.mockReturnValue(true);
  startCamera(video, callbacks);
  await waitFor(() => expect(window.Worker).toHaveBeenCalledTimes(1));
  tracker.onmessage({ data: { error: 'background' } });
  expect(track.stop).toHaveBeenCalledTimes(1);
  expect(tracker.terminate).toHaveBeenCalledTimes(1);
  expect(callbacks.onFrame).not.toHaveBeenCalled();
  expect(callbacks.onStop).toHaveBeenCalledWith(expect.stringMatching(/turn off Background/));
});

test('a postcard mirrors the horse’s side along with the portrait', () => {
  const canvas = document.createElement('canvas');
  const focus = { left: .125, right: .75, top: 0, bottom: 1 };
  expect(framed({ ...focus, companion: 'right' }, canvas, true)).toEqual({
    left: .25, right: .875, top: 0, bottom: 1, companion: 'left',
  });
  expect(framed({ ...focus, companion: 'left' }, canvas, true).companion).toBe('right');
  expect(framed(focus, canvas, true).companion).toBeUndefined();
});
