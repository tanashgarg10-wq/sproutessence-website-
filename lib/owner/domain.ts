export const fulfilmentStates = ["New", "Accepted", "Preparing", "Ready", "Out for delivery", "Completed", "Cancelled"] as const;
export type FulfilmentState = typeof fulfilmentStates[number];
export type ReminderSettings = { firstMinutes: number; secondMinutes: number; repeatMinutes: number; pendingMinutes: number; beforeDeliveryMinutes: number; quietStart: string; quietEnd: string; initialDuringQuiet: boolean; dailySummary: boolean; dailyTime: string };
export const defaultReminders: ReminderSettings = { firstMinutes: 15, secondMinutes: 30, repeatMinutes: 60, pendingMinutes: 240, beforeDeliveryMinutes: 60, quietStart: "22:00", quietEnd: "08:00", initialDuringQuiet: true, dailySummary: true, dailyTime: "09:00" };
export type Preferences = { newOrders: boolean; reminders: boolean; previews: boolean };
export const defaultPreferences: Preferences = { newOrders: true, reminders: true, previews: false };
export function normaliseState(state: string): FulfilmentState {
  if (state === "Delivered") return "Completed";
  if (state === "Out for Delivery") return "Out for delivery";
  if (state === "Confirmed" || state === "Draft") return "New";
  return fulfilmentStates.includes(state as FulfilmentState) ? state as FulfilmentState : "New";
}
export function isFinal(state: string) { return ["Completed", "Delivered", "Cancelled"].includes(state); }
export function istParts(time: number | Date = Date.now()) {
  const shifted = new Date(Number(time) + 330 * 60000);
  return { day: shifted.toISOString().slice(0, 10), time: shifted.toISOString().slice(11, 16), minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes() };
}
export function istDayBounds(day = istParts().day) { const start = new Date(`${day}T00:00:00+05:30`).toISOString(); return [start, new Date(Date.parse(start) + 86400000).toISOString()]; }
export function inQuietHours(at: number, settings: ReminderSettings) {
  const minute = istParts(at).minutes;
  const [sh, sm] = settings.quietStart.split(":").map(Number), [eh, em] = settings.quietEnd.split(":").map(Number);
  const start = sh * 60 + sm, end = eh * 60 + em;
  return start === end ? false : start < end ? minute >= start && minute < end : minute >= start || minute < end;
}
export function allowedTime(at: number, settings: ReminderSettings) {
  if (!inQuietHours(at, settings)) return new Date(at).toISOString();
  let end = Date.parse(`${istParts(at).day}T${settings.quietEnd}:00+05:30`);
  if (end <= at) end += 86400000;
  return new Date(end).toISOString();
}
export function nextReminder(input: { state: string; createdAt: string; acknowledgedAt: string | null; deliveryAt: string | null; count: number; frequency: number | null; snoozedUntil: string | null }, settings: ReminderSettings, now = Date.now(), afterSend = false) {
  if (isFinal(input.state)) return null;
  let due: number;
  if (!input.acknowledgedAt) {
    due = input.count === 0 ? Date.parse(input.createdAt) + settings.firstMinutes * 60000 : input.count === 1 ? Date.parse(input.createdAt) + settings.secondMinutes * 60000 : now + Math.max(60, settings.repeatMinutes) * 60000;
    if (afterSend && due <= now) due = now + Math.max(60, settings.repeatMinutes) * 60000;
  } else {
    const interval = (input.frequency ?? settings.pendingMinutes) * 60000;
    due = input.deliveryAt ? Math.max(now + (afterSend ? interval : 60000), Date.parse(input.deliveryAt) - settings.beforeDeliveryMinutes * 60000) : now + interval;
  }
  due = Math.max(due, now, input.snoozedUntil ? Date.parse(input.snoozedUntil) : 0);
  return allowedTime(due, settings);
}
export function mergedMessageStatus(current: string, incoming: string) {
  const ranks: Record<string, number> = { queued: 0, submitting: 0, unknown: 0, submitted: 1, failed: 1, sent: 2, delivered: 3, read: 4 };
  if (current === "failed" && incoming === "sent") return "failed";
  if (incoming === "failed" && (ranks[current] ?? 0) >= 3) return current;
  if (incoming === "failed") return "failed";
  return (ranks[incoming] ?? -1) > (ranks[current] ?? -1) ? incoming : current;
}
export function messageError(code: number | null) {
  if (code === 131026) return "WhatsApp reported that the message could not be delivered. It did not confirm the cause; check the contact details or contact the customer manually.";
  if (code === 131047) return "The allowed messaging window has closed. An eligible approved template is required.";
  if (code === 132000 || code === 132001) return "The configured template or its parameters were rejected. Review the template configuration.";
  if (code === 190) return "WhatsApp rejected the account credentials. Reconnect the integration.";
  if ([4, 80007, 130429, 131048, 131056].includes(code ?? 0)) return "WhatsApp temporarily limited sending. A later retry may succeed.";
  return "WhatsApp reported a sending failure. Review the provider error or contact the customer manually; the cause has not been confirmed.";
}
