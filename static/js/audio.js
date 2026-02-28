/**
 * Audio engine for Pathfinding Visualizer.
 *
 * Uses a small pool of reusable oscillators + gain envelopes, round-robin
 * style, with throttling to avoid audio-thread overload.
 *
 * Public API
 * ──────────
 *  ensureAudioCtx()          – lazily create the AudioContext (call on first user gesture)
 *  playExploreTone(normDist) – short sine blip; frequency varies by heuristic distance
 *  playPathSweep()           – rising sweep played when the final path is drawn
 *  setVolume(0–100)          – adjust gain
 *  toggleMute()              – toggle mute; returns new mute state
 */

// ── Internal state ──
let audioCtx  = null;
let masterGain = null;
let isMuted   = false;
let volume    = 0.4;           // 0.0–1.0

// Oscillator pool (round-robin)
const POOL_SIZE = 6;
let oscPool = [];
let oscIdx  = 0;

// Throttle: max ~25 tones/sec
let lastToneTs = 0;
const MIN_GAP  = 1000 / 25;   // 40 ms

/* ═══════════ Public API ═══════════ */

/** Create AudioContext lazily (browsers require a user gesture). */
export function ensureAudioCtx() {
    if (!audioCtx) {
        audioCtx   = new (window.AudioContext || window.webkitAudioContext)();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = volume;
        masterGain.connect(audioCtx.destination);
        _initPool();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
}

/**
 * Play a short tone whose frequency reflects the node's normalised
 * heuristic distance to the goal.
 *
 * @param {number} normDist – 0 (at goal) → 1 (furthest), used to modulate frequency
 */
export function playExploreTone(normDist) {
    if (isMuted || !audioCtx || oscPool.length === 0) return;
    const now = performance.now();
    if (now - lastToneTs < MIN_GAP) return;
    lastToneTs = now;

    // Map distance: close = high pitch, far = low pitch
    const freq = 300 + (1 - normDist) * 900;       // 300 Hz – 1200 Hz
    _poolTone(freq, 0.06);
}

/**
 * Play a smooth rising sweep to mark the final path.
 * Creates a one-shot oscillator (not pooled) with a frequency ramp.
 */
export function playPathSweep() {
    if (isMuted || !audioCtx) return;
    const t   = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const env = audioCtx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, t);
    osc.frequency.linearRampToValueAtTime(1400, t + 0.6);

    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(volume * 0.5, t + 0.05);
    env.gain.linearRampToValueAtTime(0, t + 0.7);

    osc.connect(env).connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.75);
}

/**
 * Play a short click/blip during maze generation.
 * @param {number} norm – 0–1, used to modulate pitch
 */
export function playMazeTone(norm) {
    if (isMuted || !audioCtx || oscPool.length === 0) return;
    const now = performance.now();
    if (now - lastToneTs < MIN_GAP) return;
    lastToneTs = now;
    const freq = 200 + norm * 600;      // 200 Hz – 800 Hz, lower range
    _poolTone(freq, 0.03);
}

/** @param {number} v – 0–100 */
export function setVolume(v) {
    volume = v / 100;
    if (masterGain) masterGain.gain.setValueAtTime(volume, audioCtx.currentTime);
}

/** Toggle mute. @returns {boolean} new isMuted state */
export function toggleMute() {
    isMuted = !isMuted;
    return isMuted;
}

/* ═══════════ Internal helpers ═══════════ */

function _initPool() {
    oscPool = [];
    for (let i = 0; i < POOL_SIZE; i++) {
        const osc = audioCtx.createOscillator();
        const env = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 440;
        env.gain.value = 0;
        osc.connect(env).connect(masterGain);
        osc.start();
        oscPool.push({ osc, env });
    }
}

function _poolTone(freq, dur = 0.06) {
    const { osc, env } = oscPool[oscIdx];
    oscIdx = (oscIdx + 1) % POOL_SIZE;

    const t = audioCtx.currentTime;
    osc.frequency.setValueAtTime(freq, t);
    env.gain.cancelScheduledValues(t);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(volume * 0.35, t + 0.005);
    env.gain.linearRampToValueAtTime(0, t + dur);
}
