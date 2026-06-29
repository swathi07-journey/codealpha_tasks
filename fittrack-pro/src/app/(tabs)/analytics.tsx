import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, SafeAreaView,
  Dimensions, Animated, TouchableOpacity
} from 'react-native';
import Svg, { Path, Defs, LinearGradient as SvgGradient, Stop, Circle, Line, Text as SvgText } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import { getDB } from '@/database/db';
import {
  buildDailySummary, computeTrendSlope, computeEMA, runCorrelationAnalysis,
  computeStreak, generateInsights, prepareChartData,
  DailySummary, InsightItem, CorrelationResult,
} from '@/utils/analyticsEngine';

const { width } = Dimensions.get('window');
const CHART_W = width - 72; // Card margin (16x2) + padding (20x2)
const CHART_H = 140;
const PAD = { top: 16, bottom: 24, left: 16, right: 16 };

const C = {
  bg: '#111111', card: '#1C1C1E', surface: '#252528',
  primary: '#D4FF00', text: '#FFFFFF', textSec: '#8E8E93', border: '#2C2C2E',
};

// ─── Wave Chart (SVG) ─────────────────────────────────────
interface WaveChartProps {
  data: number[];
  targetData?: number[];
  color: string;
  labels?: string[];
  unit?: string;
  height?: number;
}

const WaveChart: React.FC<WaveChartProps> = ({ data, targetData, color, labels = [], unit = '', height = CHART_H }) => {
  const animProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    animProgress.setValue(0);
    Animated.timing(animProgress, { toValue: 1, duration: 900, useNativeDriver: false }).start();
  }, [data.join(',')]);

  if (!data || data.length < 2) {
    return (
      <View style={{ height, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: C.textSec, fontSize: 12 }}>Not enough data yet</Text>
      </View>
    );
  }

  const allValues = [...data, ...(targetData ?? [])].filter(v => v > 0);
  const maxVal = Math.max(...allValues, 1);
  const minVal = 0;

  const W = CHART_W - PAD.left - PAD.right;
  const H = height - PAD.top - PAD.bottom;

  const toX = (i: number) => PAD.left + (i / (data.length - 1)) * W;
  const toY = (v: number) => PAD.top + H - ((v - minVal) / (maxVal - minVal)) * H;

  // Catmull-Rom spline path (smooth wave)
  function buildSmoothedPath(pts: { x: number; y: number }[]): string {
    if (pts.length < 2) return '';
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i === 0 ? 0 : i - 1];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2 < pts.length ? i + 2 : pts.length - 1];
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
    }
    return d;
  }

  const dataPoints = data.map((v, i) => ({ x: toX(i), y: toY(v) }));
  const linePath = buildSmoothedPath(dataPoints);

  // Filled area: close path to bottom
  const fillPath = linePath + ` L ${toX(data.length - 1)} ${toY(0)} L ${toX(0)} ${toY(0)} Z`;

  const gradId = `grad_${color.replace('#', '')}`;

  // Target dashed path
  let targetPath = '';
  if (targetData && targetData.length >= 2) {
    const tPts = targetData.map((v, i) => ({ x: toX(i), y: toY(v) }));
    targetPath = buildSmoothedPath(tPts);
  }

  // Y-axis gridlines: 3 levels
  const gridLevels = [0.25, 0.5, 0.75, 1.0].map(f => ({
    y: PAD.top + H - f * H,
    label: Math.round(minVal + f * (maxVal - minVal)).toLocaleString(),
  }));

  // Show every N-th label
  const step = Math.max(1, Math.floor(data.length / 5));
  const shownLabels = labels.filter((_, i) => i % step === 0 || i === data.length - 1);
  const shownIndices = data.map((_, i) => i).filter(i => i % step === 0 || i === data.length - 1);

  return (
    <View>
      <Svg width={CHART_W} height={height + PAD.bottom}>
        <Defs>
          <SvgGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={color} stopOpacity="0.4" />
            <Stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </SvgGradient>
        </Defs>

        {/* Grid lines */}
        {gridLevels.map((g, i) => (
          <React.Fragment key={i}>
            <Line x1={PAD.left} y1={g.y} x2={CHART_W - PAD.right} y2={g.y}
              stroke={C.border} strokeWidth="1" strokeDasharray="4,4" />
            <SvgText x={CHART_W - PAD.right + 4} y={g.y + 4}
              fontSize="9" fill={C.textSec} textAnchor="start">{g.label}</SvgText>
          </React.Fragment>
        ))}

        {/* Filled area */}
        <Path d={fillPath} fill={`url(#${gradId})`} />

        {/* Target dashed line */}
        {targetPath !== '' && (
          <Path d={targetPath} stroke={color + '70'} strokeWidth="1.5"
            strokeDasharray="6,4" fill="none" />
        )}

        {/* Main wave line */}
        <Path d={linePath} stroke={color} strokeWidth="2.5" fill="none"
          strokeLinecap="round" strokeLinejoin="round" />

        {/* Data point dots */}
        {dataPoints.map((pt, i) => (
          <Circle key={i} cx={pt.x} cy={pt.y} r={3}
            fill={C.card} stroke={color} strokeWidth="2" />
        ))}

        {/* X-axis labels */}
        {shownIndices.map((i, k) => (
          <SvgText key={k} x={toX(i)} y={height + PAD.bottom - 2}
            fontSize="9" fill={C.textSec} textAnchor="middle">
            {labels[i] ?? ''}
          </SvgText>
        ))}
      </Svg>
    </View>
  );
};

