import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowUpFromBracket, faCameraRetro, faEnvelope, faFilm, faImage, faCamera, faCompress, faDownload, faExpand, faImages, faRotate, faRotateLeft, faVideo, faVideoSlash, faWandMagicSparkles, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Mask, filtersPath, masks } from './masks';
import { cards } from './postcards';
import { count } from '../../count';
import { Style, boothShots, compose, messageLimit, pace, rewriteLimit, site, styles, trim } from './styles';
import { useApolloClient } from '@apollo/client';
import { REWRITE } from '../../philosophize/requests';
import { PhilosophizeQuery } from '../../gql/graphql';
import MaskPicker from './MaskPicker';
import { createRenderer } from './renderer';
import { Box, framed, selfie, startCamera } from './camera';
import './FaceFilters.css';

// Named apart from the photo booth's countdown, which is also called count below.
const countCamera = () => count('faces:camera');

type CameraState = 'off' | 'requesting' | 'loading' | 'switching' | 'searching' | 'tracking' | 'cropped';

function supportMessage() {
  if (window.isSecureContext === false) return 'Open this page over HTTPS to use the camera.';
  if (!navigator.mediaDevices?.getUserMedia || !window.Worker || !window.createImageBitmap || !window.OffscreenCanvas) {
    return 'Live filters need a browser with camera and face tracking support. You can still preview the masks here.';
  }
  return '';
}

const styleIcons = { original: faImage, polaroid: faCameraRetro, booth: faFilm, postcard: faEnvelope };
// `faces` says where the mask sits in each shot, where the renderer could tell.
// `wide` is the first shot again with the camera's whole frame, and where the mask sits in it, for the postcard.
type Shots = { shots: Blob[]; style: Style; wide?: { shot: Blob; face?: Box } };
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// What a visitor arriving from a link wants to know. server/meta.js gives crawlers the same words.
export const questions = [
  ['Do I need an account?', 'No. Open the page and start the camera.'],
  ['Is my camera or photo uploaded?', 'No. Face tracking runs in your browser, and photos stay on your device unless you share them.'],
  ['Does it work on a phone?', 'Yes, in Safari and Chrome on recent phones, and on a laptop with a webcam.'],
  ['Who can I become?', masks.map(mask => mask.name).join(', ') + '.'],
] as const;

function About() {
  return <div className="face-about">
    <p className="face-lede">Try on Socrates, Nietzsche, Simone de Beauvoir and {masks.length - 3} more, right in your browser. Your camera never leaves your device.</p>
    <h2>What you can make</h2>
    <div className="face-samples">
      <figure><img src="/gallery/faces/landing/polaroid.webp" width="600" height="719" loading="lazy" alt="A Polaroid of someone wearing the Socrates mask above the Agora" />
        <figcaption><b>Polaroid</b> Instant-film colour and a handwritten caption.</figcaption></figure>
      <figure className="face-sample-strip"><img src="/gallery/faces/landing/booth.webp" width="300" height="1215" loading="lazy" alt="A photo booth strip of four Socrates photos" />
        <figcaption><b>Strip</b> Four shots in a row.</figcaption></figure>
      <figure className="face-sample-card"><img src="/gallery/faces/landing/postcard.webp" width="900" height="600" loading="lazy" alt="A postcard reading Greetings from the Agora" />
        <figcaption><b>Postcard</b> Lettering for each philosopher, and a message on the back you can write or have them rewrite.</figcaption></figure>
    </div>
    <h2>How it works</h2>
    <ol className="face-steps">
      <li><b>Pick a philosopher</b> {masks.length} masks, each with their own setting.</li>
      <li><b>Start your camera</b> The mask follows your face and expressions.</li>
      <li><b>Take a photo</b> Save it plain, or as a Polaroid, strip or postcard.</li>
    </ol>
    <h2>Questions</h2>
    <dl className="face-questions">
      {questions.map(([question, answer]) => <div key={question}><dt>{question}</dt><dd>{answer}</dd></div>)}
    </dl>
  </div>;
}

