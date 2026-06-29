import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  SafeAreaView, Animated, Image, Dimensions, Modal, Platform
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Accelerometer } from 'expo-sensors';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { getDB } from '@/database/db';
import { CircularProgress } from '@/components/CircularProgress';
import { runHydrationEngine, EnvironmentCondition } from '@/utils/hydrationEngine';
import {
  processAccelBuffer,
  createInitialSessionState,
  StepSessionState,
} from '@/utils/stepEngine';

const { width } = Dimensions.get('window');

const C = {
  bg: '#F5F5F0', card: '#FFFFFF', primary: '#D4FF00',
  dark: '#111111', text: '#1A1A1A', textSec: '#7A7A7A', border: '#F0F0F0',
};

const SAMPLING_RATE = 50; // Hz — 50Hz is battery-friendly and sufficient
const BUFFER_SIZE = SAMPLING_RATE * 2; // 2-second processing window

const StatCard = ({ icon, value, label, color, delay = 0 }: any) => {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: 1, duration: 500, delay, useNativeDriver: true }).start();
  }, []);
  return (
    <Animated.View style={[styles.statCard, { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0,1], outputRange: [20,0] }) }] }]}>
      <View style={[styles.statIconBox, { backgroundColor: color + '18' }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Animated.View>
  );
};

