"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  Scissors,
  Calendar,
  Clock,
  User,
  Phone,
  CheckCircle,
  XCircle,
  BarChart3,
  MessageSquare,
  ShieldCheck,
  DollarSign,
  Lock,
  LogOut,
  Trash2,
  Sparkles,
  Search,
  AlertTriangle,
  Check,
  Wand2,
  PlusCircle,
  MapPin,
  ChevronDown,
  ArrowLeft,
  Home,
  Ban,
  Copy,
  Download,
  CheckCheck,
  Star,
  PhoneCall,
} from "lucide-react";

export type AppointmentStatus = "pending" | "confirmed" | "completed" | "cancelled";

export interface Barber {
  id: string;
  name: string;
  city: string;
  role: string;
  bio?: string;
  priceOverrides?: Record<string, number>;
}

export interface Service {
  id: string;
  name: string;
  duration: number;
  price: number;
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
  reason: string;
}

export const BARBERS: Barber[] = [
  {
    id: "barber-1",
    name: "איתי כהן",
    city: "ראשון לציון",
    role: "מומחה דירוגים וזקן",
    bio: "עבודה מדויקת, קווים נקיים ודירוגים חלקים באווירה רגועה ומקצועית.",
  },
  {
    id: "barber-2",
    name: "דניאל לוי",
    city: "תל אביב",
    role: "סטיילינג ותספורות מודרניות",
    bio: "התאמת תספורת למבנה פנים, טקסטורה טבעית ועיצוב זקן מוקפד.",
    priceOverrides: {
      "haircut-beard": 125,
    },
  },
];

export const SERVICES: Service[] = [
  {
    id: "haircut",
    name: "תספורת ודירוג",
    duration: 30,
    price: 80,
  },
  {
    id: "haircut-beard",
    name: "תספורת + עיצוב זקן",
    duration: 45,
    price: 110,
  },
  {
    id: "beard",
    name: "סידור ועיצוב זקן",
    duration: 20,
    price: 45,
  },
];

export const TIME_SLOTS: string[] = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "17:30",
  "18:00",
  "18:30",
  "19:00",
  "19:30",
];

export function getServicePriceForBarber(
  service: Service | undefined,
  barber: Barber | undefined
): number {
  if (!service) return 0;
  if (barber?.priceOverrides && typeof barber.priceOverrides[service.id] === "number") {
    return barber.priceOverrides[service.id];
  }
  return service.price;
}

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function timeToMinutes(timeStr: string): number {
  const [hoursStr, minutesStr] = timeStr.split(":");
  const hours = Number(hoursStr) || 0;
  const minutes = Number(minutesStr) || 0;
  return hours * 60 + minutes;
}

export function getInitialAppointments(dateStr: string): Appointment[] {
  if (!dateStr) return [];
  const nowIso = new Date().toISOString();
  return [
    {
      id: "seed-1",
      customerName: "עומר מזרחי",
      customerPhone: "050-2345678",
      barberId: "barber-1",
      serviceId: "haircut-beard",
      date: dateStr,
      time: "10:00",
      status: "confirmed",
      createdAt: nowIso,
      styleNote: "דירוג נקי וחד",
    },
    {
      id: "seed-2",
      customerName: "נועם אברהם",
      customerPhone: "052-8765432",
      barberId: "barber-1",
      serviceId: "haircut",
      date: dateStr,
      time: "11:30",
      status: "pending",
      createdAt: nowIso,
    },
    {
      id: "seed-3",
      customerName: "יובל כץ",
      customerPhone: "054-3456789",
      barberId: "barber-2",
      serviceId: "haircut",
      date: dateStr,
      time: "12:00",
      status: "confirmed",
      createdAt: nowIso,
      styleNote: "תספורת קלאסית מסודרת",
    },
  ];
}

const STORAGE_KEY = "barber_pro_appointments_v2";
const BLOCKED_STORAGE_KEY = "barber_pro_blocked_slots_v1";
const RATING_STORAGE_KEY = "barber_pro_site_rating_v1";
const AUTH_STORAGE_KEY = "barber_pro_auth_v1";

const QUICK_NOTES = [
  "דירוג נקי וחד",
  "קיצור למעלה + סידור זקן",
  "תספורת קלאסית מסודרת",
];

function isValidPhone(phone: string): boolean {
  const digitsOnly = phone.replace(/\D/g, "");
  return digitsOnly.length >= 9 && digitsOnly.length <= 12;
}

function toWhatsAppPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("972")) return digits;
  if (digits.startsWith("0")) return `972${digits.slice(1)}`;
  return digits;
}

