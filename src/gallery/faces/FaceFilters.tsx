import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCamera, faDownload, faRotate, faShareFromSquare, faVideo, faVideoSlash, faXmark } from '@fortawesome/free-solid-svg-icons';
import { masks } from './masks';
import MaskPicker from './MaskPicker';
import { createRenderer } from './renderer';
import { selfie, startCamera } from './camera';
import './FaceFilters.css';

type CameraState = 'off' | 'requesting' | 'loading' | 'switching' | 'searching' | 'tracking' | 'cropped';

function supportMessage() {
  if (window.isSecureContext === false) return 'Open this page over HTTPS to use the camera.';
  if (!navigator.mediaDevices?.getUserMedia || !window.Worker || !window.createImageBitmap || !window.OffscreenCanvas) {
    return 'Live filters need a browser with camera and face tracking support. You can still preview the masks here.';
  }
  return '';
}

function Photo({ file, retake, done }: { file: File; retake(): void; done(): void }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const src = URL.createObjectURL(file);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);

  async function share() {
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setError('Sharing failed. You can still save your photo.');
    }
  }

  return <div className="face-view">
    <div className="face-stage face-photo">
      {url && <img src={url} alt="Your filtered selfie" />}
      <button className="face-close" aria-label="Done" title="Done" onClick={done}><FontAwesomeIcon icon={faXmark} /></button>
    </div>
    <div className="face-controls">
      <div className="face-actions">
        <a className="face-primary" href={url} download={file.name}><FontAwesomeIcon icon={faDownload} /> Save photo</a>
        {navigator.canShare?.({ files: [file] }) &&
          <button onClick={share}><FontAwesomeIcon icon={faShareFromSquare} /> Share</button>}
        <button onClick={retake}>Retake</button>
      </div>
      {error && <p role="alert">{error}</p>}
      <p className="face-note">Camera off. Save the photo before leaving this page.</p>
    </div>
  </div>;
}

