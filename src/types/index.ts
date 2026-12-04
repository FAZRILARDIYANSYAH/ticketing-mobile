// ==========================================
// USER & AUTH TYPES
// ==========================================
export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: 'user' | 'admin' | 'petugas';
  created_at?: string;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  token?: string;
  user?: User;
}

// ==========================================
// EVENT & ARTIST TYPES
// ==========================================
export interface Event {
  id: string;
  organizer_id?: string;
  name: string;
  description?: string;
  poster?: string;
  city?: string;
  venue?: string;
  capacity?: number;
  event_date: string;
  event_time?: string;
  genre?: string;
  status: 'draft' | 'published' | 'finished' | 'cancelled';
  organizer_name?: string;
  company_name?: string;
  min_price?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Artist {
  id: string;
  name: string;
  photo?: string;
  image_url?: string;
  genre?: string;
  role?: string;
}

export interface Banner {
  id: number | string;
  title: string;
  description?: string;
  image: string;
  is_active: boolean;
  link_url?: string;
}

// ==========================================
// TICKET CATEGORY & SELECTION TYPES
// ==========================================
export interface TicketCategory {
  id: string;
  event_id: string;
  name: string;
  price: number | string;
  stock: number;
  quota?: number | string;
  is_bundling?: boolean;
  bundling_qty?: number;
  max_per_transaction?: number;
  description?: string;
  tickets_per_package?: number; // Nilai > 1 jika kategori bundling
}

export interface SelectedTicketItem {
  ticket_category_id: string;
  category: TicketCategory;
  quantity: number;
}

export interface TicketHolder {
  ticket_category_id?: string;
  ticket_index?: number;
  category_name?: string;
  name: string;
  email?: string;
  phone?: string;
  identity_number?: string;
}

// ==========================================
// ORDER & PAYMENT TYPES
// ==========================================
export interface OrderItemPayload {
  ticket_category_id: string;
  quantity: number;
}

export interface CheckoutPayload {
  event_id: string;
  buyer_name: string;
  buyer_email: string;
  buyer_phone: string;
  items: OrderItemPayload[];
  ticket_holders?: TicketHolder[];
}

export interface Order {
  id: string;
  user_id?: string | null;
  event_id: string;
  invoice_code: string;
  buyer_name: string;
  buyer_email: string;
  buyer_phone: string;
  subtotal: number | string;
  admin_fee: number | string;
  total: number | string;
  total_amount?: number | string;
  item_count?: number;
  status: 'pending' | 'paid' | 'failed' | 'cancelled' | string;
  payment_status: 'pending' | 'settlement' | 'expire' | 'cancel' | string;
  snap_token?: string;
  midtrans_transaction_id?: string;
  created_at: string;
  event_name?: string;
  event_poster?: string;
  event_date?: string;
  event_time?: string;
  venue?: string;
  city?: string;
}

export interface OrderDetailItem {
  id: string;
  order_id: string;
  ticket_category_id: string;
  ticket_category?: string;
  category_name?: string;
  event_name?: string;
  quantity: number;
  ticket_quantity?: number;
  price: number | string;
  subtotal: number | string;
}

export interface OrderDetailResponse {
  order: Order;
  details: OrderDetailItem[];
}

export interface OrderStatusResponse {
  order: Order;
  payment: any;
  tickets: IssuedTicket[];
}

export interface CheckoutResponseData {
  order: Order;
  snap_token: string;
  redirect_url?: string;
  client_key?: string;
}

export interface IssuedTicket {
  id: string;
  order_id?: string;
  order_detail_id?: string;
  invoice_code?: string;
  ticket_code: string;
  qr_code?: string; // Base64 Data URL (image/png)
  owner_name?: string;
  holder_name?: string;
  owner_email?: string;
  owner_phone?: string;
  status: 'active' | 'used' | 'expired' | 'cancelled' | string;
  created_at?: string;
  ticket_category?: string;
  category_name?: string;
  event_id?: string;
  event_name?: string;
  poster?: string;
  event_poster?: string;
  event_date?: string;
  event_time?: string;
  venue?: string;
  city?: string;
  quantity?: number;
  price?: number | string;
}

export interface ETicketsResponse {
  success: boolean;
  message?: string;
  data: {
    order: Order;
    event: Event;
    details: any[];
    tickets: IssuedTicket[];
  };
}

// ==========================================
// API GENERIC RESPONSE
// ==========================================
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  total?: number;
}
