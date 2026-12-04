import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useNavigation, useFocusEffect } from 'expo-router';
import { DrawerNavigationProp } from 'expo-router/drawer';
import { Header } from '../../../components/common/Header';
import { LoadingSpinner } from '../../../components/common/LoadingSpinner';
import { EmptyState } from '../../../components/common/EmptyState';
import { useAuth } from '../../../contexts/AuthContext';
import { orderService } from '../../../api/orderService';
import { Order, OrderDetailItem, IssuedTicket } from '../../../types';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOWS } from '../../../constants/theme';
import { resolveImageUrl } from '../../../constants/config';
import { formatRupiah } from '../../../utils/currency';
import {
  Receipt,
  Calendar,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  ChevronRight,
  Ticket,
  CreditCard,
  RefreshCw,
  X,
} from 'lucide-react-native';

const formatOrderDateTime = (dateStr?: string): string => {
  if (!dateStr) return '-';
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return String(dateStr);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(dateStr);
  }
};

const getOrderTotal = (order: Order): number => {
  const raw = order.total ?? order.total_amount ?? 0;
  const num = Number(raw);
  return isNaN(num) ? 0 : num;
};

export default function TransactionsScreen() {
  const router = useRouter();
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const { isAuthenticated } = useAuth();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modal Detail Transaksi
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderDetails, setOrderDetails] = useState<OrderDetailItem[]>([]);
  const [orderTickets, setOrderTickets] = useState<IssuedTicket[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const fetchOrders = useCallback(async (silent = false) => {
    if (!isAuthenticated) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      if (!silent) setLoading(true);
      setError(null);
      const res = await orderService.getMyOrders();
      setOrders(Array.isArray(res) ? res : []);
    } catch (err: any) {
      console.warn('[TransactionsScreen] Error fetching:', err);
      setError(err.message || 'Gagal mengambil riwayat transaksi.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      fetchOrders();
    }, [fetchOrders])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders(true);
  };

  const openOrderModal = async (order: Order) => {
    setSelectedOrder(order);
    setOrderDetails([]);
    setOrderTickets([]);
    setActionMessage(null);
    setDetailLoading(true);
    try {
      const detailRes = await orderService.getOrderById(order.id);
      if (detailRes.order) {
        setSelectedOrder((prev) => ({ ...prev, ...detailRes.order }));
      }
      setOrderDetails(Array.isArray(detailRes.details) ? detailRes.details : []);

      const effectiveStatus = detailRes.order?.status || order.status;
      if (effectiveStatus === 'paid') {
        const eticketRes = await orderService.getOrderETickets(order.id).catch(() => null);
        if (eticketRes?.tickets) {
          setOrderTickets(eticketRes.tickets);
        }
      }
    } catch (err) {
      console.warn('[TransactionsScreen] Detail fetch warning:', err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSyncStatus = async () => {
    if (!selectedOrder) return;
    try {
      setActionLoading(true);
      setActionMessage(null);
      const res = await orderService.getOrderStatus(selectedOrder.id);
      if (res.order) {
        setSelectedOrder((prev) => (prev ? { ...prev, ...res.order } : res.order));
      }
      if (Array.isArray(res.tickets)) {
        setOrderTickets(res.tickets);
      }
      await fetchOrders(true);
      if (res.order?.status === 'paid') {
        setActionMessage('Pembayaran terverifikasi lunas! E-Ticket Anda sudah aktif.');
      } else {
        setActionMessage('Status terbaru berhasil diperbarui. Pesanan masih menunggu pembayaran.');
      }
    } catch (err: any) {
      setActionMessage(err.message || 'Gagal memeriksa status pesanan.');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePayNow = async () => {
    if (!selectedOrder) return;
    try {
      setActionLoading(true);
      setActionMessage(null);
      await orderService.simulatePayment(selectedOrder.id);
      const eticketRes = await orderService.getOrderETickets(selectedOrder.id).catch(() => null);
      if (eticketRes?.order) {
        setSelectedOrder((prev) => (prev ? { ...prev, ...eticketRes.order } : eticketRes.order));
      } else {
        setSelectedOrder((prev) =>
          prev ? { ...prev, status: 'paid', payment_status: 'settlement' } : null
        );
      }
      if (eticketRes?.tickets) {
        setOrderTickets(eticketRes.tickets);
      }
      await fetchOrders(true);
      setActionMessage('Pembayaran berhasil! E-Ticket resmi telah diterbitkan.');
    } catch (err: any) {
      setActionMessage(err.message || 'Gagal memproses pembayaran.');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status: Order['status']) => {
    switch (status) {
      case 'paid':
        return {
          label: 'Lunas',
          icon: <CheckCircle2 size={12} color={COLORS.success} />,
          bg: COLORS.successBg,
          border: COLORS.successBorder,
          text: COLORS.success,
        };
      case 'pending':
        return {
          label: 'Menunggu Pembayaran',
          icon: <Clock size={12} color={COLORS.warning} />,
          bg: COLORS.warningBg,
          border: COLORS.warningBorder,
          text: COLORS.warning,
        };
      case 'failed':
      case 'cancelled':
      case 'expire':
        return {
          label: status === 'cancelled' ? 'Dibatalkan' : 'Gagal',
          icon: <XCircle size={12} color={COLORS.danger} />,
          bg: COLORS.dangerBg,
          border: COLORS.dangerBorder,
          text: COLORS.danger,
        };
      default:
        return {
          label: status || '-',
          icon: <AlertCircle size={12} color={COLORS.textMuted} />,
          bg: COLORS.slate100,
          border: COLORS.border,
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
            Daftar semua transaksi pembelian tiket konser Anda di TIXGOO.
          </Text>
        </View>

        {loading ? (
          <View style={{ paddingVertical: SPACING.xl * 2 }}>
            <LoadingSpinner message="Mengambil riwayat transaksi..." />
          </View>
        ) : error ? (
          <View style={styles.errorBox}>
            <AlertCircle size={32} color={COLORS.danger} style={{ marginBottom: SPACING.sm }} />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={() => fetchOrders()}>
              <Text style={styles.retryBtnText}>Coba Lagi</Text>
            </TouchableOpacity>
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
            const totalAmount = getOrderTotal(order);
            const invoiceLabel = `#${order.invoice_code || order.id?.slice(0, 8).toUpperCase()}`;

            return (
              <TouchableOpacity
                key={order.id}
                style={styles.orderCard}
                activeOpacity={0.85}
                onPress={() => openOrderModal(order)}
              >
                <View style={styles.orderTopRow}>
                  <Text style={styles.invoiceCode} numberOfLines={1}>
                    {invoiceLabel}
                  </Text>
                  <View
                    style={[
                      styles.statusChip,
                      { backgroundColor: statusConfig.bg, borderColor: statusConfig.border },
                    ]}
                  >
                    {statusConfig.icon}
                    <Text style={[styles.statusChipText, { color: statusConfig.text }]}>
                      {statusConfig.label}
                    </Text>
                  </View>
                </View>

                <View style={styles.orderMainRow}>
                  {order.event_poster ? (
                    <Image
                      source={{ uri: resolveImageUrl(order.event_poster) }}
                      style={styles.eventThumb}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.eventIconPlaceholder}>
                      <Ticket size={22} color={COLORS.primary} />
                    </View>
                  )}

                  <View style={styles.orderInfoCol}>
                    <Text style={styles.orderEventTitle} numberOfLines={2}>
                      {order.event_name || 'Konser Musik TIXGOO'}
                    </Text>
                    <View style={styles.orderDateRow}>
                      <Calendar size={12} color={COLORS.textMuted} style={{ marginRight: 4 }} />
                      <Text style={styles.orderDateText}>
                        {formatOrderDateTime(order.created_at)}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.orderDivider} />

                <View style={styles.orderBottomRow}>
                  <View>
                    <Text style={styles.totalLabel}>Total Pembayaran</Text>
                    <Text style={styles.totalValue}>{formatRupiah(totalAmount)}</Text>
                  </View>

                  {order.status === 'paid' ? (
                    <TouchableOpacity
                      style={styles.viewTicketsBtn}
                      activeOpacity={0.8}
                      onPress={() => router.push('/(drawer)/(tabs)/tickets' as any)}
                    >
                      <Text style={styles.viewTicketsText}>Tiket Saya</Text>
                      <ChevronRight size={14} color="#ffffff" />
                    </TouchableOpacity>
                  ) : order.status === 'pending' ? (
                    <TouchableOpacity
                      style={styles.pendingActionBtn}
                      activeOpacity={0.8}
                      onPress={() => openOrderModal(order)}
                    >
                      <Text style={styles.pendingActionText}>Bayar Sekarang</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.detailTextWrap}>
                      <Text style={styles.detailText}>Detail</Text>
                      <ChevronRight size={14} color={COLORS.textMuted} />
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Modal Detail Transaksi & Pembayaran */}
      <Modal
        visible={!!selectedOrder}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedOrder(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalInvoice}>
                  #{selectedOrder?.invoice_code || selectedOrder?.id?.slice(0, 8).toUpperCase()}
                </Text>
                <Text style={styles.modalTitle} numberOfLines={1}>
                  Detail Transaksi
                </Text>
              </View>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setSelectedOrder(null)}
              >
                <X size={18} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            {selectedOrder && (
              <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 480 }}>
                {/* Event & Status */}
                <View style={styles.modalSection}>
                  <View style={styles.modalEventRow}>
                    <Text style={styles.modalEventName} numberOfLines={2}>
                      {selectedOrder.event_name || 'Konser Musik TIXGOO'}
                    </Text>
                    {(() => {
                      const sc = getStatusBadge(selectedOrder.status);
                      return (
                        <View
                          style={[
                            styles.statusChip,
                            { backgroundColor: sc.bg, borderColor: sc.border },
                          ]}
                        >
                          {sc.icon}
                          <Text style={[styles.statusChipText, { color: sc.text }]}>
                            {sc.label}
                          </Text>
                        </View>
                      );
                    })()}
                  </View>
                  <Text style={styles.modalMetaText}>
                    Tanggal Pesan: {formatOrderDateTime(selectedOrder.created_at)}
                  </Text>
                  <Text style={styles.modalMetaText}>
                    Pemesan: {selectedOrder.buyer_name || '-'} ({selectedOrder.buyer_email || '-'})
                  </Text>
                </View>

                {/* Rincian Item Tiket */}
                <View style={styles.modalCard}>
                  <Text style={styles.modalCardTitle}>Rincian Tiket & Pembayaran</Text>
                  {detailLoading ? (
                    <View style={{ paddingVertical: SPACING.md }}>
                      <ActivityIndicator size="small" color={COLORS.primary} />
                    </View>
                  ) : orderDetails.length > 0 ? (
                    orderDetails.map((item) => (
                      <View key={item.id} style={styles.breakdownRow}>
                        <Text style={styles.breakdownLabel}>
                          {item.ticket_category || item.category_name || 'Tiket'} × {item.quantity}
                        </Text>
                        <Text style={styles.breakdownValue}>
                          {formatRupiah(item.subtotal)}
                        </Text>
                      </View>
                    ))
                  ) : (
                    <View style={styles.breakdownRow}>
                      <Text style={styles.breakdownLabel}>Subtotal Tiket</Text>
                      <Text style={styles.breakdownValue}>
                        {formatRupiah(selectedOrder.subtotal)}
                      </Text>
                    </View>
                  )}

                  <View style={styles.breakdownRow}>
                    <Text style={styles.breakdownLabel}>Biaya Layanan</Text>
                    <Text style={styles.breakdownValue}>
                      {formatRupiah(selectedOrder.admin_fee ?? 0)}
                    </Text>
                  </View>

                  <View style={styles.modalDivider} />

                  <View style={styles.breakdownRow}>
                    <Text style={styles.breakdownTotalLabel}>Total Pembayaran</Text>
                    <Text style={styles.breakdownTotalValue}>
                      {formatRupiah(getOrderTotal(selectedOrder))}
                    </Text>
                  </View>
                </View>

                {/* Info Pesan Aksi */}
                {actionMessage ? (
                  <View style={styles.feedbackBox}>
                    <Text style={styles.feedbackText}>{actionMessage}</Text>
                  </View>
                ) : null}

                {/* Daftar Kode Tiket jika sudah lunas */}
                {selectedOrder.status === 'paid' && orderTickets.length > 0 && (
                  <View style={styles.modalCard}>
                    <Text style={styles.modalCardTitle}>
                      E-Ticket Terbit ({orderTickets.length} Tiket)
                    </Text>
                    {orderTickets.map((t) => (
                      <TouchableOpacity
                        key={t.id}
                        style={styles.miniTicketRow}
                        onPress={() => {
                          setSelectedOrder(null);
                          router.push(`/ticket/${t.ticket_code || t.id}` as any);
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={styles.miniTicketCode}>{t.ticket_code}</Text>
                          <Text style={styles.miniTicketMeta}>
                            {t.ticket_category || 'Tiket'} · {t.owner_name || selectedOrder.buyer_name}
                          </Text>
                        </View>
                        <ChevronRight size={16} color={COLORS.primary} />
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {/* Action Buttons */}
                <View style={styles.modalActions}>
                  {selectedOrder.status === 'paid' ? (
                    <TouchableOpacity
                      style={styles.modalPrimaryBtn}
                      onPress={() => {
                        setSelectedOrder(null);
                        router.push('/(drawer)/(tabs)/tickets' as any);
                      }}
                    >
                      <Ticket size={17} color="#ffffff" style={{ marginRight: 8 }} />
                      <Text style={styles.modalPrimaryBtnText}>Buka Dompet Tiket Saya</Text>
                    </TouchableOpacity>
                  ) : selectedOrder.status === 'pending' ? (
                    <>
                      <TouchableOpacity
                        style={[styles.modalPrimaryBtn, actionLoading && { opacity: 0.7 }]}
                        onPress={handlePayNow}
                        disabled={actionLoading}
                      >
                        {actionLoading ? (
                          <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                          <>
                            <CreditCard size={17} color="#ffffff" style={{ marginRight: 8 }} />
                            <Text style={styles.modalPrimaryBtnText}>Bayar Sekarang</Text>
                          </>
                        )}
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.modalSecondaryBtn}
                        onPress={handleSyncStatus}
                        disabled={actionLoading}
                      >
                        <RefreshCw size={15} color={COLORS.primary} style={{ marginRight: 6 }} />
                        <Text style={styles.modalSecondaryBtnText}>Cek Status Pembayaran</Text>
                      </TouchableOpacity>
                    </>
                  ) : null}
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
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
  errorBox: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    alignItems: 'center',
  },
  errorText: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.danger,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  retryBtn: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.md,
  },
  retryBtnText: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
    color: COLORS.danger,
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
    gap: 8,
    marginBottom: SPACING.sm + 2,
  },
  invoiceCode: {
    flex: 1,
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 0.3,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    gap: 4,
  },
  statusChipText: {
    fontSize: 10,
    fontWeight: '800',
  },
  orderMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  eventThumb: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.slate100,
  },
  eventIconPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.accentLight,
    borderWidth: 1,
    borderColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderInfoCol: {
    flex: 1,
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
    marginVertical: SPACING.sm + 4,
  },
  orderBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  totalValue: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 1,
  },
  viewTicketsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
  },
  viewTicketsText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
    marginRight: 3,
  },
  pendingActionBtn: {
    backgroundColor: COLORS.warningBg,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm - 1,
    borderRadius: RADIUS.md,
  },
  pendingActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.warning,
  },
  detailTextWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginRight: 2,
  },

  // Modal styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: RADIUS.xxl,
    borderTopRightRadius: RADIUS.xxl,
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
    ...SHADOWS.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    marginBottom: SPACING.md,
  },
  modalInvoice: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 2,
  },
  modalTitle: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '800',
    color: COLORS.text,
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.slate100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSection: {
    marginBottom: SPACING.md,
  },
  modalEventRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 6,
  },
  modalEventName: {
    flex: 1,
    fontSize: FONT_SIZE.base,
    fontWeight: '800',
    color: COLORS.text,
  },
  modalMetaText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  modalCard: {
    backgroundColor: COLORS.slate50,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  modalCardTitle: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '800',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: SPACING.sm,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  breakdownLabel: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    flex: 1,
    paddingRight: 8,
  },
  breakdownValue: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: COLORS.text,
  },
  modalDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SPACING.sm,
  },
  breakdownTotalLabel: {
    fontSize: FONT_SIZE.md,
    fontWeight: '800',
    color: COLORS.text,
  },
  breakdownTotalValue: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '900',
    color: COLORS.primary,
  },
  feedbackBox: {
    backgroundColor: COLORS.accentLight,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderRadius: RADIUS.md,
    padding: SPACING.sm + 2,
    marginBottom: SPACING.md,
  },
  feedbackText: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.primary,
    lineHeight: 17,
  },
  miniTicketRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginTop: 6,
  },
  miniTicketCode: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.6,
  },
  miniTicketMeta: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  modalActions: {
    gap: SPACING.sm,
    marginTop: 4,
  },
  modalPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    height: 48,
    borderRadius: RADIUS.lg,
  },
  modalPrimaryBtnText: {
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
    color: '#ffffff',
  },
  modalSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.slate50,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 44,
    borderRadius: RADIUS.lg,
  },
  modalSecondaryBtnText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: COLORS.primary,
  },
});
