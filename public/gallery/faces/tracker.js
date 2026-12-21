// Keep synchronous inference off the UI thread. Return the same frame for display
// so even on a slow phone the mask and the camera image stay in sync.
const assets = '/gallery/vendor/vision';
importScripts(assets + '/vision_bundle.js');

async function start() {
  const files = await Vision.FilesetResolver.forVisionTasks(assets);
  const detector = await Vision.FaceLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: assets + '/face_landmarker.task' },
    runningMode: 'VIDEO',
    numFaces: 1,
    outputFacialTransformationMatrixes: true,
    outputFaceBlendshapes: true,
  });

  self.onmessage = ({ data: { frame, time } }) => {
    const result = detector.detectForVideo(frame, time);
    const points = result.faceLandmarks[0];
    const rotation = result.facialTransformationMatrixes[0]?.data;
    const shapes = result.faceBlendshapes[0]?.categories ?? [];
    const face = points && rotation ? {
      // Eye corners, cheeks and chin, in unmirrored camera coordinates.
      eyes: [points[33], points[133], points[362], points[263]],
      cheeks: [points[234], points[454]],
      chin: points[152],
      rotation,
      weights: Object.fromEntries(shapes.map(({ categoryName, score }) => [categoryName, score])),
    } : null;
    self.postMessage({ frame, face }, [frame]);
  };
  self.postMessage({ ready: true });
}

start().catch(() => self.postMessage({ error: true }));
