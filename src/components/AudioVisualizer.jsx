import React, { useEffect, useRef, useState } from 'react';
import {
  NUM_COLS,
  NUM_SEGS,
  buildLogBandRanges,
  ensureAudioGraph,
} from '../hooks/useAudioVisualizer';

const BAR_COLORS = [
  '#ff00c8', '#ff00c8',
  '#a000ff', '#a000ff',
  '#174cff', '#174cff',
  '#00cfff', '#00cfff',
  '#00fff0', '#00fff0',
  '#00ff85', '#00ff85',
  '#39ff00', '#39ff00',
  '#baff00', '#baff00',
  '#ffe600', '#ffe600',
  '#ff8c00', '#ff8c00',
  '#ff1744', '#ff1744',
];

export default function AudioVisualizer({ audioRef, playing, coverTargetRef }) {
  const [vizMode, setVizMode] = useState('led'); // 'led' | 'wave'
  const [corsNotice, setCorsNotice] = useState(false);

  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const segRefs = useRef(Array.from({ length: NUM_COLS }, () => Array(NUM_SEGS).fill(null)));
  const bassBarRef = useRef(null);
  const midBarRef = useRef(null);
  const trebleBarRef = useRef(null);
  const beatDotRef = useRef(null);
  const bpmRef = useRef(null);

  useEffect(() => {
    const audioEl = audioRef?.current;
    if (!audioEl) return undefined;

    let rafId = 0;
    let cancelled = false;
    let ranges = null;

    const peaks = new Float32Array(NUM_COLS);
    const peakHoldTimers = new Float32Array(NUM_COLS);
    const smoothedBands = new Float32Array(NUM_COLS);

    const energyHistory = [];
    const beatIntervals = [];
    let lastBeatTime = 0;
    let beatPulse = 0;
    let silentFrameCount = 0;
    let lastCorsState = false;

    const resetVisuals = () => {
      for (let c = 0; c < NUM_COLS; c++) {
        peaks[c] = 0;
        smoothedBands[c] = 0;
        for (let s = 0; s < NUM_SEGS; s++) {
          const el = segRefs.current[c]?.[s];
          if (el) {
            el.classList.remove('on', 'peak');
          }
        }
      }
      if (boxRef.current) {
        boxRef.current.style.setProperty('--beat-pulse', '0');
      }
      if (coverTargetRef?.current) {
        coverTargetRef.current.style.setProperty('--beat-scale', '1');
        coverTargetRef.current.style.setProperty('--beat-glow', '0.3');
      }
      if (bassBarRef.current) bassBarRef.current.style.width = '0%';
      if (midBarRef.current) midBarRef.current.style.width = '0%';
      if (trebleBarRef.current) trebleBarRef.current.style.width = '0%';
      if (beatDotRef.current) beatDotRef.current.classList.remove('hit');
    };

    const drawWaveCanvas = (freqData, timeData, beat, bass) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const targetW = Math.floor(rect.width * dpr);
      const targetH = Math.floor(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx2d = canvas.getContext('2d');
      ctx2d.save();
      ctx2d.scale(dpr, dpr);
      const w = rect.width;
      const h = rect.height;
      const midY = h / 2;

      ctx2d.clearRect(0, 0, w, h);

      // Subtle beat background flash
      if (beat > 0.05) {
        const grad = ctx2d.createRadialGradient(w / 2, midY, 10, w / 2, midY, w * 0.55);
        grad.addColorStop(0, `rgba(217, 70, 239, ${0.22 * beat})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx2d.fillStyle = grad;
        ctx2d.fillRect(0, 0, w, h);
      }

      // Mirrored frequency spectrum bars (from smoothedBands)
      const barGap = 4;
      const barW = Math.max(4, (w - barGap * (NUM_COLS + 1)) / NUM_COLS);
      for (let i = 0; i < NUM_COLS; i++) {
        const val = smoothedBands[i];
        const barH = Math.max(4, val * (h * 0.42) * (1 + beat * 0.16));
        const x = barGap + i * (barW + barGap);
        ctx2d.fillStyle = BAR_COLORS[i];
        ctx2d.globalAlpha = 0.35 + val * 0.65;
        ctx2d.beginPath();
        ctx2d.roundRect(x, midY - barH, barW, barH * 2, 3);
        ctx2d.fill();
      }
      ctx2d.globalAlpha = 1;

      // Live time-domain waveform overlay
      ctx2d.beginPath();
      const sliceW = w / timeData.length;
      for (let i = 0; i < timeData.length; i++) {
        const v = (timeData[i] - 128) / 128;
        const y = midY + v * (h * 0.36) * (1 + bass * 0.25);
        const x = i * sliceW;
        if (i === 0) ctx2d.moveTo(x, y);
        else ctx2d.lineTo(x, y);
      }
      ctx2d.strokeStyle = beat > 0.45 ? '#f0abfc' : '#ffffff';
      ctx2d.lineWidth = 2 + beat * 1.4;
      ctx2d.shadowColor = '#ec4899';
      ctx2d.shadowBlur = 10 + beat * 14;
      ctx2d.stroke();
      ctx2d.restore();
    };

    const tick = () => {
      if (cancelled) return;

      const graph = ensureAudioGraph(audioEl);
      if (!graph) return;

      const { ctx, analyser, freqData, timeData } = graph;
      if (!ranges) {
        ranges = buildLogBandRanges(ctx.sampleRate, analyser.fftSize, NUM_COLS);
      }

      analyser.getByteFrequencyData(freqData);
      analyser.getByteTimeDomainData(timeData);

      let maxRaw = 0;
      for (let i = 0; i < NUM_COLS; i++) {
        const [startBin, endBin] = ranges[i];
        let sum = 0;
        let peakBin = 0;
        const count = endBin - startBin + 1;
        for (let b = startBin; b <= endBin; b++) {
          const v = freqData[b];
          if (v > peakBin) peakBin = v;
          if (v > maxRaw) maxRaw = v;
          sum += v;
        }
        const avg = sum / count;
        const blended = (peakBin * 0.6 + avg * 0.4) / 255;
        const presenceBoost = 1 + (i / (NUM_COLS - 1)) * 0.42;
        const target = Math.min(1, Math.pow(blended * presenceBoost, 1.08));

        // Fast attack, smooth release
        smoothedBands[i] =
          target > smoothedBands[i]
            ? smoothedBands[i] * 0.28 + target * 0.72
            : smoothedBands[i] * 0.74 + target * 0.26;
      }

      // Detect CORS-tainted silent stream while audio is actively playing
      if (!audioEl.paused && audioEl.currentTime > 0.25 && audioEl.volume > 0.02 && maxRaw === 0) {
        silentFrameCount += 1;
        if (silentFrameCount > 50 && !lastCorsState) {
          lastCorsState = true;
          setCorsNotice(true);
        }
      } else if (maxRaw > 0) {
        silentFrameCount = 0;
        if (lastCorsState) {
          lastCorsState = false;
          setCorsNotice(false);
        }
      }

      // Compute Bass, Mid, Treble energy (0..1)
      let bass = 0;
      for (let i = 0; i < 5; i++) bass += smoothedBands[i];
      bass /= 5;

      let mid = 0;
      for (let i = 5; i < 14; i++) mid += smoothedBands[i];
      mid /= 9;

      let treble = 0;
      for (let i = 14; i < NUM_COLS; i++) treble += smoothedBands[i];
      treble /= NUM_COLS - 14;

      // Adaptive Beat / Onset Detector on Bass + Punch
      const instantEnergy = bass * 0.82 + mid * 0.18;
      energyHistory.push(instantEnergy);
      if (energyHistory.length > 42) energyHistory.shift();

      let mean = 0;
      for (let i = 0; i < energyHistory.length; i++) mean += energyHistory[i];
      mean /= energyHistory.length;

      let variance = 0;
      for (let i = 0; i < energyHistory.length; i++) {
        const diff = energyHistory[i] - mean;
        variance += diff * diff;
      }
      variance /= energyHistory.length;

      const threshold = Math.max(0.2, mean * 1.26 + Math.sqrt(variance) * 0.6);
      const now = performance.now();

      if (instantEnergy > threshold && now - lastBeatTime > 145) {
        if (lastBeatTime > 0) {
          const interval = now - lastBeatTime;
          if (interval >= 300 && interval <= 1150) {
            beatIntervals.push(interval);
            if (beatIntervals.length > 8) beatIntervals.shift();
          }
        }
        lastBeatTime = now;
        beatPulse = 1;
      } else {
        beatPulse *= 0.85;
        if (beatPulse < 0.01) beatPulse = 0;
      }

      // Update LED Matrix (22 columns x 15 segments)
      if (vizMode === 'led') {
        for (let c = 0; c < NUM_COLS; c++) {
          const boost = c < 6 ? beatPulse * 0.14 : beatPulse * 0.06;
          const level = Math.min(1, smoothedBands[c] + boost);
          const activeCount = Math.round(level * NUM_SEGS);

          if (activeCount >= peaks[c]) {
            peaks[c] = activeCount;
            peakHoldTimers[c] = 8;
          } else if (peakHoldTimers[c] > 0) {
            peakHoldTimers[c] -= 1;
          } else {
            peaks[c] = Math.max(0, peaks[c] - 0.35);
          }

          const peakIndex = Math.min(NUM_SEGS - 1, Math.floor(peaks[c]) - 1);

          for (let s = 0; s < NUM_SEGS; s++) {
            const el = segRefs.current[c]?.[s];
            if (!el) continue;
            const isOn = s < activeCount;
            const isPeak = peaks[c] >= 1 && s === peakIndex;
            el.classList.toggle('on', isOn || isPeak);
            el.classList.toggle('peak', isPeak && !isOn);
          }
        }
      } else {
        drawWaveCanvas(freqData, timeData, beatPulse, bass);
      }

      // Beat-reactive container & album cover pulse
      if (boxRef.current) {
        boxRef.current.style.setProperty('--beat-pulse', beatPulse.toFixed(3));
      }
      if (coverTargetRef?.current) {
        const scale = 1 + beatPulse * 0.055 + bass * 0.025;
        const glow = 0.25 + beatPulse * 0.55 + bass * 0.25;
        coverTargetRef.current.style.setProperty('--beat-scale', scale.toFixed(4));
        coverTargetRef.current.style.setProperty('--beat-glow', Math.min(1, glow).toFixed(3));
      }

      // Live frequency zone meters & BPM readout
      if (bassBarRef.current) bassBarRef.current.style.width = `${Math.round(bass * 100)}%`;
      if (midBarRef.current) midBarRef.current.style.width = `${Math.round(mid * 100)}%`;
      if (trebleBarRef.current) trebleBarRef.current.style.width = `${Math.round(treble * 100)}%`;

      if (beatDotRef.current) {
        beatDotRef.current.classList.toggle('hit', beatPulse > 0.38);
      }

      if (bpmRef.current) {
        if (beatIntervals.length >= 3) {
          const avgMs =
            beatIntervals.reduce((acc, v) => acc + v, 0) / beatIntervals.length;
          const bpm = Math.round(60000 / avgMs);
          bpmRef.current.textContent = `${bpm} BPM`;
        } else {
          bpmRef.current.textContent = playing ? 'ANALYZING' : 'READY';
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    if (playing) {
      ensureAudioGraph(audioEl);
      rafId = requestAnimationFrame(tick);
    } else {
      resetVisuals();
      if (vizMode === 'wave' && canvasRef.current) {
        const ctx2d = canvasRef.current.getContext('2d');
        ctx2d?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
      if (bpmRef.current) bpmRef.current.textContent = 'PAUSED';
    }

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [audioRef, playing, vizMode, coverTargetRef]);

  return (
    <div className="visualizer-wrap">
      <div className="equalizer-box beat-reactive" ref={boxRef}>
        {vizMode === 'led' ? (
          Array.from({ length: NUM_COLS }, (_, colIdx) => (
            <div className="eq-column" key={colIdx}>
              {Array.from({ length: NUM_SEGS }, (_, segIdx) => (
                <div
                  className="eq-segment"
                  key={segIdx}
                  ref={(el) => {
                    segRefs.current[colIdx][segIdx] = el;
                  }}
                />
              ))}
            </div>
          ))
        ) : (
          <canvas ref={canvasRef} className="eq-wave-canvas" />
        )}
      </div>

      <div className="viz-telemetry">
        <div className="viz-meters">
          <div className="viz-meter">
            <span>BASS</span>
            <div className="viz-track">
              <div className="viz-fill bass" ref={bassBarRef} />
            </div>
          </div>
          <div className="viz-meter">
            <span>MID</span>
            <div className="viz-track">
              <div className="viz-fill mid" ref={midBarRef} />
            </div>
          </div>
          <div className="viz-meter">
            <span>HIGH</span>
            <div className="viz-track">
              <div className="viz-fill treble" ref={trebleBarRef} />
            </div>
          </div>
        </div>

        <div className="viz-controls">
          <span className="beat-pill">
            <span className="beat-dot" ref={beatDotRef} />
            BEAT
          </span>
          <span className="bpm-badge" ref={bpmRef}>
            {playing ? 'ANALYZING' : 'READY'}
          </span>
          <div className="viz-mode-switch">
            <button
              type="button"
              className={vizMode === 'led' ? 'active' : ''}
              onClick={() => setVizMode('led')}
            >
              LED
            </button>
            <button
              type="button"
              className={vizMode === 'wave' ? 'active' : ''}
              onClick={() => setVizMode('wave')}
            >
              WAVE
            </button>
          </div>
        </div>
      </div>

      <p className="eq-status" id="eqStatus">
        {corsNotice
          ? '⚠ EXTERNAL AUDIO CORS RESTRICTED — PLAY UPLOADED BACKEND TRACKS FOR LIVE FFT'
          : '♫ LIVE BEAT & FREQUENCY SPECTRUM VISUALIZER ♫'}
      </p>
    </div>
  );
}
