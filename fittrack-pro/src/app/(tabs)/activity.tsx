import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, SafeAreaView, Alert, Animated, Platform, Modal, ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import { getDB } from '@/database/db';
import { generateProtocol } from '@/utils/hydrationEngine';

const C = {
  bg: '#F5F5F0', card: '#FFFFFF', primary: '#D4FF00',
  text: '#1A1A1A', textSec: '#7A7A7A', border: '#F0F0F0',
  dark: '#111111',
};

const ACTIVITY_COLORS: Record<string, string> = {
  run: '#FF6B6B', running: '#FF6B6B',
  cycling: '#4ECDC4', bike: '#4ECDC4',
  swimming: '#4D96FF', swim: '#4D96FF',
  yoga: '#C084FC',
  walking: '#FFB347', walk: '#FFB347',
  hiit: '#FF4757', default: '#D4FF00',
};

const ACTIVITY_ICONS: Record<string, string> = {
  run: 'walk', running: 'walk', cycling: 'bicycle', bike: 'bicycle',
  swimming: 'water', swim: 'water', yoga: 'body', walking: 'footsteps', walk: 'footsteps',
  hiit: 'flash', default: 'barbell',
};

const getColor = (type: string) => {
  const t = type.toLowerCase();
  return Object.entries(ACTIVITY_COLORS).find(([k]) => t.includes(k))?.[1] ?? ACTIVITY_COLORS.default;
};
const getIcon = (type: string) => {
  const t = type.toLowerCase();
  return Object.entries(ACTIVITY_ICONS).find(([k]) => t.includes(k))?.[1] ?? ACTIVITY_ICONS.default;
};
const getIntensity = (type: string, duration: number): 'light' | 'moderate' | 'intense' => {
  const t = type.toLowerCase();
  if (t.includes('hiit') || t.includes('run') || t.includes('swim')) return 'intense';
  if (t.includes('yoga') || t.includes('walk')) return 'light';
  return 'moderate';
};

interface Activity {
  id: number; type: string; duration: number; calories: number;
  distance: number; date: string; notes?: string;
}