// ─── Insight Card ─────────────────────────────────────────
const insightBg: Record<InsightItem['type'], string> = {
  warning: '#FF6B6B18', suggestion: '#4D96FF18', discovery: '#C084FC18',
  observation: '#FFB34718', celebration: '#D4FF0018',
};
const insightBorder: Record<InsightItem['type'], string> = {
  warning: '#FF6B6B40', suggestion: '#4D96FF40', discovery: '#C084FC40',
  observation: '#FFB34740', celebration: '#D4FF0040',
};

const InsightCard = ({ item, index }: { item: InsightItem; index: number }) => {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: 1, duration: 500, delay: index * 100, useNativeDriver: true }).start();
  }, []);
  return (
    <Animated.View style={[is.card, {
      backgroundColor: insightBg[item.type], borderColor: insightBorder[item.type],
      opacity: anim, transform: [{ translateX: anim.interpolate({ inputRange: [0,1], outputRange: [30,0] }) }]
    }]}>
      <Text style={is.emoji}>{item.emoji}</Text>
      <Text style={is.text}>{item.text}</Text>
    </Animated.View>
  );
};

const is = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderRadius: 16, padding: 14, borderWidth: 1, marginBottom: 8 },
  emoji: { fontSize: 18, lineHeight: 22 },
  text: { flex: 1, color: C.text, fontSize: 13, lineHeight: 19 },
});

// ─── Correlation Bar ──────────────────────────────────────
const CorrelationBar = ({ item }: { item: CorrelationResult }) => {
  const anim = useRef(new Animated.Value(0)).current;
  const pct = Math.abs(item.correlation);
  const isPos = item.correlation >= 0;
  const barColor = isPos ? '#4ECDC4' : '#FF6B6B';

  useEffect(() => {
    Animated.timing(anim, { toValue: pct, duration: 800, useNativeDriver: false }).start();
  }, []);

  return (
    <View style={cs.row}>
      <View style={cs.labels}>
        <Text style={cs.metricA}>{item.labelA}</Text>
        <Text style={cs.arrow}>{isPos ? '↗' : '↘'}</Text>
        <Text style={cs.metricB}>{item.labelB}</Text>
      </View>
      <View style={cs.barTrack}>
        <Animated.View style={[cs.barFill, { width: anim.interpolate({ inputRange: [0,1], outputRange: ['0%','100%'] as any }), backgroundColor: barColor }]} />
      </View>
      <Text style={[cs.coeff, { color: barColor }]}>{item.correlation > 0 ? '+' : ''}{item.correlation}</Text>
    </View>
  );
};