export default function FaceFilters({ covered }: { covered: boolean }) {
  const [params, setParams] = useSearchParams();
  const mask = masks.find(item => item.id === params.get('mask')) ?? masks[0];
  const video = useRef<HTMLVideoElement>(null);
  const viewfinder = useRef<HTMLDivElement>(null);
  const background = useRef<HTMLCanvasElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<ReturnType<typeof createRenderer>>();
  const session = useRef<() => void>();
  const [camera, setCamera] = useState<CameraState>('off');
  const [loaded, setLoaded] = useState('');
  const [withBackground, setWithBackground] = useState(false);
  const [loadedBackground, setLoadedBackground] = useState('');
  const [unavailable, setUnavailable] = useState(supportMessage);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [photo, setPhoto] = useState<File>();
  const [angle, setAngle] = useState(-13);
  const drag = useRef<{ x: number; angle: number }>();
  const detected = camera === 'tracking' || camera === 'cropped';
  const live = detected || camera === 'searching' || camera === 'switching';
  const scene = withBackground ? mask.background : '';
  const ready = loaded === mask.id && loadedBackground === scene;
  const preview = !live && !photo && ready;
  const frameSettings = useRef({ ready, withBackground });

  // A camera session outlives individual mask and background downloads. Wait
  // for a frame rendered with both new assets before enabling the shutter.
  useLayoutEffect(() => {
    frameSettings.current = { ready, withBackground };
    if (live && !ready) setCamera('switching');
  }, [ready, withBackground, live]);

  const stop = useCallback((message = '') => {
    session.current?.();
    session.current = undefined;
    // Clear the last camera frame even if the user stays to preview other masks.
    const plate = background.current;
    if (plate) plate.width = 0;
    setCamera('off');
    setError(message);
  }, []);

  // The site keeps the current route mounted underneath the post composer.
  useEffect(() => {
    if (covered && session.current) stop();
  }, [covered, stop]);

  useEffect(() => {
    const target = canvas.current!;
    const lost = () => {
      stop();
      renderer.current?.dispose();
      renderer.current = undefined;
      setLoaded('');
      setUnavailable('3D rendering is unavailable. Reload this page or try a browser with WebGL 2 enabled.');
    };
    try {
      renderer.current = createRenderer(target, background.current!);
    } catch {
      lost();
      return;
    }
    target.addEventListener('webglcontextlost', lost);
    return () => {
      session.current?.();
      target.removeEventListener('webglcontextlost', lost);
      renderer.current?.dispose();
      renderer.current = undefined;
    };
  }, [stop]);

  useEffect(() => {
    if (!renderer.current) return;
    const controller = new AbortController();
    setAngle(-13);
    setLoaded('');
    renderer.current.select(mask.id, controller.signal).then(() => {
      if (renderer.current && !controller.signal.aborted) setLoaded(mask.id);
    }).catch(() => {
      if (controller.signal.aborted) return;
      stop();
      setLoaded('failed');
    });
    return () => controller.abort();
  }, [mask, retry, stop]);

  useLayoutEffect(() => {
    if (!renderer.current) return;
    const controller = new AbortController();
    setLoadedBackground('');
    renderer.current.background(scene, controller.signal).then(() => {
      if (!controller.signal.aborted) setLoadedBackground(scene);
    }).catch(() => {
      if (controller.signal.aborted) return;
      stop('Couldn’t load this background. Turn it on again to retry.');
      setWithBackground(false);
    });
    return () => controller.abort();
  }, [scene, stop]);

  useEffect(() => {
    if (!preview) return;
    const stage = viewfinder.current!;
    let width = stage.clientWidth, height = stage.clientHeight;
    const draw = () => renderer.current?.preview(angle * Math.PI / 180);
    draw();
    if (!scene || !window.ResizeObserver) return;
    const observer = new ResizeObserver(() => {
      if (width === stage.clientWidth && height === stage.clientHeight) return;
      width = stage.clientWidth;
      height = stage.clientHeight;
      draw();
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [preview, angle, mask, scene]);

  function toggleBackground() {
    if (live) setCamera('switching');
    setWithBackground(!withBackground);
    setError('');
  }

  function start() {
    if (covered || session.current || !ready || unavailable) return;
    setPhoto(undefined);
    setError('');
    setCamera('requesting');
    const plate = background.current!;
    const ctx = plate.getContext('2d')!;
    session.current = startCamera(video.current!, {
      viewfinder: viewfinder.current!,
      useBackground: () => frameSettings.current.withBackground,
      onAccess: () => setCamera('loading'),
      onFrame(frame, face, matte) {
        if (!frameSettings.current.ready) return;
        if (plate.width !== frame.width || plate.height !== frame.height) {
          plate.width = frame.width;
          plate.height = frame.height;
        }
        ctx.drawImage(frame, 0, 0);
        if (matte) {
          ctx.globalCompositeOperation = 'destination-in';
          ctx.drawImage(matte, 0, 0, frame.width, frame.height);
          ctx.globalCompositeOperation = 'source-over';
        }
        const cropped = renderer.current!.track(face, frame.width, frame.height, frame);
        setCamera(!face ? 'searching' : cropped ? 'cropped' : 'tracking');
      },
      onStop: stop,
    });
  }

  async function capture() {
    const active = session.current;
    if (!active || !ready || !detected || !renderer.current?.capture()) return;
    try {
      const image = await selfie(canvas.current!, withBackground ? undefined : background.current!);
      if (session.current !== active) return;
      stop();
      setPhoto(new File([image], mask.id + '-selfie.jpg', { type: image.type }));
    } catch {
      if (session.current === active) setError('Couldn’t take the photo. Please try again.');
    }
  }

  function turn(degrees: number) { setAngle(Math.max(-90, Math.min(90, Math.round(degrees)))); }
  const status = camera === 'requesting' ? 'Allow camera access to try the filter.' :
    camera === 'loading' ? 'Starting face tracking…' :
    scene !== loadedBackground ? 'Changing background…' :
    loaded !== mask.id && loaded !== 'failed' && !unavailable ? 'Loading mask…' :
    camera === 'switching' ? 'Updating filter…' :
    camera === 'searching' ? 'Center your face in the frame.' : '';

  return <section className="gallery-content face-filters">
    <video ref={video} muted playsInline hidden />
    <div className="face-view" hidden={!!photo}>
      <div ref={viewfinder} className={'face-stage' + (live ? ' face-live' : '') + (scene ? ' face-scenery' : '')}>
        <canvas ref={background} hidden={!live || withBackground || camera === 'switching'} aria-hidden="true" />
        <canvas ref={canvas} hidden={!ready || camera === 'switching'} className="face-model"
          role={preview ? 'slider' : 'img'} aria-label={preview ? 'Turn ' + mask.name + ' preview' : mask.name + ' face filter'}
          aria-valuemin={preview ? -90 : undefined} aria-valuemax={preview ? 90 : undefined}
          aria-valuetext={preview ? angle + ' degrees' : undefined}
          aria-valuenow={preview ? angle : undefined} tabIndex={preview ? 0 : undefined}
          onPointerDown={e => {
            if (!preview) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, angle };
          }}
          onLostPointerCapture={() => { drag.current = undefined; }}
          onPointerMove={e => {
            if (preview && drag.current) turn(drag.current.angle + (e.clientX - drag.current.x) / e.currentTarget.clientWidth * 180);
          }}
          onKeyDown={e => {
            if (!preview) return;
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') turn(angle + (e.key === 'ArrowLeft' ? -10 : 10));
            else if (e.key === 'Home' || e.key === 'End') turn(e.key === 'Home' ? -90 : 90);
            else return;
            e.preventDefault();
          }} />
        {!live && !ready && <img src={mask.thumbnail} alt={mask.name} />}
        {preview && camera === 'off' && <span className="face-turn"><FontAwesomeIcon icon={faRotate} /> Drag to turn</span>}
        <span className="face-status" role="status">{status}</span>
      </div>
      <div className="face-controls">
        <MaskPicker mask={mask} onSelect={item => setParams({ mask: item.id }, { replace: true })} />
        {(!unavailable || ready) && <button type="button"
          className="face-background" role="switch" aria-label="Background"
          aria-describedby="face-place" aria-checked={withBackground} onClick={toggleBackground}>
          <img src={'/gallery/faces/backgrounds/' + mask.background + '.webp'} alt="" width="44" height="34" />
          Background
          <span id="face-place">{mask.place}</span>
          <span className="face-switch" aria-hidden="true" />
        </button>}
        {loaded === 'failed' ? <div className="face-actions">
          <span role="alert">Couldn’t load this mask.</span>
          <button onClick={() => setRetry(value => value + 1)}>Try again</button>
        </div> : !unavailable && <div className="face-actions">
          {camera === 'off' ? <button className="face-primary" disabled={!ready} onClick={start}>
            <FontAwesomeIcon icon={faVideo} /> Start camera
          </button> : <>
            {live && <button className="face-primary" disabled={!ready || !detected} onClick={capture}>
              <FontAwesomeIcon icon={faCamera} /> Take photo
            </button>}
            <button onClick={() => stop()}><FontAwesomeIcon icon={faVideoSlash} /> {live ? 'Stop camera' : 'Cancel'}</button>
          </>}
        </div>}
        {(error || unavailable) && <p role="alert">{error || unavailable}</p>}
        {!error && !unavailable && <p className="face-note">
          {camera === 'cropped' ? 'Center your face or move back a little.' :
            live ? 'Try a smile, a wink or a raised eyebrow.' : 'Your camera video stays on this device.'}
        </p>}
      </div>
    </div>
    {photo && <Photo file={photo} done={() => setPhoto(undefined)} retake={start} />}
  </section>;
}
