import { Appointment, Barber, Service } from "@/types/barber";

export const BARBERS: Barber[] = [
  {
    id: "b1",
    name: "דניאל כהן",
    role: "ספר ראשי ודירוגים",
    city: "ראשון לציון",
    bio: "מתמחה בדירוגים מדויקים, עיצוב שיער מודרני וקו זקן נקי.",
    priceOverrides: {
      s1: 80,
      s2: 115,
      s3: 60,
    },
  },
  {
    id: "b2",
    name: "עומר לוי",
    role: "עיצוב שיער וזקן",
    city: "תל אביב-יפו",
    bio: "עבודה קפדנית עם מספריים ותער, התאמה אישית למבנה הפנים.",
    priceOverrides: {
      s1: 70,
      s2: 100,
      s3: 50,
    },
  },
];

export const SERVICES: Service[] = [
  { id: "s1", name: "תספורת גבר", price: 70, duration: 30 },
  { id: "s2", name: "תספורת + עיצוב זקן", price: 100, duration: 45 },
  { id: "s3", name: "תספורת ילד", price: 50, duration: 30 },
];

export const TIME_SLOTS = [
  "10:00", "10:30", "11:00", "11:30", "12:00", "12:30",
  "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30",
];

export function getServicePriceForBarber(
  service: Service | undefined,
  barber: Barber | undefined
): number {
  if (!service) return 0;
  const overridePrice = barber?.priceOverrides?.[service.id];
  return typeof overridePrice === "number" ? overridePrice : service.price;
}

export function formatLocalDate(dateObj: Date): string {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const day = String(dateObj.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function timeToMinutes(timeStr: string): number {
  const [hours, minutes] = timeStr.split(":").map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

export function getInitialAppointments(_today?: string): Appointment[] {
  void _today;
  return [];
}