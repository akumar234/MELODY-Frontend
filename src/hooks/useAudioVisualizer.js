const audioGraphMap = new WeakMap();

export const NUM_COLS = 22;
export const NUM_SEGS = 15;

export function ensureAudioGraph(audioEl) {
  if (!audioEl) return null;

  let graph = audioGraphMap.get(audioEl);
  if (!graph) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const source = ctx.createMediaElementSource(audioEl);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.68;
    analyser.minDecibels = -86;
    analyser.maxDecibels = -12;

    source.connect(analyser);
    analyser.connect(ctx.destination);

    graph = {
      ctx,
      source,
      analyser,
      freqData: new Uint8Array(analyser.frequencyBinCount),
      timeData: new Uint8Array(analyser.fftSize),
    };
    audioGraphMap.set(audioEl, graph);
  }

  if (graph.ctx.state === 'suspended') {
    graph.ctx.resume().catch(() => {});
  }

  return graph;
}

export function buildLogBandRanges(sampleRate, fftSize, numCols = NUM_COLS) {
  const nyquist = sampleRate / 2;
  const binCount = fftSize / 2;
  const minFreq = 38;
  const maxFreq = Math.min(15500, nyquist * 0.92);
  const ranges = [];

  for (let i = 0; i < numCols; i++) {
    const fLow = minFreq * Math.pow(maxFreq / minFreq, i / numCols);
    const fHigh = minFreq * Math.pow(maxFreq / minFreq, (i + 1) / numCols);
    const startBin = Math.max(1, Math.floor((fLow / nyquist) * binCount));
    const endBin = Math.max(startBin, Math.min(binCount - 1, Math.ceil((fHigh / nyquist) * binCount)));
    ranges.push([startBin, endBin]);
  }
  return ranges;
}
