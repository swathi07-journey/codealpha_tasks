/**
 * stepEngine.ts
 * Full signal-processing based step counting engine.
 * Implements Stages 1-5 from the sports-science algorithm.
 */

// ─────────────────────────────────────────────
// Stage 1 — Preprocessing
// ─────────────────────────────────────────────

/**
 * Simple moving average filter.
 * For 100Hz sampling, window_size ~10-20 samples = 100-200ms smoothing.
 */
export function movingAverageFilter(signal: number[], windowSize: number): number[] {
  const half = Math.floor(windowSize / 2);
  return signal.map((_, i) => {
    const start = Math.max(0, i - half);
    const end = Math.min(signal.length - 1, i + half);
    let sum = 0;
    for (let j = start; j <= end; j++) sum += signal[j];
    return sum / (end - start + 1);
  });
}

/**
 * Simple one-pole high-pass filter (IIR) to remove gravity component (~0.7 Hz cutoff).
 * alpha ≈ RC / (RC + dt), where RC = 1/(2π*cutoff_freq)
 */
export function highPassFilter(signal: number[], alpha: number = 0.9): number[] {
  if (signal.length === 0) return [];
  const output: number[] = new Array(signal.length);
  output[0] = signal[0];
  for (let i = 1; i < signal.length; i++) {
    output[i] = alpha * (output[i - 1] + signal[i] - signal[i - 1]);
  }
  return output;
}

/**
 * Stage 1: Preprocess raw accelerometer samples into a smoothed magnitude envelope.
 * @param samples Array of {x, y, z} accelerometer readings
 * @param samplingRate Hz
 */
export function preprocessAccelerometerData(
  samples: { x: number; y: number; z: number }[],
  samplingRate: number = 100
): number[] {
  if (samples.length < 3) return [];

  // Step 1.1: Compute raw magnitude
  const magnitude = samples.map(s => Math.sqrt(s.x ** 2 + s.y ** 2 + s.z ** 2));

  // Step 1.2: High-pass filter to remove gravity (alpha tuned for ~0.7 Hz at 100 Hz)
  const alpha = 0.85;
  const filtered = highPassFilter(magnitude, alpha);

  // Step 1.3: Low-pass smooth with moving average (~200ms window at 100Hz = 20 samples)
  const windowSamples = Math.max(4, Math.round(samplingRate * 0.15));
  const smoothed = movingAverageFilter(filtered, windowSamples);

  return smoothed;
}

// ─────────────────────────────────────────────
// Stage 2 — Step Detection
// ─────────────────────────────────────────────

