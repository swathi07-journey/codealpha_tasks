/**
 * analyticsEngine.ts
 * 6-Stage Analytics Pipeline: Aggregation → Trends → Correlations → Adherence → Insights → Viz
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export interface DailySummary {
  date: string;
  // Diet
  caloriesConsumed: number;
  caloriesTarget: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  dietAdherence: number;
  // Hydration
  waterMlConsumed: number;
  waterMlTarget: number;
  hydrationAdherence: number;
  // Activity
  steps: number;
  distanceKm: number;
  activeCalories: number;
  workoutMinutes: number;
  // Body
  weightKg: number | null;
  // Derived
  netCalories: number;
  dietScore: number;
  hydrationScore: number;
  activityScore: number;
  compositeScore: number;
}

export interface TrendResult {
  slope: number;
  direction: 'increasing' | 'decreasing' | 'stable';
  weeklyRate: number;
}

export interface CorrelationResult {
  metricA: string;
  metricB: string;
  labelA: string;
  labelB: string;
  correlation: number;
  strength: 'strong' | 'moderate';
}

export interface StreakResult {
  current: number;
  longest: number;
}

export interface InsightItem {
  type: 'warning' | 'suggestion' | 'discovery' | 'observation' | 'celebration';
  text: string;
  emoji: string;
}

export interface GoalProjection {
  status: 'on_track' | 'trending_away' | 'no_data';
  weeksToGoal?: number;
  projectedDate?: string;
}

// ─── Stage 1 — Data Aggregation & Normalization ───────────────────────────────

function clamp(val: number, min: number, max: number) {
  return Math.min(Math.max(val, min), max);
}

export function buildDailySummary(raw: {
  date: string;
  caloriesConsumed?: number;
  caloriesTarget?: number;
  proteinG?: number;
  carbG?: number;
  fatG?: number;
  waterMlConsumed?: number;
  waterMlTarget?: number;
  steps?: number;
  distanceKm?: number;
  activeCalories?: number;
  workoutMinutes?: number;
  weightKg?: number | null;
}): DailySummary {
  const cal = raw.caloriesConsumed ?? 0;
  const calTarget = raw.caloriesTarget ?? 2000;
  const water = raw.waterMlConsumed ?? 0;
  const waterTarget = raw.waterMlTarget ?? 2500;
  const steps = raw.steps ?? 0;
  const stepGoal = 10000;

  const dietAdherence = clamp(cal / calTarget, 0, 1.2);
  const hydrationAdherence = clamp(water / waterTarget, 0, 1.2);
  const activityAdherence = clamp(steps / stepGoal, 0, 1.2);

  const dietScore = Math.min(dietAdherence, 1.0);
  const hydrationScore = Math.min(hydrationAdherence, 1.0);
  const activityScore = Math.min(activityAdherence, 1.0);
  const compositeScore = Math.round((dietScore * 0.4 + hydrationScore * 0.3 + activityScore * 0.3) * 100);

  return {
    date: raw.date,
    caloriesConsumed: cal,
    caloriesTarget: calTarget,
    proteinG: raw.proteinG ?? 0,
    carbG: raw.carbG ?? 0,
    fatG: raw.fatG ?? 0,
    dietAdherence,
    waterMlConsumed: water,
    waterMlTarget: waterTarget,
    hydrationAdherence,
    steps,
    distanceKm: raw.distanceKm ?? 0,
    activeCalories: raw.activeCalories ?? 0,
    workoutMinutes: raw.workoutMinutes ?? 0,
    weightKg: raw.weightKg ?? null,
    netCalories: cal - (raw.activeCalories ?? 0),
    dietScore,
    hydrationScore,
    activityScore,
    compositeScore,
  };
}

// ─── Stage 2 — Trend Computation ─────────────────────────────────────────────

export function computeRollingAverages(
  summaries: DailySummary[],
  windowDays: number = 7
): { date: string; avgCalories: number; avgSteps: number; avgWaterMl: number; avgWeight: number | null }[] {
  const results = [];
  for (let i = windowDays; i <= summaries.length; i++) {
    const window = summaries.slice(i - windowDays, i);
    const weights = window.map(d => d.weightKg).filter((w): w is number => w !== null);
    results.push({
      date: summaries[i - 1].date,
      avgCalories: mean(window.map(d => d.caloriesConsumed)),
      avgSteps: mean(window.map(d => d.steps)),
      avgWaterMl: mean(window.map(d => d.waterMlConsumed)),
      avgWeight: weights.length > 0 ? mean(weights) : null,
    });
  }
  return results;
}

export function computeTrendSlope(values: number[]): TrendResult {
  const n = values.length;
  if (n < 2) return { slope: 0, direction: 'stable', weeklyRate: 0 };

  const xs = values.map((_, i) => i);
  const xMean = mean(xs);
  const yMean = mean(values);

  let numerator = 0;
  let denominator = 0;
  for (let i = 0; i < n; i++) {
    numerator += (xs[i] - xMean) * (values[i] - yMean);
    denominator += (xs[i] - xMean) ** 2;
  }

  const slope = denominator === 0 ? 0 : numerator / denominator;
  return {
    slope,
    direction: slope > 0.01 ? 'increasing' : slope < -0.01 ? 'decreasing' : 'stable',
    weeklyRate: slope * 7,
  };
}

export function computeEMA(values: number[], alpha: number = 0.15): number[] {
  if (values.length === 0) return [];
  const emas: number[] = [values[0]];
  for (let i = 1; i < values.length; i++) {
    emas.push(alpha * values[i] + (1 - alpha) * emas[i - 1]);
  }
  return emas;
}

// ─── Stage 3 — Correlation Engine ─────────────────────────────────────────────

function mean(arr: number[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

function pearson(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  if (n < 2) return 0;
  const mA = mean(a.slice(0, n));
  const mB = mean(b.slice(0, n));
  let num = 0, dA = 0, dB = 0;
  for (let i = 0; i < n; i++) {
    num += (a[i] - mA) * (b[i] - mB);
    dA += (a[i] - mA) ** 2;
    dB += (b[i] - mB) ** 2;
  }
  const denom = Math.sqrt(dA) * Math.sqrt(dB);
  return denom === 0 ? 0 : num / denom;
}

export function runCorrelationAnalysis(summaries: DailySummary[]): CorrelationResult[] {
  if (summaries.length < 7) return [];

  const pairs: [keyof DailySummary, keyof DailySummary, string, string][] = [
    ['hydrationAdherence', 'steps', 'Hydration', 'Steps'],
    ['waterMlConsumed', 'activeCalories', 'Water', 'Active Kcal'],
    ['workoutMinutes', 'caloriesConsumed', 'Workout', 'Calories Eaten'],
    ['activityScore', 'compositeScore', 'Activity', 'Overall Score'],
    ['dietAdherence', 'compositeScore', 'Diet', 'Overall Score'],
  ];

  const results: CorrelationResult[] = [];
  for (const [kA, kB, lA, lB] of pairs) {
    const a = summaries.map(d => (d[kA] as number) ?? 0);
    const b = summaries.map(d => (d[kB] as number) ?? 0);
    const corr = pearson(a, b);
    if (Math.abs(corr) >= 0.35) {
      results.push({
        metricA: kA,
        metricB: kB,
        labelA: lA,
        labelB: lB,
        correlation: parseFloat(corr.toFixed(2)),
        strength: Math.abs(corr) >= 0.65 ? 'strong' : 'moderate',
      });
    }
  }
  return results.sort((a, b) => Math.abs(b.correlation) - Math.abs(a.correlation));
}

// ─── Stage 4 — Streaks & Goal Projection ──────────────────────────────────────

export function computeStreak(summaries: DailySummary[], field: keyof DailySummary, threshold = 0.85): StreakResult {
  let current = 0, longest = 0;
  const sorted = [...summaries].sort((a, b) => b.date.localeCompare(a.date));
  for (const day of sorted) {
    const val = day[field] as number;
    if (val >= threshold) {
      current++;
      longest = Math.max(longest, current);
    } else break;
  }
  return { current, longest };
}

export function computeGoalProjection(
  currentWeight: number,
  targetWeight: number,
  trendKgPerWeek: number
): GoalProjection {
  if (Math.abs(trendKgPerWeek) < 0.01) return { status: 'no_data' };
  const weightRemaining = targetWeight - currentWeight;
  const weeks = weightRemaining / trendKgPerWeek;
  if (weeks < 0) return { status: 'trending_away' };
  const date = new Date();
  date.setDate(date.getDate() + Math.round(weeks * 7));
  return {
    status: 'on_track',
    weeksToGoal: parseFloat(weeks.toFixed(1)),
    projectedDate: date.toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' }),
  };
}

// ─── Stage 5 — Insight Generation ─────────────────────────────────────────────

const PRIORITY: Record<InsightItem['type'], number> = {
  warning: 0, suggestion: 1, discovery: 2, observation: 3, celebration: 4,
};

export function generateInsights(
  summaries: DailySummary[],
  correlations: CorrelationResult[],
  streaks: { hydration: StreakResult; diet: StreakResult; activity: StreakResult }
): InsightItem[] {
  const insights: InsightItem[] = [];
  const n = summaries.length;
  if (n < 2) return insights;

  // Rule 1: Recent diet adherence drop
  if (n >= 14) {
    const recent7 = mean(summaries.slice(-7).map(d => d.dietAdherence));
    const prev7 = mean(summaries.slice(-14, -7).map(d => d.dietAdherence));
    if (recent7 < prev7 - 0.1) {
      insights.push({ type: 'warning', emoji: '⚠️', text: 'Your diet adherence dropped this week vs last week. Check your meal logs.' });
    }
  }

  // Rule 2: Hydration trending down
  if (n >= 7) {
    const wTrend = computeTrendSlope(summaries.slice(-7).map(d => d.waterMlConsumed));
    if (wTrend.direction === 'decreasing') {
      insights.push({ type: 'warning', emoji: '💧', text: `Your hydration has been trending down over the past week. You may be dehydrated.` });
    }
  }

  // Rule 3: Correlation discoveries
  for (const corr of correlations.slice(0, 2)) {
    if (corr.correlation > 0.45) {
      insights.push({
        type: 'discovery',
        emoji: '🔗',
        text: `On days you hit your ${corr.labelA} goal, your ${corr.labelB} tends to be higher (r=${corr.correlation}).`,
      });
    }
  }

  // Rule 4: Streak milestones
  const milestones = [3, 7, 14, 21, 30];
  if (milestones.includes(streaks.hydration.current)) {
    insights.push({ type: 'celebration', emoji: '🏆', text: `${streaks.hydration.current}-day hydration streak! Keep it up.` });
  }
  if (milestones.includes(streaks.diet.current)) {
    insights.push({ type: 'celebration', emoji: '🎯', text: `${streaks.diet.current}-day diet goal streak!` });
  }

  // Rule 5: Activity plateau (good adherence but steps flat)
  if (n >= 14) {
    const stepTrend = computeTrendSlope(summaries.slice(-14).map(d => d.steps));
    const avgAdherence = mean(summaries.slice(-14).map(d => d.dietAdherence));
    if (Math.abs(stepTrend.slope) < 20 && avgAdherence > 0.85) {
      insights.push({ type: 'suggestion', emoji: '🚶', text: 'Your nutrition is consistent but steps are flat — try a daily walk goal to break the plateau.' });
    }
  }

  // Rule 6: Weekend vs weekday activity
  if (n >= 14) {
    const weekdaySteps = mean(summaries.filter(d => {
      const day = new Date(d.date).getDay();
      return day >= 1 && day <= 5;
    }).map(d => d.steps));
    const weekendSteps = mean(summaries.filter(d => {
      const day = new Date(d.date).getDay();
      return day === 0 || day === 6;
    }).map(d => d.steps));
    if (weekendSteps < weekdaySteps * 0.6 && weekdaySteps > 0) {
      insights.push({ type: 'observation', emoji: '📅', text: `You're notably less active on weekends (avg ${Math.round(weekendSteps)} steps) vs weekdays (${Math.round(weekdaySteps)}).` });
    }
  }

  return insights.sort((a, b) => PRIORITY[a.type] - PRIORITY[b.type]);
}

// ─── Stage 6 — Visualization Data Prep ────────────────────────────────────────

export interface ChartDataset {
  label: string;
  data: number[];
  color: string;
  isDashed?: boolean;
}

export interface ChartData {
  labels: string[];
  datasets: ChartDataset[];
}

export function prepareChartData(
  summaries: DailySummary[],
  metric: keyof DailySummary,
  label: string,
  color: string,
  targetGetter?: (d: DailySummary) => number
): ChartData {
  const labels = summaries.map(d =>
    new Date(d.date).toLocaleDateString('en', { month: 'short', day: 'numeric' })
  );
  const data = summaries.map(d => (d[metric] as number) ?? 0);

  const datasets: ChartDataset[] = [{ label, data, color }];

  if (targetGetter) {
    datasets.push({
      label: 'Target',
      data: summaries.map(targetGetter),
      color: color + '55',
      isDashed: true,
    });
  }

  return { labels, datasets };
}
