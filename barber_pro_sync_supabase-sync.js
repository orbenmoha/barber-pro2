import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// החלף את הערכים הבאים בפרטי הפרויקט שלך מתוך Supabase (Project Settings -> API)
const SUPABASE_URL = 'https://barber-pro-6eap.vercel.app/';
  const SUPABASE_ANON_KEY = 'sb_publishable_O8VTDWgZkhj01xk5CVDyzA_zrwV7EYq';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// טעינת כל הנתונים העדכניים מהענן
export async function loadBarberState() {
  const [appointmentsRes, blockedRes, ratingsRes] = await Promise.all([
    supabase
      .from('appointments')
      .select('*')
      .order('date', { ascending: true })
      .order('time', { ascending: true }),
    supabase
      .from('blocked_slots')
      .select('*')
      .order('start_at', { ascending: true }),
    supabase
      .from('ratings')
      .select('*')
      .order('created_at', { ascending: false }),
  ]);

  if (appointmentsRes.error) console.error('שגיאה בטעינת תורים:', appointmentsRes.error);
  if (blockedRes.error) console.error('שגיאה בטעינת משבצות חסומות:', blockedRes.error);
  if (ratingsRes.error) console.error('שגיאה בטעינת דירוגים:', ratingsRes.error);

  return {
    appointments: appointmentsRes.data ?? [],
    blockedSlots: blockedRes.data ?? [],
    ratings: ratingsRes.data ?? [],
  };
}

// הוספת תור חדש ל-Supabase (מותאם לעמודות הקיימות בטבלה appointments)
export async function createAppointment(appt) {
  const payload = {
    id: appt.id || crypto.randomUUID(),
    customer_name: appt.customer_name,
    customer_phone: appt.customer_phone,
    barber_id: appt.barber_id,
    service_id: appt.service_id,
    date: appt.date,
    time: appt.time,
    status: appt.status || 'confirmed',
    style_note: appt.style_note || '',
  };

  const { data, error } = await supabase
    .from('appointments')
    .insert(payload)
    .select()
    .single();

  if (error) {
    console.error('שגיאה ביצירת תור:', error);
    return null;
  }
  return data;
}

// עדכון סטטוס תור (למשל אישור / ביטול / סיום)
export async function updateAppointmentStatus(id, status) {
  const { data, error } = await supabase
    .from('appointments')
    .update({ status })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('שגיאה בעדכון תור:', error);
    return null;
  }
  return data;
}

// הוספת דירוג חדש לטבלת ratings
export async function addRating({ appointment_id, client_id, staff_id = null, score, comment = '' }) {
  const { data, error } = await supabase
    .from('ratings')
    .insert({
      appointment_id,
      client_id,
      staff_id,
      score: Number(score),
      comment,
    })
    .select()
    .single();

  if (error) {
    console.error('שגיאה בהוספת דירוג:', error);
    return null;
  }
  return data;
}

// האזנה בזמן אמת לכל שינוי בטבלאות בין טלפון למחשב
export function subscribeToLiveChanges(onUpdate) {
  const channel = supabase
    .channel('barber-pro-realtime-channel')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'appointments' },
      (payload) => onUpdate('appointments', payload)
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'blocked_slots' },
      (payload) => onUpdate('blocked_slots', payload)
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'ratings' },
      (payload) => onUpdate('ratings', payload)
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
