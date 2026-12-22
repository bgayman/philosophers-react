// Keep synchronous inference off the UI thread. Return the same frame for display
// so even on a slow phone the mask and the camera image stay in sync.
const assets = '/gallery/vendor/vision';
importScripts(assets + '/vision_bundle.js');

// Load a second, small model only when the user asks for scenery. Keeping
// both the input and alpha mask at its native resolution avoids copying a
// full camera frame back from the GPU for every video frame.
async function createMatte(files) {
  const segmenter = await Vision.ImageSegmenter.createFromOptions(files, {
    baseOptions: { modelAssetPath: assets + '/selfie_segmenter.tflite' },
    runningMode: 'VIDEO',
    outputConfidenceMasks: true,
    outputCategoryMask: false,
  });
  const size = 256;
  const canvas = new OffscreenCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const mask = ctx.createImageData(size, size);
  return (frame, time) => {
    ctx.drawImage(frame, 0, 0, size, size);
    segmenter.segmentForVideo(canvas, time, result => {
      const person = result.confidenceMasks[0].getAsFloat32Array();
      // Keep the silhouette soft, but clamp low-confidence background pixels
      // and the interior of the subject to fully transparent and opaque.
      for (let i = 0; i < person.length; i++) {
        mask.data[i * 4 + 3] = (person[i] - .35) * 255 / (.75 - .35);
      }
    });
    ctx.putImageData(mask, 0, 0);
    return canvas.transferToImageBitmap();
  };
}

async function start() {
  const files = await Vision.FilesetResolver.forVisionTasks(assets);
  const detector = await Vision.FaceLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: assets + '/face_landmarker.task' },
    runningMode: 'VIDEO',
    numFaces: 1,
    outputFacialTransformationMatrixes: true,
    outputFaceBlendshapes: true,
  });

  function track(frame, time) {
    const result = detector.detectForVideo(frame, time);
    const points = result.faceLandmarks[0];
    const rotation = result.facialTransformationMatrixes[0]?.data;
    const shapes = result.faceBlendshapes[0]?.categories ?? [];
    return points && rotation ? {
      // Eye corners, cheeks and chin, in unmirrored camera coordinates.
      eyes: [points[33], points[133], points[362], points[263]],
      cheeks: [points[234], points[454]],
      chin: points[152],
      rotation,
      weights: Object.fromEntries(shapes.map(({ categoryName, score }) => [categoryName, score])),
    } : null;
  }

  let makeMatte;
  self.onmessage = async ({ data: { frame, time, background } }) => {
    let face;
    try {
      face = track(frame, time);
    } catch {
      frame.close();
      self.postMessage({ error: true });
      return;
    }
    if (!background) {
      self.postMessage({ frame, face }, [frame]);
      return;
    }
    try {
      makeMatte ??= await createMatte(files);
      const matte = makeMatte(frame, time);
      self.postMessage({ frame, face, matte }, [frame, matte]);
    } catch {
      frame.close();
      self.postMessage({ error: 'background' });
    }
  };
  self.postMessage({ ready: true });
}

start().catch(() => self.postMessage({ error: true }));