export default function BarberBookingSystem() {
  const [view, setView] = useState<"home" | "client" | "barber">("home");
  const [todayStr, setTodayStr] = useState("");
  const [tomorrowStr, setTomorrowStr] = useState("");
  const [dayAfterStr, setDayAfterStr] = useState("");

  const [authenticatedBarberId, setAuthenticatedBarberId] = useState<string | null>(null);
  const [loginBarberId, setLoginBarberId] = useState(BARBERS[0].id);
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlot[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const [userRating, setUserRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [ratingCount, setRatingCount] = useState<number>(0);

  const [statusFilter, setStatusFilter] = useState<"all" | AppointmentStatus>("all");
  const [barberSearch, setBarberSearch] = useState("");
  const [barberScheduleDate, setBarberScheduleDate] = useState("");

  const [showManualAdd, setShowManualAdd] = useState(false);
  const [manualName, setManualName] = useState("");
  const [manualPhone, setManualPhone] = useState("");
  const [manualServiceId, setManualServiceId] = useState(SERVICES[0].id);
  const [manualDate, setManualDate] = useState("");
  const [manualTime, setManualTime] = useState(TIME_SLOTS[0]);

  const [showBlockSlotPanel, setShowBlockSlotPanel] = useState(false);
  const [blockTime, setBlockTime] = useState(TIME_SLOTS[2]);
  const [blockReason, setBlockReason] = useState("הפסקה");

  const [noticeToast, setNoticeToast] = useState<string | null>(null);

  const [selectedBarber, setSelectedBarber] = useState(BARBERS[0].id);
  const [expandedBarberId, setExpandedBarberId] = useState<string | null>(BARBERS[0].id);
  const [selectedService, setSelectedService] = useState(SERVICES[0].id);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [styleNote, setStyleNote] = useState("");
  const [bookingSuccess, setBookingSuccess] = useState(false);

  useEffect(() => {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    const dayAfter = new Date(now);
    dayAfter.setDate(now.getDate() + 2);

    const computedToday = formatLocalDate(now);
    const computedTomorrow = formatLocalDate(tomorrow);
    const computedDayAfter = formatLocalDate(dayAfter);

    setTodayStr(computedToday);
    setTomorrowStr(computedTomorrow);
    setDayAfterStr(computedDayAfter);
    setSelectedDate((prev) => prev || computedToday);
    setManualDate((prev) => prev || computedToday);
    setBarberScheduleDate((prev) => prev || computedToday);

    try {
      const savedAuth = localStorage.getItem(AUTH_STORAGE_KEY);
      if (savedAuth && BARBERS.some((b) => b.id === savedAuth)) {
        setAuthenticatedBarberId(savedAuth);
      }

      const savedApps = localStorage.getItem(STORAGE_KEY);
      if (savedApps) {
        const parsedApps = JSON.parse(savedApps);
        if (Array.isArray(parsedApps)) {
          setAppointments(parsedApps);
        }
      } else {
        setAppointments(getInitialAppointments(computedToday));
      }

      const savedBlocked = localStorage.getItem(BLOCKED_STORAGE_KEY);
      if (savedBlocked) {
        const parsedBlocked = JSON.parse(savedBlocked);
        if (Array.isArray(parsedBlocked)) {
          setBlockedSlots(parsedBlocked);
        }
      }

      const savedRating = localStorage.getItem(RATING_STORAGE_KEY);
      if (savedRating) {
        const parsedRating = JSON.parse(savedRating);
        if (typeof parsedRating?.score === "number") {
          setUserRating(parsedRating.score);
          setRatingCount(Number(parsedRating.count) || 1);
        }
      }
    } catch {
      setAppointments(getInitialAppointments(computedToday));
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments));
      localStorage.setItem(BLOCKED_STORAGE_KEY, JSON.stringify(blockedSlots));
    } catch {
      // ignore storage write error
    }
  }, [appointments, blockedSlots, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    try {
      if (authenticatedBarberId) {
        localStorage.setItem(AUTH_STORAGE_KEY, authenticatedBarberId);
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // ignore storage write error
    }
  }, [authenticatedBarberId, isLoaded]);

  const showNotice = (text: string) => {
    setNoticeToast(text);
    setTimeout(() => {
      setNoticeToast((prev) => (prev === text ? null : prev));
    }, 5500);
  };

  const handleRateSite = (score: number) => {
    const nextCount = userRating > 0 ? ratingCount : ratingCount + 1;
    setUserRating(score);
    setRatingCount(nextCount);
    try {
      localStorage.setItem(
        RATING_STORAGE_KEY,
        JSON.stringify({ score, count: nextCount })
      );
    } catch {
      // ignore storage write error
    }
    showNotice(`תודה שדירגת את האתר ב-${score} מתוך 5 כוכבים!`);
  };

  const handleBarberLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoggingIn(true);

    try {
      const res = await fetch("/api/barber-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barberId: loginBarberId,
          password: loginPassword,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setLoginError(data.error || "התחברות נכשלה");
      } else {
        setAuthenticatedBarberId(data.barberId);
        setLoginPassword("");
        setStatusFilter("all");
        setBarberSearch("");
      }
    } catch {
      setLoginError("שגיאת תקשורת מול השרת");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleBarberLogout = () => {
    setAuthenticatedBarberId(null);
    setShowManualAdd(false);
    setShowBlockSlotPanel(false);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore storage write error
    }
    showNotice("התנתקת מהמרחב האישי.");
  };

  const selectedBarberObj = BARBERS.find((b) => b.id === selectedBarber);
  const selectedServiceObj = SERVICES.find((s) => s.id === selectedService);
  const selectedServicePrice = getServicePriceForBarber(
    selectedServiceObj,
    selectedBarberObj
  );
  const selectedDuration = selectedServiceObj?.duration ?? 30;

  const isSlotBlocked = (
    barberId: string,
    dateStr: string,
    slotTime: string,
    newDurationMinutes: number
  ) => {
    const startA = timeToMinutes(slotTime);
    const endA = startA + newDurationMinutes;

    const blockedByBarber = blockedSlots.some(
      (b) => b.barberId === barberId && b.date === dateStr && b.time === slotTime
    );
    if (blockedByBarber) return true;

    return appointments.some((app) => {
      if (app.barberId !== barberId || app.date !== dateStr || app.status === "cancelled") {
        return false;
      }
      const existingService = SERVICES.find((s) => s.id === app.serviceId);
      const startB = timeToMinutes(app.time);
      const endB = startB + (existingService?.duration ?? 30);
      return startA < endB && endA > startB;
    });
  };

  const blockedTimes = useMemo(() => {
    return TIME_SLOTS.filter((slot) =>
      isSlotBlocked(selectedBarber, selectedDate, slot, selectedDuration)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appointments, blockedSlots, selectedBarber, selectedDate, selectedDuration]);

  const availableSlotsCount = useMemo(() => {
    return TIME_SLOTS.length - blockedTimes.length;
  }, [blockedTimes]);

  const totalOpenSlotsToday = useMemo(() => {
    if (!todayStr) return TIME_SLOTS.length * BARBERS.length;
    return BARBERS.reduce((sum, barber) => {
      const openForBarber = TIME_SLOTS.filter(
        (slot) => !isSlotBlocked(barber.id, todayStr, slot, 30)
      ).length;
      return sum + openForBarber;
    }, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appointments, blockedSlots, todayStr]);

  const completionSteps = useMemo(() => {
    let score = 1;
    if (selectedDate && selectedTime) score += 1;
    if (customerName.trim() && isValidPhone(customerPhone)) score += 1;
    return score;
  }, [selectedDate, selectedTime, customerName, customerPhone]);

  const handleBookAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.trim();
    const cleanNote = styleNote.trim();
    if (!selectedTime || !cleanName || !cleanPhone) return;

    if (!isValidPhone(cleanPhone)) {
      showNotice("אנא הזן מספר טלפון תקין (לפחות 9 ספרות).");
      return;
    }

    if (isSlotBlocked(selectedBarber, selectedDate, selectedTime, selectedDuration)) {
      showNotice("השעה שנבחרה אינה פנויה. בחר שעה אחרת.");
      setSelectedTime("");
      return;
    }

    const newApp: Appointment = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      customerName: cleanName,
      customerPhone: cleanPhone,
      barberId: selectedBarber,
      serviceId: selectedService,
      date: selectedDate,
      time: selectedTime,
      status: "pending",
      createdAt: new Date().toISOString(),
      styleNote: cleanNote || undefined,
    };

    setAppointments((prev) => [newApp, ...prev]);
    setBookingSuccess(true);
    setSelectedTime("");
    showNotice(
      `בקשת התור של ${cleanName} (${cleanPhone}) לשעה ${newApp.time} נרשמה. יש להגיע בזמן ולא לאחר.`
    );
  };

  const handleManualAddAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authenticatedBarberId) return;
    const cleanName = manualName.trim();
    const cleanPhone = manualPhone.trim();
    if (!cleanName || !cleanPhone || !manualDate || !manualTime) return;

    if (!isValidPhone(cleanPhone)) {
      showNotice("מספר הטלפון שהוזן אינו תקין.");
      return;
    }

    const srv = SERVICES.find((s) => s.id === manualServiceId);
    if (isSlotBlocked(authenticatedBarberId, manualDate, manualTime, srv?.duration ?? 30)) {
      showNotice("כבר קיים תור חופף או חסימה בשעה שבחרת.");
      return;
    }

    const created: Appointment = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      customerName: cleanName,
      customerPhone: cleanPhone,
      barberId: authenticatedBarberId,
      serviceId: manualServiceId,
      date: manualDate,
      time: manualTime,
      status: "confirmed",
      createdAt: new Date().toISOString(),
    };

    setAppointments((prev) => [created, ...prev]);
    setManualName("");
    setManualPhone("");
    setShowManualAdd(false);
    showNotice(
      `תור מאושר נוסף עבור ${cleanName} בשעה ${manualTime}. תזכורת: להגיע בזמן ולא לאחר.`
    );
  };

  const handleBlockSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authenticatedBarberId || !barberScheduleDate || !blockTime) return;

    const alreadyBlocked = blockedSlots.some(
      (b) =>
        b.barberId === authenticatedBarberId &&
        b.date === barberScheduleDate &&
        b.time === blockTime
    );
    if (alreadyBlocked) {
      showNotice(`השעה ${blockTime} כבר חסומה בתאריך ${barberScheduleDate}.`);
      return;
    }

    const item: BlockedSlot = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      barberId: authenticatedBarberId,
      date: barberScheduleDate,
      time: blockTime,
      reason: blockReason.trim() || "חסום ע״י הספר",
    };

    setBlockedSlots((prev) => [...prev, item]);
    setShowBlockSlotPanel(false);
    showNotice(`השעה ${blockTime} נחסמה בתאריך ${barberScheduleDate} (${item.reason}).`);
  };

  const handleUnblockSlot = (id: string) => {
    setBlockedSlots((prev) => prev.filter((b) => b.id !== id));
    showNotice("החסימה הוסרה והשעה חזרה להיות זמינה.");
  };

  const handleStatusChange = (id: string, newStatus: AppointmentStatus) => {
    const target = appointments.find((a) => a.id === id);
    if (!target) return;

    setAppointments((prev) =>
      prev.map((app) => (app.id === id ? { ...app, status: newStatus } : app))
    );

    if (newStatus === "confirmed") {
      showNotice(
        `התור של ${target.customerName} (${target.customerPhone}) לשעה ${target.time} אושר. יש להגיע בזמן ולא לאחר.`
      );
    } else if (newStatus === "completed") {
      showNotice(`הטיפול של ${target.customerName} סומן כהושלם.`);
    } else if (newStatus === "cancelled") {
      showNotice(`התור של ${target.customerName} (${target.customerPhone}) בוטל.`);
    }
  };

  const handleClearAllAppointments = () => {
    setAppointments(getInitialAppointments(todayStr));
    setBlockedSlots([]);
    showNotice("כל התורים והחסימות נוקו והלוח ריק.");
  };

  const currentBarber = BARBERS.find((b) => b.id === authenticatedBarberId);

  const barberAppointments = useMemo(() => {
    if (!authenticatedBarberId) return [];
    return appointments
      .filter((app) => app.barberId === authenticatedBarberId)
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  }, [appointments, authenticatedBarberId]);

  const dayBarberBlockedSlots = useMemo(() => {
    if (!authenticatedBarberId) return [];
    return blockedSlots.filter(
      (b) => b.barberId === authenticatedBarberId && b.date === barberScheduleDate
    );
  }, [blockedSlots, authenticatedBarberId, barberScheduleDate]);

  const filteredBarberAppointments = useMemo(() => {
    const q = barberSearch.trim().toLowerCase();
    return barberAppointments.filter((app) => {
      const matchesStatus = statusFilter === "all" || app.status === statusFilter;
      const matchesSearch =
        !q ||
        app.customerName.toLowerCase().includes(q) ||
        app.customerPhone.toLowerCase().includes(q) ||
        app.time.includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [barberAppointments, statusFilter, barberSearch]);

  const stats = useMemo(() => {
    const activeApps = barberAppointments.filter((a) => a.status !== "cancelled");
    const confirmedApps = barberAppointments.filter(
      (a) => a.status === "confirmed" || a.status === "completed"
    );
    const pendingApps = barberAppointments.filter((a) => a.status === "pending");

    const estimatedRevenue = confirmedApps.reduce((total, app) => {
      const srv = SERVICES.find((s) => s.id === app.serviceId);
      return total + getServicePriceForBarber(srv, currentBarber);
    }, 0);

    return {
      total: activeApps.length,
      confirmed: confirmedApps.length,
      pending: pendingApps.length,
      revenue: estimatedRevenue,
    };
  }, [barberAppointments, currentBarber]);

  const handleCopyDaySummary = async () => {
    const dayApps = barberAppointments.filter(
      (a) => a.date === barberScheduleDate && a.status !== "cancelled"
    );
    const lines = [
      `סיכום יומן — ${currentBarber?.name || ""} (${barberScheduleDate})`,
      ...dayApps.map((a) => {
        const srv = SERVICES.find((s) => s.id === a.serviceId)?.name || "";
        return `${a.time} | ${a.customerName} (${a.customerPhone}) — ${srv} [${a.status}]`;
      }),
    ];
    if (dayApps.length === 0) {
      lines.push("אין תורים פעילים ביום זה.");
    }

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      showNotice("סיכום היומן הועתק ללוח.");
    } catch {
      showNotice("לא ניתן היה להעתיק אוטומטית.");
    }
  };

  const handleExportCsv = () => {
    const header = "Date,Time,Customer,Phone,Service,Price,Status,StyleNote";
    const rows = barberAppointments.map((app) => {
      const srv = SERVICES.find((s) => s.id === app.serviceId);
      const price = getServicePriceForBarber(srv, currentBarber);
      return `"${app.date}","${app.time}","${app.customerName}","${app.customerPhone}","${srv?.name || ""}",${price},"${app.status}","${app.styleNote || ""}"`;
    });
    const csvContent = "\uFEFF" + [header, ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `barber-schedule-${currentBarber?.id || "barber"}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showNotice("קובץ CSV של היומן ירד למחשב.");
  };

  const quickDates = [
    { label: "היום", value: todayStr },
    { label: "מחר", value: tomorrowStr },
    { label: "מחרתיים", value: dayAfterStr },
  ].filter((d) => Boolean(d.value));

  const activeStarScore = hoverRating || userRating;

  return (
    <div className="min-h-screen flex flex-col bg-[#09090b] text-zinc-100 relative overflow-x-clip">
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-28 right-1/4 w-[28rem] h-[28rem] bg-yellow-400/18 rounded-full blur-3xl" />
        <div className="absolute top-1/3 left-8 w-96 h-96 bg-yellow-300/12 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-12 w-96 h-96 bg-yellow-500/10 rounded-full blur-3xl" />
      </div>

      {noticeToast && (
        <div className="fixed bottom-5 left-5 right-5 md:left-auto md:w-96 bg-zinc-900 text-white p-4 rounded-2xl shadow-2xl border-2 border-yellow-400 flex items-start gap-3 z-50">
          <MessageSquare className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
          <div className="text-sm font-semibold leading-relaxed">{noticeToast}</div>
        </div>
      )}

      <header className="border-b border-yellow-400/20 bg-zinc-950/95 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setView("home");
              setBookingSuccess(false);
            }}
            className="flex items-center gap-2.5 text-right group"
          >
            <div className="bg-yellow-400 p-2 rounded-xl text-black shadow-md shadow-yellow-400/30 group-hover:bg-yellow-300 transition">
              <Scissors className="w-5 h-5" />
            </div>
            <div>
              <span className="font-black text-base sm:text-lg tracking-tight block leading-none text-yellow-300">
                BARBER PRO
              </span>
              <span className="text-[11px] text-zinc-300 hidden sm:block mt-0.5">
                אתר קביעות התור של ישראל
              </span>
            </div>
          </button>

          <div className="flex bg-zinc-900 border border-yellow-400/25 p-1 rounded-xl">
            <button
              onClick={() => {
                setView("home");
                setBookingSuccess(false);
              }}
              className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition flex items-center gap-1 ${
                view === "home"
                  ? "bg-yellow-400 text-black shadow-sm"
                  : "text-zinc-300 hover:text-yellow-300"
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              בית
            </button>
            <button
              onClick={() => {
                setView("client");
                setBookingSuccess(false);
              }}
              className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${
                view === "client"
                  ? "bg-yellow-400 text-black shadow-sm"
                  : "text-zinc-300 hover:text-yellow-300"
              }`}
            >
              הזמנת תור
            </button>
            <button
              onClick={() => setView("barber")}
              className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition flex items-center gap-1.5 ${
                view === "barber"
                  ? "bg-yellow-400 text-black shadow-sm"
                  : "text-zinc-300 hover:text-yellow-300"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              מרחב ספרים
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 sm:py-12 relative z-10">
        {view === "home" ? (
          <div className="max-w-5xl mx-auto space-y-10">
            <section className="bg-zinc-900/90 border border-yellow-400/35 rounded-3xl p-7 sm:p-11 shadow-2xl text-center space-y-6">
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-2 bg-yellow-400/15 border border-yellow-400/45 text-yellow-300 text-xs sm:text-sm font-extrabold px-4 py-1.5 rounded-full">
                  <Sparkles className="w-4 h-4 text-yellow-400" />
                  אתר קביעות התור של ישראל
                </span>
                <span className="inline-flex items-center gap-1.5 bg-zinc-950 border border-zinc-700 text-zinc-200 text-xs sm:text-sm font-bold px-3.5 py-1.5 rounded-full">
                  <Clock className="w-3.5 h-3.5 text-yellow-400" />
                  {totalOpenSlotsToday} שעות פנויות היום
                </span>
              </div>

              <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-[1.1] text-white">
                התור שלך למספרה,
                <span className="block text-yellow-400 mt-1">בלי לחכות ובלי בלאגן.</span>
              </h1>

              <p className="text-zinc-200 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
                בחר את הספר בעיר שלך, ראה שעות פנויות בזמן אמת, בדוק מחירון מותאם מראש ושריין תור בכמה לחיצות.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => setView("client")}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-yellow-400 hover:bg-yellow-300 text-black font-black px-8 py-4 rounded-2xl text-base sm:text-lg transition shadow-xl shadow-yellow-400/25"
                >
                  <span>קביעת תור עכשיו</span>
                  <ArrowLeft className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => setView("barber")}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-zinc-950 hover:bg-zinc-800 border border-yellow-400/40 text-yellow-300 font-bold px-6 py-4 rounded-2xl text-sm sm:text-base transition"
                >
                  <ShieldCheck className="w-5 h-5 text-yellow-400" />
                  <span>כניסה למרחב ספרים</span>
                </button>
              </div>

              <div className="pt-3 border-t border-zinc-800/90 grid grid-cols-1 sm:grid-cols-3 gap-3 text-right text-xs sm:text-sm">
                <div className="bg-zinc-950/80 border border-zinc-800 rounded-2xl px-4 py-3">
                  <span className="text-yellow-400 font-black ml-1.5">1.</span>
                  <span className="text-zinc-200 font-semibold">בוחרים ספר ועיר מתאימה</span>
                </div>
                <div className="bg-zinc-950/80 border border-zinc-800 rounded-2xl px-4 py-3">
                  <span className="text-yellow-400 font-black ml-1.5">2.</span>
                  <span className="text-zinc-200 font-semibold">תופסים תאריך ושעה פנויה</span>
                </div>
                <div className="bg-zinc-950/80 border border-zinc-800 rounded-2xl px-4 py-3">
                  <span className="text-yellow-400 font-black ml-1.5">3.</span>
                  <span className="text-zinc-200 font-semibold">מגיעים בזמן ולא מאחרים</span>
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-zinc-900/85 border border-yellow-400/25 rounded-2xl p-6 space-y-2">
                <div className="text-yellow-400 font-extrabold text-sm">01 • זמינות חכמה</div>
                <h2 className="font-bold text-lg text-white">מניעת כפילויות אוטומטית</h2>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  המערכת מחשבת משך טיפול וחוסמת אוטומטית שעות תפוסות, חופפות או חסומות.
                </p>
              </div>

              <div className="bg-zinc-900/85 border border-yellow-400/25 rounded-2xl p-6 space-y-2">
                <div className="text-yellow-400 font-extrabold text-sm">02 • מחירון שקוף</div>
                <h2 className="font-bold text-lg text-white">מחיר מותאם לכל ספר</h2>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  רואים מראש את המחיר המדויק של הטיפול אצל הספר שבחרת.
                </p>
              </div>

              <div className="bg-zinc-900/85 border border-yellow-400/25 rounded-2xl p-6 space-y-2">
                <div className="text-yellow-400 font-extrabold text-sm">03 • דיוק בלוח הזמנים</div>
                <h2 className="font-bold text-lg text-white">מגיעים בזמן ולא מאחרים</h2>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  הגעה בזמן שומרת על זמני הטיפול שלך ושל הלקוחות שאחריך.
                </p>
              </div>
            </section>

            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl sm:text-2xl font-black text-white">הספרים שלנו</h2>
                <button
                  type="button"
                  onClick={() => setView("client")}
                  className="text-xs sm:text-sm font-extrabold text-yellow-400 hover:text-yellow-300"
                >
                  לכל שעות הפתיחה ←
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {BARBERS.map((barber) => {
                  const prices = SERVICES.map((s) =>
                    getServicePriceForBarber(s, barber)
                  );
                  const minPrice = Math.min(...prices);
                  const maxPrice = Math.max(...prices);
                  const barberOpenToday = todayStr
                    ? TIME_SLOTS.filter(
                        (slot) => !isSlotBlocked(barber.id, todayStr, slot, 30)
                      ).length
                    : TIME_SLOTS.length;

                  return (
                    <div
                      key={barber.id}
                      className="bg-zinc-900/90 border border-zinc-800 rounded-3xl p-6 flex flex-col justify-between gap-4 hover:border-yellow-400/60 transition"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-xl font-black text-white">{barber.name}</span>
                          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-black bg-yellow-400 px-3 py-1 rounded-full">
                            <MapPin className="w-3.5 h-3.5" />
                            {barber.city}
                          </span>
                        </div>
                        <div className="text-xs sm:text-sm text-yellow-300 font-semibold">{barber.role}</div>
                        {barber.bio && (
                          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                            {barber.bio}
                          </p>
                        )}
                        <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between text-xs text-zinc-300">
                          <span>
                            טווח טיפולים: <strong className="text-yellow-400">₪{minPrice}–₪{maxPrice}</strong>
                          </span>
                          <span>
                            פנוי היום: <strong className="text-emerald-400">{barberOpenToday} שעות</strong>
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBarber(barber.id);
                          setExpandedBarberId(barber.id);
                          setSelectedTime("");
                          setView("client");
                        }}
                        className="w-full bg-zinc-950 hover:bg-yellow-400 border border-yellow-400/40 hover:border-yellow-400 text-yellow-300 hover:text-black font-extrabold py-2.5 rounded-xl text-sm transition"
                      >
                        קבע תור אצל {barber.name} ({barber.city})
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        ) : view === "client" ? (
          <div className="grid grid-cols-1 xl:grid-cols-[1fr_minmax(0,580px)_1fr] items-start gap-8">
            <aside className="hidden xl:flex flex-col justify-between space-y-6 pt-3 select-none">
              <div className="bg-zinc-900/85 border border-yellow-400/40 rounded-3xl p-7 shadow-2xl">
                <div className="text-xs font-extrabold tracking-widest uppercase text-yellow-400 mb-3">
                  ISRAEL BARBER BOOKING
                </div>
                <div className="text-4xl font-black leading-[1.15] text-white">
                  אתר קביעות התור של <span className="text-yellow-400">ישראל</span>
                </div>
                <p className="text-sm text-zinc-200 mt-4 leading-relaxed">
                  תור מסודר, שעות פנויות בזמן אמת ומחירים שקופים לפי הספר שבחרת — בלי לחכות בתור ובלי הודעות מיותרות.
                </p>
                <div className="mt-5 pt-4 border-t border-zinc-800 flex items-center justify-between text-xs text-zinc-300">
                  <span>שעות פנויות לתאריך הנבחר</span>
                  <span className="text-yellow-400 font-black text-sm">
                    {availableSlotsCount} מתוך {TIME_SLOTS.length}
                  </span>
                </div>
              </div>

              <div className="bg-zinc-900/75 border border-yellow-400/30 rounded-3xl p-6">
                <div className="text-2xl font-black text-white leading-snug">
                  דיוק של תער.
                  <span className="block text-yellow-400">סטייל של אלופים.</span>
                </div>
                <p className="text-xs text-zinc-300 mt-2.5 leading-relaxed">
                  חשוב להגיע לתור בזמן ולא לאחר כדי שנוכל לתת לך וללקוחות שאחריך שירות מדויק.
                </p>
              </div>
            </aside>

            <div className="w-full max-w-xl mx-auto">
              <div className="text-center mb-6">
                <div className="inline-flex items-center gap-1.5 bg-yellow-400/15 border border-yellow-400/45 text-yellow-300 text-xs font-extrabold px-3.5 py-1 rounded-full mb-3">
                  <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
                  אתר קביעות התור של ישראל
                </div>
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-2 text-white">
                  קביעת תור למספרה
                </h1>
                <p className="text-zinc-300 text-sm sm:text-base">
                  בחר ספר, טיפול, תאריך ושעה פנויה והשאר פרטים
                </p>

                <div className="mt-4 max-w-xs mx-auto">
                  <div className="flex justify-between text-[11px] text-zinc-300 mb-1.5 font-semibold">
                    <span>התקדמות מילוי הטופס</span>
                    <span className="text-yellow-400 font-black">{completionSteps}/3</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[1, 2, 3].map((step) => (
                      <div
                        key={step}
                        className={`h-1.5 rounded-full transition-all ${
                          completionSteps >= step ? "bg-yellow-400" : "bg-zinc-800"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {bookingSuccess ? (
                <div className="bg-zinc-900 border border-emerald-400/50 rounded-3xl p-8 text-center shadow-2xl">
                  <CheckCircle className="w-16 h-16 text-emerald-400 mx-auto mb-4" />
                  <h2 className="text-2xl font-extrabold mb-2 text-white">הבקשה נשמרה בהצלחה!</h2>
                  <p className="text-zinc-200 text-sm sm:text-base mb-4 leading-relaxed">
                    התור נרשם עבור <strong className="text-yellow-300">{customerName}</strong> ({customerPhone}) וממתין לאישור הספר במרחב האישי שלו.
                  </p>
                  {styleNote && (
                    <div className="text-xs text-yellow-300 bg-yellow-400/15 border border-yellow-400/40 rounded-xl px-4 py-2.5 mb-4 font-semibold">
                      בקשת סגנון שנרשמה: {styleNote}
                    </div>
                  )}
                  <div className="text-xs sm:text-sm text-yellow-200 bg-zinc-950 border border-yellow-400/40 rounded-2xl p-3.5 mb-6 flex items-center justify-center gap-2 font-semibold">
                    <AlertTriangle className="w-4 h-4 text-yellow-400 shrink-0" />
                    <span>חשוב להגיע לתור בזמן ולא לאחר.</span>
                  </div>
                  <button
                    onClick={() => {
                      setBookingSuccess(false);
                      setCustomerName("");
                      setCustomerPhone("");
                      setStyleNote("");
                    }}
                    className="bg-yellow-400 hover:bg-yellow-300 text-black font-black px-7 py-3 rounded-xl transition shadow-lg shadow-yellow-400/25"
                  >
                    קביעת תור נוסף
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleBookAppointment}
                  className="bg-zinc-900/95 border border-zinc-800 rounded-3xl p-5 sm:p-7 space-y-6 shadow-2xl"
                >
                  <div>
                    <label className="block text-sm font-extrabold text-yellow-300 mb-2.5">
                      1. בחר ספר
                    </label>
                    <div className="space-y-2.5">
                      {BARBERS.map((barber) => {
                        const isSelected = selectedBarber === barber.id;
                        const isOpen = expandedBarberId === barber.id;

                        return (
                          <div
                            key={barber.id}
                            className={`rounded-2xl border transition overflow-hidden ${
                              isSelected
                                ? "border-yellow-400 bg-yellow-400/10"
                                : "border-zinc-800 bg-zinc-950 hover:border-yellow-400/40"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedBarber(barber.id);
                                setSelectedTime("");
                                setExpandedBarberId((prev) =>
                                  prev === barber.id ? null : barber.id
                                );
                              }}
                              className="w-full p-4 flex items-center justify-between gap-3 text-right"
                            >
                              <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-extrabold text-base sm:text-lg text-white">
                                    {barber.name}
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-yellow-300 bg-yellow-400/15 border border-yellow-400/35 px-2.5 py-0.5 rounded-full">
                                    <MapPin className="w-3 h-3 text-yellow-400" />
                                    {barber.city}
                                  </span>
                                  {isSelected && (
                                    <span className="text-[11px] bg-yellow-400 text-black font-black px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                                      <Check className="w-3 h-3" />
                                      נבחר
                                    </span>
                                  )}
                                </div>
                              </div>

                              <ChevronDown
                                className={`w-5 h-5 text-zinc-400 shrink-0 transition-transform duration-200 ${
                                  isOpen ? "rotate-180 text-yellow-400" : ""
                                }`}
                              />
                            </button>

                            {isOpen && (
                              <div className="px-4 pb-4 pt-1 border-t border-zinc-800 text-xs sm:text-sm text-zinc-200 space-y-1.5">
                                <div className="flex items-center justify-between text-xs text-zinc-300">
                                  <span>התמחות: <strong className="text-white">{barber.role}</strong></span>
                                  <span>עיר: <strong className="text-yellow-300">{barber.city}</strong></span>
                                </div>
                                {barber.bio && (
                                  <p className="text-xs text-zinc-300 leading-relaxed">
                                    {barber.bio}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2.5">
                      <label className="block text-sm font-extrabold text-yellow-300">
                        2. בחר סוג טיפול
                      </label>
                      <span className="text-xs text-yellow-300 font-semibold">
                        מחירון עבור {selectedBarberObj?.name} ({selectedBarberObj?.city})
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      {SERVICES.map((service) => {
                        const displayPrice = getServicePriceForBarber(
                          service,
                          selectedBarberObj
                        );
                        const active = selectedService === service.id;
                        return (
                          <button
                            type="button"
                            key={service.id}
                            onClick={() => {
                              setSelectedService(service.id);
                              setSelectedTime("");
                            }}
                            className={`w-full p-4 rounded-2xl border flex items-center justify-between transition ${
                              active
                                ? "border-yellow-400 bg-yellow-400/12"
                                : "border-zinc-800 bg-zinc-950 hover:border-yellow-400/40"
                            }`}
                          >
                            <div className="text-right">
                              <div className="font-bold text-white">{service.name}</div>
                              <div className="text-xs text-zinc-300 mt-0.5">
                                משך טיפול: {service.duration} דקות
                              </div>
                            </div>
                            <div className="font-black text-lg text-yellow-400">
                              ₪{displayPrice}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2.5">
                      <label className="block text-sm font-extrabold text-yellow-300">
                        3. בחר תאריך ושעה
                      </label>
                      <span className="text-xs text-zinc-300 font-semibold">
                        {availableSlotsCount} שעות פנויות
                      </span>
                    </div>

                    {quickDates.length > 0 && (
                      <div className="flex gap-2 mb-3 flex-wrap">
                        {quickDates.map((qd) => {
                          const isCurrentDate = selectedDate === qd.value;
                          return (
                            <button
                              type="button"
                              key={qd.value}
                              onClick={() => {
                                setSelectedDate(qd.value);
                                setSelectedTime("");
                              }}
                              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                                isCurrentDate
                                  ? "bg-yellow-400 border-yellow-400 text-black"
                                  : "bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-yellow-400/50"
                              }`}
                            >
                              {qd.label}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="relative mb-3.5">
                      <Calendar className="w-5 h-5 text-yellow-400 absolute right-3.5 top-3 pointer-events-none" />
                      <input
                        type="date"
                        value={selectedDate}
                        min={todayStr || undefined}
                        onChange={(e) => {
                          setSelectedDate(e.target.value);
                          setSelectedTime("");
                        }}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-2.5 pr-11 pl-4 text-white focus:outline-none focus:border-yellow-400"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {TIME_SLOTS.map((time) => {
                        const isBooked = blockedTimes.includes(time);
                        const isSelected = selectedTime === time;
                        return (
                          <button
                            type="button"
                            key={time}
                            disabled={isBooked}
                            onClick={() => setSelectedTime(time)}
                            className={`py-2.5 rounded-xl text-sm font-bold border transition ${
                              isBooked
                                ? "bg-zinc-950/40 border-zinc-900 text-zinc-600 cursor-not-allowed line-through"
                                : isSelected
                                ? "bg-yellow-400 border-yellow-400 text-black font-black shadow-md shadow-yellow-400/25"
                                : "bg-zinc-950 border-zinc-800 text-zinc-100 hover:border-yellow-400/50"
                            }`}
                          >
                            {time}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-zinc-800">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                          שם מלא
                        </label>
                        <div className="relative">
                          <User className="w-4 h-4 text-yellow-400/80 absolute right-3.5 top-3" />
                          <input
                            type="text"
                            placeholder="ישראל ישראלי"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-2.5 pr-10 pl-3 text-sm text-white focus:outline-none focus:border-yellow-400"
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                          מספר טלפון
                        </label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-yellow-400/80 absolute right-3.5 top-3" />
                          <input
                            type="tel"
                            placeholder="050-0000000"
                            value={customerPhone}
                            onChange={(e) => setCustomerPhone(e.target.value)}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-2.5 pr-10 pl-3 text-sm text-white focus:outline-none focus:border-yellow-400"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5 gap-2 flex-wrap">
                        <label className="text-xs font-bold text-zinc-300 flex items-center gap-1">
                          <Wand2 className="w-3.5 h-3.5 text-yellow-400" />
                          בקשת סגנון לספר (אופציונלי)
                        </label>
                        <div className="flex gap-1.5 flex-wrap">
                          {QUICK_NOTES.map((note) => (
                            <button
                              type="button"
                              key={note}
                              onClick={() => setStyleNote(note)}
                              className="text-[11px] bg-zinc-950 hover:bg-yellow-400/15 border border-zinc-700 hover:border-yellow-400/50 text-zinc-200 px-2 py-0.5 rounded-lg transition"
                            >
                              {note}
                            </button>
                          ))}
                        </div>
                      </div>
                      <input
                        type="text"
                        placeholder="למשל: דירוג נקי, זקן מסודר..."
                        value={styleNote}
                        onChange={(e) => setStyleNote(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-2 px-3.5 text-sm text-white focus:outline-none focus:border-yellow-400"
                      />
                    </div>
                  </div>

                  <div className="bg-zinc-950 border border-yellow-400/25 rounded-2xl p-4 flex items-center justify-between text-sm">
                    <div className="space-y-0.5">
                      <div className="text-zinc-400 text-xs">סיכום הזמנה</div>
                      <div className="font-bold text-white">
                        {selectedBarberObj?.name} ({selectedBarberObj?.city}) • {selectedServiceObj?.name}
                      </div>
                      <div className="text-xs text-zinc-300">
                        {selectedDate || "בחר תאריך"} {selectedTime ? `בשעה ${selectedTime}` : "• בחר שעה"}
                      </div>
                    </div>
                    <div className="text-left">
                      <div className="text-xs text-zinc-400">לתשלום</div>
                      <div className="text-xl font-black text-yellow-400">
                        ₪{selectedServicePrice}
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={!selectedTime}
                    className="w-full bg-yellow-400 hover:bg-yellow-300 disabled:bg-zinc-800 disabled:text-zinc-500 text-black font-black py-3.5 rounded-2xl transition text-base sm:text-lg shadow-lg shadow-yellow-400/20"
                  >
                    {selectedTime
                      ? `אישור הזמנה לשעה ${selectedTime} (₪${selectedServicePrice})`
                      : "בחר שעה להמשך"}
                  </button>
                </form>
              )}
            </div>

            <aside className="hidden xl:flex flex-col justify-between space-y-6 pt-3 text-left select-none">
              <div className="bg-zinc-900/85 border border-zinc-800 rounded-3xl p-7 shadow-2xl">
                <div className="text-xs font-extrabold tracking-widest uppercase text-yellow-400 mb-3">
                  CLEAN FADES & BEARDS
                </div>
                <div className="text-4xl font-black leading-[1.15] text-white">
                  המקום שלך <span className="text-yellow-400">לתספורת מושלמת</span>
                </div>
                <p className="text-sm text-zinc-200 mt-4 leading-relaxed">
                  בחר את הספר שמתאים לסגנון שלך, ודא שהשעה פנויה ושריין מקום בכמה קליקים פשוטים.
                </p>
              </div>

              <div className="bg-yellow-400/12 border border-yellow-400/40 rounded-3xl p-6">
                <div className="text-2xl font-black text-yellow-300 leading-snug">
                  באים בזמן.
                  <span className="block text-white">יוצאים חדים.</span>
                </div>
              </div>
            </aside>
          </div>
        ) : !authenticatedBarberId ? (
          <div className="max-w-md mx-auto bg-zinc-900 border border-yellow-400/30 rounded-3xl p-6 sm:p-7 shadow-2xl">
            <div className="flex items-center gap-2.5 mb-2">
              <div className="p-2 rounded-xl bg-yellow-400/15 text-yellow-400">
                <Lock className="w-5 h-5" />
              </div>
              <h1 className="text-xl font-extrabold text-white">כניסה למרחב האישי</h1>
            </div>
            <p className="text-sm text-zinc-300 mb-6">
              בחר את הפרופיל שלך והזן את הסיסמה האישית שלך.
            </p>

            <form onSubmit={handleBarberLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-zinc-200 mb-1.5">
                  בחר ספר
                </label>
                <select
                  value={loginBarberId}
                  onChange={(e) => setLoginBarberId(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-2.5 px-3 text-white focus:outline-none focus:border-yellow-400"
                >
                  {BARBERS.map((barber) => (
                    <option key={barber.id} value={barber.id}>
                      {barber.name} — {barber.city} ({barber.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-zinc-200 mb-1.5">
                  סיסמה אישית
                </label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="הזן סיסמה"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-2.5 px-3 text-white focus:outline-none focus:border-yellow-400"
                  required
                />
              </div>

              {loginError && (
                <div className="text-sm text-red-300 bg-red-500/15 border border-red-500/40 rounded-xl p-3">
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full bg-yellow-400 hover:bg-yellow-300 disabled:bg-zinc-700 text-black font-black py-3 rounded-xl transition"
              >
                {isLoggingIn ? "מאמת סיסמה..." : "כניסה למרחב האישי"}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-7 max-w-6xl mx-auto">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-zinc-900/95 border border-yellow-400/35 p-5 rounded-3xl shadow-xl">
              <div>
                <h1 className="text-2xl font-black text-white">
                  שלום, <span className="text-yellow-400">{currentBarber?.name}</span>
                </h1>
                <p className="text-zinc-300 text-sm mt-0.5">
                  מרחב ניהול יומן, חסימות, לקוחות והכנסות • {currentBarber?.city} • {currentBarber?.role}
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => {
                    setShowManualAdd((prev) => !prev);
                    setShowBlockSlotPanel(false);
                  }}
                  className="flex items-center gap-1.5 bg-yellow-400 hover:bg-yellow-300 text-black px-3.5 py-2 rounded-xl text-xs sm:text-sm font-black transition"
                >
                  <PlusCircle className="w-4 h-4" />
                  הוסף תור ידני
                </button>
                <button
                  onClick={() => {
                    setShowBlockSlotPanel((prev) => !prev);
                    setShowManualAdd(false);
                  }}
                  className="flex items-center gap-1.5 bg-zinc-950 hover:bg-zinc-800 border border-yellow-400/40 text-yellow-300 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition"
                >
                  <Ban className="w-4 h-4" />
                  חסום שעה / הפסקה
                </button>
                <button
                  onClick={handleCopyDaySummary}
                  className="flex items-center gap-1.5 bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition"
                >
                  <Copy className="w-4 h-4 text-yellow-400" />
                  העתק סיכום יום
                </button>
                <button
                  onClick={handleExportCsv}
                  className="flex items-center gap-1.5 bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition"
                >
                  <Download className="w-4 h-4 text-yellow-400" />
                  CSV
                </button>
                <button
                  onClick={handleClearAllAppointments}
                  className="flex items-center gap-1.5 bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium transition"
                >
                  <Trash2 className="w-4 h-4" />
                  ניקוי לוח
                </button>
                <button
                  onClick={handleBarberLogout}
                  className="flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-white px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition"
                >
                  <LogOut className="w-4 h-4" />
                  התנתק
                </button>
              </div>
            </div>

            {showManualAdd && (
              <form
                onSubmit={handleManualAddAppointment}
                className="bg-zinc-900 border border-yellow-400/50 rounded-3xl p-5 space-y-4 shadow-xl"
              >
                <div className="font-extrabold text-base text-yellow-300">
                  הוספת תור מאושר ישירות עבור {currentBarber?.name} ({currentBarber?.city})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <input
                    type="text"
                    placeholder="שם הלקוח"
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl py-2 px-3 text-sm text-white focus:outline-none focus:border-yellow-400"
                    required
                  />
                  <input
                    type="tel"
                    placeholder="טלפון (050-0000000)"
                    value={manualPhone}
                    onChange={(e) => setManualPhone(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl py-2 px-3 text-sm text-white focus:outline-none focus:border-yellow-400"
                    required
                  />
                  <select
                    value={manualServiceId}
                    onChange={(e) => setManualServiceId(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl py-2 px-3 text-sm text-white focus:outline-none focus:border-yellow-400"
                  >
                    {SERVICES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} (₪{getServicePriceForBarber(s, currentBarber)})
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={manualDate}
                    min={todayStr || undefined}
                    onChange={(e) => setManualDate(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl py-2 px-3 text-sm text-white focus:outline-none focus:border-yellow-400"
                    required
                  />
                  <select
                    value={manualTime}
                    onChange={(e) => setManualTime(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl py-2 px-3 text-sm text-white focus:outline-none focus:border-yellow-400"
                  >
                    {TIME_SLOTS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowManualAdd(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
                  >
                    ביטול
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl text-xs font-black bg-yellow-400 text-black hover:bg-yellow-300"
                  >
                    שמור תור מאושר
                  </button>
                </div>
              </form>
            )}

            {showBlockSlotPanel && (
              <form
                onSubmit={handleBlockSlot}
                className="bg-zinc-900 border border-yellow-400/50 rounded-3xl p-5 space-y-4 shadow-xl"
              >
                <div className="font-extrabold text-base text-yellow-300">
                  חסימת שעה ביומן ({barberScheduleDate})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    value={blockTime}
                    onChange={(e) => setBlockTime(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl py-2 px-3 text-sm text-white focus:outline-none focus:border-yellow-400"
                  >
                    {TIME_SLOTS.map((t) => (
                      <option key={t} value={t}>
                        שעה {t}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    placeholder="סיבה (למשל: הפסקה, סידור...)"
                    className="sm:col-span-2 bg-zinc-950 border border-zinc-800 rounded-xl py-2 px-3 text-sm text-white focus:outline-none focus:border-yellow-400"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBlockSlotPanel(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
                  >
                    ביטול
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl text-xs font-black bg-yellow-400 text-black hover:bg-yellow-300"
                  >
                    חסום שעה
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl">
                <div className="flex items-center justify-between text-zinc-300 mb-2">
                  <span className="text-xs sm:text-sm font-semibold">סה״כ תורים פעילים</span>
                  <Calendar className="w-5 h-5 text-yellow-400" />
                </div>
                <div className="text-3xl font-black text-white">{stats.total}</div>
              </div>

              <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl">
                <div className="flex items-center justify-between text-zinc-300 mb-2">
                  <span className="text-xs sm:text-sm font-semibold">ממתינים לאישור</span>
                  <Clock className="w-5 h-5 text-yellow-400" />
                </div>
                <div className="text-3xl font-black text-yellow-400">
                  {stats.pending}
                </div>
              </div>

              <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl">
                <div className="flex items-center justify-between text-zinc-300 mb-2">
                  <span className="text-xs sm:text-sm font-semibold">מאושרים / הושלמו</span>
                  <BarChart3 className="w-5 h-5 text-emerald-400" />
                </div>
                <div className="text-3xl font-black text-emerald-400">
                  {stats.confirmed}
                </div>
              </div>

              <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl">
                <div className="flex items-center justify-between text-zinc-300 mb-2">
                  <span className="text-xs sm:text-sm font-semibold">הכנסה צפויה/מאושרת</span>
                  <DollarSign className="w-5 h-5 text-yellow-400" />
                </div>
                <div className="text-3xl font-black text-yellow-300">₪{stats.revenue}</div>
              </div>
            </div>

            <div className="bg-zinc-900/95 border border-zinc-800 rounded-3xl p-5 space-y-4 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-extrabold text-base sm:text-lg text-white">
                    מפת זמינות יומית ({barberScheduleDate})
                  </h2>
                  <p className="text-xs text-zinc-300">
                    רואים מיד אילו שעות פנויות, תפוסות או חסומות ביום הנבחר
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {quickDates.map((qd) => (
                    <button
                      key={qd.value}
                      type="button"
                      onClick={() => setBarberScheduleDate(qd.value)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                        barberScheduleDate === qd.value
                          ? "bg-yellow-400 border-yellow-400 text-black"
                          : "bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-yellow-400/50"
                      }`}
                    >
                      {qd.label}
                    </button>
                  ))}
                  <input
                    type="date"
                    value={barberScheduleDate}
                    onChange={(e) => setBarberScheduleDate(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl py-1.5 px-3 text-xs text-white focus:outline-none focus:border-yellow-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-7 gap-2">
                {TIME_SLOTS.map((slot) => {
                  const slotApp = barberAppointments.find(
                    (a) => a.date === barberScheduleDate && a.time === slot && a.status !== "cancelled"
                  );
                  const slotBlocked = dayBarberBlockedSlots.find((b) => b.time === slot);

                  let boxStyle = "bg-zinc-950 border-zinc-800 text-zinc-200";
                  let label = "פנוי";

                  if (slotBlocked) {
                    boxStyle = "bg-yellow-400/15 border-yellow-400/50 text-yellow-300";
                    label = slotBlocked.reason || "חסום";
                  } else if (slotApp) {
                    boxStyle = "bg-emerald-500/15 border-emerald-500/45 text-emerald-300";
                    label = slotApp.customerName;
                  }

                  return (
                    <div
                      key={slot}
                      className={`p-2.5 rounded-xl border text-center space-y-0.5 ${boxStyle}`}
                    >
                      <div className="text-xs font-black">{slot}</div>
                      <div className="text-[11px] truncate font-semibold">{label}</div>
                    </div>
                  );
                })}
              </div>

              {dayBarberBlockedSlots.length > 0 && (
                <div className="pt-2 border-t border-zinc-800 flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-yellow-300">שעות חסומות ביום זה:</span>
                  {dayBarberBlockedSlots.map((b) => (
                    <span
                      key={b.id}
                      className="inline-flex items-center gap-1.5 text-xs bg-zinc-950 border border-yellow-400/40 text-yellow-200 px-2.5 py-1 rounded-xl"
                    >
                      <strong>{b.time}</strong> ({b.reason})
                      <button
                        type="button"
                        onClick={() => handleUnblockSlot(b.id)}
                        className="text-zinc-400 hover:text-white font-bold"
                        title="שחרר שעה"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-xl">
              <div className="p-5 border-b border-zinc-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="font-extrabold text-lg text-white">
                  התורים שלי ({currentBarber?.name})
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-yellow-400/80 absolute right-3 top-2.5" />
                    <input
                      type="text"
                      value={barberSearch}
                      onChange={(e) => setBarberSearch(e.target.value)}
                      placeholder="חיפוש שם, טלפון או שעה..."
                      className="bg-zinc-950 border border-zinc-800 rounded-xl py-1.5 pr-9 pl-3 text-xs sm:text-sm text-white focus:outline-none focus:border-yellow-400"
                    />
                  </div>

                  <div className="flex bg-zinc-950 p-1 rounded-xl border border-zinc-800 self-start sm:self-auto overflow-x-auto max-w-full">
                    {(
                      [
                        { key: "all", label: "הכל" },
                        { key: "pending", label: "ממתינים" },
                        { key: "confirmed", label: "מאושרים" },
                        { key: "completed", label: "הושלמו" },
                        { key: "cancelled", label: "מבוטלים" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.key}
                        onClick={() => setStatusFilter(tab.key)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                          statusFilter === tab.key
                            ? "bg-yellow-400 text-black font-black"
                            : "text-zinc-300 hover:text-yellow-300"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="divide-y divide-zinc-800/80">
                {filteredBarberAppointments.length === 0 ? (
                  <div className="p-10 text-center text-zinc-400">
                    אין תורים רשומים כרגע
                  </div>
                ) : (
                  filteredBarberAppointments.map((app) => {
                    const service = SERVICES.find((s) => s.id === app.serviceId);
                    const appPrice = getServicePriceForBarber(service, currentBarber);
                    const waPhone = toWhatsAppPhone(app.customerPhone);

                    return (
                      <div
                        key={app.id}
                        className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-zinc-800/30 transition"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <span className="font-bold text-lg text-white">
                              {app.customerName}
                            </span>
                            <span className="text-xs sm:text-sm text-zinc-200 bg-zinc-950 px-2.5 py-0.5 rounded-lg border border-zinc-800">
                              {app.customerPhone}
                            </span>
                            {app.status === "pending" && (
                              <span className="text-xs bg-yellow-400/20 text-yellow-300 border border-yellow-400/40 px-2.5 py-0.5 rounded-full font-bold">
                                ממתין לאישור
                              </span>
                            )}
                            {app.status === "confirmed" && (
                              <span className="text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2.5 py-0.5 rounded-full font-bold">
                                מאושר
                              </span>
                            )}
                            {app.status === "completed" && (
                              <span className="text-xs bg-sky-500/20 text-sky-300 border border-sky-500/40 px-2.5 py-0.5 rounded-full font-bold">
                                הושלם
                              </span>
                            )}
                            {app.status === "cancelled" && (
                              <span className="text-xs bg-red-500/20 text-red-300 border border-red-500/40 px-2.5 py-0.5 rounded-full font-bold">
                                מבוטל
                              </span>
                            )}
                          </div>

                          <div className="text-sm text-zinc-300 flex flex-wrap gap-x-4 gap-y-1">
                            <span>
                              📅 {app.date} בשעה <strong className="text-white">{app.time}</strong>
                            </span>
                            <span>
                              ✂️ {service?.name} (<strong className="text-yellow-400">₪{appPrice}</strong>)
                            </span>
                          </div>

                          {app.styleNote && (
                            <div className="text-xs text-yellow-300/95 bg-yellow-400/10 border border-yellow-400/25 rounded-lg px-2.5 py-1 inline-block">
                              סגנון מבוקש: {app.styleNote}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          <a
                            href={`tel:${app.customerPhone.replace(/\D/g, "")}`}
                            className="flex items-center gap-1 bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 px-3 py-2 rounded-xl text-xs font-bold transition"
                            title="התקשר ללקוח"
                          >
                            <PhoneCall className="w-3.5 h-3.5 text-yellow-400" />
                            חייג
                          </a>

                          {waPhone && (
                            <a
                              href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                                `שלום ${app.customerName}, התור שלך אצל ${currentBarber?.name} ב-${app.date} בשעה ${app.time} מאושר. חשוב להגיע בזמן ולא לאחר.`
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1 bg-zinc-950 hover:bg-zinc-800 border border-yellow-400/35 text-yellow-300 px-3 py-2 rounded-xl text-xs font-bold transition"
                              title="פתח וואטסאפ ללקוח"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              WhatsApp
                            </a>
                          )}

                          {app.status !== "cancelled" && app.status !== "completed" && (
                            <>
                              {app.status === "pending" && (
                                <button
                                  onClick={() =>
                                    handleStatusChange(app.id, "confirmed")
                                  }
                                  className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-black px-4 py-2 rounded-xl text-sm font-extrabold transition"
                                >
                                  <CheckCircle className="w-4 h-4" />
                                  אשר תור
                                </button>
                              )}
                              {app.status === "confirmed" && (
                                <button
                                  onClick={() =>
                                    handleStatusChange(app.id, "completed")
                                  }
                                  className="flex items-center gap-1.5 bg-yellow-400 hover:bg-yellow-300 text-black px-4 py-2 rounded-xl text-sm font-extrabold transition"
                                >
                                  <CheckCheck className="w-4 h-4" />
                                  סמן כהושלם
                                </button>
                              )}
                              <button
                                onClick={() =>
                                  handleStatusChange(app.id, "cancelled")
                                }
                                className="flex items-center gap-1.5 bg-zinc-800 hover:bg-red-600 text-zinc-200 hover:text-white px-3.5 py-2 rounded-xl text-sm font-semibold transition"
                              >
                                <XCircle className="w-4 h-4" />
                                בטל תור
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-yellow-400/15 bg-zinc-950/95 relative z-10 mt-auto">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <span className="font-bold text-yellow-300">BARBER PRO</span>
            <span>•</span>
            <span>אתר קביעות התור של ישראל • נא להגיע בזמן ולא לאחר</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-zinc-300 font-medium">דרג את האתר:</span>
            <div className="flex items-center gap-0.5" role="group" aria-label="דירוג האתר">
              {[1, 2, 3, 4, 5].map((starNum) => {
                const filled = starNum <= activeStarScore;
                return (
                  <button
                    key={starNum}
                    type="button"
                    onMouseEnter={() => setHoverRating(starNum)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => handleRateSite(starNum)}
                    className="p-0.5 transition hover:scale-110"
                    aria-label={`${starNum} כוכבים`}
                  >
                    <Star
                      className={`w-4 h-4 ${
                        filled
                          ? "text-yellow-400 fill-yellow-400"
                          : "text-zinc-600 hover:text-yellow-300"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            {userRating > 0 && (
              <span className="text-[11px] text-yellow-300 font-bold">
                {userRating}/5 ({ratingCount})
              </span>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}