export type OrderStatus = "delivered" | "shipped" | "processing" | "cancelled";
export type PaymentMethod = "cod" | "bkash" | "nagad" | "card";
export type PaymentStatus = "paid" | "unpaid" | "refunded";

export interface Order {
  id: string;
  customer: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  product: string;
  quantity: number;
  amount: number; // order total
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  note: string;
  date: string; // ISO
}

// Mock data: replace with your real API response later
