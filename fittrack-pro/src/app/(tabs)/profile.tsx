import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, SafeAreaView,
  TouchableOpacity, Alert, Platform, Animated, Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { getCurrentUserSession, getUserProfile, saveUserProfile, setCurrentUserSession, UserProfile } from '@/database/pinecone';

const { width } = Dimensions.get('window');

const C = {
  bg: '#F5F5F0', card: '#FFFFFF', primary: '#D4FF00',
  text: '#1A1A1A', textSec: '#7A7A7A', border: '#F0F0F0',
};

const ACTIVITY_LABELS: Record<string, string> = {
  sedentary: 'Sedentary', light: 'Light', moderate: 'Moderate',
  active: 'Active', very_active: 'Very Active',
};

const InfoCard = ({ icon, label, value, color }: any) => (
  <View style={styles.infoCard}>
    <View style={[styles.infoIcon, { backgroundColor: color + '20' }]}>
      <Ionicons name={icon} size={20} color={color} />
    </View>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value || '–'}</Text>
  </View>
);

export default function ProfileScreen() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [totalWorkouts, setTotalWorkouts] = useState(0);
  const [totalCalories, setTotalCalories] = useState(0);
  const [totalDuration, setTotalDuration] = useState(0);

  const headerAnim = useRef(new Animated.Value(0)).current;
  const statsAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fetchProfile();
    Animated.sequence([
      Animated.timing(headerAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(statsAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start();
  }, []);

  const fetchProfile = async () => {
    try {
      const email = await getCurrentUserSession();
      if (email) setProfile(await getUserProfile(email));
      const { getDB } = await import('@/database/db');
      const db = getDB();
      const stats = await db.getFirstAsync<any>(
        'SELECT COUNT(*) as w, COALESCE(SUM(calories),0) as c, COALESCE(SUM(duration),0) as d FROM activities'
      );
      if (stats) { setTotalWorkouts(stats.w || 0); setTotalCalories(stats.c || 0); setTotalDuration(stats.d || 0); }
    } catch {}
  };

  const bmi = () => {
    if (!profile?.weight || !profile?.height) return null;
    const h = profile.height / 100;
    return parseFloat((profile.weight / (h * h)).toFixed(1));
  };

  const bmiInfo = () => {
    const b = bmi();
    if (!b) return { label: '–', color: C.textSec };
    if (b < 18.5) return { label: 'Underweight', color: '#4D96FF' };
    if (b < 25) return { label: 'Healthy', color: '#00CC66' };
    if (b < 30) return { label: 'Overweight', color: '#FFB347' };
    return { label: 'Obese', color: '#FF6B6B' };
  };

  const handleLogout = async () => {
    const doLogout = async () => {
      try {
        await setCurrentUserSession(null);
        const { initDB } = await import('@/database/db');
        await initDB(null);
        router.replace('/login');
      } catch {}
    };
    if (Platform.OS === 'web') {
      if (window.confirm('Log out?')) doLogout();
    } else {
      Alert.alert('Log Out', 'Are you sure?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log Out', style: 'destructive', onPress: doLogout }
      ]);
    }
  };

  const handleReset = async () => {
    const doReset = async () => {
      if (profile) {
        profile.onboarded = 0;
        await saveUserProfile(profile);
        router.replace('/onboarding');
      }
    };
    if (Platform.OS === 'web') {
      if (window.confirm('Reset profile and restart onboarding?')) doReset();
    } else {
      Alert.alert('Reset Profile', 'This will restart onboarding.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: doReset }
      ]);
    }
  };

  if (!profile) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: C.textSec, fontSize: 16 }}>Loading profile…</Text>
        </View>
      </SafeAreaView>
    );
  }

  const bmiVal = bmi();
  const { label: bmiLabel, color: bmiColor } = bmiInfo();
  const initials = profile.name ? profile.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) : '?';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Profile Header */}
        <Animated.View style={[styles.profileHeader, {
          opacity: headerAnim,
          transform: [{ translateY: headerAnim.interpolate({ inputRange:[0,1], outputRange:[-30,0] }) }]
        }]}>
          <View style={styles.avatarRing}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
          </View>
          <Text style={styles.profileName}>{profile.name || 'Athlete'}</Text>
          <View style={styles.activityBadge}>
            <Ionicons name="pulse" size={12} color="#000" />
            <Text style={styles.activityBadgeText}>{ACTIVITY_LABELS[profile.activity] || profile.activity || 'Active'}</Text>
          </View>
        </Animated.View>

        {/* Stats Strip */}
        <Animated.View style={[styles.statsStrip, { opacity: statsAnim }]}>
          <View style={styles.statsItem}>
            <Text style={[styles.statsVal, { color: C.primary }]}>{totalWorkouts || 0}</Text>
            <Text style={styles.statsLab}>Workouts</Text>
          </View>
          <View style={styles.statsDivider} />
          <View style={styles.statsItem}>
            <Text style={[styles.statsVal, { color: '#FF6B6B' }]}>{(totalCalories || 0).toLocaleString()}</Text>
            <Text style={styles.statsLab}>Kcal Burned</Text>
          </View>
          <View style={styles.statsDivider} />
          <View style={styles.statsItem}>
            <Text style={[styles.statsVal, { color: '#4D96FF' }]}>{totalDuration || 0}</Text>
            <Text style={styles.statsLab}>Active Min</Text>
          </View>
        </Animated.View>

        {/* BMI Card */}
        {bmiVal && (
          <View style={styles.bmiCard}>
            <View style={styles.bmiLeft}>
              <Text style={styles.bmiCardLabel}>Body Mass Index</Text>
              <Text style={[styles.bmiVal, { color: bmiColor }]}>{bmiVal}</Text>
              <View style={[styles.bmiStatusBadge, { backgroundColor: bmiColor + '20' }]}>
                <Text style={[styles.bmiStatusText, { color: bmiColor }]}>{bmiLabel}</Text>
              </View>
            </View>
            <View style={styles.bmiScale}>
              {[
                { label: 'Under', range: '< 18.5', color: '#4D96FF' },
                { label: 'Healthy', range: '18.5–25', color: '#00CC66' },
                { label: 'Over', range: '25–30', color: '#FFB347' },
                { label: 'Obese', range: '> 30', color: '#FF6B6B' },
              ].map((item, i) => (
                <View key={i} style={styles.bmiRow}>
                  <View style={[styles.bmiDot, { backgroundColor: item.color }]} />
                  <Text style={styles.bmiRowText}>{item.range}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Info Grid */}
        <Text style={styles.sectionTitle}>Profile Details</Text>
        <View style={styles.infoGrid}>
          <InfoCard icon="calendar" label="Age" value={profile.age ? `${profile.age} yrs` : null} color="#4D96FF" />
          <InfoCard icon="resize" label="Height" value={profile.height ? `${profile.height} cm` : null} color="#C084FC" />
          <InfoCard icon="scale" label="Weight" value={profile.weight ? `${profile.weight} kg` : null} color="#FFB347" />
          <InfoCard icon="pulse" label="Activity" value={ACTIVITY_LABELS[profile.activity] || profile.activity} color="#4ECDC4" />
        </View>

        {/* Actions */}
        <TouchableOpacity style={styles.editBtn} onPress={handleReset}>
          <Ionicons name="create-outline" size={18} color="#111" />
          <Text style={styles.editBtnText}>Edit Profile</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={18} color="#FF6B6B" />
          <Text style={styles.logoutBtnText}>Log Out</Text>
        </TouchableOpacity>

        <View style={{ height: 110 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: { paddingBottom: 20 },

  profileHeader: {
    backgroundColor: C.card, paddingTop: 40, paddingBottom: 32, alignItems: 'center',
    borderBottomLeftRadius: 40, borderBottomRightRadius: 40,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 20, elevation: 6, marginBottom: 20,
  },
  avatarRing: {
    width: 100, height: 100, borderRadius: 50, borderWidth: 3, borderColor: C.primary,
    justifyContent: 'center', alignItems: 'center', marginBottom: 16,
  },
  avatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: C.primary, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 32, fontWeight: '900', color: '#000' },
  profileName: { fontSize: 24, fontWeight: '900', color: C.text, letterSpacing: -0.5, marginBottom: 8 },
  activityBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: C.primary, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20,
  },
  activityBadgeText: { fontSize: 12, fontWeight: '800', color: '#000' },

  statsStrip: {
    flexDirection: 'row', backgroundColor: C.card, borderRadius: 24, marginHorizontal: 16,
    padding: 18, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 12, elevation: 3,
  },
  statsItem: { flex: 1, alignItems: 'center' },
  statsVal: { fontSize: 24, fontWeight: '900' },
  statsLab: { color: C.textSec, fontSize: 11, fontWeight: '600', marginTop: 4, textTransform: 'uppercase' },
  statsDivider: { width: 1, backgroundColor: C.border, marginVertical: 4 },

  bmiCard: {
    flexDirection: 'row', backgroundColor: C.card, borderRadius: 24, padding: 20,
    marginHorizontal: 16, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 12, elevation: 3,
    alignItems: 'center',
  },
  bmiLeft: { flex: 1, gap: 8 },
  bmiCardLabel: { color: C.textSec, fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  bmiVal: { fontSize: 48, fontWeight: '900', letterSpacing: -1 },
  bmiStatusBadge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  bmiStatusText: { fontSize: 13, fontWeight: '800' },
  bmiScale: { gap: 8 },
  bmiRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bmiDot: { width: 10, height: 10, borderRadius: 5 },
  bmiRowText: { color: C.textSec, fontSize: 12, fontWeight: '600' },

  sectionTitle: { fontSize: 18, fontWeight: '800', color: C.text, marginHorizontal: 16, marginBottom: 12 },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 16, marginBottom: 24 },
  infoCard: {
    width: (width - 44) / 2, backgroundColor: C.card, borderRadius: 22, padding: 18, gap: 6,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 10, elevation: 3,
  },
  infoIcon: { width: 40, height: 40, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  infoLabel: { color: C.textSec, fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.3 },
  infoValue: { color: C.text, fontSize: 18, fontWeight: '800' },

  editBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: C.primary, paddingVertical: 16, borderRadius: 20, marginHorizontal: 16, marginBottom: 12,
    shadowColor: C.primary, shadowOpacity: 0.3, shadowRadius: 10, elevation: 5,
  },
  editBtnText: { color: '#000', fontWeight: '800', fontSize: 16 },

  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#FFF0F0', paddingVertical: 16, borderRadius: 20, marginHorizontal: 16,
    borderWidth: 1, borderColor: '#FECACA',
  },
  logoutBtnText: { color: '#FF6B6B', fontWeight: '800', fontSize: 16 },
});