const cs = StyleSheet.create({
  row: { marginBottom: 12 },
  labels: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  metricA: { color: C.text, fontSize: 12, fontWeight: '700' },
  arrow: { color: C.textSec, fontSize: 12 },
  metricB: { color: C.textSec, fontSize: 12 },
  barTrack: { height: 8, backgroundColor: C.surface, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  coeff: { fontSize: 11, fontWeight: '800', marginTop: 4 },
});

// ─── Adherence Ring ───────────────────────────────────────
const AdherenceRing = ({ score, label, color }: { score: number; label: string; color: string }) => {
  const r = 26;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - score / 100);

  return (
    <View style={ar.wrap}>
      <Svg width={68} height={68} viewBox="0 0 68 68">
        <Circle cx="34" cy="34" r={r} fill="none" stroke={C.surface} strokeWidth="7" />
        <Circle cx="34" cy="34" r={r} fill="none" stroke={color} strokeWidth="7"
          strokeDasharray={`${circ}`} strokeDashoffset={dashOffset}
          strokeLinecap="round" transform="rotate(-90 34 34)" />
        <SvgText x="34" y="38" textAnchor="middle" fill={C.text} fontSize="13" fontWeight="bold">{score}</SvgText>
      </Svg>
      <Text style={ar.label}>{label}</Text>
    </View>
  );
};

const ar = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 4 },
  label: { color: C.textSec, fontSize: 10, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4 },
});

// ─── Main Screen ──────────────────────────────────────────
type Period = '7d' | '14d' | '30d';