// ─── Protocol Modal ──────────────────────────────────────
const ProtocolModal = ({ activity, weight, visible, onClose }: {
  activity: Activity | null; weight: number; visible: boolean; onClose: () => void;
}) => {
  if (!activity) return null;

  const intensity = getIntensity(activity.type, activity.duration);
  const protocol = generateProtocol(weight, intensity, activity.duration);
  const color = getColor(activity.type);

  const phaseColors = ['#4ECDC4', '#4D96FF', '#C084FC'];
  const phaseIcons = ['flash', 'water', 'checkmark-circle'] as const;

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <View style={ms.overlay}>
        <View style={ms.sheet}>
          {/* Handle */}
          <View style={ms.handle} />

          {/* Header */}
          <LinearGradient
            colors={[color + '30', '#FFFFFF']}
            style={ms.sheetHeader}
          >
            <View style={[ms.workoutIcon, { backgroundColor: color + '25' }]}>
              <Ionicons name={getIcon(activity.type) as any} size={28} color={color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={ms.title}>Hydration Protocol</Text>
              <Text style={ms.subtitle}>{activity.type} · {activity.duration} min · {intensity}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={ms.closeBtn}>
              <Ionicons name="close" size={20} color={C.textSec} />
            </TouchableOpacity>
          </LinearGradient>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={ms.body}>

            {/* Recovery Target Banner */}
            <LinearGradient colors={['#4ECDC4', '#4D96FF']} style={ms.banner} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <View>
                <Text style={ms.bannerLabel}>Total Recovery Target</Text>
                <Text style={ms.bannerValue}>{(protocol.total_recovery_ml / 1000).toFixed(2)} L</Text>
                <Text style={ms.bannerSub}>= {protocol.total_recovery_ml}ml (1.5× deficit, ACSM standard)</Text>
              </View>
              <Ionicons name="water" size={40} color="rgba(255,255,255,0.3)" />
            </LinearGradient>

            {/* Phase 1 - Pre-Workout */}
            <Text style={ms.sectionTitle}>🏁 Pre-Workout</Text>
            <View style={ms.card}>
              {protocol.pre.map((p, i) => (
                <View key={i} style={[ms.phaseRow, i < protocol.pre.length - 1 && ms.phaseRowBorder]}>
                  <View style={[ms.phaseDot, { backgroundColor: '#FF6B6B' }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={ms.phaseWindow}>
                      {p.window === '-180m' ? '2-3 hrs before' : '15 min before'}
                    </Text>
                    <Text style={ms.phaseLabel}>{p.label}</Text>
                  </View>
                  <View style={ms.phaseAmtBox}>
                    <Text style={ms.phaseAmt}>{p.amount_ml}</Text>
                    <Text style={ms.phaseAmtUnit}>ml</Text>
                  </View>
                </View>
              ))}
            </View>

            {/* Phase 2 - During */}
            <Text style={ms.sectionTitle}>⚡ During Workout</Text>
            {protocol.during ? (
              <View style={ms.card}>
                <View style={ms.duringRow}>
                  <View style={[ms.duringIcon, { backgroundColor: '#FFB34720' }]}>
                    <Ionicons name="timer-outline" size={22} color="#FFB347" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={ms.phaseLabel}>Every {protocol.during.interval_min} minutes</Text>
                    <Text style={[ms.phaseWindow, { color: C.textSec }]}>Sip steadily — don't wait until thirsty</Text>
                  </View>
                  <View style={ms.phaseAmtBox}>
                    <Text style={[ms.phaseAmt, { color: '#FFB347' }]}>{protocol.during.ml_per_interval}</Text>
                    <Text style={ms.phaseAmtUnit}>ml/sip</Text>
                  </View>
                </View>
                <View style={ms.duringFooter}>
                  <Text style={ms.duringFooterText}>Total during: ~{protocol.during.total_during_workout_ml}ml (70% sweat replacement)</Text>
                </View>
              </View>
            ) : (
              <View style={[ms.card, ms.dimCard]}>
                <Ionicons name="checkmark-circle" size={20} color="#4ECDC4" />
                <Text style={ms.dimText}>Short session — pre/post hydration is sufficient. No mid-workout tracking needed.</Text>
              </View>
            )}

            {/* Phase 3 - Post-Workout */}
            <Text style={ms.sectionTitle}>🔄 Post-Workout Recovery</Text>
            <View style={ms.card}>
              {protocol.post.map((p, i) => (
                <View key={i} style={[ms.phaseRow, i < protocol.post.length - 1 && ms.phaseRowBorder]}>
                  <View style={[ms.phaseDot, { backgroundColor: phaseColors[i] }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={ms.phaseWindow}>{p.window.replace(' post', '')}</Text>
                    {p.electrolytes && (
                      <View style={ms.elecBadge}>
                        <Ionicons name="flash" size={10} color="#FF6B6B" />
                        <Text style={ms.elecText}>Add sodium</Text>
                      </View>
                    )}
                  </View>
                  <View style={ms.phaseAmtBox}>
                    <Text style={[ms.phaseAmt, { color: phaseColors[i] }]}>{p.amount_ml}</Text>
                    <Text style={ms.phaseAmtUnit}>ml</Text>
                  </View>
                </View>
              ))}
            </View>

            {/* Sodium Alert */}
            {protocol.sodium && (
              <View style={ms.sodiumCard}>
                <LinearGradient colors={['#FF6B6B20', '#FFB34720']} style={ms.sodiumGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                  <View style={ms.sodiumIcon}>
                    <Ionicons name="flash" size={20} color="#FF6B6B" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={ms.sodiumTitle}>Electrolytes Recommended</Text>
                    <Text style={ms.sodiumSub}>~{protocol.sodium}mg sodium alongside your fluids</Text>
                    <Text style={ms.sodiumHint}>Sports drink, coconut water, or electrolyte tablet</Text>
                  </View>
                </LinearGradient>
              </View>
            )}

            {/* Science note */}
            <View style={ms.sciNote}>
              <Ionicons name="information-circle-outline" size={15} color={C.textSec} />
              <Text style={ms.sciNoteText}>Recovery target is 1.5× estimated deficit — the sports science standard for true rehydration accounting for ongoing urine production. (ACSM Guidelines)</Text>
            </View>

          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

// ─── Activity Card ────────────────────────────────────────
const ActivityItem = ({ item, onDelete, onProtocol, index }: {
  item: Activity; onDelete: (id: number) => void; onProtocol: (item: Activity) => void; index: number;
}) => {
  const anim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const color = getColor(item.type);
  const icon = getIcon(item.type);
  const intensity = getIntensity(item.type, item.duration);

  useEffect(() => {
    Animated.timing(anim, { toValue: 1, duration: 450, delay: index * 65, useNativeDriver: true }).start();
  }, []);

  const handlePressIn = () => Animated.spring(scaleAnim, { toValue: 0.975, useNativeDriver: true }).start();
  const handlePressOut = () => Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start();

  const intensityLabel = { light: 'Light', moderate: 'Moderate', intense: 'Intense' }[intensity];
  const intensityColor = { light: '#4ECDC4', moderate: '#FFB347', intense: '#FF6B6B' }[intensity];

  return (
    <Animated.View style={[styles.cardWrap, {
      opacity: anim,
      transform: [
        { translateX: anim.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) },
        { scale: scaleAnim }
      ]
    }]}>
      <TouchableOpacity onPressIn={handlePressIn} onPressOut={handlePressOut} activeOpacity={1}>
        <View style={styles.card}>
          {/* Accent left bar */}
          <View style={[styles.colorBar, { backgroundColor: color }]} />

          {/* Icon */}
          <View style={[styles.iconBox, { backgroundColor: color + '20' }]}>
            <Ionicons name={icon as any} size={26} color={color} />
          </View>

          {/* Info */}
          <View style={{ flex: 1 }}>
            <View style={styles.cardTopRow}>
              <Text style={styles.actType}>{item.type}</Text>
              <View style={[styles.intensityBadge, { backgroundColor: intensityColor + '20' }]}>
                <Text style={[styles.intensityText, { color: intensityColor }]}>{intensityLabel}</Text>
              </View>
            </View>
            <Text style={styles.actDate}>
              {new Date(item.date).toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })}
            </Text>
            <View style={styles.chips}>
              {item.duration > 0 && (
                <View style={styles.chip}>
                  <Ionicons name="time-outline" size={11} color={C.textSec} />
                  <Text style={styles.chipText}>{item.duration}m</Text>
                </View>
              )}
              {item.calories > 0 && (
                <View style={[styles.chip, { backgroundColor: '#FF6B6B12' }]}>
                  <Ionicons name="flame-outline" size={11} color="#FF6B6B" />
                  <Text style={[styles.chipText, { color: '#FF6B6B' }]}>{item.calories} kcal</Text>
                </View>
              )}
              {item.distance > 0 && (
                <View style={[styles.chip, { backgroundColor: '#4D96FF12' }]}>
                  <Ionicons name="navigate-outline" size={11} color="#4D96FF" />
                  <Text style={[styles.chipText, { color: '#4D96FF' }]}>{item.distance}km</Text>
                </View>
              )}
            </View>
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity style={styles.protocolBtn} onPress={() => onProtocol(item)}>
              <Ionicons name="water" size={14} color="#4ECDC4" />
              <Text style={styles.protocolBtnText}>Protocol</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                if (Platform.OS === 'web') {
                  if (window.confirm('Delete this workout?')) onDelete(item.id);
                } else {
                  Alert.alert('Delete', 'Remove this workout?', [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: () => onDelete(item.id) }
                  ]);
                }
              }}
              style={styles.deleteBtn}
            >
              <Ionicons name="trash-outline" size={14} color="#FF6B6B" />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

// ─── Main Screen ──────────────────────────────────────────
export default function ActivityScreen() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [search, setSearch] = useState('');
  const [userWeight, setUserWeight] = useState(70);
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);
  const [showProtocol, setShowProtocol] = useState(false);
  const headerAnim = useRef(new Animated.Value(0)).current;

  useFocusEffect(
    useCallback(() => {
      loadActivities();
      loadWeight();
      Animated.timing(headerAnim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
    }, [])
  );

  const loadWeight = async () => {
    try {
      const { getUserProfile, getCurrentUserSession } = await import('@/database/pinecone');
      const email = await getCurrentUserSession();
      if (email) {
        const profile = await getUserProfile(email);
        setUserWeight(profile.weight || 70);
      }
    } catch (e) {}
  };

  const loadActivities = async () => {
    try {
      const db = getDB();
      const rows = await db.getAllAsync<Activity>('SELECT * FROM activities ORDER BY id DESC');
      setActivities(rows);
    } catch (e) {}
  };

  const deleteActivity = async (id: number) => {
    try {
      const db = getDB();
      await db.runAsync('DELETE FROM activities WHERE id = ?', [id]);
      setActivities(prev => prev.filter(a => a.id !== id));
    } catch (e) {}
  };

  const openProtocol = (item: Activity) => {
    setSelectedActivity(item);
    setShowProtocol(true);
  };

  const filtered = activities.filter(a => a.type.toLowerCase().includes(search.toLowerCase()));
  const totalCals = filtered.reduce((s, a) => s + a.calories, 0);
  const totalMins = filtered.reduce((s, a) => s + a.duration, 0);
  const totalKm = filtered.reduce((s, a) => s + (a.distance || 0), 0);

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <Animated.View style={[styles.header, { opacity: headerAnim, transform: [{ translateY: headerAnim.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }] }]}>
        <Text style={styles.screenTitle}>Activity Log</Text>
        <Text style={styles.screenSub}>{activities.length} workouts tracked</Text>

        {/* Stats Strip */}
        {activities.length > 0 && (
          <View style={styles.summaryStrip}>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryVal, { color: '#FF6B6B' }]}>{totalCals.toLocaleString()}</Text>
              <Text style={styles.summaryLab}>Kcal</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryVal, { color: '#4D96FF' }]}>{totalMins}</Text>
              <Text style={styles.summaryLab}>Min</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryVal, { color: '#4ECDC4' }]}>{totalKm.toFixed(1)}</Text>
              <Text style={styles.summaryLab}>km</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryVal, { color: '#D4FF00' }]}>{activities.length}</Text>
              <Text style={styles.summaryLab}>Sessions</Text>
            </View>
          </View>
        )}

        {/* Search */}
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={C.textSec} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search workouts..."
            placeholderTextColor={C.textSec}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={C.textSec} />
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>

      {/* Hydration tip banner */}
      {activities.length > 0 && !search && (
        <View style={styles.tipBanner}>
          <Ionicons name="water-outline" size={16} color="#4ECDC4" />
          <Text style={styles.tipText}>Tap <Text style={{ fontWeight: '800', color: '#4ECDC4' }}>Protocol</Text> on any workout for your personalized hydration schedule</Text>
        </View>
      )}

      {/* List */}
      {filtered.length === 0 ? (
        <View style={styles.empty}>
          <Text style={{ fontSize: 56 }}>🏋️</Text>
          <Text style={styles.emptyTitle}>{search ? 'No results' : 'No workouts yet'}</Text>
          <Text style={styles.emptyText}>{search ? 'Try another search.' : 'Go to Home and tap + to start!'}</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id.toString()}
          renderItem={({ item, index }) => (
            <ActivityItem item={item} onDelete={deleteActivity} onProtocol={openProtocol} index={index} />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Protocol Modal */}
      <ProtocolModal
        activity={selectedActivity}
        weight={userWeight}
        visible={showProtocol}
        onClose={() => setShowProtocol(false)}
      />
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: {
    backgroundColor: C.card, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 14,
    borderBottomLeftRadius: 28, borderBottomRightRadius: 28,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 14, elevation: 5, marginBottom: 8,
  },
  screenTitle: { fontSize: 30, fontWeight: '900', color: C.text, letterSpacing: -0.8 },
  screenSub: { color: C.textSec, fontSize: 13, marginTop: 2, marginBottom: 16 },
  summaryStrip: {
    flexDirection: 'row', backgroundColor: '#F8F8F4', borderRadius: 20,
    padding: 14, marginBottom: 14,
  },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryVal: { fontSize: 20, fontWeight: '900' },
  summaryLab: { color: C.textSec, fontSize: 10, fontWeight: '700', marginTop: 2, textTransform: 'uppercase', letterSpacing: 0.5 },
  summaryDivider: { width: 1, backgroundColor: C.border, marginVertical: 4 },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#F8F8F4', borderRadius: 18, paddingHorizontal: 14, height: 46,
  },
  searchInput: { flex: 1, color: C.text, fontSize: 15 },
  tipBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginHorizontal: 16, marginBottom: 8, padding: 10,
    backgroundColor: '#4ECDC415', borderRadius: 14,
    borderWidth: 1, borderColor: '#4ECDC430',
  },
  tipText: { flex: 1, fontSize: 12, color: C.textSec },
  list: { padding: 16, paddingBottom: 110 },
  cardWrap: { marginBottom: 12 },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: C.card, borderRadius: 24, padding: 16,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 14, elevation: 4,
    overflow: 'hidden',
  },
  colorBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, borderTopLeftRadius: 24, borderBottomLeftRadius: 24 },
  iconBox: { width: 52, height: 52, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  actType: { color: C.text, fontSize: 16, fontWeight: '800' },
  intensityBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  intensityText: { fontSize: 10, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.4 },
  actDate: { color: C.textSec, fontSize: 12, marginBottom: 8 },
  chips: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#F3F4F6', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  chipText: { fontSize: 11, fontWeight: '600', color: C.textSec },
  actions: { alignItems: 'center', gap: 8 },
  protocolBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#4ECDC418', paddingHorizontal: 10, paddingVertical: 7,
    borderRadius: 12, borderWidth: 1, borderColor: '#4ECDC430',
  },
  protocolBtnText: { fontSize: 11, fontWeight: '800', color: '#4ECDC4' },
  deleteBtn: { padding: 8, backgroundColor: '#FFF0F0', borderRadius: 12 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: C.text },
  emptyText: { fontSize: 13, color: C.textSec, textAlign: 'center', paddingHorizontal: 32 },
});

