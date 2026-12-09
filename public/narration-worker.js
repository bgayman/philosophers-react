/* eslint-disable no-restricted-globals */
/**
 * ES Module Web Worker running Transformers.js v3 Whisper on-device in the browser
 * for word-level audiobook narration alignment.
 */
import {
  pipeline,
  env,
} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1/dist/transformers.min.js';

env.allowLocalModels = false;
env.useBrowserCache = true;

const pipelines = new Map();
let activeJobId = null;

function resolveModelId(language) {
  const norm = (language || '').trim().toLowerCase();
  if (!norm || norm === 'english' || norm === 'en' || norm.startsWith('en-')) {
    return { modelId: 'onnx-community/whisper-tiny.en_timestamped', whisperLanguage: null };
  }
  const map = {
    german: 'german',
    de: 'german',
    french: 'french',
    fr: 'french',
    spanish: 'spanish',
    es: 'spanish',
    italian: 'italian',
    it: 'italian',
    latin: 'latin',
    la: 'latin',
    greek: 'greek',
    el: 'greek',
    dutch: 'dutch',
    nl: 'dutch',
    portuguese: 'portuguese',
    pt: 'portuguese',
    russian: 'russian',
    ru: 'russian',
  };
  return {
    modelId: 'onnx-community/whisper-tiny_timestamped',
    whisperLanguage: map[norm] || null,
  };
}

async function getTranscriber(modelId, jobId) {
  if (pipelines.has(modelId)) {
    return pipelines.get(modelId);
  }

  const progress_callback = (info) => {
    if (!info) return;
    if (info.status === 'progress' && typeof info.progress === 'number') {
      self.postMessage({
        type: 'model-progress',
        jobId,
        progress: Math.round(info.progress),
        file: info.file || '',
      });
    } else if (info.status === 'initiate') {
      self.postMessage({
        type: 'model-progress',
        jobId,
        progress: 0,
        file: info.file || '',
      });
    }
  };

  // Prefer quantized WASM for predictable cross-browser speed & memory on Safari/Firefox/Chrome;
  // WebGPU is used when available and falls back cleanly.
  const hasWebGPU = typeof navigator !== 'undefined' && Boolean(navigator.gpu);
  let transcriber = null;
  if (hasWebGPU) {
    try {
      transcriber = await pipeline('automatic-speech-recognition', modelId, {
        device: 'webgpu',
        dtype: {
          encoder_model: 'fp32',
          decoder_model_merged: 'q4',
        },
        progress_callback,
      });
    } catch (_err) {
      transcriber = null;
    }
  }
  if (!transcriber) {
    transcriber = await pipeline('automatic-speech-recognition', modelId, {
      device: 'wasm',
      dtype: 'q8',
      progress_callback,
    });
  }

  pipelines.set(modelId, transcriber);
  self.postMessage({ type: 'model-ready', jobId });
  return transcriber;
}

self.onmessage = async (event) => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === 'cancel') {
    if (activeJobId === msg.jobId) {
      activeJobId = null;
    }
    return;
  }

  if (msg.type === 'transcribe-slice') {
    const { jobId, sliceId, pcm, offsetSeconds, language } = msg;
    activeJobId = jobId;
    try {
      const { modelId, whisperLanguage } = resolveModelId(language);
      const transcriber = await getTranscriber(modelId, jobId);
      if (activeJobId !== jobId) return;

      const options = {
        return_timestamps: 'word',
        chunk_length_s: 30,
        stride_length_s: 5,
      };
      if (whisperLanguage) {
        options.language = whisperLanguage;
        options.task = 'transcribe';
      }

      const output = await transcriber(pcm, options);
      if (activeJobId !== jobId) return;

      const words = [];
      const chunks = Array.isArray(output?.chunks) ? output.chunks : [];
      for (const chunk of chunks) {
        const text = typeof chunk?.text === 'string' ? chunk.text.trim() : '';
        if (!text) continue;
        const ts = Array.isArray(chunk?.timestamp) ? chunk.timestamp : [0, 0];
        const rawStart = typeof ts[0] === 'number' && Number.isFinite(ts[0]) ? ts[0] : 0;
        const rawEnd = typeof ts[1] === 'number' && Number.isFinite(ts[1]) ? ts[1] : rawStart + 0.3;
        words.push({
          text,
          start: offsetSeconds + rawStart,
          end: offsetSeconds + Math.max(rawEnd, rawStart),
        });
      }

      self.postMessage({ type: 'slice-complete', jobId, sliceId, words });
    } catch (err) {
      self.postMessage({
        type: 'slice-error',
        jobId,
        sliceId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
};
