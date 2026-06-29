import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  SafeAreaView, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getDB } from '@/database/db';

const C = {
  bg: '#F2F4F7', card: '#FFFFFF', element: '#F9FAFB',
  border: '#E5E7EB', primary: '#00D084', secondary: '#0EA5E9',
  text: '#111827', textSec: '#6B7280',
};

const ACTIVITY_TYPES = [
  { label: 'Running', icon: 'walk', color: '#00FF66' },
  { label: 'Cycling', icon: 'bicycle', color: '#00E5FF' },
  { label: 'Gym Workout', icon: 'barbell', color: '#FF6B6B' },
  { label: 'Swimming', icon: 'water', color: '#4D96FF' },
  { label: 'Walking', icon: 'footsteps', color: '#A78BFA' },
  { label: 'Yoga', icon: 'body', color: '#FF9F43' },
  { label: 'HIIT', icon: 'flash', color: '#FFD700' },
  { label: 'Other', icon: 'fitness', color: '#94A3B8' },
];

export default function AddActivityScreen() {
  const [type, setType] = useState('');
  const [duration, setDuration] = useState('');
  const [distance, setDistance] = useState('');
  const [calories, setCalories] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const selectedType = ACTIVITY_TYPES.find(a => a.label === type);

  const handleSave = async () => {
    if (!type) { setError('Please select an activity type.'); return; }
    if (!duration || Number(duration) <= 0) { setError('Please enter a valid duration.'); return; }
    setError('');
    setSaving(true);

    try {
      const db = getDB();
      const icon = selectedType?.icon || 'barbell';
      const kcal = calories ? Number(calories) : Math.round(Number(duration) * 7); // rough estimate
      await db.runAsync(
        'INSERT INTO activities (type, duration, distance, calories, date, notes, icon) VALUES (?,?,?,?,?,?,?)',
        [
          type,
          Number(duration),
          distance ? Number(distance) : 0,
          kcal,
          new Date().toString(),
          notes.trim(),
          icon,
        ]
      );
      router.back();
    } catch (e) {
      console.error('[AddActivity] save error:', e);
      setError('Failed to save. Please try again.');
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={C.textSec} />
            </TouchableOpacity>
            <Text style={styles.title}>Log Workout</Text>
            <View style={{ width: 36 }} />
          </View>

          {/* Type grid */}
          <Text style={styles.label}>Activity Type</Text>
          <View style={styles.typeGrid}>
            {ACTIVITY_TYPES.map(a => (
              <TouchableOpacity
                key={a.label}
                style={[
                  styles.typeCard,
                  type === a.label && { borderColor: a.color, backgroundColor: a.color + '18' },
                ]}
                onPress={() => setType(a.label)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={a.icon as any}
                  size={22}
                  color={type === a.label ? a.color : C.textSec}
                />
                <Text style={[styles.typeLabel, type === a.label && { color: a.color }]}>
                  {a.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Duration & Distance row */}
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Duration (min) *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 30"
                placeholderTextColor={C.textSec}
                value={duration}
                onChangeText={setDuration}
                keyboardType="numeric"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Distance (km)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 5"
                placeholderTextColor={C.textSec}
                value={distance}
                onChangeText={setDistance}
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          {/* Calories */}
          <Text style={styles.label}>Calories Burned (kcal)</Text>
          <TextInput
            style={styles.input}
            placeholder="Leave blank for auto-estimate"
            placeholderTextColor={C.textSec}
            value={calories}
            onChangeText={setCalories}
            keyboardType="numeric"
          />

          {/* Notes */}
          <Text style={styles.label}>Notes</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="How did it feel? (optional)"
            placeholderTextColor={C.textSec}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <TouchableOpacity
            style={[styles.saveBtn, saving && { opacity: 0.5 }]}
            onPress={handleSave}
            disabled={saving}
          >
            <Ionicons name="checkmark-circle" size={22} color="#000" />
            <Text style={styles.saveBtnText}>{saving ? 'Saving…' : 'Save Workout'}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 28,
  },
  closeBtn: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: C.element, justifyContent: 'center', alignItems: 'center',
  },
  title: { color: C.text, fontSize: 18, fontWeight: '800' },
  label: { color: C.textSec, fontSize: 13, fontWeight: '600', marginBottom: 8, marginTop: 16 },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  typeCard: {
    width: '22%', minWidth: 76,
    padding: 12, borderRadius: 14,
    backgroundColor: C.element, borderWidth: 2,
    borderColor: C.border, alignItems: 'center', gap: 6,
  },
  typeLabel: { color: C.textSec, fontSize: 11, fontWeight: '600', textAlign: 'center' },
  row: { flexDirection: 'row', gap: 12 },
  input: {
    backgroundColor: C.element, color: C.text,
    borderRadius: 14, borderWidth: 1, borderColor: C.border,
    height: 52, paddingHorizontal: 16, fontSize: 15,
  },
  textArea: { height: 90, paddingTop: 14 },
  error: { color: '#FF4C4C', fontSize: 13, marginTop: 12 },
  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 10, backgroundColor: C.primary, borderRadius: 16,
    height: 56, marginTop: 24,
  },
  saveBtnText: { color: '#000', fontSize: 17, fontWeight: '800' },
});
