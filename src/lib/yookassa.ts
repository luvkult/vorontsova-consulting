import { randomUUID } from "node:crypto";

// Minimal ЮKassa REST client — POST /v3/payments with Basic auth + Idempotence-Key.
// Avoids the official SDK (no Node 22 / ESM types yet) — the wire protocol is small
// enough to call directly with fetch.

const API_BASE = "https://api.yookassa.ru/v3";

const SHOP_ID = process.env.YOOKASSA_SHOP_ID ?? "";
const SECRET_KEY = process.env.YOOKASSA_SECRET_KEY ?? "";

export const yookassaConfigured = !!(SHOP_ID && SECRET_KEY);

function authHeader() {
  return "Basic " + Buffer.from(`${SHOP_ID}:${SECRET_KEY}`).toString("base64");
}

export type ReceiptItem = {
  description: string;
  quantity: string; // "1.00"
  amount: { value: string; currency: "RUB" };
  // 1 — без НДС (ИП Воронцова на УСН, доп. образование 85.41.9)
  vat_code: 1 | 2 | 3 | 4 | 5 | 6;
  payment_mode: "full_payment" | "full_prepayment" | "advance";
  payment_subject:
    | "commodity"
    | "service"
    | "intellectual_activity"
    | "another";
};

export type CreatePaymentArgs = {
  amountRub: number;
  description: string;
  returnUrl: string;
  metadata: Record<string, string>;
  receipt: {
    customer: { email: string; phone?: string };
    items: ReceiptItem[];
  };
  // For first subscription payment — ЮKassa returns payment_method.id which we
  // reuse on subsequent periods via payment_method_id. ФЗ-376: backed by
  // separate explicit RECURRING consent recorded BEFORE creating this payment.
  savePaymentMethod?: boolean;
};

export type CreatePaymentResult = {
  id: string;
  status: string;
  confirmationUrl: string;
  mocked?: boolean;
};

// In dev without test creds we return a mocked confirmation URL pointing to our
// own /checkout/success — flow remains exercisable end-to-end.
export async function createPayment(args: CreatePaymentArgs): Promise<CreatePaymentResult> {
  if (!yookassaConfigured) {
    const id = `mock_${randomUUID()}`;
    console.info(`[yookassa mock] payment ${id} amount=${args.amountRub}₽ desc="${args.description}"`);
    const url = new URL(args.returnUrl);
    url.searchParams.set("mock", "1");
    url.searchParams.set("paymentId", id);
    return { id, status: "pending", confirmationUrl: url.toString(), mocked: true };
  }

  const body: Record<string, unknown> = {
    amount: { value: args.amountRub.toFixed(2), currency: "RUB" },
    capture: true,
    confirmation: { type: "redirect", return_url: args.returnUrl },
    description: args.description.slice(0, 128),
    metadata: args.metadata,
    receipt: args.receipt,
  };
  if (args.savePaymentMethod) body.save_payment_method = true;

  const res = await fetch(`${API_BASE}/payments`, {
    method: "POST",
    headers: {
      Authorization: authHeader(),
      "Content-Type": "application/json",
      // UUID v4 — within 24h ЮKassa returns the same response for the same key.
      "Idempotence-Key": randomUUID(),
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`[yookassa] create failed ${res.status}: ${txt}`);
  }
  const data = (await res.json()) as {
    id: string;
    status: string;
    confirmation: { confirmation_url: string };
  };
  return {
    id: data.id,
    status: data.status,
    confirmationUrl: data.confirmation.confirmation_url,
  };
}

// Refund a successful payment fully or partially. ФЗ-54 requires customer
// receipt for refunds — included via `receipt` arg.
export type CreateRefundArgs = {
  paymentId: string;
  amountRub: number;
  description?: string;
  receipt: {
    customer: { email: string; phone?: string };
    items: ReceiptItem[];
  };
};

export type CreateRefundResult = {
  id: string;
  status: string;
  mocked?: boolean;
};

export async function createRefund(args: CreateRefundArgs): Promise<CreateRefundResult> {
  if (!yookassaConfigured) {
    const id = `mock_refund_${randomUUID()}`;
    console.info(`[yookassa mock] refund ${id} payment=${args.paymentId} amount=${args.amountRub}₽`);
    return { id, status: "succeeded", mocked: true };
  }
  const body = {
    amount: { value: args.amountRub.toFixed(2), currency: "RUB" },
    payment_id: args.paymentId,
    description: args.description?.slice(0, 128),
    receipt: args.receipt,
  };
  const res = await fetch(`${API_BASE}/refunds`, {
    method: "POST",
    headers: {
      Authorization: authHeader(),
      "Content-Type": "application/json",
      "Idempotence-Key": randomUUID(),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`[yookassa] refund failed ${res.status}: ${txt}`);
  }
  const data = (await res.json()) as { id: string; status: string };
  return { id: data.id, status: data.status };
}

// Charge a saved payment method (recurring period) — server-side, no user redirect.
// Used by /api/cron/subscription-charge.
export type ChargeSavedArgs = {
  amountRub: number;
  description: string;
  paymentMethodId: string;
  metadata: Record<string, string>;
  receipt: {
    customer: { email: string; phone?: string };
    items: ReceiptItem[];
  };
};

export type ChargeSavedResult = {
  id: string;
  status: "succeeded" | "pending" | "canceled" | "waiting_for_capture" | string;
  paid: boolean;
  cancellationReason?: string;
  mocked?: boolean;
};

export async function chargeSavedPaymentMethod(
  args: ChargeSavedArgs,
): Promise<ChargeSavedResult> {
  if (!yookassaConfigured) {
    const id = `mock_${randomUUID()}`;
    console.info(`[yookassa mock] recurring charge ${id} amount=${args.amountRub}₽`);
    return { id, status: "succeeded", paid: true, mocked: true };
  }
  const body = {
    amount: { value: args.amountRub.toFixed(2), currency: "RUB" },
    capture: true,
    payment_method_id: args.paymentMethodId,
    description: args.description.slice(0, 128),
    metadata: args.metadata,
    receipt: args.receipt,
  };
  const res = await fetch(`${API_BASE}/payments`, {
    method: "POST",
    headers: {
      Authorization: authHeader(),
      "Content-Type": "application/json",
      "Idempotence-Key": randomUUID(),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`[yookassa] recurring charge failed ${res.status}: ${txt}`);
  }
  const data = (await res.json()) as {
    id: string;
    status: string;
    paid: boolean;
    cancellation_details?: { reason?: string };
  };
  return {
    id: data.id,
    status: data.status,
    paid: data.paid,
    cancellationReason: data.cancellation_details?.reason,
  };
}
