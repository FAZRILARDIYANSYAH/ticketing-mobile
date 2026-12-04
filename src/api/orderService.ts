import { apiClient } from './client';
import {
  ApiResponse,
  CheckoutPayload,
  CheckoutResponseData,
  ETicketsResponse,
  IssuedTicket,
  Order,
  OrderDetailResponse,
  OrderStatusResponse,
} from '../types';

export const orderService = {
  /**
   * Membuat order checkout multi-step (dukung auth user & guest)
   */
  async createCheckout(payload: CheckoutPayload): Promise<CheckoutResponseData> {
    const response = await apiClient.post<ApiResponse<CheckoutResponseData>>(
      '/orders/checkout',
      payload
    );
    if (!response.data.data) {
      throw new Error(response.data.message || 'Gagal memproses checkout pesanan');
    }
    return response.data.data;
  },

  /**
   * Cek status pesanan & sinkronisasi pembayaran Midtrans
   */
  async getOrderStatus(orderIdOrInvoice: string): Promise<OrderStatusResponse> {
    const response = await apiClient.get<ApiResponse<OrderStatusResponse>>(
      `/orders/${orderIdOrInvoice}/status`
    );
    if (!response.data.data) {
      throw new Error(response.data.message || 'Pesanan tidak ditemukan');
    }
    return response.data.data;
  },

  /**
   * Ambil detail lengkap order beserta item kategori tiketnya
   */
  async getOrderById(orderId: string): Promise<OrderDetailResponse> {
    const response = await apiClient.get<ApiResponse<OrderDetailResponse>>(
      `/orders/${orderId}`
    );
    if (!response.data.data) {
      throw new Error(response.data.message || 'Detail pesanan tidak ditemukan');
    }
    return response.data.data;
  },

  /**
   * Simulasi pembayaran Midtrans Sandbox (Testing / UKK Demo)
   */
  async simulatePayment(orderIdOrInvoice: string): Promise<any> {
    const response = await apiClient.post<ApiResponse<any>>(
      `/orders/${orderIdOrInvoice}/simulate-payment`
    );
    if (!response.data.data) {
      throw new Error(response.data.message || 'Gagal memproses simulasi pembayaran');
    }
    return response.data.data;
  },

  /**
   * Ambil E-Ticket dari transaksi yang telah lunas
   */
  async getOrderETickets(orderIdOrInvoice: string): Promise<ETicketsResponse['data']> {
    const response = await apiClient.get<ETicketsResponse>(
      `/orders/${orderIdOrInvoice}/e-tickets`
    );
    if (!response.data.data) {
      throw new Error(response.data.message || 'E-Ticket belum tersedia atau belum lunas');
    }
    return response.data.data;
  },

  /**
   * Riwayat seluruh transaksi milik pengguna yang sedang login
   */
  async getMyOrders(): Promise<Order[]> {
    const response = await apiClient.get<ApiResponse<Order[]>>('/orders/my');
    const payload = response.data?.data ?? response.data;
    return Array.isArray(payload) ? payload : [];
  },

  /**
   * Dompet tiket digital milik pengguna yang sedang login
   */
  async getMyTickets(): Promise<IssuedTicket[]> {
    const response = await apiClient.get<ApiResponse<IssuedTicket[]>>('/tickets/my');
    const payload = response.data?.data ?? response.data;
    return Array.isArray(payload) ? payload : [];
  },
};

export default orderService;