export default function AnalyticsScreen() {
  const [period, setPeriod] = useState<Period>('14d');
  const [summaries, setSummaries] = useState<DailySummary[]>([]);
  const [insights, setInsights] = useState<InsightItem[]>([]);
  const [correlations, setCorrelations] = useState<CorrelationResult[]>([]);
  const [totalWorkouts, setTotalWorkouts] = useState(0);
  const [totalCalories, setTotalCalories] = useState(0);
  const [totalDuration, setTotalDuration] = useState(0);
  const [dietStreak, setDietStreak] = useState({ current: 0, longest: 0 });
  const [hydrationStreak, setHydrationStreak] = useState({ current: 0, longest: 0 });

  const fadeAnim = useRef(new Animated.Value(0)).current;

  useFocusEffect(useCallback(() => {
    loadAnalytics();
    fadeAnim.setValue(0);
    Animated.timing(fadeAnim, { toValue: 1, duration: 700, useNativeDriver: true }).start();
  }, [period]));

  const loadAnalytics = async () => {
    try {
      const db = getDB();
      const days = period === '7d' ? 7 : period === '14d' ? 14 : 30;
      const dates: string[] = [];
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        dates.push(d.toDateString());
      }

      const dailies: DailySummary[] = [];

      for (const dateStr of dates) {
        const acts = await db.getAllAsync<any>(
          'SELECT calories, duration FROM activities WHERE date LIKE ?', [`%${dateStr}%`]
        );
        const water = await db.getAllAsync<{ amount: number }>(
          'SELECT amount FROM water_log WHERE date LIKE ?', [`%${dateStr}%`]
        );
        const food = await db.getAllAsync<any>(
          'SELECT calories, protein, carbs, fat FROM food_log WHERE date LIKE ?', [`%${dateStr}%`]
        );
        const weight = await db.getFirstAsync<{ weight: number }>(
          'SELECT weight FROM weight_log ORDER BY id DESC LIMIT 1'
        );

        const caloriesConsumed = food.reduce((s: number, f: any) => s + (f.calories || 0), 0);
        const activeCalories = acts.reduce((s: number, a: any) => s + (a.calories || 0), 0);

        dailies.push(buildDailySummary({
          date: dateStr,
          caloriesConsumed,
          caloriesTarget: 2000,
          proteinG: food.reduce((s: number, f: any) => s + (f.protein || 0), 0),
          carbG: food.reduce((s: number, f: any) => s + (f.carbs || 0), 0),
          fatG: food.reduce((s: number, f: any) => s + (f.fat || 0), 0),
          waterMlConsumed: water.reduce((s, r) => s + r.amount, 0) * 1000,
          waterMlTarget: 2500,
          steps: 0,
          activeCalories,
          workoutMinutes: acts.reduce((s: number, a: any) => s + (a.duration || 0), 0),
          weightKg: weight?.weight ?? null,
        }));
      }

      setSummaries(dailies);

      const corrs = runCorrelationAnalysis(dailies);
      setCorrelations(corrs);

      const dStreak = computeStreak(dailies, 'dietScore', 0.8);
      const hStreak = computeStreak(dailies, 'hydrationScore', 0.8);
      setDietStreak(dStreak);
      setHydrationStreak(hStreak);

      const ins = generateInsights(dailies, corrs, {
        hydration: hStreak,
        diet: dStreak,
        activity: computeStreak(dailies, 'activityScore', 0.8),
      });
      setInsights(ins);

      const totals = await db.getFirstAsync<any>(
        'SELECT COUNT(*) as w, COALESCE(SUM(calories),0) as c, COALESCE(SUM(duration),0) as d FROM activities'
      );
      if (totals) {
        setTotalWorkouts(totals.w || 0);
        setTotalCalories(totals.c || 0);
        setTotalDuration(totals.d || 0);
      }
    } catch (e) { console.warn(e); }
  };

  // Chart data prep
  const shortLabel = (d: DailySummary) =>
    new Date(d.date).toLocaleDateString('en', { month: 'short', day: 'numeric' });

  const calData = summaries.map(d => d.caloriesConsumed);
  const waterData = summaries.map(d => d.waterMlConsumed / 1000); // → litres
  const stepsData = summaries.map(d => d.steps);
  const scoreData = summaries.map(d => d.compositeScore);
  const weightData = summaries.map(d => d.weightKg ?? 0).filter(v => v > 0);
  const weightEMA = computeEMA(weightData, 0.2);
  const labels = summaries.map(shortLabel);

  // Trends
  const calTrend = computeTrendSlope(calData);
  const stepsTrend = computeTrendSlope(stepsData);
  const waterTrend = computeTrendSlope(waterData);

  const trendIcon = (t: typeof calTrend) =>
    t.direction === 'increasing' ? '↑' : t.direction === 'decreasing' ? '↓' : '→';
  const trendColor = (t: typeof calTrend, inverseGood = false) => {
    const up = t.direction === 'increasing';
    if (inverseGood) return up ? '#FF6B6B' : '#4ECDC4';
    return up ? '#4ECDC4' : '#FF6B6B';
  };

  // Average scores
  const avgDiet = summaries.length > 0 ? Math.round(100 * summaries.reduce((s, d) => s + d.dietScore, 0) / summaries.length) : 0;
  const avgHydration = summaries.length > 0 ? Math.round(100 * summaries.reduce((s, d) => s + d.hydrationScore, 0) / summaries.length) : 0;
  const avgActivity = summaries.length > 0 ? Math.round(100 * summaries.reduce((s, d) => s + d.activityScore, 0) / summaries.length) : 0;
  const avgComposite = summaries.length > 0 ? Math.round(summaries.reduce((s, d) => s + d.compositeScore, 0) / summaries.length) : 0;

  return (
    <SafeAreaView style={styles.safe}>
      <Animated.ScrollView showsVerticalScrollIndicator={false} style={{ opacity: fadeAnim }}
        contentContainerStyle={styles.scroll}>

        {/* ── Header ─────────────────────────────────────── */}
        <LinearGradient colors={['#1C1C1E', '#111111']} style={styles.header}>
          <Text style={styles.title}>Analytics</Text>
          <Text style={styles.sub}>Data-driven performance insights</Text>

          {/* Period Selector */}
          <View style={styles.periodRow}>
            {(['7d', '14d', '30d'] as Period[]).map(p => (
              <TouchableOpacity key={p} style={[styles.periodBtn, period === p && styles.periodBtnActive]}
                onPress={() => setPeriod(p)}>
                <Text style={[styles.periodText, period === p && styles.periodTextActive]}>
                  {p === '7d' ? '7 Days' : p === '14d' ? '14 Days' : '30 Days'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </LinearGradient>

        {/* ── All-Time KPIs ───────────────────────────────── */}
        <View style={styles.kpiRow}>
          {[
            { label: 'Workouts', value: totalWorkouts.toString(), color: C.primary, icon: 'barbell' },
            { label: 'Total Kcal', value: totalCalories > 999 ? `${(totalCalories/1000).toFixed(1)}k` : totalCalories.toString(), color: '#FF6B6B', icon: 'flame' },
            { label: 'Active hrs', value: Math.round(totalDuration / 60).toString(), color: '#4D96FF', icon: 'time' },
          ].map((k, i) => (
            <View key={i} style={styles.kpiCard}>
              <View style={[styles.kpiIcon, { backgroundColor: k.color + '20' }]}>
                <Ionicons name={k.icon as any} size={18} color={k.color} />
              </View>
              <Text style={[styles.kpiValue, { color: k.color }]}>{k.value}</Text>
              <Text style={styles.kpiLabel}>{k.label}</Text>
            </View>
          ))}
        </View>

        {/* ── Composite Adherence Rings ───────────────────── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Period Adherence</Text>
          <Text style={styles.cardSub}>How consistently you hit your targets this period</Text>
          <View style={styles.ringsRow}>
            <AdherenceRing score={avgDiet} label="Diet" color="#FF6B6B" />
            <AdherenceRing score={avgHydration} label="Hydration" color="#4ECDC4" />
            <AdherenceRing score={avgActivity} label="Activity" color={C.primary} />
            <AdherenceRing score={avgComposite} label="Overall" color="#C084FC" />
          </View>
        </View>

        {/* ── Streaks ─────────────────────────────────────── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>🔥 Active Streaks</Text>
          <View style={styles.streakRow}>
            {[
              { label: 'Hydration', streak: hydrationStreak, color: '#4ECDC4' },
              { label: 'Diet', streak: dietStreak, color: '#FF6B6B' },
            ].map((s, i) => (
              <View key={i} style={[styles.streakCard, { borderColor: s.color + '40' }]}>
                <Text style={[styles.streakNum, { color: s.color }]}>{s.streak.current}</Text>
                <Text style={styles.streakLabel}>{s.label} streak</Text>
                <Text style={styles.streakBest}>Best: {s.streak.longest}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* ── Calories Chart ──────────────────────────────── */}
        <View style={styles.card}>
          <View style={styles.chartHeader}>
            <View>
              <Text style={styles.cardTitle}>🍽 Calories Consumed</Text>
              <Text style={styles.cardSub}>Daily food energy intake</Text>
            </View>
            <View style={[styles.trendPill, { backgroundColor: trendColor(calTrend, true) + '25' }]}>
              <Text style={[styles.trendText, { color: trendColor(calTrend, true) }]}>
                {trendIcon(calTrend)} {calTrend.direction}
              </Text>
            </View>
          </View>
          <WaveChart data={calData} targetData={Array(calData.length).fill(2000)} color="#FF6B6B" labels={labels} unit="kcal" />
        </View>

        {/* ── Steps Chart ─────────────────────────────────── */}
        <View style={styles.card}>
          <View style={styles.chartHeader}>
            <View>
              <Text style={styles.cardTitle}>👟 Daily Steps</Text>
              <Text style={styles.cardSub}>Step count over time</Text>
            </View>
            <View style={[styles.trendPill, { backgroundColor: trendColor(stepsTrend) + '25' }]}>
              <Text style={[styles.trendText, { color: trendColor(stepsTrend) }]}>
                {trendIcon(stepsTrend)} {stepsTrend.direction}
              </Text>
            </View>
          </View>
          <WaveChart data={stepsData} targetData={Array(stepsData.length).fill(10000)} color={C.primary} labels={labels} unit="steps" />
        </View>

        {/* ── Hydration Chart ─────────────────────────────── */}
        <View style={styles.card}>
          <View style={styles.chartHeader}>
            <View>
              <Text style={styles.cardTitle}>💧 Hydration</Text>
              <Text style={styles.cardSub}>Daily water intake in litres</Text>
            </View>
            <View style={[styles.trendPill, { backgroundColor: trendColor(waterTrend) + '25' }]}>
              <Text style={[styles.trendText, { color: trendColor(waterTrend) }]}>
                {trendIcon(waterTrend)} {waterTrend.direction}
              </Text>
            </View>
          </View>
          <WaveChart data={waterData} targetData={Array(waterData.length).fill(2.5)} color="#4ECDC4" labels={labels} unit="L" />
        </View>

        {/* ── Composite Score Chart ───────────────────────── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>⚡ Composite Score</Text>
          <Text style={styles.cardSub}>Weighted diet 40% + hydration 30% + activity 30%</Text>
          <WaveChart data={scoreData} color="#C084FC" labels={labels} unit="%" />
        </View>

        {/* ── Correlation Engine ──────────────────────────── */}
        {correlations.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>🔗 Metric Correlations</Text>
            <Text style={styles.cardSub}>
              Statistical relationships found in your data (Pearson r, |r| ≥ 0.35 threshold). Min 7 days required.
            </Text>
            <View style={{ marginTop: 14 }}>
              {correlations.map((c, i) => <CorrelationBar key={i} item={c} />)}
            </View>
            <View style={styles.corrNote}>
              <Ionicons name="information-circle-outline" size={13} color={C.textSec} />
              <Text style={styles.corrNoteText}>Correlation ≠ causation. "Tends to be higher" not "causes".</Text>
            </View>
          </View>
        )}

        {/* ── AI Insights ─────────────────────────────────── */}
        {insights.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>💡 Smart Insights</Text>
            <Text style={styles.cardSub}>Rule-based coaching from your patterns</Text>
            <View style={{ marginTop: 12 }}>
              {insights.map((ins, i) => <InsightCard key={i} item={ins} index={i} />)}
            </View>
          </View>
        )}

        {summaries.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={{ fontSize: 48 }}>📊</Text>
            <Text style={styles.emptyTitle}>No data yet</Text>
            <Text style={styles.emptySub}>Start logging meals, workouts and water to see analytics</Text>
          </View>
        )}

        <View style={{ height: 110 }} />
      </Animated.ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: { paddingBottom: 20 },

  header: {
    paddingHorizontal: 20, paddingTop: 20, paddingBottom: 20,
    borderBottomLeftRadius: 28, borderBottomRightRadius: 28,
    marginBottom: 16,
  },
  title: { color: C.text, fontSize: 32, fontWeight: '900', letterSpacing: -0.8 },
  sub: { color: C.textSec, fontSize: 13, marginTop: 4, marginBottom: 16 },

  periodRow: { flexDirection: 'row', gap: 8 },
  periodBtn: { flex: 1, paddingVertical: 8, borderRadius: 14, backgroundColor: C.surface, alignItems: 'center' },
  periodBtnActive: { backgroundColor: C.primary },
  periodText: { color: C.textSec, fontWeight: '700', fontSize: 13 },
  periodTextActive: { color: '#000' },

  kpiRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 10, marginBottom: 14 },
  kpiCard: {
    flex: 1, backgroundColor: C.card, borderRadius: 20, padding: 14, alignItems: 'center', gap: 6,
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10, elevation: 4,
  },
  kpiIcon: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  kpiValue: { fontSize: 22, fontWeight: '900' },
  kpiLabel: { color: C.textSec, fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },

  card: {
    backgroundColor: C.card, borderRadius: 24, padding: 20,
    marginHorizontal: 16, marginBottom: 14,
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10, elevation: 4,
  },
  cardTitle: { color: C.text, fontSize: 16, fontWeight: '800', marginBottom: 2 },
  cardSub: { color: C.textSec, fontSize: 12, marginBottom: 14 },

  ringsRow: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 8 },

  streakRow: { flexDirection: 'row', gap: 12, marginTop: 4 },
  streakCard: {
    flex: 1, borderRadius: 18, borderWidth: 1,
    backgroundColor: C.surface, padding: 16, alignItems: 'center', gap: 2,
  },
  streakNum: { fontSize: 36, fontWeight: '900', letterSpacing: -1 },
  streakLabel: { color: C.text, fontSize: 12, fontWeight: '700' },
  streakBest: { color: C.textSec, fontSize: 11, marginTop: 2 },

  chartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 0 },
  trendPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  trendText: { fontSize: 11, fontWeight: '800', textTransform: 'capitalize' },

  corrNote: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 },
  corrNoteText: { color: C.textSec, fontSize: 11, flex: 1 },

  emptyState: { alignItems: 'center', gap: 8, paddingVertical: 60, paddingHorizontal: 32 },
  emptyTitle: { color: C.text, fontSize: 18, fontWeight: '800' },
  emptySub: { color: C.textSec, fontSize: 13, textAlign: 'center', lineHeight: 20 },
});
