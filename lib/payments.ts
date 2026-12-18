import type { StoredOrder } from "./orders";

export type PaymentSession = { providerOrderId: string; checkoutUrl?: string; publicKey?: string };
export type VerifiedPayment = { verified: boolean; providerOrderId?: string; providerPaymentId?: string; paidAt?: string };
export type WebhookResult = { eventId: string; orderNumber: string; status: "paid" | "failed" | "refunded"; providerPaymentId?: string; paidAt?: string };

export interface PaymentProviderAdapter {
  createPayment(order: StoredOrder): Promise<PaymentSession>;
  verifyPayment(payload: unknown): Promise<VerifiedPayment>;
  processWebhook(rawBody: string, signature: string | null): Promise<WebhookResult>;
  getPaymentStatus(providerOrderId: string): Promise<VerifiedPayment>;
  refundPayment(providerPaymentId: string, amount?: number): Promise<{ refundId: string; status: string }>;
}

export function paymentConfiguration() {
  const provider = process.env.PAYMENT_PROVIDER?.trim() ?? "";
  return { configured: Boolean(provider && process.env.PAYMENT_KEY_SECRET), provider: provider || "whatsapp" };
}

export function getPaymentAdapter(): PaymentProviderAdapter | null {
  if (!paymentConfiguration().configured) return null;
  // Add a provider-specific adapter here after selecting Razorpay, Cashfree, PayU, or another gateway.
  return null;
}
