import { apiClient } from './client';
import { ApiResponse, Event, Artist, TicketCategory, Banner } from '../types';

export interface EventFilterParams {
  city?: string;
  genre?: string;
  search?: string;
  status?: string;
}

export const eventService = {
  /**
   * Mengambil daftar event (mendukung filter kota, pencarian, dan genre)
   */
  async getEvents(params: EventFilterParams = {}): Promise<Event[]> {
    const response = await apiClient.get<ApiResponse<Event[]>>('/events', { params });
    return response.data.data || [];
  },

  /**
   * Mengambil detail event spesifik berdasarkan UUID
   */
  async getEventById(id: string): Promise<Event> {
    const response = await apiClient.get<ApiResponse<Event>>(`/events/${id}`);
    if (!response.data.data) {
      throw new Error(response.data.message || 'Event tidak ditemukan');
    }
    return response.data.data;
  },

  /**
   * Mengambil daftar artis pengisi acara dalam suatu event
   */
  async getEventArtists(eventId: string): Promise<Artist[]> {
    const response = await apiClient.get<ApiResponse<Artist[]>>(`/artists/event/${eventId}`);
    return response.data.data || [];
  },

  /**
   * Mengambil kategori tiket beserta harga, kuota stok, dan status bundling
   */
  async getTicketCategories(eventId: string): Promise<TicketCategory[]> {
    const response = await apiClient.get<ApiResponse<TicketCategory[]>>(
      `/tickets/category/event/${eventId}`
    );
    return response.data.data || [];
  },

  /**
   * Mengambil banner promosi aktif untuk carousel beranda
   */
  async getActiveBanners(): Promise<Banner[]> {
    const response = await apiClient.get<ApiResponse<Banner[]>>('/banners/active');
    return response.data.data || [];
  },
};

export default eventService;
