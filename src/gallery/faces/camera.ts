import type { Face } from './rig';

type TrackerMessage = { ready: true } | { error: true | 'background' } |
  { frame: ImageBitmap; face: Face | null; matte?: ImageBitmap };

type Callbacks = {
  viewfinder: HTMLElement;
  /** What needs the wearer cut out of the picture, if anything. */
  useCutout(): string;
  onAccess(): void;
  onFrame(frame: ImageBitmap, face: Face | null, matte?: ImageBitmap): void;
  onStop(message: string): void;
};

function cameraError(error: unknown) {
  switch ((error as { name?: string })?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera access is blocked. Allow camera access in your browser’s site settings, then try again.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No camera found. Connect a camera or try this page on your phone.';
    case 'NotReadableError':
    case 'AbortError':
      return 'The camera is busy. Close any other app using it, then try again.';
    default:
      return 'Couldn’t start the camera. Check your camera settings and try again.';
  }
}

const trackingError = 'Couldn’t start face tracking. Check your connection and try again, or use a newer browser.';
const interrupted = 'The camera stopped. Start it again when you’re ready.';

// Match object-fit: cover before detection so a face outside the visible part
// of a wide camera feed can't take over a portrait viewfinder.
function crop(width: number, height: number, { clientWidth, clientHeight }: HTMLElement) {
  const ratio = Math.min(width / clientWidth, height / clientHeight);
  const w = Math.round(clientWidth * ratio);
  const h = Math.round(clientHeight * ratio);
  return { x: Math.floor((width - w) / 2), y: Math.floor((height - h) / 2), w, h };
}

// One session per explicit start. Cancelling while the permission dialog is open
// must also stop any stream that arrives after the user has left the page.
export function startCamera(video: HTMLVideoElement, callbacks: Callbacks) {
  let stopped = false;
  let stream: MediaStream | undefined;
  let worker: Worker | undefined;
  let frameRequest = 0;
  let timeout = 0;
  let lastTime = -1;

  function stop() {
    if (stopped) return;
    stopped = true;
    document.removeEventListener('visibilitychange', visibility);
    window.removeEventListener('pagehide', hidden);
    if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frameRequest);
    else window.cancelAnimationFrame(frameRequest);
    window.clearTimeout(timeout);
    worker?.terminate();
    stream?.getTracks().forEach(track => {
      track.onended = null;
      track.stop();
    });
    video.srcObject = null;
  }

  function finish(message: string) {
    if (stopped) return;
    stop();
    callbacks.onStop(message);
  }

  function hidden() { finish(''); }
  function visibility() { if (document.hidden) hidden(); }

  function watchdog(message: string) {
    window.clearTimeout(timeout);
    timeout = window.setTimeout(() => finish(message), 30000);
  }

  // Only process a newly decoded frame and only when the worker is free.
  // A 30 fps camera on a 120 Hz display should still cost at most 30 detections/s.
  function schedule() {
    frameRequest = video.requestVideoFrameCallback
      ? video.requestVideoFrameCallback(nextFrame)
      : window.requestAnimationFrame(nextFrame);
  }

  async function nextFrame(time: number) {
    if (stopped) return;
    if (video.readyState < 2 || lastTime === video.currentTime) {
      schedule();
      return;
    }
    lastTime = video.currentTime;
    try {
      const { x, y, w, h } = crop(video.videoWidth, video.videoHeight, callbacks.viewfinder);
      const frame = await createImageBitmap(video, x, y, w, h);
      if (stopped) return frame.close();
      worker!.postMessage({ frame, time, background: !!callbacks.useCutout() }, [frame]);
    } catch {
      finish(interrupted);
    }
  }

  async function start() {
    const media = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 }, frameRate: { ideal: 30 } },
      audio: false,
    });
    if (stopped) {
      media.getTracks().forEach(track => track.stop());
      return;
    }
    stream = media;
    media.getVideoTracks()[0].onended = () => finish(interrupted);
    callbacks.onAccess();
    watchdog(trackingError);
    video.srcObject = media;
    await video.play();
    if (stopped) return;
    worker = new Worker('/gallery/faces/tracker.js?v=2');
    worker.onerror = () => finish(trackingError);
    worker.onmessage = ({ data }: MessageEvent<TrackerMessage>) => {
      if ('error' in data) {
        if (data.error !== 'background') return finish(trackingError);
        const reason = callbacks.useCutout();
        if (reason) return finish('Couldn’t separate you from your surroundings. Try again or turn off ' + reason + '.');
      }
      if ('frame' in data) {
        const { frame, face, matte } = data;
        try {
          // A switch can happen while a frame is in flight. Never show an
          // unmasked camera frame after the user has enabled the background.
          if (!stopped && !!matte === !!callbacks.useCutout()) callbacks.onFrame(frame, face, matte);
        } catch {
          finish(interrupted);
        } finally {
          frame.close();
          matte?.close();
        }
      }
      if (stopped) return;
      watchdog(interrupted);
      schedule();
    };
  }

  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('pagehide', hidden);
  start().catch(error => finish(cameraError(error)));
  return stop;
}

const all = (overlay: HTMLCanvasElement) => ({ x: 0, y: 0, w: overlay.width, h: overlay.height });

export type Box = { left: number; right: number; top: number; bottom: number; companion?: 'left' | 'right' };

/** Where a box in the model canvas lands in the photo `selfie` makes of it: cropped to what shows, and mirrored. */
export function framed(box: Box, overlay: HTMLCanvasElement, whole = false): Box {
  const { x, y, w, h } = whole ? all(overlay) : crop(overlay.width, overlay.height, overlay);
  const across = (at: number) => (at * overlay.width - x) / w, down = (at: number) => (at * overlay.height - y) / h;
  const result: Box = { left: 1 - across(box.right), right: 1 - across(box.left), top: down(box.top), bottom: down(box.bottom) };
  if (box.companion) result.companion = box.companion === 'left' ? 'right' : 'left';
  return result;
}

// With a virtual background the model canvas already includes the person.
// Crop to the visible canvas in case the phone rotated before the shutter.
// `whole` keeps the camera's full frame instead: a postcard is wider than most viewfinders and can use the rest.
export function selfie(overlay: HTMLCanvasElement, camera?: HTMLCanvasElement, whole = false) {
  const canvas = document.createElement('canvas');
  const { x, y, w, h } = whole ? all(overlay) : crop(overlay.width, overlay.height, overlay);
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(-1, 0, 0, 1, canvas.width, 0);
  if (camera) ctx.drawImage(camera, x, y, w, h, 0, 0, w, h);
  ctx.drawImage(overlay, x, y, w, h, 0, 0, w, h);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(), 'image/jpeg', .94);
  });
}
