import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  SafeAreaView, KeyboardAvoidingView, Platform, Animated,
  ActivityIndicator, Dimensions
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const btnScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, friction: 8, tension: 40, useNativeDriver: true }),
      Animated.spring(logoScale, { toValue: 1, friction: 5, tension: 40, useNativeDriver: true }),
    ]).start();
  }, []);

  const handleLogin = async () => {
    if (!email.trim().includes('@')) { setError('Please enter a valid email'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters'); return; }
    setError('');
    setLoading(true);
    Animated.spring(btnScale, { toValue: 0.96, useNativeDriver: true }).start();
    try {
      const { getUserProfile, setCurrentUserSession } = await import('@/database/pinecone');
      const lowerEmail = email.toLowerCase().trim();
      const profile = await getUserProfile(lowerEmail);
      await setCurrentUserSession(lowerEmail);
      const { initDB } = await import('@/database/db');
      await initDB(lowerEmail);
      setLoading(false);
      Animated.spring(btnScale, { toValue: 1, useNativeDriver: true }).start();
      if (profile.onboarded === 1) {
        router.replace('/(tabs)');
      } else {
        router.replace('/onboarding');
      }
    } catch (e) {
      setError('Login failed. Please try again.');
      setLoading(false);
      Animated.spring(btnScale, { toValue: 1, useNativeDriver: true }).start();
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Background blobs */}
      <View style={styles.blobTop} />
      <View style={styles.blobBottom} />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <Animated.View style={[styles.inner, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>

          {/* Logo */}
          <Animated.View style={[styles.logoArea, { transform: [{ scale: logoScale }] }]}>
            <View style={styles.logoBox}>
              <Ionicons name="flash" size={36} color="#000" />
            </View>
            <Text style={styles.appName}>FitTrack<Text style={styles.appNamePro}> Pro</Text></Text>
            <Text style={styles.tagline}>Your premium fitness companion</Text>
          </Animated.View>

          {/* Form */}
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Welcome back 👋</Text>
            <Text style={styles.formSub}>Sign in to continue your journey</Text>

            {/* Email */}
            <View style={[styles.inputWrap, focusedField === 'email' && styles.inputFocused]}>
              <Ionicons name="mail-outline" size={20} color={focusedField === 'email' ? '#D4FF00' : '#9CA3AF'} />
              <TextInput
                style={styles.input}
                placeholder="Email address"
                placeholderTextColor="#9CA3AF"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
              />
            </View>

            {/* Password */}
            <View style={[styles.inputWrap, focusedField === 'password' && styles.inputFocused]}>
              <Ionicons name="lock-closed-outline" size={20} color={focusedField === 'password' ? '#D4FF00' : '#9CA3AF'} />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="#9CA3AF"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPass}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
              />
              <TouchableOpacity onPress={() => setShowPass(!showPass)}>
                <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={20} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            {/* Error */}
            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={16} color="#FF6B6B" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {/* Button */}
            <Animated.View style={{ transform: [{ scale: btnScale }] }}>
              <TouchableOpacity
                style={[styles.loginBtn, loading && { opacity: 0.8 }]}
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color="#000" />
                ) : (
                  <>
                    <Text style={styles.loginBtnText}>Sign In</Text>
                    <Ionicons name="arrow-forward" size={20} color="#000" />
                  </>
                )}
              </TouchableOpacity>
            </Animated.View>

            <Text style={styles.hint}>No account? Just enter your email and a password to create one.</Text>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F5F5F0' },
  blobTop: {
    position: 'absolute', top: -80, right: -80,
    width: 260, height: 260, borderRadius: 130,
    backgroundColor: '#D4FF00', opacity: 0.25,
  },
  blobBottom: {
    position: 'absolute', bottom: -60, left: -60,
    width: 200, height: 200, borderRadius: 100,
    backgroundColor: '#D4FF00', opacity: 0.15,
  },
  inner: { flex: 1, paddingHorizontal: 24, justifyContent: 'center' },
  logoArea: { alignItems: 'center', marginBottom: 32 },
  logoBox: {
    width: 76, height: 76, borderRadius: 28,
    backgroundColor: '#D4FF00', justifyContent: 'center', alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#D4FF00', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 10,
  },
  appName: { fontSize: 32, fontWeight: '900', color: '#1A1A1A', letterSpacing: -0.5 },
  appNamePro: { color: '#7A7A7A', fontWeight: '400' },
  tagline: { color: '#7A7A7A', fontSize: 14, marginTop: 4 },
  formCard: {
    backgroundColor: '#FFFFFF', borderRadius: 32, padding: 28,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 24, shadowOffset: { width: 0, height: 8 }, elevation: 8,
  },
  formTitle: { fontSize: 22, fontWeight: '900', color: '#1A1A1A', marginBottom: 4 },
  formSub: { color: '#7A7A7A', fontSize: 14, marginBottom: 24 },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#F5F5F0', borderRadius: 18, paddingHorizontal: 16, height: 58,
    marginBottom: 14, borderWidth: 2, borderColor: 'transparent',
  },
  inputFocused: { borderColor: '#D4FF00', backgroundColor: '#FDFFF0' },
  input: { flex: 1, color: '#1A1A1A', fontSize: 15 },
  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#FFF0F0', borderRadius: 12, padding: 12, marginBottom: 14,
  },
  errorText: { color: '#FF6B6B', fontSize: 13, fontWeight: '600', flex: 1 },
  loginBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    backgroundColor: '#D4FF00', borderRadius: 18, height: 58, marginBottom: 16,
    shadowColor: '#D4FF00', shadowOpacity: 0.4, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  loginBtnText: { color: '#000', fontWeight: '900', fontSize: 17 },
  hint: { color: '#9CA3AF', fontSize: 12, textAlign: 'center', lineHeight: 18 },
});