function mean(arr: number[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

function stdDev(arr: number[]): number {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  const variance = arr.reduce((s, v) => s + (v - m) ** 2, 0) / arr.length;
  return Math.sqrt(variance);
}

/**
 * Stage 2: Detect step peaks from smoothed acceleration magnitude.
 * Returns array of sample indices where steps occurred.
 */
export function detectSteps(
  smoothed: number[],
  samplingRate: number = 100
): number[] {
  if (smoothed.length < 5) return [];

  // 300ms minimum between steps — biomechanical limit (~4.8 steps/sec max)
  const minGapSamples = Math.round((300 / 1000) * samplingRate);

  // Adaptive threshold: mean + 0.5 * std over a 1-second window
  const windowSize = samplingRate;
  const steps: number[] = [];

  for (let i = 1; i < smoothed.length - 1; i++) {
    const wStart = Math.max(0, i - Math.floor(windowSize / 2));
    const wEnd = Math.min(smoothed.length - 1, i + Math.floor(windowSize / 2));
    const window = smoothed.slice(wStart, wEnd + 1);
    const threshold = mean(window) + 0.5 * stdDev(window);

    const isPeak =
      smoothed[i] > threshold &&
      smoothed[i] > smoothed[i - 1] &&
      smoothed[i] > smoothed[i + 1];

    if (isPeak) {
      const lastStep = steps.length > 0 ? steps[steps.length - 1] : -Infinity;
      if (i - lastStep >= minGapSamples) {
        steps.push(i);
      }
    }
  }

  return steps;
}

// ─────────────────────────────────────────────
// Stage 3 — Activity Classification
// ─────────────────────────────────────────────

export type ActivityType =
  | 'stationary'
  | 'walking_slow'
  | 'walking_normal'
  | 'jogging'
  | 'running';

export interface ActivityClassification {
  activityType: ActivityType;
  cadenceSpm: number;
  label: string;
  emoji: string;
}

const ACTIVITY_META: Record<ActivityType, { label: string; emoji: string }> = {
  stationary: { label: 'Standing', emoji: '🧍' },
  walking_slow: { label: 'Slow Walk', emoji: '🚶' },
  walking_normal: { label: 'Walking', emoji: '🚶‍♂️' },
  jogging: { label: 'Jogging', emoji: '🏃' },
  running: { label: 'Running', emoji: '🏃‍♂️' },
};

export function classifyActivity(
  stepIndices: number[],
  samplingRate: number = 100
): ActivityClassification {
  if (stepIndices.length < 3) {
    return { activityType: 'stationary', cadenceSpm: 0, ...ACTIVITY_META.stationary };
  }

  const timeSpanS = (stepIndices[stepIndices.length - 1] - stepIndices[0]) / samplingRate;
  if (timeSpanS <= 0) {
    return { activityType: 'stationary', cadenceSpm: 0, ...ACTIVITY_META.stationary };
  }

  const cadenceSpm = (stepIndices.length / timeSpanS) * 60;

  let activityType: ActivityType;
  if (cadenceSpm < 70)       activityType = 'stationary';
  else if (cadenceSpm < 90)  activityType = 'walking_slow';
  else if (cadenceSpm < 120) activityType = 'walking_normal';
  else if (cadenceSpm < 160) activityType = 'jogging';
  else                       activityType = 'running';

  return {
    activityType,
    cadenceSpm: Math.round(cadenceSpm),
    ...ACTIVITY_META[activityType],
  };
}

// ─────────────────────────────────────────────
// Stage 4 — Stride Length & Distance
// ─────────────────────────────────────────────

const STRIDE_ADJUSTMENTS: Record<ActivityType, number> = {
  stationary: 0,
  walking_slow: 0.90,
  walking_normal: 1.0,
  jogging: 1.15,
  running: 1.30,
};

/**
 * Stage 4: Estimate stride length in meters using anthropometric model.
 * Error ~5-15% without calibration.
 */
export function estimateStrideLength(
  heightCm: number,
  activityType: ActivityType
): number {
  if (activityType === 'stationary') return 0;
  const baseStride = heightCm * 0.0043; // ~0.43 × height in meters
  const adjusted = baseStride * (STRIDE_ADJUSTMENTS[activityType] ?? 1.0);
  return Math.min(Math.max(adjusted, 0.4), 2.2); // clamp to realistic range
}

export function calculateDistance(stepCount: number, strideLengthM: number): number {
  return stepCount * strideLengthM; // returns meters
}

// ─────────────────────────────────────────────
// Stage 5 — Calorie Expenditure (MET-based)
// ─────────────────────────────────────────────

const MET_VALUES: Record<ActivityType, number> = {
  stationary: 1.0,
  walking_slow: 2.4,
  walking_normal: 3.5,
  jogging: 7.0,
  running: 10.0,
};

/**
 * Stage 5: Calculate calories burned using MET × body weight × time.
 */
export function calculateCalories(
  weightKg: number,
  activityType: ActivityType,
  durationMin: number
): number {
  const met = MET_VALUES[activityType] ?? 3.5;
  const durationHours = durationMin / 60;
  return Math.round(met * weightKg * durationHours);
}

// ─────────────────────────────────────────────
// Stage 7 — Sanity Check / Validation
// ─────────────────────────────────────────────

/**
 * Validate step count against elapsed time.
 * Caps if suspiciously high (vibration false positives).
 */
export function validateStepCount(stepCount: number, durationSeconds: number): number {
  if (durationSeconds <= 0) return stepCount;
  const maxRealistic = (durationSeconds / 60) * 200; // 200 spm absolute max
  return Math.min(stepCount, Math.round(maxRealistic));
}

// ─────────────────────────────────────────────
// Top-Level Session State
// ─────────────────────────────────────────────

export interface StepSessionState {
  steps: number;
  distanceM: number;
  distanceKm: number;
  calories: number;
  cadenceSpm: number;
  activityType: ActivityType;
  activityLabel: string;
  activityEmoji: string;
  elapsedSeconds: number;
}

export function createInitialSessionState(): StepSessionState {
  return {
    steps: 0,
    distanceM: 0,
    distanceKm: 0,
    calories: 0,
    cadenceSpm: 0,
    activityType: 'stationary',
    activityLabel: 'Standing',
    activityEmoji: '🧍',
    elapsedSeconds: 0,
  };
}

/**
 * Process a buffer of accelerometer samples and return updated session state.
 * Called every ~2 seconds in the sensor loop.
 */
export function processAccelBuffer(
  buffer: { x: number; y: number; z: number }[],
  cumulativeSteps: number,
  elapsedSeconds: number,
  weightKg: number,
  heightCm: number,
  samplingRate: number = 50
): { newStepsInWindow: number; state: StepSessionState } {
  const smoothed = preprocessAccelerometerData(buffer, samplingRate);
  const stepIndices = detectSteps(smoothed, samplingRate);
  const activity = classifyActivity(stepIndices, samplingRate);

  const newStepsInWindow = stepIndices.length;
  const totalSteps = validateStepCount(cumulativeSteps + newStepsInWindow, elapsedSeconds);

  const strideM = estimateStrideLength(heightCm, activity.activityType);
  const distanceM = calculateDistance(totalSteps, strideM);
  const durationMin = elapsedSeconds / 60;
  const calories = calculateCalories(weightKg, activity.activityType, durationMin);

  return {
    newStepsInWindow,
    state: {
      steps: totalSteps,
      distanceM,
      distanceKm: distanceM / 1000,
      calories,
      cadenceSpm: activity.cadenceSpm,
      activityType: activity.activityType,
      activityLabel: activity.label,
      activityEmoji: activity.emoji,
      elapsedSeconds,
    },
  };
}
