import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  ImageSourcePropType,
  StyleSheet,
  TouchableOpacity,
  Animated,
  PanResponder,
  useWindowDimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, ArrowLeft } from 'lucide-react-native';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOWS } from '../../constants/theme';

interface OnboardingStep {
  title: string;
  subtitle: string;
  image: ImageSourcePropType;
  badge: string;
}

const STEPS: OnboardingStep[] = [
  {
    title: 'Jelajahi Konser Favorit',
    subtitle:
      'Temukan jadwal konser dan festival musik dari musisi idamanmu di berbagai kota dengan informasi resmi.',
    image: require('../../../assets/images/onboarding-explore.png'),
    badge: 'Konser & Festival',
  },
  {
    title: 'Transaksi Cepat & Aman',
    subtitle:
      'Pesan tiket resmi tanpa calo dengan metode pembayaran digital instan dan verifikasi terjamin.',
    image: require('../../../assets/images/onboarding-payment.png'),
    badge: 'Pembayaran Resmi',
  },
  {
    title: 'E-Ticket di Genggaman',
    subtitle:
      'Tiket digital tersimpan rapi di smartphone-mu. Cukup scan kode QR di pintu masuk venue konser.',
    image: require('../../../assets/images/onboarding-ticket.png'),
    badge: 'Scan & Masuk',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  // State untuk splash awal (hanya logo animasi)
  const [isSplashing, setIsSplashing] = useState(true);
  const [currentStep, setCurrentStep] = useState(0);
  const currentStepRef = useRef(0);

  // Animasi Splash Logo
  const splashLogoOpacity = useRef(new Animated.Value(0)).current;
  const splashLogoScale = useRef(new Animated.Value(0.85)).current;
  const splashContainerOpacity = useRef(new Animated.Value(1)).current;

  // Animasi Pergantian Langkah Onboarding
  const stepFadeAnim = useRef(new Animated.Value(1)).current;
  const stepSlideXAnim = useRef(new Animated.Value(0)).current;
  const imageScaleAnim = useRef(new Animated.Value(1)).current;

  const runStepAnimation = useCallback((direction: 1 | -1 = 1) => {
    stepFadeAnim.setValue(0);
    stepSlideXAnim.setValue(direction * 24);
    imageScaleAnim.setValue(0.94);

    Animated.parallel([
      Animated.timing(stepFadeAnim, {
        toValue: 1,
        duration: 320,
        useNativeDriver: true,
      }),
      Animated.timing(stepSlideXAnim, {
        toValue: 0,
        duration: 320,
        useNativeDriver: true,
      }),
      Animated.spring(imageScaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 45,
        useNativeDriver: true,
      }),
    ]).start();
  }, [imageScaleAnim, stepFadeAnim, stepSlideXAnim]);

  useEffect(() => {
    currentStepRef.current = currentStep;
  }, [currentStep]);

  useEffect(() => {
    // 1. Munculkan animasi logo splash awal
    Animated.parallel([
      Animated.timing(splashLogoOpacity, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(splashLogoScale, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();

    // 2. Setelah 1.8 detik, fade out splash logo lalu tampilkan langkah-langkah onboarding
    const splashTimer = setTimeout(() => {
      Animated.timing(splashContainerOpacity, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }).start(() => {
        setIsSplashing(false);
        runStepAnimation(1);
      });
    }, 1800);

    return () => clearTimeout(splashTimer);
  }, [runStepAnimation, splashContainerOpacity, splashLogoOpacity, splashLogoScale]);

  const goToLogin = useCallback(async () => {
    try {
      await AsyncStorage.setItem('@tixgoo_onboarding_done', 'true');
    } catch {}
    router.replace('/(auth)/login' as any);
  }, [router]);

  const goToStep = useCallback(
    (nextIndex: number) => {
      if (nextIndex < 0 || nextIndex >= STEPS.length || nextIndex === currentStepRef.current) {
        return;
      }
      const direction: 1 | -1 = nextIndex > currentStepRef.current ? 1 : -1;
      currentStepRef.current = nextIndex;
      setCurrentStep(nextIndex);
      runStepAnimation(direction);
    },
    [runStepAnimation],
  );

  const handleNext = useCallback(() => {
    if (currentStepRef.current < STEPS.length - 1) {
      goToStep(currentStepRef.current + 1);
    } else {
      goToLogin();
    }
  }, [goToLogin, goToStep]);

  const handlePrev = useCallback(() => {
    if (currentStepRef.current > 0) {
      goToStep(currentStepRef.current - 1);
    }
  }, [goToStep]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) =>
        Math.abs(gestureState.dx) > 16 && Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.4,
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx < -45 && currentStepRef.current < STEPS.length - 1) {
          goToStep(currentStepRef.current + 1);
        } else if (gestureState.dx > 45 && currentStepRef.current > 0) {
          goToStep(currentStepRef.current - 1);
        }
      },
    }),
  ).current;

  const isLastStep = currentStep === STEPS.length - 1;
  const stepData = STEPS[currentStep];

  // Ukuran ilustrasi responsif mengikuti layar mobile
  const illustrationWidth = Math.min(width - SPACING.xl * 2, 310);
  const illustrationHeight = Math.min(Math.max(height * 0.34, 210), 275);

  // ==========================================
  // VIEW 1: SPLASH LOGO ANIMASI AWAL
  // ==========================================
  if (isSplashing) {
    return (
      <Animated.View style={[styles.splashContainer, { opacity: splashContainerOpacity }]}>
        <StatusBar style="dark" />
        <Animated.View
          style={[
            styles.splashLogoBox,
            {
              opacity: splashLogoOpacity,
              transform: [{ scale: splashLogoScale }],
            },
          ]}
        >
          <Image
            source={require('../../../assets/images/logo-tix.png')}
            style={styles.splashLogo}
            resizeMode="contain"
          />
        </Animated.View>
      </Animated.View>
    );
  }

  // ==========================================
  // VIEW 2: LANGKAH ONBOARDING BERSIH & ANIMATIF
  // ==========================================
  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <StatusBar style="dark" />

      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.topLogoContainer}>
          <Image
            source={require('../../../assets/images/logo-tix.png')}
            style={styles.smallLogo}
            resizeMode="contain"
          />
        </View>

        {!isLastStep ? (
          <TouchableOpacity
            style={styles.skipBtn}
            onPress={goToLogin}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={styles.skipText}>Lewati</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.skipPlaceholder} />
        )}
      </View>

      {/* Main Step Content with Illustration & Smooth Animation */}
      <View style={styles.contentBody} {...panResponder.panHandlers}>
        <Animated.View
          style={[
            styles.animatedStepCard,
            {
              opacity: stepFadeAnim,
              transform: [{ translateX: stepSlideXAnim }],
            },
          ]}
        >
          {/* Illustration Container */}
          <Animated.View
            style={[
              styles.illustrationWrapper,
              {
                width: illustrationWidth,
                height: illustrationHeight,
                transform: [{ scale: imageScaleAnim }],
              },
            ]}
          >
            <Image
              source={stepData.image}
              style={styles.illustrationImage}
              resizeMode="contain"
            />
          </Animated.View>

          {/* Text Block */}
          <View style={styles.textBlock}>
            <View style={styles.badgePill}>
              <Text style={styles.badgeText}>{stepData.badge}</Text>
            </View>

            <Text style={styles.stepTitle}>{stepData.title}</Text>
            <Text style={styles.stepSubtitle}>{stepData.subtitle}</Text>
          </View>
        </Animated.View>
      </View>

      {/* Bottom Navigation Controls */}
      <View style={styles.footer}>
        {/* Pagination Dots */}
        <View style={styles.paginationDots}>
          {STEPS.map((_, index) => {
            const isActive = index === currentStep;
            return (
              <TouchableOpacity
                key={index}
                onPress={() => goToStep(index)}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                style={[
                  styles.dot,
                  isActive ? styles.dotActive : styles.dotInactive,
                ]}
              />
            );
          })}
        </View>

        {/* Buttons Row */}
        <View style={styles.buttonRow}>
          {currentStep > 0 && (
            <TouchableOpacity
              style={styles.prevBtn}
              onPress={handlePrev}
              activeOpacity={0.7}
            >
              <ArrowLeft size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.nextBtn, currentStep === 0 && styles.nextBtnFull]}
            onPress={handleNext}
            activeOpacity={0.88}
          >
            <Text style={styles.nextBtnText}>
              {isLastStep ? 'Mulai Sekarang' : 'Lanjut'}
            </Text>
            <ArrowRight size={18} color="#ffffff" style={styles.nextBtnIcon} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Splash Screen Styles
  splashContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashLogoBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashLogo: {
    width: 220,
    height: 90,
  },

  // Onboarding Screen Styles
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm,
    height: 54,
  },
  topLogoContainer: {
    justifyContent: 'center',
  },
  smallLogo: {
    width: 102,
    height: 30,
  },
  skipBtn: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.slate50,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  skipPlaceholder: {
    width: 68,
  },
  skipText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  contentBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  animatedStepCard: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  illustrationWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  illustrationImage: {
    width: '100%',
    height: '100%',
  },
  textBlock: {
    width: '100%',
    maxWidth: 330,
    alignItems: 'center',
  },
  badgePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.accentLight,
    borderWidth: 1,
    borderColor: '#dbeafe',
    marginBottom: SPACING.md,
  },
  badgeText: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
    color: COLORS.accent,
    letterSpacing: 0.3,
  },
  stepTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.primaryDark,
    textAlign: 'center',
    marginBottom: SPACING.sm,
    letterSpacing: -0.4,
  },
  stepSubtitle: {
    fontSize: FONT_SIZE.md,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 21,
  },
  footer: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  paginationDots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginBottom: SPACING.xl,
  },
  dot: {
    height: 7,
    borderRadius: RADIUS.full,
  },
  dotActive: {
    width: 26,
    backgroundColor: COLORS.primary,
  },
  dotInactive: {
    width: 7,
    backgroundColor: COLORS.slate200,
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  prevBtn: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.slate50,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextBtn: {
    flex: 1,
    height: 52,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.subtle,
  },
  nextBtnFull: {
    flex: 1,
  },
  nextBtnIcon: {
    marginLeft: 6,
  },
  nextBtnText: {
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
    color: '#ffffff',
  },
});
