import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  SafeAreaView, ScrollView, KeyboardAvoidingView, Platform,
  Dimensions, Animated,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getCurrentUserSession, getUserProfile, saveUserProfile, setCurrentUserSession } from '@/database/pinecone';

const { width } = Dimensions.get('window');

const COLORS = {
  bg: '#F9FAFB', card: '#FFFFFF', element: '#FFFFFF',
  border: '#E5E7EB', primary: '#D4FF00', secondary: '#111827',
  text: '#111827', textSec: '#6B7280',
};



const ACTIVITY_LEVELS = [
  { id: 'sedentary', label: 'Sedentary', desc: 'Little or no exercise' },
  { id: 'light', label: 'Light', desc: '1–3 days/week' },
  { id: 'moderate', label: 'Moderate', desc: '3–5 days/week' },
  { id: 'active', label: 'Active', desc: '6–7 days/week' },
  { id: 'very_active', label: 'Very Active', desc: 'Athlete/hard labour' },
];

export default function OnboardingScreen() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');

  const [activity, setActivity] = useState('');
  const [saving, setSaving] = useState(false);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const totalSteps = 4;

  const animateStep = (next: number) => {
    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start();
    setTimeout(() => setStep(next), 180);
  };

  const goNext = () => {
    if (step < totalSteps - 1) animateStep(step + 1);
  };

  const goBack = () => {
    if (step > 0) animateStep(step - 1);
  };

  const handleLogout = async () => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm('Are you sure you want to log out and go to the Login screen?');
      if (confirmed) {
        await setCurrentUserSession(null);
        const { initDB } = await import('@/database/db');
        await initDB(null);
        router.replace('/login');
      }
      return;
    }
    await setCurrentUserSession(null);
    const { initDB } = await import('@/database/db');
    await initDB(null);
    router.replace('/login');
  };

  const canProceed = () => {
    if (step === 0) return name.trim().length >= 2;
    if (step === 1) return age.trim() !== '' && Number(age) > 0 && Number(age) < 120;
    if (step === 2) return weight.trim() !== '' && height.trim() !== '';
    if (step === 3) return activity !== '';
    return false;
  };

  const handleFinish = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const email = await getCurrentUserSession();
      if (!email) {
        router.replace('/login');
        return;
      }
      
      const profile = await getUserProfile(email);
      profile.name = name.trim();
      profile.age = Number(age);
      profile.weight = Number(weight);
      profile.height = Number(height);

      profile.activity = activity;
      profile.onboarded = 1;
      
      const success = await saveUserProfile(profile);
      if (success) {
        router.replace('/(tabs)');
      } else {
        console.error('[Onboarding] Failed to save profile to Pinecone');
        setSaving(false);
      }
    } catch (e) {
      console.error('[Onboarding] Save error:', e);
      setSaving(false);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <View style={styles.stepContainer}>
            <Text style={styles.stepIcon}>👋</Text>
            <Text style={styles.stepTitle}>What's your name?</Text>
            <Text style={styles.stepSub}>We'll personalise your experience.</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your name"
              placeholderTextColor={COLORS.textSec}
              value={name}
              onChangeText={setName}
              autoFocus
              returnKeyType="next"
              onSubmitEditing={() => canProceed() && goNext()}
            />
          </View>
        );
      case 1:
        return (
          <View style={styles.stepContainer}>
            <Text style={styles.stepIcon}>🎂</Text>
            <Text style={styles.stepTitle}>How old are you?</Text>
            <Text style={styles.stepSub}>Age helps us calculate calories accurately.</Text>
            <TextInput
              style={styles.input}
              placeholder="Age (years)"
              placeholderTextColor={COLORS.textSec}
              value={age}
              onChangeText={setAge}
              keyboardType="numeric"
              autoFocus
              returnKeyType="next"
              onSubmitEditing={() => canProceed() && goNext()}
            />
          </View>
        );
      case 2:
        return (
          <View style={styles.stepContainer}>
            <Text style={styles.stepIcon}>⚖️</Text>
            <Text style={styles.stepTitle}>Your body stats</Text>
            <Text style={styles.stepSub}>Used to calculate BMI & calorie goals.</Text>
            <TextInput
              style={[styles.input, { marginBottom: 12 }]}
              placeholder="Weight (kg)"
              placeholderTextColor={COLORS.textSec}
              value={weight}
              onChangeText={setWeight}
              keyboardType="decimal-pad"
            />
            <TextInput
              style={styles.input}
              placeholder="Height (cm)"
              placeholderTextColor={COLORS.textSec}
              value={height}
              onChangeText={setHeight}
              keyboardType="decimal-pad"
            />
          </View>
        );
      case 3:
        return (
          <View style={styles.stepContainer}>
            <Text style={styles.stepIcon}>🏃</Text>
            <Text style={styles.stepTitle}>Activity level</Text>
            <Text style={styles.stepSub}>How active are you on a typical week?</Text>
            <View style={{ gap: 10, marginTop: 8 }}>
              {ACTIVITY_LEVELS.map(a => (
                <TouchableOpacity
                  key={a.id}
                  style={[
                    styles.activityOption,
                    activity === a.id && { borderColor: COLORS.primary, backgroundColor: COLORS.primary + '18' },
                  ]}
                  onPress={() => setActivity(a.id)}
                  activeOpacity={0.8}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.activityLabel, activity === a.id && { color: COLORS.primary }]}>
                      {a.label}
                    </Text>
                    <Text style={styles.activityDesc}>{a.desc}</Text>
                  </View>
                  {activity === a.id && (
                    <Ionicons name="checkmark-circle" size={22} color={COLORS.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Progress bar */}
      <View style={styles.progressBar}>
        {Array.from({ length: totalSteps }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.progressDot,
              i <= step && { backgroundColor: COLORS.primary },
            ]}
          />
        ))}
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo & Logout */}
          <View style={styles.headerContainer}>
            <View style={styles.logoRow}>
              <View style={styles.logoIcon}>
                <Ionicons name="flash" size={22} color="#000" />
              </View>
              <Text style={styles.logoText}>FitTrack Pro</Text>
            </View>
            <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
              <Text style={styles.logoutText}>Log Out</Text>
            </TouchableOpacity>
          </View>

          <Animated.View style={{ opacity: fadeAnim }}>
            {renderStep()}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom navigation */}
      <View style={styles.bottomNav}>
        {step > 0 ? (
          <TouchableOpacity style={styles.backBtn} onPress={goBack}>
            <Ionicons name="arrow-back" size={20} color={COLORS.textSec} />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
        ) : (
          <View />
        )}

        {step < totalSteps - 1 ? (
          <TouchableOpacity
            style={[styles.nextBtn, !canProceed() && styles.nextBtnDisabled]}
            onPress={goNext}
            disabled={!canProceed()}
          >
            <Text style={styles.nextText}>Continue</Text>
            <Ionicons name="arrow-forward" size={20} color="#000" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.nextBtn, (!canProceed() || saving) && styles.nextBtnDisabled]}
            onPress={handleFinish}
            disabled={!canProceed() || saving}
          >
            <Text style={styles.nextText}>{saving ? 'Saving…' : "Let's Go! 🚀"}</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  progressBar: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
  },
  progressDot: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.element,
  },
  scrollContent: { flexGrow: 1, padding: 24, paddingBottom: 20 },
  headerContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 40, marginTop: 8 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoIcon: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: COLORS.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  logoText: { color: COLORS.text, fontSize: 20, fontWeight: '700' },
  logoutBtn: { padding: 8 },
  logoutText: { color: '#FF6B6B', fontSize: 14, fontWeight: '600' },
  stepContainer: { flex: 1 },
  stepIcon: { fontSize: 48, marginBottom: 16 },
  stepTitle: { color: COLORS.text, fontSize: 26, fontWeight: '800', marginBottom: 8, lineHeight: 34 },
  stepSub: { color: COLORS.textSec, fontSize: 15, marginBottom: 28, lineHeight: 22 },
  input: {
    backgroundColor: COLORS.element,
    color: COLORS.text,
    borderRadius: 24, // pill shaped
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 60,
    paddingHorizontal: 20,
    fontSize: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 4,
  },
  optionCard: {
    width: (width - 48 - 12) / 2,
    padding: 20,
    borderRadius: 16,
    backgroundColor: COLORS.element,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: 10,
  },
  optionLabel: { color: COLORS.textSec, fontSize: 14, fontWeight: '600', textAlign: 'center' },
  activityOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
    backgroundColor: COLORS.element,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  activityLabel: { color: COLORS.text, fontSize: 15, fontWeight: '800', marginBottom: 2 },
  activityDesc: { color: COLORS.textSec, fontSize: 13, opacity: 0.9 },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    paddingBottom: Platform.OS === 'android' ? 28 : 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  backText: { color: COLORS.textSec, fontSize: 16 },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 30, // pill shape
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  nextBtnDisabled: { opacity: 0.4 },
  nextText: { color: '#000000', fontSize: 16, fontWeight: '800' },
});
