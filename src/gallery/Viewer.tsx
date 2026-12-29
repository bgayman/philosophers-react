import React, { useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCompress, faExpand, faPause, faPlay, faRotateLeft } from '@fortawesome/free-solid-svg-icons';
import { assetURL, Exhibit, poster } from './Entry';

type Shot = Exhibit['views'][number] & { distanceCm?: number; fov?: number };
type Model = HTMLElement & {
  cameraOrbit: string;
  fieldOfView: string;
  cameraTarget: string;
  jumpCameraToGoal(): void;
  getIdealAspect(): number;
  getCameraOrbit(): {theta: number};
  loaded: boolean;
  readonly availableAnimations: string[];
  readonly paused: boolean;
  play(): void;
  pause(): void;
};

let moduleReady: Promise<void> | undefined;
function loadViewer() {
  if (customElements.get('model-viewer')) return Promise.resolve();
  if (!moduleReady) moduleReady = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.type = 'module';
    script.src = '/gallery/vendor/model-viewer.min.js';
    script.onload = () => customElements.get('model-viewer') ? resolve() : reject();
    script.onerror = () => { script.remove(); moduleReady = undefined; reject(); };
    document.head.appendChild(script);
  });
  return moduleReady;
}

// The viewer keeps one renderer for the page. If it starts without WebGL it never
// recovers and throws while choosing an AR mode, so check before creating it.
function canRender() {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2') || canvas.getContext('webgl');
  context?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!context;
}

function pointAt(el: Model, view: Shot, instant = false) {
  el.cameraTarget = view.target ? view.target.map(n => n / 100 + 'm').join(' ') : 'auto auto auto';
  // The tree's sightlines and the view from a cell rely on a fixed distance.
  const distance = view.distanceCm === undefined ? (100 / view.zoom) + '%' : (view.distanceCm / 100) + 'm';
  el.fieldOfView = (view.fov ?? 28) + 'deg';
  el.cameraOrbit = view.az + 'deg ' + (90 - view.el) + 'deg ' + distance;
  if (instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches) el.jumpCameraToGoal();
}

// The two readings are aligned at a fixed elevation. Keep the sculpture
// centered between them and let a free drag turn it in either direction.
function attachTurn(el: Model, item: Exhibit, reflect: (angle: number) => void) {
  const [a,b] = item.views;
  let tracking = false;
  let settle: number | undefined;
  function recenter(angle: number) {
    const q = angle / 180;
    el.cameraTarget = a.target!.map((x,i) => ((1-q)*x + q*b.target![i])/100 + 'm').join(' ');
  }
  function aim(angle: number, instant = false) {
    window.clearTimeout(settle);
    tracking = false;
    recenter(angle);
    el.cameraOrbit = -angle + 'deg 59deg 0.88m';
    if (instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches) el.jumpCameraToGoal();
    reflect(angle);
  }
  function follow(e: Event) {
    if ((e as CustomEvent).detail.source === 'user-interaction') tracking = true;
    if (!tracking) return;
    const angle = Math.acos(Math.cos(el.getCameraOrbit().theta)) * 180 / Math.PI;
    reflect(Math.round(angle));
    window.clearTimeout(settle);
    settle = window.setTimeout(() => { tracking = false; recenter(angle); }, 125);
  }
  function frame() {
    if (!el.loaded || !el.clientHeight) return;
    const fill = Math.max(el.getIdealAspect(), el.clientWidth / el.clientHeight);
    el.fieldOfView = (Math.max(11.5, 13.42 / fill) * (el.clientHeight < 400 ? 1.15 : 1)).toFixed(2) + 'deg';
    el.jumpCameraToGoal();
  }
  const observer = new ResizeObserver(frame);
  observer.observe(el);
  el.addEventListener('camera-change',follow);
  return { aim, frame, dispose() {
    observer.disconnect();
    window.clearTimeout(settle);
    el.removeEventListener('camera-change',follow);
  }};
}

