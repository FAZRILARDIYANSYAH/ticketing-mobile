import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useRouter, useNavigation } from 'expo-router';
import { DrawerNavigationProp } from 'expo-router/drawer';
import { Header } from '../../../components/common/Header';
import { LoadingSpinner } from '../../../components/common/LoadingSpinner';
import { EmptyState } from '../../../components/common/EmptyState';
import { useAuth } from '../../../contexts/AuthContext';
import { orderService } from '../../../api/orderService';
import { Order } from '../../../types';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOWS } from '../../../constants/theme';
import { formatRupiah } from '../../../utils/currency';
import { formatDate } from '../../../utils/date';
import {
  Receipt,
  Calendar,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  ChevronRight,
} from 'lucide-react-native';

export default function TransactionsScreen() {
  const router = useRouter();
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const { isAuthenticated } = useAuth();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchOrders = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      setLoading(true);
      const res = await orderService.getMyOrders();
      setOrders(Array.isArray(res) ? res : []);
    } catch (err) {
      console.warn('[TransactionsScreen] Error fetching:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  const getStatusBadge = (status: Order['status']) => {
    switch (status) {
      case 'paid':
        return {
          label: 'Lunas',
          icon: <CheckCircle2 size={12} color={COLORS.success} />,
          bg: COLORS.successBg,
          text: COLORS.success,
        };
      case 'pending':
        return {
          label: 'Menunggu',
          icon: <Clock size={12} color="#d97706" />,
          bg: '#fef3c7',
          text: '#d97706',
        };
      case 'failed':
        return {
          label: 'Gagal',
          icon: <XCircle size={12} color={COLORS.danger} />,
          bg: COLORS.dangerBg,
          text: COLORS.danger,
        };
      default:
        return {
          label: status,
          icon: <AlertCircle size={12} color={COLORS.textMuted} />,
          bg: COLORS.surface,
          text: COLORS.textMuted,
        };
    }
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.container}>
        <Header onMenuPress={() => navigation.openDrawer()} />
        <View style={styles.centeredContent}>
          <EmptyState
            title="Masuk untuk Melihat Riwayat"
            description="Silakan masuk ke akun TIXGOO Anda untuk melihat riwayat invoice dan status transaksi pemesanan tiket."
            actionTitle="Masuk / Daftar Akun"
            onActionPress={() => router.push('/(auth)/login' as any)}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header onMenuPress={() => navigation.openDrawer()} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >
        {/* Header Title */}
        <View style={styles.headerTitleBox}>
          <View style={styles.headerTag}>
            <Receipt size={13} color={COLORS.primary} style={{ marginRight: 4 }} />
            <Text style={styles.headerTagText}>INVOICE & TRANSAKSI</Text>
          </View>
          <Text style={styles.title}>Riwayat Transaksi</Text>
          <Text style={styles.subtitle}>
            Daftar seluruh transaksi pemesanan tiket konser Anda di TIXGOO.
          </Text>
        </View>

        {loading ? (
          <View style={{ paddingVertical: SPACING.xl * 2 }}>
            <LoadingSpinner message="Mengambil riwayat transaksi..." />
          </View>
        ) : orders.length === 0 ? (
          <EmptyState
            title="Belum Ada Transaksi"
            description="Anda belum melakukan pemesanan tiket apapun. Cari konser favorit Anda dan lakukan pemesanan sekarang!"
            actionTitle="Jelajahi Konser"
            onActionPress={() => router.push('/(drawer)/(tabs)/explore' as any)}
          />
        ) : (
          orders.map((order) => {
            const statusConfig = getStatusBadge(order.status);
            return (
              <View key={order.id} style={styles.orderCard}>
                <View style={styles.orderTopRow}>
                  <Text style={styles.invoiceCode}>{order.invoice_code || 'INV-TIXGOO'}</Text>
                  <View style={[styles.statusChip, { backgroundColor: statusConfig.bg }]}>
                    {statusConfig.icon}
                    <Text style={[styles.statusChipText, { color: statusConfig.text }]}>
                      {statusConfig.label}
                    </Text>
                  </View>
                </View>

                <Text style={styles.orderEventTitle} numberOfLines={2}>
                  {order.event_name || 'Konser Musik TIXGOO'}
                </Text>

                <View style={styles.orderDateRow}>
                  <Calendar size={13} color={COLORS.textMuted} style={{ marginRight: 4 }} />
                  <Text style={styles.orderDateText}>{formatDate(order.created_at)}</Text>
                </View>

                <View style={styles.orderDivider} />

                <View style={styles.orderBottomRow}>
                  <View>
                    <Text style={styles.totalLabel}>Total Pembayaran</Text>
                    <Text style={styles.totalValue}>{formatRupiah(order.total_amount)}</Text>
                  </View>

                  {order.status === 'paid' ? (
                    <TouchableOpacity
                      style={styles.viewTicketsBtn}
                      onPress={() => router.push('/(drawer)/(tabs)/tickets' as any)}
                    >
                      <Text style={styles.viewTicketsText}>Lihat Tiket</Text>
                      <ChevronRight size={14} color={COLORS.primary} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centeredContent: {
    flex: 1,
    justifyContent: 'center',
    padding: SPACING.md,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xl * 2,
  },
  headerTitleBox: {
    marginBottom: SPACING.lg,
  },
  headerTag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primaryMuted,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    marginBottom: 6,
  },
  headerTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: FONT_SIZE.xs + 1,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  orderCard: {
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  orderTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  invoiceCode: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSubtle,
    letterSpacing: 0.5,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    gap: 4,
  },
  statusChipText: {
    fontSize: 10,
    fontWeight: '800',
  },
  orderEventTitle: {
    fontSize: FONT_SIZE.base,
    fontWeight: '800',
    color: COLORS.text,
    lineHeight: 20,
    marginBottom: 4,
  },
  orderDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  orderDateText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
  },
  orderDivider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: SPACING.sm + 2,
  },
  orderBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 10,
    color: COLORS.textSubtle,
    fontWeight: '600',
  },
  totalValue: {
    fontSize: FONT_SIZE.base,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 1,
  },
  viewTicketsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryMuted,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.full,
  },
  viewTicketsText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
    marginRight: 2,
  },
});
