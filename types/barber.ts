export type AppointmentStatus = "pending" | "confirmed" | "completed" | "cancelled";

export interface Barber {
  id: string;
  name: string;
  role: string;
  city: string;
  bio?: string;
  priceOverrides?: Record<string, number>;
}

export interface Service {
  id: string;
  name: string;
  price: number;
  duration: number;
}

export interface Appointment {
  id: string;
  customerName: string;
  customerPhone: string;
  barberId: string;
  serviceId: string;
  date: string;
  time: string;
  status: AppointmentStatus;
  createdAt: string;
  styleNote?: string;
}

export interface BlockedSlot {
  id: string;
  barberId: string;
  date: string;
  time: string;
  reason?: string;
}