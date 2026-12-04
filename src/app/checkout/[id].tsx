import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as WebBrowser from 'expo-web-browser';
import { eventService } from '../../api/eventService';
import { orderService } from '../../api/orderService';
import {
  Event,
  TicketCategory,
  TicketHolder,
  Order,
  IssuedTicket,
} from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';
import { COLORS, SPACING, RADIUS, FONT_SIZE, SHADOWS } from '../../constants/theme';
import { resolveImageUrl, APP_CONFIG } from '../../constants/config';
import { formatRupiah } from '../../utils/currency';
import { formatDate, formatTime } from '../../utils/date';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Ticket,
  User,
  Users,
  Mail,
  Phone,
  CreditCard,
  Plus,
  Minus,
  ShoppingBag,
  ShieldCheck,
  Lock,
  RefreshCw,
  AlertCircle,
  Calendar,
  MapPin,
  ChevronRight,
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
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [event, setEvent] = useState<Event | null>(null);
  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Stepper state: 1 = Kategori, 2 = Pemesan, 3 = Pembayaran, 4 = E-Ticket
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Multi-category quantities { [categoryId]: quantity }
  const [selectedItems, setSelectedItems] = useState<Record<string, number>>({});

  // Step 2: Buyer Info & Individual Ticket Holders (matching frontend web)
  const [buyerName, setBuyerName] = useState(user?.name || '');
  const [buyerEmail, setBuyerEmail] = useState(user?.email || '');
  const [buyerPhone, setBuyerPhone] = useState(user?.phone || '');
  const [useBuyerForFirstTicket, setUseBuyerForFirstTicket] = useState(true);
  const [ticketHolders, setTicketHolders] = useState<TicketHolder[]>([]);

  // Step 3 & 4: Order, Payment & E-Tickets
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [orderResult, setOrderResult] = useState<Order | null>(null);
  const [snapToken, setSnapToken] = useState<string | null>(null);
  const [redirectUrl, setRedirectUrl] = useState<string | null>(null);
  const [issuedTickets, setIssuedTickets] = useState<IssuedTicket[]>([]);

  const fetchInitialData = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      setLoadError(null);
      const [evRes, catRes] = await Promise.all([
        eventService.getEventById(id),
        eventService.getTicketCategories(id),
      ]);
      setEvent(evRes);
      const cats: TicketCategory[] = Array.isArray(catRes)
        ? catRes
        : (catRes as any)?.data || [];
      setCategories(cats);

      if (categoryId && cats.some((c) => c.id === categoryId)) {
        const found = cats.find((c) => c.id === categoryId);
        const stock = Number(found?.stock ?? found?.quota ?? 0);
        const maxPerOrder = found?.max_per_transaction || 5;
        const requested = parseInt(qty || '1', 10) || 1;
        const clamped = Math.min(Math.max(1, requested), Math.max(1, Math.min(stock, maxPerOrder)));
        if (stock > 0) {
          setSelectedItems({ [categoryId]: clamped });
        }
      } else if (cats.length > 0) {
        const firstAvailable = cats.find(
          (c) => Number(c.stock ?? c.quota ?? 0) > 0
        );
        if (firstAvailable) {
          setSelectedItems({ [firstAvailable.id]: 1 });
        }
      }
    } catch (err: any) {
      setLoadError(err.message || 'Gagal memuat data event dan kategori tiket.');
    } finally {
      setLoading(false);
    }
  }, [id, categoryId, qty]);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  // Autofill user details when available
  useEffect(() => {
    if (user) {
      setBuyerName((prev) => prev || user.name || '');
      setBuyerEmail((prev) => prev || user.email || '');
      setBuyerPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  // Keep Tiket #1 holder synced when toggle is active
  useEffect(() => {
    if (useBuyerForFirstTicket && ticketHolders.length > 0) {
      setTicketHolders((prev) => {
        if (prev.length === 0) return prev;
        const copy = [...prev];
        copy[0] = {
          ...copy[0],
          name: buyerName,
          email: buyerEmail,
          phone: buyerPhone,
        };
        return copy;
      });
    }
  }, [useBuyerForFirstTicket, buyerName, buyerEmail, buyerPhone, ticketHolders.length]);

  const scrollToTop = () => {
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handleSafeBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(drawer)/(tabs)' as any);
    }
  };

  // Step 1 calculations
  const handleQuantityChange = (catId: string, delta: number) => {
    const category = categories.find((c) => c.id === catId);
    if (!category) return;

    const remainingStock = Number(category.stock ?? category.quota ?? 0);
    const maxPerOrder = category.max_per_transaction || 5;
    const limit = Math.min(remainingStock, maxPerOrder);
    const currentQty = selectedItems[catId] || 0;
    const newQty = Math.max(0, currentQty + delta);

    if (newQty > limit) {
      setFormError(
        `Maksimal pembelian untuk kategori "${category.name}" adalah ${limit} tiket.`
      );
      return;
    }

    setFormError(null);
    setSelectedItems((prev) => {
      const updated = { ...prev };
      if (newQty === 0) {
        delete updated[catId];
      } else {
        updated[catId] = newQty;
      }
      return updated;
    });
  };

  const totalPackages = useMemo(
    () => Object.values(selectedItems).reduce((sum, q) => sum + q, 0),
    [selectedItems]
  );

  const totalPhysicalTickets = useMemo(
    () =>
      Object.entries(selectedItems).reduce((sum, [catId, count]) => {
        const cat = categories.find((c) => c.id === catId);
        const bundleSize = cat?.tickets_per_package || 1;
        return sum + count * bundleSize;
      }, 0),
    [selectedItems, categories]
  );

  const subtotal = useMemo(
    () =>
      Object.entries(selectedItems).reduce((sum, [catId, count]) => {
        const cat = categories.find((c) => c.id === catId);
        return sum + (Number(cat?.price) || 0) * count;
      }, 0),
    [selectedItems, categories]
  );

  const adminFee = totalPackages > 0 ? APP_CONFIG.adminFee : 0;
  const grandTotal = subtotal + adminFee;

  // Step 1 -> Step 2: build ticket holders slots (supports bundling)
  const handleProceedToStep2 = () => {
    if (totalPackages === 0) {
      setFormError('Silakan pilih minimal 1 kategori tiket untuk melanjutkan.');
      scrollToTop();
      return;
    }

    setFormError(null);
    const newHolders: TicketHolder[] = [];
    let idx = 1;

    Object.entries(selectedItems).forEach(([catId, count]) => {
      const cat = categories.find((c) => c.id === catId);
      const bundleSize = cat?.tickets_per_package || 1;
      const physicalCount = count * bundleSize;

      for (let i = 0; i < physicalCount; i++) {
        const existing = ticketHolders[idx - 1];
        const useBuyer = idx === 1 && useBuyerForFirstTicket;
        newHolders.push({
          ticket_category_id: catId,
          ticket_index: idx,
          category_name: cat?.name || 'Tiket',
          name: useBuyer ? buyerName : existing?.name || '',
          email: useBuyer ? buyerEmail : existing?.email || '',
          phone: useBuyer ? buyerPhone : existing?.phone || '',
        });
        idx++;
      }
    });

    setTicketHolders(newHolders);
    setCurrentStep(2);
    scrollToTop();
  };

  const handleHolderChange = (
    index: number,
    field: keyof TicketHolder,
    value: string
  ) => {
    setFormError(null);
    setTicketHolders((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  // Step 2 -> Step 3: validate & create checkout order
  const handleProceedToStep3 = async () => {
    if (!event) return;

    if (!buyerName.trim() || !buyerEmail.trim() || !buyerPhone.trim()) {
      setFormError('Lengkapi nama lengkap, alamat email, dan nomor WhatsApp pemesan.');
      scrollToTop();
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(buyerEmail.trim())) {
      setFormError('Format alamat email pemesan tidak valid.');
      scrollToTop();
      return;
    }

    if (buyerPhone.trim().length < 9) {
      setFormError('Nomor WhatsApp/telepon minimal 9 digit.');
      scrollToTop();
      return;
    }

    for (let i = 0; i < ticketHolders.length; i++) {
      if (!ticketHolders[i].name?.trim()) {
        setFormError(
          `Harap isi nama lengkap pengunjung untuk Tiket #${i + 1} (${ticketHolders[i].category_name}).`
        );
        scrollToTop();
        return;
      }
    }

    try {
      setSubmittingOrder(true);
      setFormError(null);

      const itemsPayload = Object.entries(selectedItems).map(([catId, count]) => ({
        ticket_category_id: catId,
        quantity: count,
      }));

      const holdersPayload: TicketHolder[] = ticketHolders.map((h) => ({
        ticket_category_id: h.ticket_category_id,
        ticket_index: h.ticket_index,
        category_name: h.category_name,
        name: h.name.trim(),
        email: h.email?.trim() || undefined,
        phone: h.phone?.trim() || undefined,
      }));

      const checkoutRes = await orderService.createCheckout({
        event_id: event.id,
        buyer_name: buyerName.trim(),
        buyer_email: buyerEmail.trim(),
        buyer_phone: buyerPhone.trim(),
        items: itemsPayload,
        ticket_holders: holdersPayload,
      });

      setOrderResult(checkoutRes.order);
      setSnapToken(checkoutRes.snap_token || null);
      setRedirectUrl(checkoutRes.redirect_url || null);
      setCurrentStep(3);
      scrollToTop();
    } catch (err: any) {
      setFormError(
        err.message || 'Gagal membuat tagihan pesanan. Silakan periksa kuota tiket.'
      );
      scrollToTop();
    } finally {
      setSubmittingOrder(false);
    }
  };

  // Step 3: Simulate payment (demo)
  const handleSimulatePaymentDemo = async () => {
    if (!orderResult) return;
    try {
      setVerifyingPayment(true);
      setFormError(null);
      await orderService.simulatePayment(orderResult.id || orderResult.invoice_code);
      const ticketRes = await orderService
        .getOrderETickets(orderResult.id || orderResult.invoice_code)
        .catch(() => null);
      if (ticketRes?.order) {
        setOrderResult(ticketRes.order);
      }
      setIssuedTickets(ticketRes?.tickets || []);
      setCurrentStep(4);
      scrollToTop();
    } catch (err: any) {
      setFormError(err.message || 'Gagal memproses simulasi pembayaran.');
    } finally {
      setVerifyingPayment(false);
    }
  };

  // Step 3: Open Midtrans Snap URL (or fallback to demo simulator if DEMO-SNAP)
  const handleOpenMidtransSnap = async () => {
    if (!orderResult) return;

    if (!redirectUrl || !snapToken || snapToken.startsWith('DEMO-SNAP-')) {
      await handleSimulatePaymentDemo();
      return;
    }

    try {
      setVerifyingPayment(true);
      setFormError(null);
      await WebBrowser.openBrowserAsync(redirectUrl);

      // Sync order status after returning from Midtrans browser
      const statusRes = await orderService.getOrderStatus(
        orderResult.id || orderResult.invoice_code
      );
      if (statusRes.order?.status === 'paid') {
        setOrderResult(statusRes.order);
        const ticketRes = await orderService
          .getOrderETickets(orderResult.id || orderResult.invoice_code)
          .catch(() => null);
        setIssuedTickets(ticketRes?.tickets || statusRes.tickets || []);
        setCurrentStep(4);
        scrollToTop();
      } else {
        setFormError(
          'Pembayaran belum terkonfirmasi lunas. Jika baru membayar, tekan "Cek Status Pembayaran" atau gunakan mode Simulasi.'
        );
      }
    } catch (err: any) {
      setFormError(err.message || 'Gagal membuka halaman pembayaran Midtrans.');
    } finally {
      setVerifyingPayment(false);
    }
  };

  const handleCheckStatus = async () => {
    if (!orderResult) return;
    try {
      setVerifyingPayment(true);
      setFormError(null);
      const statusRes = await orderService.getOrderStatus(
        orderResult.id || orderResult.invoice_code
      );
      if (statusRes.order?.status === 'paid') {
        setOrderResult(statusRes.order);
        const ticketRes = await orderService
          .getOrderETickets(orderResult.id || orderResult.invoice_code)
          .catch(() => null);
        setIssuedTickets(ticketRes?.tickets || statusRes.tickets || []);
        setCurrentStep(4);
        scrollToTop();
      } else {
        setFormError('Status pesanan masih menunggu pembayaran.');
      }
    } catch (err: any) {
      setFormError(err.message || 'Gagal mengecek status pembayaran.');
    } finally {
      setVerifyingPayment(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <LoadingSpinner message="Memuat rincian event & kategori tiket..." />
      </View>
    );
  }

  if (loadError || !event) {
    return (
      <View style={[styles.container, styles.centered]}>
        <EmptyState
          title="Gagal Membuka Checkout"
          description={loadError || 'Event tidak ditemukan.'}
          actionTitle="Kembali"
          onActionPress={handleSafeBack}
        />
      </View>
    );
  }

  const stepsMeta = [
    { step: 1, label: 'Kategori' },
    { step: 2, label: 'Pemesan' },
    { step: 3, label: 'Bayar' },
    { step: 4, label: 'E-Ticket' },
  ];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Top App Bar */}
      <View style={[styles.navBar, { paddingTop: insets.top + SPACING.xs }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => {
            if (currentStep === 2) {
              setCurrentStep(1);
              setFormError(null);
            } else {
              handleSafeBack();
            }
          }}
        >
          <ArrowLeft size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.navTitle}>Checkout Tiket</Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Progress Stepper (4 Tahapan) */}
      <View style={styles.stepperCard}>
        {stepsMeta.map((item, index) => {
          const isActive = currentStep === item.step;
          const isPassed = currentStep > item.step;
          const canJumpBack = item.step < currentStep && currentStep === 2;

          return (
            <React.Fragment key={item.step}>
              <TouchableOpacity
                style={styles.stepperItem}
                disabled={!canJumpBack}
                activeOpacity={0.7}
                onPress={() => {
                  if (canJumpBack) {
                    setCurrentStep(item.step as 1 | 2);
                    setFormError(null);
                  }
                }}
              >
                <View
                  style={[
                    styles.stepCircle,
                    isActive && styles.stepCircleActive,
                    isPassed && styles.stepCirclePassed,
                  ]}
                >
                  {isPassed ? (
                    <Check size={13} color="#ffffff" strokeWidth={3} />
                  ) : (
                    <Text
                      style={[
                        styles.stepNum,
                        (isActive || isPassed) && styles.stepNumActive,
                      ]}
                    >
                      {item.step}
                    </Text>
                  )}
                </View>
                <Text
                  style={[
                    styles.stepLabel,
                    isActive && styles.stepLabelActive,
                    isPassed && styles.stepLabelPassed,
                  ]}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>

              {index < stepsMeta.length - 1 && (
                <View
                  style={[
                    styles.stepConnector,
                    isPassed && styles.stepConnectorPassed,
                  ]}
                />
              )}
            </React.Fragment>
          );
        })}
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: (currentStep < 3 ? 165 : 44) + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Compact Event Summary Banner */}
        <View style={styles.eventCard}>
          <Image
            source={{ uri: resolveImageUrl(event.poster) }}
            style={styles.eventPoster}
            resizeMode="cover"
          />
          <View style={styles.eventInfo}>
            <View style={styles.eventBadgeRow}>
              <View style={styles.genreBadge}>
                <Text style={styles.genreBadgeText}>
                  {event.genre || 'Konser Musik'}
                </Text>
              </View>
              <View style={styles.verifiedPill}>
                <ShieldCheck size={11} color={COLORS.success} />
                <Text style={styles.verifiedPillText}>Tiket Resmi</Text>
              </View>
            </View>

            <Text style={styles.eventName} numberOfLines={2}>
              {event.name}
            </Text>

            <View style={styles.eventMetaItem}>
              <Calendar size={12} color={COLORS.accent} style={{ marginRight: 5 }} />
              <Text style={styles.eventMetaText} numberOfLines={1}>
                {formatDate(event.event_date)}
                {event.event_time ? ` · ${formatTime(event.event_time)}` : ''}
              </Text>
            </View>
            <View style={styles.eventMetaItem}>
              <MapPin size={12} color={COLORS.danger} style={{ marginRight: 5 }} />
              <Text style={styles.eventMetaText} numberOfLines={1}>
                {event.venue || 'Venue'}
                {event.city ? `, ${event.city}` : ''}
              </Text>
            </View>
          </View>
        </View>

        {/* Inline Error Alert */}
        {formError ? (
          <View style={styles.errorBanner}>
            <AlertCircle size={16} color={COLORS.danger} style={{ marginTop: 1 }} />
            <Text style={styles.errorBannerText}>{formError}</Text>
          </View>
        ) : null}

        {/* ============================================================ */}
        {/* STEP 1: PILIH KATEGORI TIKET (Multi-category + Bundling)     */}
        {/* ============================================================ */}
        {currentStep === 1 && (
          <View>
            <View style={styles.sectionHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionTitle}>Pilih Kategori Tiket</Text>
                <Text style={styles.sectionSub}>
                  Pilih jenis dan jumlah tiket yang ingin Anda pesan.
                </Text>
              </View>
              <View style={styles.countPill}>
                <Text style={styles.countPillText}>{categories.length} Kategori</Text>
              </View>
            </View>

            {categories.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyCardText}>
                  Belum ada kategori tiket yang dibuka untuk event ini.
                </Text>
              </View>
            ) : (
              categories.map((cat) => {
                const count = selectedItems[cat.id] || 0;
                const remainingStock = Number(cat.stock ?? cat.quota ?? 0);
                const maxPerOrder = cat.max_per_transaction || 5;
                const limit = Math.min(remainingStock, maxPerOrder);
                const isSoldOut = remainingStock <= 0;
                const isBundling = (cat.tickets_per_package || 1) > 1;

                return (
                  <View
                    key={cat.id}
                    style={[
                      styles.categoryCard,
                      count > 0 && styles.categoryCardActive,
                      isSoldOut && { opacity: 0.6 },
                    ]}
                  >
                    <View style={styles.catTopRow}>
                      <Text style={styles.catName} numberOfLines={2}>
                        {cat.name}
                      </Text>
                      {isBundling && (
                        <View style={styles.bundlingBadge}>
                          <Text style={styles.bundlingBadgeText}>
                            Paket {cat.tickets_per_package} Tiket
                          </Text>
                        </View>
                      )}
                      {isSoldOut && (
                        <View style={styles.soldOutBadge}>
                          <Text style={styles.soldOutBadgeText}>Habis</Text>
                        </View>
                      )}
                    </View>

                    <Text style={styles.catDesc} numberOfLines={2}>
                      {cat.description ||
                        'Akses masuk resmi ke area panggung konser TIXGOO.'}
                    </Text>

                    <View style={styles.catDivider} />

                    <View style={styles.catBottomRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.catPriceLabel}>Harga per paket</Text>
                        <Text style={styles.catPrice}>
                          {formatRupiah(cat.price)}
                        </Text>
                        <Text
                          style={[
                            styles.catQuota,
                            {
                              color: isSoldOut
                                ? COLORS.danger
                                : remainingStock > 10
                                ? COLORS.success
                                : COLORS.warning,
                            },
                          ]}
                        >
                          {isSoldOut
                            ? 'Tiket habis'
                            : `Sisa kuota: ${remainingStock} tiket`}
                        </Text>
                      </View>

                      {!isSoldOut ? (
                        <View style={styles.counterWrap}>
                          <TouchableOpacity
                            style={[
                              styles.counterBtn,
                              count === 0 && styles.counterBtnDisabled,
                            ]}
                            onPress={() => handleQuantityChange(cat.id, -1)}
                            disabled={count === 0}
                            activeOpacity={0.75}
                          >
                            <Minus
                              size={15}
                              color={count === 0 ? COLORS.textSubtle : COLORS.text}
                            />
                          </TouchableOpacity>

                          <Text style={styles.counterValue}>{count}</Text>

                          <TouchableOpacity
                            style={[
                              styles.counterBtnPlus,
                              count >= limit && styles.counterBtnDisabled,
                            ]}
                            onPress={() => handleQuantityChange(cat.id, 1)}
                            disabled={count >= limit}
                            activeOpacity={0.75}
                          >
                            <Plus size={15} color="#ffffff" />
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <Text style={styles.soldOutText}>Sold Out</Text>
                      )}
                    </View>
                  </View>
                );
              })
            )}
          </View>
        )}

        {/* ============================================================ */}
        {/* STEP 2: DETAIL PEMESAN & DATA PEMILIK TIKET                  */}
        {/* ============================================================ */}
        {currentStep === 2 && (
          <View>
            {/* Card 1: Informasi Data Pemesan */}
            <View style={styles.formCard}>
              <View style={styles.formCardHeader}>
                <View style={styles.formCardTitleRow}>
                  <User size={16} color={COLORS.primary} />
                  <Text style={styles.formCardTitle}>Informasi Data Pemesan</Text>
                </View>
                <Text style={styles.formCardTag}>Kontak Pengiriman</Text>
              </View>

              <Input
                label="Nama Lengkap Pemesan *"
                value={buyerName}
                onChangeText={(t) => {
                  setBuyerName(t);
                  if (formError) setFormError(null);
                }}
                placeholder="Contoh: Budi Santoso"
                leftIcon={<User size={17} color={COLORS.textMuted} />}
              />

              <Input
                label="Alamat Email *"
                value={buyerEmail}
                onChangeText={(t) => {
                  setBuyerEmail(t);
                  if (formError) setFormError(null);
                }}
                placeholder="email@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                leftIcon={<Mail size={17} color={COLORS.textMuted} />}
              />

              <Input
                label="Nomor WhatsApp *"
                value={buyerPhone}
                onChangeText={(t) => {
                  setBuyerPhone(t);
                  if (formError) setFormError(null);
                }}
                placeholder="08xxxxxxxxxx"
                keyboardType="phone-pad"
                leftIcon={<Phone size={17} color={COLORS.textMuted} />}
              />

              {/* Checkbox auto-fill Tiket #1 */}
              <TouchableOpacity
                style={styles.checkboxRow}
                activeOpacity={0.75}
                onPress={() => setUseBuyerForFirstTicket((v) => !v)}
              >
                <View
                  style={[
                    styles.checkboxBox,
                    useBuyerForFirstTicket && styles.checkboxBoxChecked,
                  ]}
                >
                  {useBuyerForFirstTicket && (
                    <Check size={12} color="#ffffff" strokeWidth={3} />
                  )}
                </View>
                <Text style={styles.checkboxLabel}>
                  Gunakan data pemesan untuk pemilik Tiket #1
                </Text>
              </TouchableOpacity>
            </View>

            {/* Card 2: Data Pemilik Masing-Masing Tiket */}
            <View style={styles.formCard}>
              <View style={styles.formCardHeader}>
                <View style={styles.formCardTitleRow}>
                  <Users size={16} color={COLORS.primary} />
                  <Text style={styles.formCardTitle}>
                    Data Pemilik Tiket ({totalPhysicalTickets} Pengunjung)
                  </Text>
                </View>
              </View>
              <Text style={styles.holderHelper}>
                Nama pada masing-masing tiket akan tercetak langsung pada E-Ticket QR Code.
              </Text>

              {ticketHolders.map((holder, idx) => (
                <View key={idx} style={styles.holderBox}>
                  <View style={styles.holderHeader}>
                    <Text style={styles.holderTitle}>
                      Tiket #{idx + 1} · {holder.category_name}
                    </Text>
                    <View style={styles.holderTag}>
                      <Text style={styles.holderTagText}>
                        Pengunjung #{idx + 1}
                      </Text>
                    </View>
                  </View>

                  <Input
                    label="Nama Lengkap Pengunjung *"
                    value={holder.name || ''}
                    onChangeText={(val) => handleHolderChange(idx, 'name', val)}
                    placeholder="Nama sesuai identitas"
                    leftIcon={<User size={16} color={COLORS.textMuted} />}
                  />

                  <Input
                    label="Email Pengunjung (Opsional)"
                    value={holder.email || ''}
                    onChangeText={(val) => handleHolderChange(idx, 'email', val)}
                    placeholder="email@example.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    leftIcon={<Mail size={16} color={COLORS.textMuted} />}
                  />
                </View>
              ))}
            </View>

            {/* Card 3: Ringkasan Pesanan */}
            <View style={styles.formCard}>
              <View style={styles.formCardHeader}>
                <View style={styles.formCardTitleRow}>
                  <ShoppingBag size={16} color={COLORS.primary} />
                  <Text style={styles.formCardTitle}>Ringkasan Pesanan</Text>
                </View>
              </View>

              {Object.entries(selectedItems).map(([catId, count]) => {
                const cat = categories.find((c) => c.id === catId);
                if (!cat) return null;
                const bundleSize = cat.tickets_per_package || 1;
                return (
                  <View key={catId} style={styles.summaryRow}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={styles.summaryItemName}>{cat.name}</Text>
                      <Text style={styles.summaryItemSub}>
                        {count} paket × {formatRupiah(cat.price)}
                        {bundleSize > 1 ? ` (${count * bundleSize} tiket)` : ''}
                      </Text>
                    </View>
                    <Text style={styles.summaryItemPrice}>
                      {formatRupiah(Number(cat.price) * count)}
                    </Text>
                  </View>
                );
              })}

              <View style={styles.catDivider} />

              <View style={styles.receiptRow}>
                <Text style={styles.receiptLabel}>Subtotal Tiket</Text>
                <Text style={styles.receiptValue}>{formatRupiah(subtotal)}</Text>
              </View>
              <View style={styles.receiptRow}>
                <Text style={styles.receiptLabel}>Biaya Layanan Platform</Text>
                <Text style={styles.receiptValue}>{formatRupiah(adminFee)}</Text>
              </View>

              <View style={styles.catDivider} />

              <View style={styles.receiptRow}>
                <Text style={styles.totalLabel}>Total Pembayaran</Text>
                <Text style={styles.totalValue}>{formatRupiah(grandTotal)}</Text>
              </View>
            </View>
          </View>
        )}

        {/* ============================================================ */}
        {/* STEP 3: PEMBAYARAN MIDTRANS SANDBOX SNAP                     */}
        {/* ============================================================ */}
        {currentStep === 3 && (
          <View style={styles.paymentCard}>
            <View style={styles.paymentIconCircle}>
              <CreditCard size={28} color={COLORS.primary} />
            </View>

            <Text style={styles.paymentTitle}>Selesaikan Pembayaran Anda</Text>
            <Text style={styles.paymentSubtitle}>
              Pesanan{' '}
              <Text style={styles.paymentInvoiceBold}>
                #{orderResult?.invoice_code || 'INV-TAGIHAN'}
              </Text>{' '}
              siap dibayar melalui Midtrans Sandbox Snap Gateway.
            </Text>

            {/* Total Tagihan Box */}
            <View style={styles.billBox}>
              <Text style={styles.billLabel}>TOTAL TAGIHAN</Text>
              <Text style={styles.billAmount}>
                {formatRupiah(orderResult?.total ?? grandTotal)}
              </Text>
              <Text style={styles.billMeta}>
                {totalPhysicalTickets} Tiket Fisik · {buyerName}
              </Text>
            </View>

            {/* Payment Channels Grid */}
            <View style={styles.channelsBox}>
              <Text style={styles.channelsTitle}>
                Metode Pembayaran Tersedia (Midtrans):
              </Text>
              <View style={styles.channelsGrid}>
                {[
                  'QRIS Instan',
                  'BCA / Mandiri VA',
                  'BNI / BRI VA',
                  'E-Wallet / Kartu',
                ].map((method) => (
                  <View key={method} style={styles.channelChip}>
                    <Text style={styles.channelChipText}>{method}</Text>
                  </View>
                ))}
              </View>
            </View>

            <Button
              title="Bayar dengan Midtrans Snap"
              onPress={handleOpenMidtransSnap}
              loading={verifyingPayment}
              icon={<Lock size={16} color="#ffffff" />}
              style={{ width: '100%', marginTop: SPACING.sm }}
            />

            {/* Simulator Section (Demo UKK) */}
            <View style={styles.simulatorSection}>
              <Text style={styles.simulatorLabel}>
                MODE PENGUJIAN / DEMONSTRASI
              </Text>
              <TouchableOpacity
                style={[
                  styles.simPayBtn,
                  verifyingPayment && { opacity: 0.65 },
                ]}
                onPress={handleSimulatePaymentDemo}
                disabled={verifyingPayment}
                activeOpacity={0.85}
              >
                <CheckCircle2 size={17} color="#ffffff" />
                <Text style={styles.simPayBtnText}>
                  Simulasikan Pembayaran Berhasil
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.checkStatusBtn}
                onPress={handleCheckStatus}
                disabled={verifyingPayment}
                activeOpacity={0.75}
              >
                <RefreshCw size={14} color={COLORS.primary} />
                <Text style={styles.checkStatusText}>Cek Status Pembayaran</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ============================================================ */}
        {/* STEP 4: TRANSAKSI BERHASIL & E-TICKET                        */}
        {/* ============================================================ */}
        {currentStep === 4 && (
          <View style={styles.successContainer}>
            <View style={styles.successBannerCard}>
              <View style={styles.successIconBox}>
                <CheckCircle2 size={40} color={COLORS.success} />
              </View>
              <Text style={styles.successVerifiedLabel}>
                Pembayaran Terverifikasi
              </Text>
              <Text style={styles.successTitle}>
                Transaksi Berhasil! E-Ticket Siap
              </Text>
              <Text style={styles.successSub}>
                Terima kasih, <Text style={{ fontWeight: '700', color: COLORS.text }}>{orderResult?.buyer_name || buyerName}</Text>. E-Ticket resmi Anda telah diterbitkan oleh sistem TIXGOO.
              </Text>

              <View style={styles.successMetaCard}>
                <View style={styles.successMetaRow}>
                  <Text style={styles.successMetaLabel}>No. Invoice</Text>
                  <Text style={styles.successMetaValue}>
                    #{orderResult?.invoice_code || 'INV-TIXGOO'}
                  </Text>
                </View>
                <View style={styles.successMetaRow}>
                  <Text style={styles.successMetaLabel}>Total Dibayar</Text>
                  <Text style={styles.successMetaValue}>
                    {formatRupiah(orderResult?.total ?? grandTotal)}
                  </Text>
                </View>
                <View style={styles.successMetaRow}>
                  <Text style={styles.successMetaLabel}>Status</Text>
                  <View style={styles.lunasPill}>
                    <View style={styles.lunasDot} />
                    <Text style={styles.lunasText}>Lunas</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Daftar E-Ticket Resmi */}
            {issuedTickets.length > 0 && (
              <View style={styles.issuedSection}>
                <View style={styles.issuedHeaderRow}>
                  <Ticket size={16} color={COLORS.primary} />
                  <Text style={styles.issuedSectionTitle}>
                    E-Ticket Konser Resmi ({issuedTickets.length} Tiket)
                  </Text>
                </View>

                {issuedTickets.map((tkt, idx) => (
                  <TouchableOpacity
                    key={tkt.id || idx}
                    style={styles.issuedTicketCard}
                    activeOpacity={0.85}
                    onPress={() =>
                      router.push(`/ticket/${tkt.ticket_code || tkt.id}` as any)
                    }
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.issuedTicketLabel}>
                        TIKET #{idx + 1} ·{' '}
                        {(tkt.ticket_category || 'TIKET').toUpperCase()}
                      </Text>
                      <Text style={styles.issuedTicketCode}>
                        {tkt.ticket_code}
                      </Text>
                      <Text style={styles.issuedTicketOwner}>
                        Pemilik: {tkt.owner_name || buyerName}
                      </Text>
                    </View>
                    {tkt.qr_code && tkt.qr_code.startsWith('data:image') ? (
                      <Image
                        source={{ uri: tkt.qr_code }}
                        style={styles.issuedMiniQr}
                        resizeMode="contain"
                      />
                    ) : (
                      <ChevronRight size={18} color={COLORS.primary} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <Button
              title="Buka Dompet Tiket Saya"
              onPress={() => router.replace('/(drawer)/(tabs)/tickets' as any)}
              icon={<Ticket size={18} color="#ffffff" />}
              style={{ marginTop: SPACING.md, width: '100%' }}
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

      {/* Bottom Sticky Action Bar (Step 1 & Step 2) */}
      {currentStep < 3 && (
        <View
          style={[
            styles.bottomBar,
            { paddingBottom: Math.max(insets.bottom, SPACING.md) },
          ]}
        >
          <View style={styles.bottomPriceRow}>
            <Text style={styles.bottomPriceLabel} numberOfLines={1}>
              Total ({totalPackages} paket · {totalPhysicalTickets} tiket)
            </Text>
            <Text style={styles.bottomPriceValue}>
              {formatRupiah(grandTotal)}
            </Text>
          </View>

          {currentStep === 1 && (
            <Button
              title="Lanjut Data Pemesan"
              onPress={handleProceedToStep2}
              disabled={totalPackages === 0}
              size="md"
              fullWidth
            />
          )}

          {currentStep === 2 && (
            <View style={styles.step2Buttons}>
              <Button
                title="Kembali"
                variant="outline"
                size="md"
                fullWidth={false}
                style={styles.step2BackBtn}
                onPress={() => {
                  setCurrentStep(1);
                  setFormError(null);
                  scrollToTop();
                }}
              />
              <Button
                title="Lanjut Bayar"
                size="md"
                fullWidth={false}
                style={styles.step2NextBtn}
                onPress={handleProceedToStep3}
                loading={submittingOrder}
              />
            </View>
          )}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.surface,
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
    backgroundColor: COLORS.slate50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    fontSize: FONT_SIZE.base,
    fontWeight: '800',
    color: COLORS.text,
  },
  stepperCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  stepperItem: {
    alignItems: 'center',
    minWidth: 54,
  },
  stepCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.slate100,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  stepCircleActive: {
    backgroundColor: COLORS.primary,
  },
  stepCirclePassed: {
    backgroundColor: COLORS.success,
  },
  stepNum: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textMuted,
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
    fontWeight: '800',
    color: COLORS.primary,
  },
  stepLabelPassed: {
    fontWeight: '700',
    color: COLORS.success,
  },
  stepConnector: {
    flex: 1,
    height: 2,
    backgroundColor: COLORS.slate200,
    marginBottom: 14,
    marginHorizontal: 2,
  },
  stepConnectorPassed: {
    backgroundColor: COLORS.success,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
  },

  // Event Summary Banner
  eventCard: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
    gap: 14,
    ...SHADOWS.xs,
  },
  eventPoster: {
    width: 82,
    height: 92,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.slate100,
  },
  eventInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  eventBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 4,
  },
  genreBadge: {
    backgroundColor: COLORS.accentLight,
    borderWidth: 1,
    borderColor: '#dbeafe',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  genreBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.accent,
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  verifiedPillText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  eventName: {
    fontSize: FONT_SIZE.base,
    fontWeight: '800',
    color: COLORS.text,
    lineHeight: 20,
    marginBottom: 4,
  },
  eventMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  eventMetaText: {
    flex: 1,
    fontSize: 11,
    color: COLORS.textMuted,
  },

  // Error Banner
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: RADIUS.md,
    padding: SPACING.sm + 4,
    marginBottom: SPACING.md,
  },
  errorBannerText: {
    flex: 1,
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.danger,
    lineHeight: 17,
  },

  // Step 1: Categories
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm + 2,
    gap: 8,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '800',
    color: COLORS.text,
  },
  sectionSub: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  countPill: {
    backgroundColor: COLORS.primaryMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  countPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  emptyCardText: {
    fontSize: FONT_SIZE.xs + 1,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  categoryCard: {
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
    ...SHADOWS.xs,
  },
  categoryCardActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#fcfdff',
    ...SHADOWS.sm,
  },
  catTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  catName: {
    flex: 1,
    fontSize: FONT_SIZE.base + 1,
    fontWeight: '800',
    color: COLORS.text,
  },
  bundlingBadge: {
    backgroundColor: '#f5f3ff',
    borderWidth: 1,
    borderColor: '#ddd6fe',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  bundlingBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#6d28d9',
  },
  soldOutBadge: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  soldOutBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.danger,
  },
  catDesc: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    lineHeight: 17,
  },
  catDivider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: SPACING.sm + 4,
  },
  catBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  catPriceLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textSubtle,
  },
  catPrice: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 1,
  },
  catQuota: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  counterWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.slate50,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 4,
    gap: 4,
  },
  counterBtn: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.sm,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterBtnPlus: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterBtnDisabled: {
    opacity: 0.4,
  },
  counterValue: {
    minWidth: 28,
    textAlign: 'center',
    fontSize: FONT_SIZE.md,
    fontWeight: '800',
    color: COLORS.text,
  },
  soldOutText: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '800',
    color: COLORS.textSubtle,
  },

  // Step 2: Forms
  formCard: {
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
    ...SHADOWS.xs,
  },
  formCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    paddingBottom: SPACING.sm + 2,
    marginBottom: SPACING.md,
  },
  formCardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  formCardTitle: {
    fontSize: FONT_SIZE.base,
    fontWeight: '800',
    color: COLORS.text,
  },
  formCardTag: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textSubtle,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    marginTop: 2,
  },
  checkboxBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBoxChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  checkboxLabel: {
    flex: 1,
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  holderHelper: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: -8,
    marginBottom: SPACING.md,
    lineHeight: 16,
  },
  holderBox: {
    backgroundColor: COLORS.slate50,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    marginBottom: SPACING.md + 2,
  },
  holderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm + 2,
  },
  holderTitle: {
    fontSize: FONT_SIZE.xs + 1,
    fontWeight: '800',
    color: COLORS.primary,
    flex: 1,
    paddingRight: 8,
  },
  holderTag: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  holderTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryItemName: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: COLORS.text,
  },
  summaryItemSub: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  summaryItemPrice: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '800',
    color: COLORS.text,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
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

  // Step 3: Payment
  paymentCard: {
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.xxl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    ...SHADOWS.sm,
  },
  paymentIconCircle: {
    width: 58,
    height: 58,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.accentLight,
    borderWidth: 1,
    borderColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  paymentTitle: {
    fontSize: FONT_SIZE.xl,
    fontWeight: '900',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  paymentSubtitle: {
    fontSize: FONT_SIZE.xs + 1,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: SPACING.lg,
  },
  paymentInvoiceBold: {
    fontWeight: '800',
    color: COLORS.text,
  },
  billBox: {
    width: '100%',
    backgroundColor: COLORS.primaryMuted,
    borderWidth: 1,
    borderColor: '#c7d2fe',
    borderRadius: RADIUS.xl,
    padding: SPACING.md + 2,
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  billLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textMuted,
    letterSpacing: 0.7,
  },
  billAmount: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 4,
  },
  billMeta: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  channelsBox: {
    width: '100%',
    backgroundColor: COLORS.slate50,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  channelsTitle: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '800',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  channelsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  channelChip: {
    width: '48%',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingVertical: 9,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  channelChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  simulatorSection: {
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    marginTop: SPACING.lg,
    paddingTop: SPACING.md,
    alignItems: 'center',
    gap: 10,
  },
  simulatorLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textSubtle,
    letterSpacing: 0.7,
  },
  simPayBtn: {
    width: '100%',
    height: 46,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.success,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  simPayBtnText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: '#ffffff',
  },
  checkStatusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  checkStatusText: {
    fontSize: FONT_SIZE.xs + 1,
    fontWeight: '700',
    color: COLORS.primary,
  },

  // Step 4: Success & E-Ticket
  successContainer: {
    alignItems: 'center',
  },
  successBannerCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.xxl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    ...SHADOWS.sm,
  },
  successIconBox: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.successBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  successVerifiedLabel: {
    fontSize: FONT_SIZE.xs + 1,
    fontWeight: '700',
    color: COLORS.success,
    marginBottom: 4,
  },
  successTitle: {
    fontSize: 21,
    fontWeight: '900',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  successSub: {
    fontSize: FONT_SIZE.xs + 1,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: SPACING.lg,
  },
  successMetaCard: {
    width: '100%',
    backgroundColor: COLORS.slate50,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  successMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  lunasPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.successBg,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  lunasDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.success,
  },
  lunasText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.success,
  },
  issuedSection: {
    width: '100%',
    marginTop: SPACING.lg,
    gap: 10,
  },
  issuedHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  issuedSectionTitle: {
    fontSize: FONT_SIZE.base,
    fontWeight: '800',
    color: COLORS.text,
  },
  issuedTicketCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
    ...SHADOWS.xs,
  },
  issuedTicketLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textMuted,
    marginBottom: 2,
  },
  issuedTicketCode: {
    fontSize: FONT_SIZE.base,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 1,
  },
  issuedTicketOwner: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  issuedMiniQr: {
    width: 60,
    height: 60,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },

  // Bottom Sticky Action Bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 10,
    ...SHADOWS.lg,
  },
  bottomPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  bottomPriceLabel: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    fontWeight: '600',
    flexShrink: 1,
  },
  bottomPriceValue: {
    fontSize: FONT_SIZE.lg + 1,
    fontWeight: '900',
    color: COLORS.primary,
  },
  step2Buttons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  step2BackBtn: {
    flex: 0.4,
    paddingHorizontal: SPACING.md,
  },
  step2NextBtn: {
    flex: 0.6,
    paddingHorizontal: SPACING.md,
  },
});