function Photo({ taken, mask, strip, retake, done }: { taken: Shots; mask: Mask; strip(): void; retake(): void; done(): void }) {
  const [style, setStyle] = useState(taken.style);
  const [written, setWritten] = useState<string>();
  const [file, setFile] = useState<File>();
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  // What the note said before it was philosophized, for Undo. `null` is the starter.
  const [before, setBefore] = useState<{ written: string | null }>();
  const [rewriting, setRewriting] = useState(false);
  const request = useRef<AbortController>();
  const counted = useRef<File>();
  const client = useApolloClient();
  const card = cards[mask.id];
  const { shots, wide } = taken;
  const starter = (wide?.face?.companion && card.together) || card.message;
  const message = written ?? starter;

  // Make the picture for the chosen style. Typing waits a moment first.
  useEffect(() => {
    let current = true;
    const finish = (image: Blob) => {
      if (current) setFile(new File([image], mask.id + (style === 'original' ? '-selfie' : '-' + style) + '.jpg', { type: 'image/jpeg' }));
    };
    setError('');
    // The plain photo is saved exactly as taken.
    if (style === 'original') {
      finish(shots[0]);
      return;
    }
    const made = style === 'postcard' && wide ? compose(style, [wide.shot], mask, message, ...(wide.face ? [wide.face] : []) as [Box?]) : compose(style, shots, mask, message);
    const timer = setTimeout(() => made.then(finish, () => {
      if (current) setError('Couldn’t make this style. Try another one.');
    }), style === 'postcard' && written !== undefined ? 300 : 0);
    return () => { current = false; clearTimeout(timer); };
  }, [style, shots, mask, message, written, wide]);

  useEffect(() => {
    if (!file) return;
    const src = URL.createObjectURL(file);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);

  // One tick per finished picture, however many times it is saved or shared.
  function tally() {
    if (counted.current === file) return;
    counted.current = file;
    count(('photo:' + style) as 'photo:original');
  }

  async function share() {
    try {
      // Say where it was made, where the share sheet takes words with a picture.
      const signed = { files: [file!], text: 'Made with ' + site + filtersPath };
      await navigator.share(navigator.canShare?.(signed) ? signed : { files: [file!] });
      tally();
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setError('Sharing failed. You can still save your photo.');
    }
  }

  useEffect(() => () => request.current?.abort(), []);

  // Rewrite the note in the philosopher's voice, as the Philosophize page does.
  async function philosophize() {
    const controller = new AbortController();
    request.current = controller;
    setRewriting(true);
    setError('');
    try {
      const { data } = await client.query<PhilosophizeQuery>({
        query: REWRITE,
        variables: { text: message, philosopherNames: [mask.name], provider: 'claude' },
        fetchPolicy: 'no-cache',
        context: { queryDeduplication: false, fetchOptions: { signal: controller.signal } },
      });
      const text = trim(data.philosophize[0]?.text ?? '', rewriteLimit);
      if (!text) throw new Error('Empty response');
      if (controller.signal.aborted) return;
      setBefore({ written: written ?? null });
      setWritten(text);
      count('postcard:philosophize');
    } catch {
      if (!controller.signal.aborted) setError('Couldn’t philosophize your message. Please try again.');
    } finally {
      if (!controller.signal.aborted) setRewriting(false);
    }
  }

  function undo() {
    setWritten(before!.written ?? undefined);
    setBefore(undefined);
  }

  function choose(next: Style) {
    // A strip needs four photos, so a single shot goes back to the camera.
    if (next === 'booth' && shots.length < boothShots) strip();
    else setStyle(next);
  }

  function keyDown(event: React.KeyboardEvent) {
    const step = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : 0;
    if (!step) return;
    event.preventDefault();
    const index = styles.findIndex(item => item.id === style);
    const next = styles[(index + step + styles.length) % styles.length];
    choose(next.id);
    (event.currentTarget.children[styles.indexOf(next)] as HTMLElement).focus();
  }

  const label = styles.find(item => item.id === style)!.label;
  return <div className="face-view face-result">
    <div className="face-stage face-photo">
      {url && <img src={url} alt={style === 'original' ? 'Your filtered selfie' : 'Your filtered selfie as a ' + label.toLowerCase()} />}
      <button className="face-close" aria-label="Done" title="Done" onClick={done}><FontAwesomeIcon icon={faXmark} /></button>
    </div>
    <div className="face-controls">
      <div role="radiogroup" aria-label="Photo style" className="face-styles" onKeyDown={keyDown}>
        {styles.map(item => <button key={item.id} role="radio" aria-checked={item.id === style} tabIndex={item.id === style ? 0 : -1}
          title={item.id === 'booth' && shots.length < boothShots ? 'Takes four new photos' : item.hint} onClick={() => choose(item.id)}>
          <FontAwesomeIcon icon={styleIcons[item.id]} /> {item.label}
        </button>)}
      </div>
      {style === 'postcard' && <div className="face-message">
        <label htmlFor="face-message">Your message</label>
        <span aria-hidden="true">{message.length} / {Math.max(messageLimit, message.length)}</span>
        <textarea id="face-message" rows={3} maxLength={Math.max(messageLimit, message.length)} value={message} readOnly={rewriting}
          onChange={event => { setBefore(undefined); setWritten(event.target.value); }} />
        <small role="status">{rewriting ? card.short + ' is rewriting your message…' :
          before ? 'Rewritten in ' + card.short + '’s voice.' :
          written === undefined ? 'A note from ' + card.short + ' to start you off.' : 'Signed ' + card.sign + ', written by you.'}</small>
        <div className="face-rewrite">
          {before ? <button type="button" onClick={undo}><FontAwesomeIcon icon={faRotateLeft} /> Undo</button> :
            <button type="button" disabled={rewriting || !message.trim()} onClick={philosophize}>
              <FontAwesomeIcon icon={faWandMagicSparkles} /> Philosophize
            </button>}
          <button type="button" disabled={written === undefined || rewriting} onClick={() => { setBefore(undefined); setWritten(undefined); }}>Use starter</button>
        </div>
      </div>}
      <div className="face-actions">
        {file && url ? <a className="face-primary" href={url} download={file.name} onClick={tally}><FontAwesomeIcon icon={faDownload} /> Save photo</a> :
          <span role="status">Preparing photo…</span>}
        {file && navigator.canShare?.({ files: [file] }) &&
          <button onClick={share}><FontAwesomeIcon icon={faArrowUpFromBracket} /> Share</button>}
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
  const [withHorse, setWithHorse] = useState(false);
  const [loadedHorse, setLoadedHorse] = useState(false);
  const [unavailable, setUnavailable] = useState(supportMessage);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [photo, setPhoto] = useState<Shots>();
  // The photo booth: `armed` waits for a face, `count` is the number on screen.
  const [armed, setArmed] = useState(false);
  const [count, setCount] = useState<{ shot: number; left: number }>();
  const running = useRef(false);
  const seen = useRef(false);
  const [angle, setAngle] = useState(-13);
  const drag = useRef<{ x: number; angle: number }>();
  const [wide, setWide] = useState(false);
  const page = useRef<HTMLElement>(null);
  const enlarge = useRef<HTMLButtonElement>(null);
  const detected = camera === 'tracking' || camera === 'cropped';
  const live = detected || camera === 'searching' || camera === 'switching';
  const scene = withBackground ? mask.background : '';
  const nietzsche = mask.id === 'nietzsche';
  const horse = nietzsche && withHorse;
  const ready = loaded === mask.id && loadedBackground === scene && loadedHorse === horse;
  const preview = !live && !photo && ready;
  const frameSettings = useRef({ ready, withBackground, horse });
  seen.current = detected && ready;

  // A camera session outlives individual mask and background downloads. Wait
  // for a frame rendered with all selected assets before enabling the shutter.
  useLayoutEffect(() => {
    frameSettings.current = { ready, withBackground, horse };
    if (live && !ready) setCamera('switching');
  }, [ready, withBackground, horse, live]);

  const stop = useCallback((message = '') => {
    session.current?.();
    session.current = undefined;
    // Clear the last camera frame even if the user stays to preview other masks.
    const plate = background.current;
    if (plate) plate.width = 0;
    running.current = false;
    setArmed(false);
    setCount(undefined);
    setCamera('off');
    setError(message);
  }, []);

  // The site keeps the current route mounted underneath the post composer.
  useEffect(() => {
    if (covered && session.current) stop();
    if (covered) setWide(false);
  }, [covered, stop]);

  // The large view covers the page, as it does for the gallery's 3D models.
  useEffect(() => {
    if (!wide) return;
    const others = Array.from(document.querySelectorAll<HTMLElement>('nav, .gallery > :not(.face-filters)'))
      .filter(el => !el.contains(page.current) && !el.hasAttribute('inert'));
    others.forEach(el => el.setAttribute('inert', ''));
    const listener = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setWide(false);
      enlarge.current?.focus();
    };
    document.addEventListener('keydown', listener);
    return () => {
      others.forEach(el => el.removeAttribute('inert'));
      document.removeEventListener('keydown', listener);
    };
  }, [wide]);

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

  useLayoutEffect(() => {
    if (!renderer.current) return;
    const controller = new AbortController();
    renderer.current.horse(horse, controller.signal).then(() => {
      if (!controller.signal.aborted) setLoadedHorse(horse);
    }).catch(() => {
      if (controller.signal.aborted) return;
      setWithHorse(false);
      setError('Couldn’t load the horse. Turn it on again to retry.');
    });
    return () => controller.abort();
  }, [horse]);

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
  }, [preview, angle, mask, scene, horse]);

  function toggleBackground() {
    if (live) setCamera('switching');
    setWithBackground(!withBackground);
    setError('');
  }

  function start(strip = false) {
    if (covered || session.current || !ready || unavailable) return;
    setArmed(strip);
    setPhoto(undefined);
    setError('');
    setCamera('requesting');
    countCamera();
    const plate = background.current!;
    const ctx = plate.getContext('2d')!;
    session.current = startCamera(video.current!, {
      viewfinder: viewfinder.current!,
      // The horse stands behind the wearer, so it needs their outline too.
      useCutout: () => [frameSettings.current.withBackground && 'Background', frameSettings.current.horse && 'Horse'].filter(Boolean).join(' and '),
      onAccess: () => setCamera('loading'),
      onFrame(frame, face, matte) {
        if (!frameSettings.current.ready) return;
        if (plate.width !== frame.width || plate.height !== frame.height) {
          plate.width = frame.width;
          plate.height = frame.height;
        }
        ctx.drawImage(frame, 0, 0);
        if (matte && frameSettings.current.withBackground) {
          ctx.globalCompositeOperation = 'destination-in';
          ctx.drawImage(matte, 0, 0, frame.width, frame.height);
          ctx.globalCompositeOperation = 'source-over';
        }
        const cropped = renderer.current!.track(face, frame.width, frame.height, frame, matte);
        setCamera(!face ? 'searching' : cropped ? 'cropped' : 'tracking');
      },
      onStop: stop,
    });
  }

  // The whole camera frame as it is now, and where the mask is in it. Drawn at once, with the photo itself,
  // while the picture is still on the canvas.
  const whole = useCallback(async () => {
    const box = renderer.current?.box?.();
    const face = box && framed(box, canvas.current!, true);
    const settings = frameSettings.current;
    try {
      return { shot: await selfie(canvas.current!, settings.withBackground ? undefined : background.current!, true), face };
    } catch {
      return undefined;
    }
  }, []);

  async function capture() {
    const active = session.current;
    if (!active || !ready || !detected || !renderer.current?.capture()) return;
    try {
      const wide = whole();
      const image = await selfie(canvas.current!, withBackground ? undefined : background.current!);
      if (session.current !== active) return;
      stop();
      setPhoto({ shots: [image], wide: await wide, style: photo?.style === 'polaroid' || photo?.style === 'postcard' ? photo.style : 'original' });
    } catch {
      if (session.current === active) setError('Couldn’t take the photo. Please try again.');
    }
  }

  // Four photos with a countdown before each, like a booth.
  const strip = useCallback(async () => {
    const active = session.current;
    if (!active || running.current) return;
    running.current = true;
    setArmed(false);
    const shots: Blob[] = [];
    let wide: ReturnType<typeof whole> | undefined;
    try {
      for (let shot = 1; shot <= boothShots; shot++) {
        for (let left = 3; left > 0; left--) {
          setCount({ shot, left });
          await wait(pace.beat);
          if (session.current !== active) return;
        }
        // Hold the shutter until the face is back in the frame.
        while (!seen.current || !renderer.current?.capture()) {
          await wait(100);
          if (session.current !== active) return;
        }
        if (shot === 1) wide = whole();
        shots.push(await selfie(canvas.current!, frameSettings.current.withBackground ? undefined : background.current!));
        if (session.current !== active) return;
        setCount({ shot, left: 0 });
        await wait(pace.beat / 4);
        if (session.current !== active) return;
      }
      stop();
      setPhoto({ shots, wide: await wide, style: 'booth' });
    } catch {
      if (session.current !== active) return;
      running.current = false;
      setCount(undefined);
      setError('Couldn’t take the photos. Please try again.');
    }
  }, [stop, whole]);

  // Coming from the photo screen, the strip starts as soon as a face shows.
  useEffect(() => {
    if (armed && detected && ready) strip();
  }, [armed, detected, ready, strip]);

  function turn(degrees: number) { setAngle(Math.max(-90, Math.min(90, Math.round(degrees)))); }
  const status = camera === 'requesting' ? 'Allow camera access to try the filter.' :
    camera === 'loading' ? 'Starting face tracking…' :
    scene !== loadedBackground ? 'Changing background…' :
    horse && !loadedHorse ? 'Loading horse…' :
    loaded !== mask.id && loaded !== 'failed' && !unavailable ? 'Loading mask…' :
    camera === 'switching' ? 'Updating filter…' :
    camera === 'searching' ? 'Center your face in the frame.' : '';

  return <section ref={page} className={'gallery-content face-filters' + (wide ? ' is-wide' : '')}
    role={wide ? 'dialog' : undefined} aria-modal={wide || undefined} aria-label={wide ? 'Face filters' : undefined}>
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
        <span className="face-status" role="status">{count ? '' : status}</span>
        {count && <span className={'face-count' + (count.left ? '' : ' face-flash')} role="status">
          <b aria-hidden="true">{count.left || ''}</b>
          <span>Photo {count.shot} of {boothShots}{count.left ? ' in ' + count.left : ''}</span>
        </span>}
        <div className="gallery-tools">
          <button type="button" ref={enlarge} onClick={() => setWide(value => !value)}
            aria-label={wide ? 'Close large view' : 'Enlarge view'} title={wide ? 'Close' : 'Enlarge'}>
            <FontAwesomeIcon icon={wide ? faCompress : faExpand} />
          </button>
        </div>
      </div>
      <div className="face-controls" style={{ '--faces': masks.length } as React.CSSProperties}>
        <MaskPicker mask={mask} onSelect={item => setParams({ mask: item.id }, { replace: true })} />
        {(!unavailable || ready) && <div className={'face-options' + (nietzsche ? ' face-pair' : '')}>
          <button type="button" className="face-background" role="switch" aria-label="Background"
            aria-describedby="face-place" aria-checked={withBackground} onClick={toggleBackground}>
            <img src={'/gallery/faces/backgrounds/' + mask.background + '.webp'} alt="" width="44" height="34" />
            <span className="face-setting">Background <span id="face-place">{mask.place}</span></span>
            <span className="face-switch" aria-hidden="true" />
          </button>
          {nietzsche && <button type="button" className="face-background face-horse" role="switch"
            aria-checked={horse} onClick={() => { setWithHorse(!horse); setError(''); }}>
            <img src="/gallery/faces/horse.webp" alt="" width="34" height="34" />
            Horse
            <span className="face-switch" aria-hidden="true" />
          </button>}
        </div>}
        {loaded === 'failed' ? <div className="face-actions">
          <span role="alert">Couldn’t load this mask.</span>
          <button onClick={() => setRetry(value => value + 1)}>Try again</button>
        </div> : !unavailable && <div className="face-actions">
          {camera === 'off' ? <button className="face-primary" disabled={!ready} onClick={() => start()}>
            <FontAwesomeIcon icon={faVideo} /> Start camera
          </button> : <>
            {live && <button className="face-primary" disabled={!ready || !detected || !!count} onClick={capture}>
              <FontAwesomeIcon icon={faCamera} /> Take photo
            </button>}
            {live && <button disabled={!ready || !detected || !!count} onClick={strip} title="Four photos in a strip">
              <FontAwesomeIcon icon={faImages} /> Photo booth
            </button>}
            <button onClick={() => stop()}><FontAwesomeIcon icon={faVideoSlash} /> {live ? 'Stop camera' : 'Cancel'}</button>
          </>}
        </div>}
        {(error || unavailable) && <p role="alert">{error || unavailable}</p>}
        {!error && !unavailable && <p className="face-note">
          {count ? 'Hold still, then change your pose for the next one.' :
            armed ? 'The photo booth starts when it sees your face.' :
            camera === 'cropped' && horse ? 'Move back a little to fit both of you.' :
            camera === 'cropped' ? 'Center your face or move back a little.' :
            live ? 'Try a smile, a wink or a raised eyebrow.' : 'Free, no sign-up. Your camera video stays on this device.'}
        </p>}
      </div>
    </div>
    {!photo && !wide && <About />}
    {photo && <Photo key={mask.id} taken={photo} mask={mask} done={() => setPhoto(undefined)} retake={() => start()} strip={() => start(true)} />}
  </section>;
}