// ─── Modal Styles ─────────────────────────────────────────
const ms = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.card, borderTopLeftRadius: 36, borderTopRightRadius: 36, maxHeight: '92%' },
  handle: { width: 40, height: 4, backgroundColor: '#E0E0E0', borderRadius: 2, alignSelf: 'center', marginTop: 12, marginBottom: 4 },
  sheetHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingHorizontal: 20, paddingVertical: 16,
    borderTopLeftRadius: 36, borderTopRightRadius: 36,
  },
  workoutIcon: { width: 52, height: 52, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '900', color: C.text },
  subtitle: { fontSize: 13, color: C.textSec, marginTop: 2, textTransform: 'capitalize' },
  closeBtn: { padding: 8, backgroundColor: '#F0F0F0', borderRadius: 12 },
  body: { paddingHorizontal: 20, paddingBottom: 40, paddingTop: 4 },

  banner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderRadius: 24, padding: 20, marginBottom: 20,
  },
  bannerLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  bannerValue: { color: '#FFF', fontSize: 36, fontWeight: '900', letterSpacing: -1 },
  bannerSub: { color: 'rgba(255,255,255,0.7)', fontSize: 11, marginTop: 2 },

  sectionTitle: { fontSize: 15, fontWeight: '800', color: C.text, marginBottom: 10, marginTop: 4 },

  card: {
    backgroundColor: '#F8F8F4', borderRadius: 20, overflow: 'hidden', marginBottom: 16,
  },
  dimCard: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    padding: 16, marginBottom: 16,
  },
  dimText: { flex: 1, color: C.textSec, fontSize: 13, fontWeight: '500', lineHeight: 18 },

  phaseRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  phaseRowBorder: { borderBottomWidth: 1, borderBottomColor: '#EBEBEB' },
  phaseDot: { width: 10, height: 10, borderRadius: 5 },
  phaseWindow: { fontSize: 14, fontWeight: '700', color: C.text },
  phaseLabel: { fontSize: 12, color: C.textSec, marginTop: 2 },
  phaseAmtBox: { alignItems: 'flex-end' },
  phaseAmt: { fontSize: 22, fontWeight: '900', color: '#4ECDC4' },
  phaseAmtUnit: { fontSize: 11, color: C.textSec, fontWeight: '600' },

  elecBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 4, backgroundColor: '#FF6B6B15', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, alignSelf: 'flex-start' },
  elecText: { fontSize: 10, fontWeight: '800', color: '#FF6B6B' },

  duringRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  duringIcon: { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  duringFooter: { backgroundColor: '#FFB34715', paddingHorizontal: 16, paddingVertical: 10 },
  duringFooterText: { fontSize: 12, color: '#FFB347', fontWeight: '600' },

  sodiumCard: { borderRadius: 20, overflow: 'hidden', marginBottom: 16 },
  sodiumGrad: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  sodiumIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#FF6B6B20', justifyContent: 'center', alignItems: 'center' },
  sodiumTitle: { fontSize: 14, fontWeight: '800', color: C.text },
  sodiumSub: { fontSize: 13, color: '#FF6B6B', fontWeight: '700', marginTop: 2 },
  sodiumHint: { fontSize: 11, color: C.textSec, marginTop: 3 },

  sciNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, backgroundColor: '#F0F0F0', borderRadius: 14, padding: 12 },
  sciNoteText: { flex: 1, fontSize: 11, color: C.textSec, lineHeight: 17 },
});
