import { Stack } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { useEffect, useState } from 'react';
import * as SplashScreen from 'expo-splash-screen';

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        const { getCurrentUserSession } = await import('@/database/pinecone');
        const { initDB } = await import('@/database/db');
        const sessionEmail = await getCurrentUserSession();
        
        await initDB(sessionEmail);
      } catch (error) {
        console.error('[Layout] Init error:', error);
      } finally {
        setReady(true);
        // Hide the splash screen once we are ready to render the root layout
        await SplashScreen.hideAsync();
      }
    };
    init();
  }, []);

  if (!ready) {
    return null; // Keep the native splash screen visible
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F2F4F7' } }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="onboarding" />

      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="add-activity" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
    </Stack>
  );
}
