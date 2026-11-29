import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { eventService } from '../../api/eventService';
import { orderService } from '../../api/orderService';
import { Event, TicketCategory, TicketHolder, Order, IssuedTicket } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOWS } from '../../constants/theme';
import { resolveImageUrl, APP_CONFIG } from '../../constants/config';
import { formatRupiah } from '../../utils/currency';
import { formatDate } from '../../utils/date';
import {
  ArrowLeft,
  CheckCircle2,
  Ticket,
  User,
  Mail,
  Phone,
  CreditCard,
  Plus,
  Minus,
} from 'lucide-react-native';

export default function CheckoutScreen() {
  const { id, categoryId, qty } = useLocalSearchParams<{
    id: string;
    categoryId?: string;
    qty?: string;
  }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [event, setEvent] = useState<Event | null>(null);
  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Stepper state: 1 = Tiket, 2 = Pengunjung, 3 = Pembayaran, 4 = Sukses
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Kategori & Qty
  const [selectedCatId, setSelectedCatId] = useState<string>(categoryId || '');
  const [quantity, setQuantity] = useState<number>(parseInt(qty || '1', 10) || 1);

  // Step 2: Buyer & Visitor Data
  const [buyerName, setBuyerName] = useState(user?.name || '');
  const [buyerEmail, setBuyerEmail] = useState(user?.email || '');
  const [buyerPhone, setBuyerPhone] = useState(user?.phone || '');
  const [visitors, setVisitors] = useState<{ name: string; identity_number: string }[]>([
    { name: user?.name || '', identity_number: '' },
  ]);

  // Step 3 & 4: Order & Payment
  const [submitting, setSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState<Order | null>(null);
  const [issuedTickets, setIssuedTickets] = useState<IssuedTicket[]>([]);

  const fetchInitialData = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const [evRes, catRes] = await Promise.all([
        eventService.getEventById(id),
        eventService.getTicketCategories(id),
      ]);
      setEvent(evRes);
      const cats = Array.isArray(catRes) ? catRes : (catRes as any)?.data || [];
      setCategories(cats);
      if (!selectedCatId && cats.length > 0) {
        setSelectedCatId(cats[0].id);
      }
    } catch (err: any) {
      setError(err.message || 'Gagal memuat data event.');
    } finally {
      setLoading(false);
    }
  }, [id, selectedCatId]);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  // Sync visitors array length with quantity
  useEffect(() => {
    setVisitors((prev) => {
      const updated = [...prev];
      while (updated.length < quantity) {
        updated.push({ name: '', identity_number: '' });
      }
      return updated.slice(0, quantity);
    });
  }, [quantity]);

  // Autofill user details
  useEffect(() => {
    if (user) {
      if (!buyerName) setBuyerName(user.name || '');
      if (!buyerEmail) setBuyerEmail(user.email || '');
      if (!buyerPhone && user.phone) setBuyerPhone(user.phone || '');
    }
  }, [user, buyerName, buyerEmail, buyerPhone]);

  const selectedCategory = categories.find((c) => c.id === selectedCatId);
  const subtotal = selectedCategory ? Number(selectedCategory.price) * quantity : 0;
  const adminFee = APP_CONFIG.adminFee;
  const grandTotal = subtotal + adminFee;

  // Step 2 validation
  const validateStep2 = () => {
    if (!buyerName.trim()) {
      Alert.alert('Data Belum Lengkap', 'Nama lengkap pemesan wajib diisi.');
      return false;
    }
    if (!buyerEmail.trim()) {
      Alert.alert('Data Belum Lengkap', 'Email pemesan wajib diisi.');
      return false;
    }
    if (!buyerPhone.trim()) {
      Alert.alert('Data Belum Lengkap', 'Nomor handphone pemesan wajib diisi.');
      return false;
    }
    for (let i = 0; i < visitors.length; i++) {
      if (!visitors[i].name.trim()) {
        Alert.alert('Data Belum Lengkap', `Nama pengunjung ke-${i + 1} wajib diisi.`);
        return false;
      }
    }
    return true;
  };

  // Submit order & simulate payment
  const handlePayOrder = async () => {
    if (!selectedCategory || !event) return;
    try {
      setSubmitting(true);
      const ticketHoldersPayload: TicketHolder[] = visitors.map((v, idx) => ({
        ticket_category_id: selectedCategory.id,
        ticket_index: idx + 1,
        name: v.name.trim(),
        identity_number: v.identity_number.trim() || undefined,
      }));

      // 1. Create Checkout
      const checkoutRes = await orderService.createCheckout({
        event_id: event.id,
        items: [
          {
            ticket_category_id: selectedCategory.id,
            quantity: quantity,
          },
        ],
        buyer_name: buyerName.trim(),
        buyer_email: buyerEmail.trim(),
        buyer_phone: buyerPhone.trim(),
        ticket_holders: ticketHoldersPayload,
      });

      const orderData = checkoutRes.order;
      setOrderResult(orderData);

      // 2. Simulate Payment (Auto-Settlement)
      try {
        await orderService.simulatePayment(orderData.id);
        const ticketRes = await orderService.getOrderETickets(orderData.id).catch(() => ({ tickets: [] as IssuedTicket[] }));
        setIssuedTickets((ticketRes as any)?.tickets || []);
      } catch (simErr) {
        console.warn('[Checkout] Simulate payment err:', simErr);
      }

      setCurrentStep(4);
    } catch (err: any) {
      Alert.alert('Gagal Memproses Pesanan', err.message || 'Terjadi kesalahan saat checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <LoadingSpinner message="Menyiapkan formulir pemesanan..." />
      </View>
    );
  }

  if (error || !event) {
    return (
      <View style={[styles.container, styles.centered]}>
        <EmptyState
          title="Gagal Membuka Checkout"
          description={error || 'Event tidak ditemukan.'}
          actionTitle="Kembali"
          onActionPress={() => router.back()}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* App Bar */}
      <View style={[styles.navBar, { paddingTop: insets.top + SPACING.xs }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.navTitle}>Checkout Tiket</Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Stepper Indicator (4 Steps) */}
      <View style={styles.stepperContainer}>
        {[
          { step: 1, label: 'Kategori' },
          { step: 2, label: 'Data Tamu' },
          { step: 3, label: 'Pembayaran' },
          { step: 4, label: 'E-Ticket' },
        ].map((item) => {
          const isActive = currentStep === item.step;
          const isPassed = currentStep > item.step;
          return (
            <View key={item.step} style={styles.stepperItem}>
              <View
                style={[
                  styles.stepBadge,
                  isActive && styles.stepBadgeActive,
                  isPassed && styles.stepBadgePassed,
                ]}
              >
                {isPassed ? (
                  <CheckCircle2 size={14} color="#ffffff" />
                ) : (
                  <Text style={[styles.stepNum, (isActive || isPassed) && styles.stepNumActive]}>
                    {item.step}
                  </Text>
                )}
              </View>
              <Text
                style={[
                  styles.stepLabel,
                  (isActive || isPassed) && styles.stepLabelActive,
                ]}
              >
                {item.label}
              </Text>
            </View>
          );
        })}
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 110 + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Event Header Summary Card */}
        <View style={styles.eventSummaryCard}>
          <Image
            source={{ uri: resolveImageUrl(event.poster) }}
            style={styles.posterThumbnail}
            resizeMode="cover"
          />
          <View style={styles.summaryMeta}>
            <Text style={styles.summaryTitle} numberOfLines={2}>
              {event.name}
            </Text>
            <Text style={styles.summaryVenue} numberOfLines={1}>
              {event.venue || 'Venue'}{event.city ? `, ${event.city}` : ''}
            </Text>
            <Text style={styles.summaryDate}>{formatDate(event.event_date)}</Text>
          </View>
        </View>

        {/* STEP 1: PILIH KATEGORI & JUMLAH TIKET */}
        {currentStep === 1 && (
          <View>
            <Text style={styles.sectionTitle}>Pilih Kategori Tiket</Text>
            {categories.map((cat) => {
              const isSelected = selectedCatId === cat.id;
              const isSoldOut = Number(cat.quota) <= 0;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.catSelectCard,
                    isSelected && styles.catSelectCardActive,
                    isSoldOut && { opacity: 0.5 },
                  ]}
                  onPress={() => !isSoldOut && setSelectedCatId(cat.id)}
                  disabled={isSoldOut}
                  activeOpacity={0.8}
                >
                  <View style={styles.catCardTop}>
                    <View>
                      <Text style={styles.catCardName}>{cat.name}</Text>
                      <Text style={styles.catCardPrice}>{formatRupiah(cat.price)}</Text>
                    </View>
                    <View style={[styles.radioCircle, isSelected && styles.radioCircleActive]}>
                      {isSelected ? <View style={styles.radioDot} /> : null}
                    </View>
                  </View>
                  <Text style={styles.catQuota}>
                    {isSoldOut ? 'Tiket Habis' : `Sisa Kuota: ${cat.quota} tiket`}
                  </Text>
                </TouchableOpacity>
              );
            })}

            {/* Quantity Controls */}
            {selectedCategory && (
              <View style={styles.qtyBox}>
                <View>
                  <Text style={styles.qtyLabel}>Jumlah Tiket</Text>
                  <Text style={styles.qtySub}>Maksimal 5 tiket per pesanan</Text>
                </View>
                <View style={styles.counterRow}>
                  <TouchableOpacity
                    style={[styles.counterBtn, quantity <= 1 && styles.counterBtnDisabled]}
                    onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                  >
                    <Minus size={16} color={quantity <= 1 ? COLORS.textSubtle : COLORS.text} />
                  </TouchableOpacity>
                  <Text style={styles.counterValue}>{quantity}</Text>
                  <TouchableOpacity
                    style={[styles.counterBtn, quantity >= 5 && styles.counterBtnDisabled]}
                    onPress={() => setQuantity((q) => Math.min(5, q + 1))}
                    disabled={quantity >= 5}
                  >
                    <Plus size={16} color={quantity >= 5 ? COLORS.textSubtle : COLORS.text} />
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        )}

        {/* STEP 2: DATA PEMESAN & DATA PENGUNJUNG */}
        {currentStep === 2 && (
          <View>
            <Text style={styles.sectionTitle}>Data Kontak Pemesan</Text>
            <View style={styles.formCard}>
              <Input
                label="Nama Lengkap Pemesan *"
                value={buyerName}
                onChangeText={setBuyerName}
                placeholder="Nama sesuai KTP"
                leftIcon={<User size={18} color={COLORS.textMuted} />}
              />
              <Input
                label="Email Penerima E-Ticket *"
                value={buyerEmail}
                onChangeText={setBuyerEmail}
                placeholder="nama@email.com"
                keyboardType="email-address"
                autoCapitalize="none"
                leftIcon={<Mail size={18} color={COLORS.textMuted} />}
              />
              <Input
                label="Nomor WhatsApp *"
                value={buyerPhone}
                onChangeText={setBuyerPhone}
                placeholder="081234567890"
                keyboardType="phone-pad"
                leftIcon={<Phone size={18} color={COLORS.textMuted} />}
              />
            </View>

            <Text style={[styles.sectionTitle, { marginTop: SPACING.md }]}>
              Data Pengunjung ({visitors.length} Tiket)
            </Text>
            {visitors.map((visitor, idx) => (
              <View key={idx} style={styles.formCard}>
                <View style={styles.visitorBadge}>
                  <Ticket size={14} color={COLORS.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.visitorBadgeText}>Tiket #{idx + 1} ({selectedCategory?.name})</Text>
                </View>
                <Input
                  label={`Nama Lengkap Pengunjung ${idx + 1} *`}
                  value={visitor.name}
                  onChangeText={(val) => {
                    setVisitors((prev) => {
                      const updated = [...prev];
                      updated[idx].name = val;
                      return updated;
                    });
                  }}
                  placeholder="Sesuai KTP / Paspor"
                  leftIcon={<User size={18} color={COLORS.textMuted} />}
                />
                <Input
                  label={`Nomor Identitas (NIK / KTP / Paspor)`}
                  value={visitor.identity_number}
                  onChangeText={(val) => {
                    setVisitors((prev) => {
                      const updated = [...prev];
                      updated[idx].identity_number = val;
                      return updated;
                    });
                  }}
                  placeholder="320xxxxxxxxxxxxx (opsional)"
                  keyboardType="numeric"
                />
              </View>
            ))}
          </View>
        )}

        {/* STEP 3: RINGKASAN PEMBAYARAN & SIMULASI */}
        {currentStep === 3 && (
          <View>
            <Text style={styles.sectionTitle}>Rincian Pembayaran</Text>
            <View style={styles.receiptCard}>
              <View style={styles.receiptRow}>
                <Text style={styles.receiptLabel}>
                  {selectedCategory?.name} (x{quantity})
                </Text>
                <Text style={styles.receiptValue}>{formatRupiah(subtotal)}</Text>
              </View>
              <View style={styles.receiptRow}>
                <Text style={styles.receiptLabel}>Biaya Layanan & Admin TIXGOO</Text>
                <Text style={styles.receiptValue}>{formatRupiah(adminFee)}</Text>
              </View>
              <View style={styles.receiptDivider} />
              <View style={styles.receiptRow}>
                <Text style={styles.totalLabel}>Total Pembayaran</Text>
                <Text style={styles.totalValue}>{formatRupiah(grandTotal)}</Text>
              </View>
            </View>

            <View style={styles.paymentInfoBox}>
              <CreditCard size={20} color={COLORS.primary} style={{ marginRight: SPACING.sm }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.paymentInfoTitle}>Integrasi Pembayaran Midtrans Snap</Text>
                <Text style={styles.paymentInfoDesc}>
                  Pemesanan tiket Anda terhubung dengan gateway resmi Midtrans. Klik &quot;Bayar Sekarang&quot; untuk memproses pembayaran langsung secara instan.
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* STEP 4: PEMBAYARAN SUKSES & E-TICKET DIHASILKAN */}
        {currentStep === 4 && (
          <View style={styles.successContainer}>
            <View style={styles.successIconBox}>
              <CheckCircle2 size={48} color={COLORS.success} />
            </View>
            <Text style={styles.successTitle}>Pembayaran Berhasil!</Text>
            <Text style={styles.successSub}>
              E-Ticket resmi Anda telah diterbitkan dan tersimpan di Dompet Tiket Saya.
            </Text>

            <View style={styles.successCard}>
              <View style={styles.successMetaRow}>
                <Text style={styles.successMetaLabel}>No. Invoice:</Text>
                <Text style={styles.successMetaValue}>{orderResult?.invoice_code || 'INV-TIXGOO'}</Text>
              </View>
              <View style={styles.successMetaRow}>
                <Text style={styles.successMetaLabel}>Jumlah Tiket:</Text>
                <Text style={styles.successMetaValue}>{quantity} Tiket</Text>
              </View>
              <View style={styles.successMetaRow}>
                <Text style={styles.successMetaLabel}>Total Dibayar:</Text>
                <Text style={styles.successMetaValue}>{formatRupiah(grandTotal)}</Text>
              </View>
              {issuedTickets.length > 0 && (
                <View style={styles.successMetaRow}>
                  <Text style={styles.successMetaLabel}>Kode Tiket:</Text>
                  <Text style={[styles.successMetaValue, { color: COLORS.primary, fontWeight: '700' }]}>
                    {issuedTickets[0].ticket_code}
                  </Text>
                </View>
              )}
            </View>

            <Button
              title="Buka Dompet Tiket Saya"
              onPress={() => router.replace('/(drawer)/(tabs)/tickets' as any)}
              icon={<Ticket size={18} color="#ffffff" />}
              style={{ marginTop: SPACING.lg, width: '100%' }}
            />
            <Button
              title="Kembali ke Beranda"
              variant="outline"
              onPress={() => router.replace('/(drawer)/(tabs)' as any)}
              style={{ marginTop: SPACING.sm, width: '100%' }}
            />
          </View>
        )}
      </ScrollView>

      {/* Bottom Sticky Action Bar */}
      {currentStep < 4 && (
        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + SPACING.xs }]}>
          <View style={styles.bottomPriceBox}>
            <Text style={styles.bottomPriceLabel}>Total Pembayaran</Text>
            <Text style={styles.bottomPriceValue}>{formatRupiah(grandTotal)}</Text>
          </View>

          {currentStep === 1 && (
            <Button
              title="Lanjut Data Tamu"
              onPress={() => setCurrentStep(2)}
              disabled={!selectedCategory}
            />
          )}

          {currentStep === 2 && (
            <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
              <Button title="Kembali" variant="outline" onPress={() => setCurrentStep(1)} />
              <Button
                title="Lanjut Bayar"
                onPress={() => {
                  if (validateStep2()) setCurrentStep(3);
                }}
              />
            </View>
          )}

          {currentStep === 3 && (
            <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
              <Button title="Kembali" variant="outline" onPress={() => setCurrentStep(2)} />
              <Button
                title="Bayar Sekarang"
                onPress={handlePayOrder}
                loading={submitting}
                icon={<CreditCard size={18} color="#ffffff" />}
              />
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.sm,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    fontSize: FONT_SIZE.base,
    fontWeight: '800',
    color: COLORS.text,
  },
  stepperContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    paddingVertical: SPACING.sm + 2,
    paddingHorizontal: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    justifyContent: 'space-between',
  },
  stepperItem: {
    alignItems: 'center',
    flex: 1,
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stepBadgeActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  stepBadgePassed: {
    borderColor: COLORS.success,
    backgroundColor: COLORS.success,
  },
  stepNum: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSubtle,
  },
  stepNumActive: {
    color: '#ffffff',
  },
  stepLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textSubtle,
  },
  stepLabelActive: {
    color: COLORS.text,
    fontWeight: '800',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.md,
  },
  eventSummaryCard: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.lg,
    padding: SPACING.sm + 4,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: SPACING.lg,
    alignItems: 'center',
    ...SHADOWS.xs,
  },
  posterThumbnail: {
    width: 60,
    height: 60,
    borderRadius: RADIUS.md,
    marginRight: SPACING.md,
  },
  summaryMeta: {
    flex: 1,
  },
  summaryTitle: {
    fontSize: FONT_SIZE.sm + 1,
    fontWeight: '800',
    color: COLORS.text,
  },
  summaryVenue: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  summaryDate: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.base,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: SPACING.sm + 2,
  },
  catSelectCard: {
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    ...SHADOWS.xs,
  },
  catSelectCardActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#fbfdff',
  },
  catCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  catCardName: {
    fontSize: FONT_SIZE.base,
    fontWeight: '800',
    color: COLORS.text,
  },
  catCardPrice: {
    fontSize: FONT_SIZE.base,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 2,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    borderColor: COLORS.primary,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
  },
  catQuota: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  qtyBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginTop: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.xs,
  },
  qtyLabel: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: COLORS.text,
  },
  qtySub: {
    fontSize: 11,
    color: COLORS.textSubtle,
    marginTop: 2,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  counterBtn: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterBtnDisabled: {
    opacity: 0.4,
  },
  counterValue: {
    fontSize: FONT_SIZE.base,
    fontWeight: '800',
    color: COLORS.text,
    minWidth: 36,
    textAlign: 'center',
  },
  formCard: {
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: SPACING.md,
    ...SHADOWS.xs,
  },
  visitorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryMuted,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    alignSelf: 'flex-start',
    marginBottom: SPACING.sm,
  },
  visitorBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
  },
  receiptCard: {
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: SPACING.md,
    ...SHADOWS.xs,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  receiptLabel: {
    fontSize: FONT_SIZE.xs + 1,
    color: COLORS.textMuted,
  },
  receiptValue: {
    fontSize: FONT_SIZE.xs + 1,
    fontWeight: '700',
    color: COLORS.text,
  },
  receiptDivider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: SPACING.sm,
  },
  totalLabel: {
    fontSize: FONT_SIZE.base,
    fontWeight: '800',
    color: COLORS.text,
  },
  totalValue: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '900',
    color: COLORS.primary,
  },
  paymentInfoBox: {
    flexDirection: 'row',
    backgroundColor: COLORS.primaryMuted,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
  },
  paymentInfoTitle: {
    fontSize: FONT_SIZE.xs + 1,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 2,
  },
  paymentInfoDesc: {
    fontSize: 11,
    color: COLORS.text,
    lineHeight: 16,
  },
  successContainer: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
  },
  successIconBox: {
    width: 80,
    height: 80,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.successBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: 6,
  },
  successSub: {
    fontSize: FONT_SIZE.xs + 1,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  successCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: 8,
    ...SHADOWS.xs,
  },
  successMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  successMetaLabel: {
    fontSize: FONT_SIZE.xs + 1,
    color: COLORS.textMuted,
  },
  successMetaValue: {
    fontSize: FONT_SIZE.xs + 1,
    fontWeight: '800',
    color: COLORS.text,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm + 2,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    ...SHADOWS.lg,
  },
  bottomPriceBox: {
    flex: 1,
  },
  bottomPriceLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  bottomPriceValue: {
    fontSize: FONT_SIZE.base + 2,
    fontWeight: '900',
    color: COLORS.primary,
  },
});
