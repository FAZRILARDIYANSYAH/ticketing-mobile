import { GestureHandlerRootView } from 'react-native-gesture-handler';
import React, { useEffect, useRef } from 'react';
import {
  Stack,
  useRouter,
  useSegments,
  useRootNavigationState,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  View,
  Image,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { COLORS } from '../constants/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const {
    user,
    isAuthenticated,
    isLoading,
    hasCompletedOnboarding,
  } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const rootNavigationState = useRootNavigationState();
  const splashHiddenRef = useRef(false);

  const hideSplashOnce = () => {
    if (!splashHiddenRef.current) {
      splashHiddenRef.current = true;
      SplashScreen.hideAsync().catch(() => {});
    }
  };

  // Safety fallback agar native splash screen tidak pernah nyangkut
  useEffect(() => {
    const fallbackTimer = setTimeout(() => {
      hideSplashOnce();
    }, 2500);
    return () => clearTimeout(fallbackTimer);
  }, []);

  useEffect(() => {
    if (!rootNavigationState?.key || isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const currentAuthScreen = inAuthGroup ? segments[1] : undefined;
    const isAllowedUser = Boolean(
      isAuthenticated && user && user.role === 'user'
    );

    // 1. Sudah login sebagai user -> arahkan keluar dari grup (auth) menuju halaman utama
    if (isAllowedUser) {
      if (inAuthGroup) {
        router.replace('/(drawer)/(tabs)' as any);
        return;
      }
      hideSplashOnce();
      return;
    }

    // 2. Belum login & onboarding belum selesai -> paksa tampilkan halaman onboarding
    if (!hasCompletedOnboarding) {
      if (currentAuthScreen !== 'onboarding') {
        router.replace('/(auth)/onboarding' as any);
        return;
      }
      hideSplashOnce();
      return;
    }

    // 3. Belum login & onboarding sudah selesai -> arahkan ke login (kecuali sedang di login/register)
    if (!inAuthGroup || currentAuthScreen === 'onboarding') {
      router.replace('/(auth)/login' as any);
      return;
    }

    hideSplashOnce();
  }, [
    isAuthenticated,
    user,
    isLoading,
    hasCompletedOnboarding,
    segments,
    rootNavigationState?.key,
    router,
  ]);

  if (isLoading) {
    return (
      <View style={styles.splashLoadingContainer}>
        <Image
          source={require('../../assets/images/logo-tix.png')}
          style={styles.splashLogo}
          resizeMode="contain"
        />
        <ActivityIndicator
          size="small"
          color={COLORS.primary}
          style={{ marginTop: 24 }}
        />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(drawer)" options={{ headerShown: false }} />
      <Stack.Screen name="events/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="checkout/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="ticket/[id]" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <RootNavigator />
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  splashLoadingContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashLogo: {
    width: 180,
    height: 80,
  },
});