function Playback({model}: {model: Model}) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPlaying(!model.paused);
    const respectPreference = () => {
      if (motion.matches) model.pause();
    };
    model.addEventListener('play', sync);
    model.addEventListener('pause', sync);
    motion.addEventListener('change', respectPreference);
    if (!motion.matches) model.play();
    sync();
    return () => {
      motion.removeEventListener('change', respectPreference);
      model.removeEventListener('play', sync);
      model.removeEventListener('pause', sync);
      model.pause();
    };
  }, [model]);
  const label = playing ? 'Pause animation' : 'Play animation';
  return <button type="button" className="gallery-playback" aria-label={label} title={label}
    onClick={() => model.paused ? model.play() : model.pause()}>
    <FontAwesomeIcon icon={playing ? faPause : faPlay} />
  </button>;
}

export default function Viewer({item}: {item: Exhibit}) {
  const stage = useRef<HTMLDivElement>(null);
  const model = useRef<Model>();
  const [state, setState] = useState<'loading' | 'ready' | 'error' | 'unsupported'>('loading');
  const [active, setActive] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const expand = useRef<HTMLButtonElement>(null);
  const isTurn = item.file === 'duckRabbit';
  const turn = useRef<ReturnType<typeof attachTurn>>();
  const [angle,setAngle] = useState(0);
  const current: Shot = item.views[active];

  useEffect(() => {
    if (!stage.current) return;
    const mount = stage.current;
    let alive = true;
    if (!canRender()) {
      setState('unsupported');
      return;
    }
    const timer = window.setTimeout(() => { if (alive) setState('error'); }, 30000);
    function failed() {
      window.clearTimeout(timer);
      if (alive) setState('error');
    }
    loadViewer().then(() => {
      if (!alive) return;
      const el = document.createElement('model-viewer') as Model;
      model.current = el;
      const attributes: Record<string, string> = {
        alt: item.alt ?? (item.file === 'sisyphus' ? 'A dark figure traced in copper braces both hands against a boulder on a steep slope.' : item.title + ', interactive 3D model'),
        'camera-controls': '', 'touch-action': 'pan-y', 'interaction-prompt': 'none',
        'min-camera-orbit': 'auto 0deg 15%', 'max-camera-orbit': 'auto 175deg 210%',
        'min-field-of-view': '4deg', 'max-field-of-view': '48deg',
        'shadow-intensity': item.file === 'panOpticon' ? '0.38' : '1.2', 'shadow-softness': '0.88', 'environment-image': 'neutral',
        'exposure': item.file === 'diogenes' ? '0.93' : '0.92',
        ar: '', 'ar-modes': 'webxr scene-viewer quick-look', 'ios-src': assetURL(item, 'usdz'),
        'ar-placement': 'floor', 'loading': 'eager',
      };
      if (item.file === 'berkeleysTree') {
        // Leave time to see the boughs separate as the camera orbits.
        attributes['interpolation-decay'] = '120';
        attributes['shadow-intensity'] = '0.63';
      }
      if (isTurn) {
        Object.assign(attributes, {
          'disable-zoom': '', 'disable-pan': '', 'interpolation-decay': '120',
          'min-camera-orbit': 'auto 59deg 0.88m', 'max-camera-orbit': 'auto 59deg 0.88m',
          'min-field-of-view': '6deg', 'shadow-intensity': '0.91', 'shadow-softness': '0.96', exposure: '0.85',
          alt: 'One sculpture with a duck’s bill seen from one side and a rabbit’s ears from the other.',
        });
        turn.current = attachTurn(el,item,t => { setAngle(t); setActive(t >= 90 ? 1 : 0); });
      }
      Object.entries(attributes).forEach(([key,value]) => el.setAttribute(key,value));
      el.addEventListener('load', () => {
        if (!alive) return;
        window.clearTimeout(timer);
        if (turn.current) {
          turn.current.frame();
          turn.current.aim(0,true);
        } else pointAt(el,item.views[0],true);
        setState('ready');
      });
      el.addEventListener('error', failed);
      const button = document.createElement('button');
      button.type = 'button';
      button.slot = 'ar-button';
      button.className = 'gallery-ar';
      const icon = document.createElement('span');
      icon.className = 'gallery-ar-icon';
      icon.setAttribute('aria-hidden', 'true');
      button.append(icon, item.file === 'sisyphus' || item.file === 'berkeleysTree' ? 'View in AR' : 'View in your space');
      el.appendChild(button);
      mount.replaceChildren(el);
      pointAt(el,item.views[0]);
      el.setAttribute('src',assetURL(item, 'glb'));
    }).catch(failed);
    return () => {
      alive = false;
      window.clearTimeout(timer);
      turn.current?.dispose();
      turn.current = undefined;
      model.current = undefined;
      mount.replaceChildren();
    };
  },[item,attempt,isTurn]);

  useEffect(() => {
    if (!expanded) return;
    const root = stage.current?.closest('.gallery-frame');
    const siblings = Array.from(document.querySelectorAll<HTMLElement>('nav, .gallery > :not(.gallery-frame), .gallery-article > :not(.gallery-frame)'))
      .filter(el => !el.contains(root || null) && !el.hasAttribute('inert'));
    siblings.forEach(el => el.setAttribute('inert',''));
    const listener = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setExpanded(false); expand.current?.focus(); }
    };
    document.addEventListener('keydown',listener);
    return () => {
      siblings.forEach(el => el.removeAttribute('inert'));
      document.removeEventListener('keydown',listener);
    };
  },[expanded]);

  const select = (i: number) => {
    if (turn.current) return turn.current.aim(i*180);
    setActive(i);
    // Cut across prison walls. Keep the parallax visible between the tree's views.
    const next: Shot = item.views[i];
    const acrossWall = item.file === 'panOpticon' &&
      (current.distanceCm !== undefined || next.distanceCm !== undefined);
    if (model.current) pointAt(model.current, next, acrossWall);
  };
  const ready = state === 'ready';
  return (
    <div className={'gallery-frame' + (expanded ? ' is-wide' : '')}
      role={expanded ? 'dialog' : 'group'} aria-modal={expanded || undefined} aria-label={item.title}>
      <div className="gallery-stage" data-piece={item.file}>
        <div className="gallery-mount" ref={stage} />
        {!ready && <img className="gallery-poster" src={poster(item)} alt={item.alt ?? item.title} />}
        {state === 'loading' && <span className="gallery-status" role="status">Loading 3D…</span>}
        {state === 'error' && <div className="gallery-status" role="alert">3D view unavailable.{' '}
          <button onClick={() => {setState('loading'); setActive(0); setAttempt(n => n+1);}}>Try again</button>
        </div>}
        {state === 'unsupported' && <div className="gallery-status" role="alert">
          3D rendering is unavailable. Reload this page or try a browser with WebGL enabled.
        </div>}
        <div className="gallery-tools">
          {ready && model.current && model.current.availableAnimations.length > 0 && <Playback model={model.current} />}
          {ready && <button type="button" onClick={() => select(0)} aria-label="Reset view" title="Reset view">
            <FontAwesomeIcon icon={faRotateLeft} />
          </button>}
          <button type="button" ref={expand} onClick={() => setExpanded(v => !v)}
            aria-label={expanded ? 'Close large view' : 'Enlarge model'} title={expanded ? 'Close' : 'Enlarge'}>
            <FontAwesomeIcon icon={expanded ? faCompress : faExpand} />
          </button>
        </div>
      </div>
      {item.views.length > 1 && <div className="gallery-views" role="group" aria-label="Camera views">
        {item.views.map((view,i) => <React.Fragment key={view.label}>
          {isTurn && i === 1 && <input className="gallery-turn" type="range" min="0" max="180"
            aria-label="Turn from duck to rabbit" disabled={!ready} value={angle}
            aria-valuetext={angle === 0 ? 'Duck' : angle === 180 ? 'Rabbit' : angle + ' degrees'}
            onChange={event => turn.current?.aim(Number(event.target.value),true)} />}
          <button type="button" disabled={!ready} onClick={() => select(i)}
            aria-pressed={isTurn ? angle === i*180 : active===i}>{view.label}</button>
        </React.Fragment>)}
      </div>}
    </div>
  );
}
