import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function IndexScreen() {
  const logoScale = useRef(new Animated.Value(0.7)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const dotAnim1 = useRef(new Animated.Value(0)).current;
  const dotAnim2 = useRef(new Animated.Value(0)).current;
  const dotAnim3 = useRef(new Animated.Value(0)).current;
  const bgAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let mounted = true;

    // Entrance animation
    Animated.parallel([
      Animated.spring(logoScale, { toValue: 1, friction: 6, tension: 50, useNativeDriver: true }),
      Animated.timing(logoOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(bgAnim, { toValue: 1, duration: 800, useNativeDriver: false }),
    ]).start();

    // Bouncing dots
    const dot = (anim: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, { toValue: -10, duration: 400, delay, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0, duration: 400, useNativeDriver: true }),
          Animated.delay(400),
        ])
      );
    dot(dotAnim1, 0).start();
    dot(dotAnim2, 150).start();
    dot(dotAnim3, 300).start();

    // Auth check
    const timer = setTimeout(async () => {
      if (!mounted) return;
      try {
        const { getCurrentUserSession } = await import('@/database/pinecone');
        const email = await getCurrentUserSession();
        if (!mounted) return;
        if (email) {
          const { initDB } = await import('@/database/db');
          await initDB(email);
          const { getUserProfile } = await import('@/database/pinecone');
          const profile = await getUserProfile(email);
          if (profile.onboarded === 1) {
            router.replace('/(tabs)');
          } else {
            router.replace('/onboarding');
          }
        } else {
          router.replace('/login');
        }
      } catch {
        router.replace('/login');
      }
    }, 2200);

    return () => { mounted = false; clearTimeout(timer); };
  }, []);

  return (
    <View style={styles.container}>
      {/* Animated blobs */}
      <Animated.View style={[styles.blobTL, { opacity: bgAnim }]} />
      <Animated.View style={[styles.blobBR, { opacity: bgAnim }]} />

      {/* Logo */}
      <Animated.View style={[styles.logoWrap, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}>
        <View style={styles.logoBox}>
          <Ionicons name="flash" size={44} color="#000" />
        </View>
        <Text style={styles.appName}>FitTrack</Text>
        <Text style={styles.appPro}>PRO</Text>
      </Animated.View>

      {/* Loading dots */}
      <View style={styles.dotsRow}>
        {[dotAnim1, dotAnim2, dotAnim3].map((anim, i) => (
          <Animated.View key={i} style={[styles.dot, { transform: [{ translateY: anim }] }]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F0', justifyContent: 'center', alignItems: 'center' },
  blobTL: {
    position: 'absolute', top: -60, left: -60,
    width: 240, height: 240, borderRadius: 120,
    backgroundColor: '#D4FF00', opacity: 0.3,
  },
  blobBR: {
    position: 'absolute', bottom: -80, right: -80,
    width: 300, height: 300, borderRadius: 150,
    backgroundColor: '#D4FF00', opacity: 0.15,
  },
  logoWrap: { alignItems: 'center', marginBottom: 60 },
  logoBox: {
    width: 96, height: 96, borderRadius: 36,
    backgroundColor: '#D4FF00', justifyContent: 'center', alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#D4FF00', shadowOpacity: 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 12,
  },
  appName: { fontSize: 40, fontWeight: '900', color: '#1A1A1A', letterSpacing: -1 },
  appPro: { fontSize: 16, fontWeight: '700', color: '#7A7A7A', letterSpacing: 4, marginTop: 4 },
  dotsRow: { flexDirection: 'row', gap: 8, position: 'absolute', bottom: 80 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#D4FF00' },
});
