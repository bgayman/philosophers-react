import {
  CanvasTexture, Color, Group, LinearFilter, Mesh, MeshBasicMaterial, PerspectiveCamera,
  PlaneGeometry, Scene, SRGBColorSpace, WebGLRenderer,
} from 'three';

// At zoom 1 the view is one unit tall at a distance of one. A zoom of .9
// matches the 32.4 mm Blender camera on its 36 mm gate in portrait.
export function createBackdrop(set: Group, plate: HTMLCanvasElement) {
  const scene = new Scene();
  // Taller sets include extra sky and foreground for a portrait camera.
  const minZoom: number = set.userData.minZoom ?? .9;
  const previewSpan: number = set.userData.previewSpan ?? .67;
  scene.background = new Color(0x28334c);
  const camera = new PerspectiveCamera(2 * Math.atan(.5) * 180 / Math.PI, 1, .1, 100);
  const image = new CanvasTexture(plate);
  image.colorSpace = SRGBColorSpace;
  image.generateMipmaps = false;
  image.minFilter = LinearFilter;
  const person = new Mesh(new PlaneGeometry(), new MeshBasicMaterial({
    map: image, transparent: true, depthTest: false, depthWrite: false,
  }));
  person.position.z = -1;
  camera.add(person);
  scene.add(set, camera);
  const move = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  person.visible = false;
  let width = 0, height = 0;

  function frame(renderer: WebGLRenderer) {
    const { width, height } = renderer.domElement;
    camera.aspect = width / height;
    // Reveal extra scenery in landscape, up to the sets' modeled width.
    // Beyond that, crop vertically so parallax never exposes a room edge.
    camera.zoom = Math.max(minZoom, Math.min(1.35, camera.aspect), camera.aspect / 1.25);
    camera.updateProjectionMatrix();
    person.scale.set(camera.aspect / camera.zoom, 1 / camera.zoom, 1);
  }

  return {
    set, previewSpan,
    position(live: boolean, x: number, y: number) {
      // The live viewfinder and saved photo mirror the camera and mask.
      // Reverse the set once here so the room keeps its preview orientation.
      set.scale.x = live ? -1 : 1;
      if (move) {
        const ease = live && person.visible ? .2 : 1;
        camera.position.x += (x - camera.position.x) * ease;
        camera.position.y += (y - camera.position.y) * ease;
      }
      // The camera crop changes when the device rotates. WebGL textures
      // must be allocated again when their dimensions change.
      if (person.visible && (!live || width !== plate.width || height !== plate.height)) image.dispose();
      person.visible = live;
      if (live) {
        width = plate.width;
        height = plate.height;
        image.needsUpdate = true;
      }
    },
    draw(renderer: WebGLRenderer) {
      frame(renderer);
      renderer.render(scene, camera);
    },
    // The camera look grades the set but not the person, so it draws them
    // one at a time. The person goes over whatever is on the canvas.
    drawSet(renderer: WebGLRenderer) {
      frame(renderer);
      const live = person.visible;
      person.visible = false;
      renderer.render(scene, camera);
      person.visible = live;
    },
    drawPerson(renderer: WebGLRenderer) {
      if (!person.visible) return;
      frame(renderer);
      const fill = scene.background;
      scene.background = null;
      set.visible = false;
      renderer.render(scene, camera);
      set.visible = true;
      scene.background = fill;
    },
    dispose() {
      person.material.dispose();
      person.geometry.dispose();
      image.dispose();
    },
  };
}