export default function DashboardScreen() {
  const [name, setName] = useState('');
  const [weight, setWeight] = useState(70);
  const [height, setHeight] = useState(170);
  const [goalSteps] = useState(10000);
  const [calories, setCalories] = useState(0);
  const [duration, setDuration] = useState(0);

  // Hydration state
  const [waterToday, setWaterToday] = useState(0);
  const [waterTargetMl, setWaterTargetMl] = useState(2500);
  const [condition, setCondition] = useState<EnvironmentCondition>('normal');
  const [urineColor, setUrineColor] = useState(1);
  const [showUrineModal, setShowUrineModal] = useState(false);
  const [recentActivities, setRecentActivities] = useState<any[]>([]);

  // Step Engine state
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [session, setSession] = useState<StepSessionState>(createInitialSessionState());
  const accelBuffer = useRef<{ x: number; y: number; z: number }[]>([]);
  const cumulativeSteps = useRef(0);
  const sessionStartTime = useRef<Date | null>(null);
  const elapsedSeconds = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const accelSubscription = useRef<{ remove: () => void } | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const [elapsedDisplay, setElapsedDisplay] = useState('00:00');

  const heroAnim = useRef(new Animated.Value(0)).current;
  const cardAnim = useRef(new Animated.Value(0)).current;
  const waterAnim = useRef(new Animated.Value(1)).current;

  useFocusEffect(
    useCallback(() => {
      fetchAll();
      Animated.sequence([
        Animated.timing(heroAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(cardAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]).start();
      return () => {
        // Stop session on tab leave
        if (isSessionActive) stopSession();
      };
    }, [condition])
  );

  // Pulse animation while session is active
  useEffect(() => {
    if (isSessionActive) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.06, duration: 800, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        ])
      ).start();
    } else {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(1);
    }
  }, [isSessionActive]);

  const fetchAll = async () => {
    try {
      const db = getDB();
      const today = new Date().toDateString();
      let userWeight = 70;
      let userHeight = 170;

      try {
        const { getUserProfile, getCurrentUserSession } = await import('@/database/pinecone');
        const email = await getCurrentUserSession();
        if (email) {
          const profile = await getUserProfile(email);
          setName(profile.name || '');
          userWeight = profile.weight || 70;
          userHeight = profile.height || 170;
          setWeight(userWeight);
          setHeight(userHeight);
        }
      } catch (e) {}

      const todayActs = await db.getAllAsync<any>(
        'SELECT * FROM activities WHERE date LIKE ?', [`%${today}%`]
      );
      setCalories(todayActs.reduce((s: number, a: any) => s + (a.calories || 0), 0));
      setDuration(todayActs.reduce((s: number, a: any) => s + (a.duration || 0), 0));

      const waterRows = await db.getAllAsync<{ amount: number }>(
        'SELECT amount FROM water_log WHERE date LIKE ?', [`%${today}%`]
      );
      setWaterToday(parseFloat(waterRows.reduce((s, r) => s + r.amount, 0).toFixed(1)));

      const urineRows = await db.getAllAsync<{ color: number }>(
        'SELECT color FROM urine_log ORDER BY id DESC LIMIT 1'
      );
      const recentUrine = urineRows.length > 0 ? urineRows[0].color : undefined;
      if (recentUrine) setUrineColor(recentUrine);

      const recent = await db.getAllAsync<any>('SELECT * FROM activities ORDER BY id DESC LIMIT 3');
      setRecentActivities(recent);

      const mappedWorkouts = todayActs.map((a: any) => {
        let intensity: 'light' | 'moderate' | 'intense' = 'moderate';
        if (a.type?.toLowerCase().includes('yoga') || a.type?.toLowerCase().includes('walk')) intensity = 'light';
        if (a.type?.toLowerCase().includes('hiit') || a.type?.toLowerCase().includes('run')) intensity = 'intense';
        return { intensity, duration_hours: a.duration / 60 };
      });

      const dynamicTarget = runHydrationEngine(userWeight, mappedWorkouts, condition, recentUrine);
      setWaterTargetMl(dynamicTarget);
    } catch (e) {}
  };

  // ── Step Session Controls ──────────────────────────────────
  const startSession = async () => {
    // Reset state
    accelBuffer.current = [];
    cumulativeSteps.current = 0;
    sessionStartTime.current = new Date();
    elapsedSeconds.current = 0;
    setSession(createInitialSessionState());
    setIsSessionActive(true);
    startTimer();

    if (Platform.OS === 'web') {
      // Accelerometer not available on web — timer-only fallback
      return;
    }

    try {
      Accelerometer.setUpdateInterval(Math.round(1000 / SAMPLING_RATE));
      // Store subscription so we can remove it cleanly
      accelSubscription.current = Accelerometer.addListener(({ x, y, z }) => {
        accelBuffer.current.push({ x, y, z });

        if (accelBuffer.current.length >= BUFFER_SIZE) {
          const buf = [...accelBuffer.current];
          accelBuffer.current = accelBuffer.current.slice(BUFFER_SIZE / 2); // slide window

          const result = processAccelBuffer(
            buf,
            cumulativeSteps.current,
            elapsedSeconds.current,
            weight,
            height,
            SAMPLING_RATE
          );

          cumulativeSteps.current = result.state.steps;
          setSession(result.state);
        }
      });
    } catch (e) {
      console.warn('Accelerometer not available', e);
    }
  };

  const stopSession = () => {
    // Remove accelerometer subscription using the stored ref
    if (accelSubscription.current) {
      accelSubscription.current.remove();
      accelSubscription.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsSessionActive(false);
    setElapsedDisplay('00:00');
  };

  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      elapsedSeconds.current += 1;
      const m = Math.floor(elapsedSeconds.current / 60).toString().padStart(2, '0');
      const s = (elapsedSeconds.current % 60).toString().padStart(2, '0');
      setElapsedDisplay(`${m}:${s}`);
    }, 1000);
  };

  // ── Helpers ────────────────────────────────────────────────
  const addWater = async (amt: number) => {
    try {
      const db = getDB();
      await db.runAsync('INSERT INTO water_log (amount, date) VALUES (?, ?)', [amt, new Date().toString()]);
      setWaterToday(p => parseFloat((p + amt).toFixed(1)));
      Animated.sequence([
        Animated.timing(waterAnim, { toValue: 1.15, duration: 120, useNativeDriver: true }),
        Animated.spring(waterAnim, { toValue: 1, friction: 4, useNativeDriver: true }),
      ]).start();
    } catch {}
  };

  const logUrineColor = async (color: number) => {
    try {
      const db = getDB();
      await db.runAsync('INSERT INTO urine_log (color, date) VALUES (?, ?)', [color, new Date().toString()]);
      setUrineColor(color);
      setShowUrineModal(false);
      fetchAll();
    } catch (e) {}
  };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return '🌤 Good Morning';
    if (h < 17) return '☀️ Good Afternoon';
    return '🌙 Good Evening';
  };

  const actColor = (t: string) => {
    const s = t.toLowerCase();
    if (s.includes('run')) return '#FF6B6B';
    if (s.includes('cycl') || s.includes('bike')) return '#4ECDC4';
    if (s.includes('swim')) return '#4D96FF';
    if (s.includes('yoga')) return '#C084FC';
    return '#D4FF00';
  };

  const actIcon = (t: string) => {
    const s = t.toLowerCase();
    if (s.includes('run')) return 'walk';
    if (s.includes('cycl') || s.includes('bike')) return 'bicycle';
    if (s.includes('swim')) return 'water';
    if (s.includes('yoga')) return 'body';
    return 'barbell';
  };

  const displaySteps = isSessionActive ? session.steps : 0;
  const progress = Math.min(displaySteps / goalSteps, 1);
  const targetLiters = (waterTargetMl / 1000).toFixed(1);
  const waterProgress = Math.min(waterToday / parseFloat(targetLiters), 1);

  // Activity type → ring color
  const ringColor = isSessionActive
    ? ({ stationary: '#7A7A7A', walking_slow: '#D4FF00', walking_normal: '#D4FF00', jogging: '#FFB347', running: '#FF6B6B' }[session.activityType] ?? C.primary)
    : C.primary;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Hero Header */}
        <Animated.View style={{ opacity: heroAnim, transform: [{ translateY: heroAnim.interpolate({ inputRange:[0,1], outputRange:[-20,0] }) }] }}>
          <View style={[styles.hero, { overflow: 'hidden', borderBottomLeftRadius: 32, borderBottomRightRadius: 32 }]}>
            <Image
              source={require('../../../assets/images/hero.png')}
              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: 400, resizeMode: 'cover', opacity: 0.9 }}
            />
            <LinearGradient colors={['rgba(0,0,0,0.1)', 'rgba(245,245,240,1)']} style={styles.heroGrad}>
              <View style={styles.heroTop}>
                <View>
                  <Text style={styles.heroGreeting}>{greeting()}</Text>
                  <Text style={styles.heroName}>{name || 'Athlete'}</Text>
                </View>
                <TouchableOpacity style={styles.addFab} onPress={() => router.push('/add-activity')}>
                  <Ionicons name="add" size={26} color="#000" />
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </View>
        </Animated.View>

        {/* ── Step Tracking Card ─────────────────────────── */}
        <Animated.View style={[styles.ringCard, {
          opacity: cardAnim,
          transform: [{ translateY: cardAnim.interpolate({ inputRange:[0,1], outputRange:[30,0] }) }, { scale: pulseAnim }],
          borderColor: isSessionActive ? ringColor + '60' : 'transparent',
          borderWidth: isSessionActive ? 2 : 0,
        }]}>

          {/* Active session glow strip */}
          {isSessionActive && (
            <LinearGradient
              colors={[ringColor + '25', 'transparent']}
              style={styles.sessionGlow}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            />
          )}

          <View style={styles.ringLeft}>
            <CircularProgress
              progress={progress}
              size={160}
              strokeWidth={14}
              color={ringColor}
              backgroundColor="#F0F0F0"
              label={displaySteps.toLocaleString()}
              subLabel={isSessionActive ? session.activityEmoji + ' steps' : 'steps'}
            />
          </View>

          <View style={styles.ringRight}>
            <View style={styles.ringTitleRow}>
              <Text style={styles.ringTitle}>Step Tracker</Text>
              {isSessionActive && (
                <View style={styles.liveBadge}>
                  <View style={styles.liveDot} />
                  <Text style={styles.liveText}>LIVE</Text>
                </View>
              )}
            </View>
            <Text style={styles.ringGoal}>Goal: {goalSteps.toLocaleString()}</Text>

            {isSessionActive ? (
              /* Live Stats */
              <View style={styles.liveStats}>
                <View style={styles.liveStatRow}>
                  <Ionicons name="timer-outline" size={13} color={C.textSec} />
                  <Text style={styles.liveStatText}>{elapsedDisplay}</Text>
                </View>
                <View style={styles.liveStatRow}>
                  <Ionicons name="speedometer-outline" size={13} color="#FFB347" />
                  <Text style={[styles.liveStatText, { color: '#FFB347' }]}>{session.cadenceSpm} spm</Text>
                </View>
                <View style={styles.liveStatRow}>
                  <Ionicons name="navigate-outline" size={13} color="#4D96FF" />
                  <Text style={[styles.liveStatText, { color: '#4D96FF' }]}>{(session.distanceKm).toFixed(2)} km</Text>
                </View>
                <View style={styles.liveStatRow}>
                  <Ionicons name="flame-outline" size={13} color="#FF6B6B" />
                  <Text style={[styles.liveStatText, { color: '#FF6B6B' }]}>{session.calories} kcal</Text>
                </View>

                {/* Activity badge */}
                <View style={[styles.activityBadge, { backgroundColor: ringColor + '25' }]}>
                  <Text style={[styles.activityBadgeText, { color: ringColor === C.primary ? '#555' : ringColor }]}>
                    {session.activityEmoji} {session.activityLabel}
                  </Text>
                </View>

                {/* Stop button */}
                <TouchableOpacity style={styles.stopBtn} onPress={stopSession}>
                  <Ionicons name="stop" size={14} color="#FF6B6B" />
                  <Text style={styles.stopBtnText}>Stop</Text>
                </TouchableOpacity>
              </View>
            ) : (
              /* Idle State */
              <View style={styles.idleStats}>
                <View style={[styles.ringBadge, { backgroundColor: progress >= 1 ? '#D4FF00' : '#F0F0F0' }]}>
                  <Text style={[styles.ringBadgeText, { color: progress >= 1 ? '#000' : '#7A7A7A' }]}>
                    {Math.round(progress * 100)}% of goal
                  </Text>
                </View>
                <Text style={[styles.ringCals, { color: C.textSec }]}>
                  Uses real accelerometer data
                </Text>
                {/* Start Button */}
                <TouchableOpacity style={styles.startBtn} onPress={startSession}>
                  <LinearGradient
                    colors={['#D4FF00', '#AADD00']}
                    style={styles.startBtnGrad}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  >
                    <Ionicons name="play" size={16} color="#000" />
                    <Text style={styles.startBtnText}>Start Tracking</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </Animated.View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <StatCard icon="flame" value={isSessionActive ? session.calories : calories} label="Kcal" color="#FF6B6B" delay={0} />
          <StatCard icon="time" value={`${duration}m`} label="Active" color="#4D96FF" delay={80} />
          <StatCard icon="water" value={`${waterToday}L`} label="Water" color="#4ECDC4" delay={160} />
        </View>

        {/* Hydration Engine */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderInner}>
            <Text style={styles.sectionLabel}>💧 Hydration Engine</Text>
            <TouchableOpacity onPress={() => setShowUrineModal(true)} style={styles.urineBtn}>
              <Text style={styles.urineBtnText}>Calibrate</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.envRow}>
            <TouchableOpacity style={[styles.envBtn, condition === 'normal' && styles.envBtnActive]} onPress={() => setCondition('normal')}>
              <Text style={[styles.envText, condition === 'normal' && styles.envTextActive]}>Normal</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.envBtn, condition === 'hot_humid' && styles.envBtnActive]} onPress={() => setCondition('hot_humid')}>
              <Text style={[styles.envText, condition === 'hot_humid' && styles.envTextActive]}>Hot/Humid</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.envBtn, condition === 'high_altitude' && styles.envBtnActive]} onPress={() => setCondition('high_altitude')}>
              <Text style={[styles.envText, condition === 'high_altitude' && styles.envTextActive]}>High Altitude</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.waterBar}>
            <View style={[styles.waterFill, { width: `${waterProgress * 100}%` as any }]} />
            <Text style={styles.waterLabel}>{waterToday} / {targetLiters}L</Text>
          </View>
          <View style={styles.waterBtns}>
            {[0.25, 0.5, 1.0].map(amt => (
              <TouchableOpacity key={amt} style={styles.waterBtn} onPress={() => addWater(amt)}>
                <Ionicons name="add" size={14} color="#4ECDC4" />
                <Text style={styles.waterBtnText}>{amt}L</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Recent Activity */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>Recent Activity</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/activity')}>
            <Text style={styles.seeAll}>See All →</Text>
          </TouchableOpacity>
        </View>

        {recentActivities.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={{ fontSize: 40 }}>🏃</Text>
            <Text style={styles.emptyTitle}>No workouts yet</Text>
            <Text style={styles.emptyText}>Tap + to log your first workout</Text>
          </View>
        ) : (
          recentActivities.map((act) => (
            <Animated.View key={act.id} style={[styles.actCard, {
              opacity: cardAnim,
              transform: [{ translateX: cardAnim.interpolate({ inputRange:[0,1], outputRange:[40,0] }) }]
            }]}>
              <View style={[styles.actIconBox, { backgroundColor: actColor(act.type) + '20' }]}>
                <Ionicons name={actIcon(act.type) as any} size={22} color={actColor(act.type)} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.actType}>{act.type}</Text>
                <Text style={styles.actDate}>{new Date(act.date).toLocaleDateString('en', { weekday:'short', month:'short', day:'numeric' })}</Text>
              </View>
              <View style={styles.actStats}>
                <Text style={[styles.actStat, { color: '#FF6B6B' }]}>{act.calories} kcal</Text>
                <Text style={styles.actStatSub}>{act.duration} min</Text>
              </View>
            </Animated.View>
          ))
        )}

        <View style={{ height: 110 }} />
      </ScrollView>

      {/* Urine Color Modal */}
      <Modal visible={showUrineModal} animationType="fade" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Hydration Calibration</Text>
            <Text style={styles.modalSub}>Select your average urine color today to adapt your target.</Text>
            <View style={styles.colorGrid}>
              {[1,2,3,4,5,6,7,8].map(c => {
                let bgColor = '#FFF';
                if (c <= 2) bgColor = '#FFFACD';
                else if (c <= 4) bgColor = '#FFD700';
                else if (c <= 6) bgColor = '#FFA500';
                else bgColor = '#D2691E';
                return (
                  <TouchableOpacity
                    key={c}
                    style={[styles.colorBox, { backgroundColor: bgColor, borderWidth: urineColor === c ? 3 : 1 }]}
                    onPress={() => logUrineColor(c)}
                  >
                    <Text style={styles.colorText}>{c}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TouchableOpacity style={styles.modalBtn} onPress={() => setShowUrineModal(false)}>
              <Text style={styles.modalBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: { paddingBottom: 20 },
  hero: { height: 300, justifyContent: 'flex-end' },
  heroGrad: { height: 300, justifyContent: 'flex-end', borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', padding: 24 },
  heroGreeting: { color: C.textSec, fontSize: 14, fontWeight: '600', marginBottom: 2 },
  heroName: { color: C.text, fontSize: 30, fontWeight: '900', letterSpacing: -0.5 },
  addFab: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: C.primary, justifyContent: 'center', alignItems: 'center',
    shadowColor: C.primary, shadowOpacity: 0.4, shadowRadius: 12, elevation: 8,
  },

  // ── Step Ring Card ─────────────────────────────────────
  ringCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 20,
    backgroundColor: C.card, borderRadius: 28, padding: 24,
    margin: 16, marginTop: -32,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 20, shadowOffset: { width:0, height:8 }, elevation: 6,
    overflow: 'hidden',
  },
  sessionGlow: {
    position: 'absolute', top: 0, left: 0, right: 0, height: 5, borderTopLeftRadius: 28, borderTopRightRadius: 28,
  },
  ringLeft: { alignItems: 'center' },
  ringRight: { flex: 1 },
  ringTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  ringTitle: { color: C.text, fontSize: 18, fontWeight: '800' },
  liveBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#FF3B3015', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FF3B30' },
  liveText: { fontSize: 10, fontWeight: '900', color: '#FF3B30', letterSpacing: 0.5 },
  ringGoal: { color: C.textSec, fontSize: 12, marginBottom: 10 },

  // Live state
  liveStats: { gap: 6 },
  liveStatRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveStatText: { fontSize: 13, fontWeight: '700', color: C.textSec },
  activityBadge: {
    alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 10, marginTop: 4,
  },
  activityBadgeText: { fontSize: 12, fontWeight: '800' },
  stopBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8,
    backgroundColor: '#FF6B6B18', paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 12, alignSelf: 'flex-start',
    borderWidth: 1, borderColor: '#FF6B6B30',
  },
  stopBtnText: { color: '#FF6B6B', fontWeight: '800', fontSize: 13 },

  // Idle state
  idleStats: { gap: 8 },
  ringBadge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  ringBadgeText: { fontSize: 12, fontWeight: '700' },
  ringCals: { fontSize: 11, fontWeight: '500' },
  startBtn: { borderRadius: 16, overflow: 'hidden', alignSelf: 'flex-start', marginTop: 4 },
  startBtnGrad: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 16, paddingVertical: 10,
  },
  startBtnText: { fontSize: 14, fontWeight: '900', color: '#000' },

  // Stats Row
  statsRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 10, marginBottom: 16 },
  statCard: {
    flex: 1, backgroundColor: C.card, borderRadius: 20, padding: 14, alignItems: 'center', gap: 6,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 12, elevation: 3,
  },
  statIconBox: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  statValue: { color: C.text, fontSize: 20, fontWeight: '800' },
  statLabel: { color: C.textSec, fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },

  // Hydration
  section: {
    backgroundColor: C.card, borderRadius: 24, padding: 20, marginHorizontal: 16, marginBottom: 16,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 12, elevation: 3,
  },
  sectionHeaderInner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  sectionLabel: { color: C.text, fontSize: 16, fontWeight: '800' },
  urineBtn: { backgroundColor: C.primary + '30', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  urineBtnText: { color: '#000', fontSize: 12, fontWeight: '800' },
  envRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  envBtn: { flex: 1, paddingVertical: 8, borderRadius: 10, backgroundColor: '#F0F0F0', alignItems: 'center' },
  envBtnActive: { backgroundColor: '#4ECDC4' },
  envText: { fontSize: 12, fontWeight: '700', color: C.textSec },
  envTextActive: { color: '#FFF' },
  waterBar: {
    height: 12, backgroundColor: '#F0F0F0', borderRadius: 6, overflow: 'hidden',
    justifyContent: 'center', marginBottom: 14, position: 'relative',
  },
  waterFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#4ECDC4', borderRadius: 6 },
  waterLabel: { textAlign: 'center', fontSize: 12, fontWeight: '700', color: '#4ECDC4', zIndex: 1 },
  waterBtns: { flexDirection: 'row', gap: 10 },
  waterBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4,
    backgroundColor: '#4ECDC415', paddingVertical: 12, borderRadius: 16,
    borderWidth: 1, borderColor: '#4ECDC430',
  },
  waterBtnText: { color: '#4ECDC4', fontWeight: '800', fontSize: 14 },

  // Recent Activity
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginBottom: 12 },
  seeAll: { color: C.primary, fontSize: 14, fontWeight: '700' },
  emptyState: { backgroundColor: C.card, borderRadius: 24, padding: 40, marginHorizontal: 16, alignItems: 'center', gap: 8 },
  emptyTitle: { color: C.text, fontSize: 17, fontWeight: '700' },
  emptyText: { color: C.textSec, fontSize: 13 },
  actCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: C.card, borderRadius: 20, padding: 16, marginHorizontal: 16, marginBottom: 10,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 10, elevation: 3,
  },
  actIconBox: { width: 50, height: 50, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  actType: { color: C.text, fontSize: 15, fontWeight: '700' },
  actDate: { color: C.textSec, fontSize: 12, marginTop: 2 },
  actStats: { alignItems: 'flex-end' },
  actStat: { fontSize: 14, fontWeight: '800' },
  actStatSub: { color: C.textSec, fontSize: 12, marginTop: 2 },

  // Urine Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: '#FFF', borderRadius: 32, padding: 24 },
  modalTitle: { fontSize: 20, fontWeight: '900', marginBottom: 4 },
  modalSub: { color: '#7A7A7A', marginBottom: 20, fontSize: 13 },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20, justifyContent: 'center' },
  colorBox: { width: 60, height: 60, borderRadius: 16, borderColor: '#000', justifyContent: 'center', alignItems: 'center' },
  colorText: { fontSize: 16, fontWeight: '800', color: '#000', opacity: 0.4 },
  modalBtn: { padding: 16, borderRadius: 16, alignItems: 'center', backgroundColor: '#F0F0F0' },
  modalBtnText: { fontSize: 16, fontWeight: '800' },
});
