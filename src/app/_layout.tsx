import { GestureHandlerRootView } from 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View, Image, ActivityIndicator, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SplashScreen from 'expo-splash-screen';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { COLORS } from '../constants/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const rootNavigationState = useRootNavigationState();

  useEffect(() => {
    // Sembunyikan native splash screen setelah aplikasi dimuat
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  useEffect(() => {
    if (!rootNavigationState?.key || isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const isAllowedUser = Boolean(isAuthenticated && user && user.role === 'user');

    if (!isAllowedUser && !inAuthGroup) {
      // Jika belum login: arahkan ke login jika sudah pernah onboarding, atau ke onboarding jika pertama kali
      AsyncStorage.getItem('@tixgoo_onboarding_done')
        .then((seen) => {
          if (seen === 'true') {
            router.replace('/(auth)/login' as any);
          } else {
            router.replace('/(auth)/onboarding' as any);
          }
        })
        .catch(() => {
          router.replace('/(auth)/login' as any);
        });
    } else if (isAllowedUser && inAuthGroup) {
      // Sudah login sebagai user: Alihkan ke main tabs
      router.replace('/(drawer)/(tabs)' as any);
    }
  }, [isAuthenticated, user, isLoading, segments, rootNavigationState?.key, router]);

  if (isLoading) {
    return (
      <View style={styles.splashLoadingContainer}>
        <Image
          source={require('../../assets/images/logo-tix.png')}
          style={styles.splashLogo}
          resizeMode="contain"
        />
        <ActivityIndicator size="small" color={COLORS.primary} style={{ marginTop: 24 }} />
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
