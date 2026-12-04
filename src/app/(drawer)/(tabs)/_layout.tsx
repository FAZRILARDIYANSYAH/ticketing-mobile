import React from 'react';
import { Tabs } from 'expo-router';
import { Platform, StyleSheet, View, Text } from 'react-native';
import { Home, Compass, Ticket, Receipt, User } from 'lucide-react-native';
import { COLORS, RADIUS } from '../../../constants/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: '#94a3b8',
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: true,
        tabBarLabelStyle: styles.tabBarLabel,
        tabBarItemStyle: styles.tabBarItem,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Beranda',
          tabBarLabel: ({ focused }) => (
            <Text style={[styles.tabBarLabel, focused ? styles.labelActive : styles.labelInactive]}>
              Beranda
            </Text>
          ),
          tabBarIcon: ({ focused }) => (
            <View style={[styles.pill, focused && styles.pillActive]}>
              <Home
                size={20}
                color={focused ? COLORS.primary : '#94a3b8'}
                strokeWidth={focused ? 2.5 : 1.8}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Eksplor',
          tabBarLabel: ({ focused }) => (
            <Text style={[styles.tabBarLabel, focused ? styles.labelActive : styles.labelInactive]}>
              Eksplor
            </Text>
          ),
          tabBarIcon: ({ focused }) => (
            <View style={[styles.pill, focused && styles.pillActive]}>
              <Compass
                size={20}
                color={focused ? COLORS.primary : '#94a3b8'}
                strokeWidth={focused ? 2.5 : 1.8}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="tickets"
        options={{
          title: 'Tiket',
          tabBarLabel: ({ focused }) => (
            <Text style={[styles.tabBarLabel, focused ? styles.labelActive : styles.labelInactive]}>
              Tiket
            </Text>
          ),
          tabBarIcon: ({ focused }) => (
            <View style={[styles.pill, focused && styles.pillActive]}>
              <Ticket
                size={20}
                color={focused ? COLORS.primary : '#94a3b8'}
                strokeWidth={focused ? 2.5 : 1.8}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="transactions"
        options={{
          title: 'Transaksi',
          tabBarLabel: ({ focused }) => (
            <Text style={[styles.tabBarLabel, focused ? styles.labelActive : styles.labelInactive]}>
              Transaksi
            </Text>
          ),
          tabBarIcon: ({ focused }) => (
            <View style={[styles.pill, focused && styles.pillActive]}>
              <Receipt
                size={20}
                color={focused ? COLORS.primary : '#94a3b8'}
                strokeWidth={focused ? 2.5 : 1.8}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarLabel: ({ focused }) => (
            <Text style={[styles.tabBarLabel, focused ? styles.labelActive : styles.labelInactive]}>
              Profil
            </Text>
          ),
          tabBarIcon: ({ focused }) => (
            <View style={[styles.pill, focused && styles.pillActive]}>
              <User
                size={20}
                color={focused ? COLORS.primary : '#94a3b8'}
                strokeWidth={focused ? 2.5 : 1.8}
              />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    height: Platform.OS === 'ios' ? 88 : 66,
    paddingTop: 6,
    paddingBottom: Platform.OS === 'ios' ? 26 : 8,
    elevation: 12,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
  },
  tabBarLabel: {
    fontSize: 10,
    marginTop: 2,
    letterSpacing: 0.2,
  },
  labelActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  labelInactive: {
    color: '#94a3b8',
    fontWeight: '600',
  },
  tabBarItem: {
    paddingVertical: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    width: 44,
    height: 28,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillActive: {
    backgroundColor: '#e8ecf8',
  },
});
