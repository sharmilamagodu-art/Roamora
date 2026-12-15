import { DEMO_UPI_CONFIG } from '../config/adminConfig';
import type {
  PaymentMethod,
  PaymentRecord,
  PaymentRecordStatus,
} from '../types/roamora';

/**
 * Swappable Payment Adapter (Demo Provider)
 * -----------------------------------------
 * All checkout and "Pay balance" flows call ONLY `createPayment` and `confirmPayment`.
 * To switch to Razorpay or Stripe later, replace the internals of these two functions
 * with your server-side order/intent creation and SDK confirmation using API keys.
 */

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  'upi-qr': 'Pay by UPI (QR)',
  'bank-transfer': 'Pay by bank transfer',
  'demo-card': 'Demo card payment',
};

export const DEMO_TEST_CARDS = [
  {
    label: 'Visa — Succeeds',
    number: '4111 1111 1111 1111',
    outcome: 'succeeds' as const,
    note: 'Use OTP 123456 to approve',
  },
  {
    label: 'Visa — Declined',
    number: '4000 0000 0000 0002',
    outcome: 'declined' as const,
    note: 'Simulates issuer card decline',
  },
];

export const DEMO_VALID_OTP = '123456';

export interface PaymentIntent {
  id: string;
  orderNumber: string;
  kind: 'deposit' | 'full' | 'balance';
  method: PaymentMethod;
  amountInr: number;
  status: PaymentRecordStatus;
  createdAt: string;
  upiUri?: string;
}

export interface CreatePaymentInput {
  orderNumber?: string;
  kind: 'deposit' | 'full' | 'balance';
  method: PaymentMethod;
  amountInr: number;
  upiId?: string;
  upiPayeeName?: string;
}

export interface ConfirmPaymentInput {
  intent: PaymentIntent;
  totalOrderInr: number;
  previouslyPaidInr: number;
  upiId?: string;
  // For UPI QR & Bank transfer
  referenceId?: string;
  // For Demo card (NEVER persisted — only brand & last4 are kept)
  cardNumber?: string;
  cardHolder?: string;
  cardExpiry?: string;
  cardCvv?: string;
  otp?: string;
}

export interface ConfirmPaymentResult {
  ok: boolean;
  requiresOtp?: boolean;
  error?: string;
  record: PaymentRecord;
}

export function stripDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function formatCardNumber(value: string): string {
  const digits = stripDigits(value).slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function formatExpiryInput(value: string): string {
  const digits = stripDigits(value).slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

/** Standard Luhn mod-10 checksum validation */
export function luhnCheck(rawCardNumber: string): boolean {
  const digits = stripDigits(rawCardNumber);
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits[i], 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function detectCardBrand(rawCardNumber: string): string {
  const digits = stripDigits(rawCardNumber);
  if (digits.startsWith('4')) return 'Visa';
  if (/^(5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[01]|2720)/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  if (/^(60|65|81|82|508)/.test(digits)) return 'RuPay';
  return 'Card';
}

export function validateCardExpiry(expiry: string): { valid: boolean; message?: string } {
  const match = expiry.trim().match(/^(\d{2})\/(\d{2})$/);
  if (!match) return { valid: false, message: 'Use MM/YY format.' };
  const month = parseInt(match[1], 10);
  const year = 2000 + parseInt(match[2], 10);
  if (month < 1 || month > 12) return { valid: false, message: 'Month must be 01–12.' };
  const now = new Date();
  const expEnd = new Date(year, month, 0, 23, 59, 59);
  if (expEnd < now) return { valid: false, message: 'Card has expired.' };
  return { valid: true };
}

export function validateCardCvv(cvv: string, brand: string): { valid: boolean; message?: string } {
  const digits = stripDigits(cvv);
  const expected = brand === 'Amex' ? 4 : 3;
  if (digits.length < 3 || digits.length > 4) {
    return { valid: false, message: `Enter a ${expected}-digit CVV.` };
  }
  return { valid: true };
}

export function validateCardForm(params: {
  cardNumber: string;
  cardHolder: string;
  cardExpiry: string;
  cardCvv: string;
}): { valid: boolean; error?: string; brand: string; last4: string; digits: string } {
  const digits = stripDigits(params.cardNumber);
  const brand = detectCardBrand(digits);
  const last4 = digits.slice(-4);

  if (params.cardHolder.trim().length < 2) {
    return { valid: false, error: 'Enter the cardholder name.', brand, last4, digits };
  }
  if (!luhnCheck(digits)) {
    return {
      valid: false,
      error: 'Invalid card number (failed Luhn check). Try test card 4111 1111 1111 1111.',
      brand,
      last4,
      digits,
    };
  }
  const exp = validateCardExpiry(params.cardExpiry);
  if (!exp.valid) {
    return { valid: false, error: exp.message, brand, last4, digits };
  }
  const cvv = validateCardCvv(params.cardCvv, brand);
  if (!cvv.valid) {
    return { valid: false, error: cvv.message, brand, last4, digits };
  }
  return { valid: true, brand, last4, digits };
}

export function buildUpiUri(
  amountInr: number,
  note: string,
  upiId = DEMO_UPI_CONFIG.upiId,
  payeeName = DEMO_UPI_CONFIG.payeeName,
): string {
  const params = new URLSearchParams({
    pa: upiId || DEMO_UPI_CONFIG.upiId,
    pn: payeeName || DEMO_UPI_CONFIG.payeeName,
    am: String(Math.max(0, Math.round(amountInr))),
    cu: 'INR',
    tn: note,
  });
  return `upi://pay?${params.toString()}`;
}

/**
 * Generates a crisp, deterministic sample QR matrix (25x25 with standard 3 finder patterns)
 * for demo UPI display without external image requests or paid APIs.
 */
export function buildDemoQrMatrix(seedText: string): boolean[][] {
  const size = 25;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const border = r === 0 || r === 6 || c === 0 || c === 6;
        const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = border || inner;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Alignment pattern near bottom-right
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const border = Math.abs(r) === 2 || Math.abs(c) === 2;
      grid[18 + r][18 + c] = border || (r === 0 && c === 0);
    }
  }

  // Timing strips
  for (let i = 8; i < size - 8; i++) {
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  // Deterministic hash fill for remaining modules
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isReserved = (r: number, c: number) => {
    if (r < 8 && c < 8) return true;
    if (r < 8 && c >= size - 8) return true;
    if (r >= size - 8 && c < 8) return true;
    if (r === 6 || c === 6) return true;
    if (r >= 16 && r <= 20 && c >= 16 && c <= 20) return true;
    return false;
  };

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isReserved(r, c)) continue;
      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = ((hash >>> 0) % 100) < 46;
    }
  }
  return grid;
}

/**
 * Step 1: Create a demo payment intent.
 * Replace this body with a backend call to Razorpay Orders / Stripe PaymentIntents later.
 */
export async function createPayment(input: CreatePaymentInput): Promise<PaymentIntent> {
  const now = new Date().toISOString();
  const id = `PAY-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 5)
    .toUpperCase()}`;
  const orderRef = input.orderNumber || 'NEW-BOOKING';
  const upiUri =
    input.method === 'upi-qr'
      ? buildUpiUri(
          input.amountInr,
          `${DEMO_UPI_CONFIG.notePrefix} ${orderRef}`,
          input.upiId,
          input.upiPayeeName,
        )
      : undefined;

  return {
    id,
    orderNumber: orderRef,
    kind: input.kind,
    method: input.method,
    amountInr: Math.max(0, Math.round(input.amountInr)),
    status: 'Pending',
    createdAt: now,
    upiUri,
  };
}

/**
 * Step 2: Confirm the payment intent.
 * - For UPI QR: validates 12-digit UTR/reference ID -> returns status 'Submitted' (awaiting verification).
 * - For Bank transfer: validates reference ID -> returns status 'Submitted' (awaiting verification).
 * - For Demo card: validates Luhn/expiry/CVV + OTP (123456); never retains card number or CVV.
 */
export async function confirmPayment(
  input: ConfirmPaymentInput,
): Promise<ConfirmPaymentResult> {
  const { intent, totalOrderInr, previouslyPaidInr } = input;
  const now = new Date().toISOString();

  if (intent.method === 'upi-qr') {
    const cleanRef = stripDigits(input.referenceId ?? '');
    if (cleanRef.length !== 12) {
      return {
        ok: false,
        error: 'Please enter a valid 12-digit UPI reference ID (UTR).',
        record: {
          id: intent.id,
          kind: intent.kind,
          method: 'upi-qr',
          methodLabel: PAYMENT_METHOD_LABELS['upi-qr'],
          amountInr: intent.amountInr,
          amountPaidAfterInr: previouslyPaidInr,
          balanceDueAfterInr: Math.max(0, totalOrderInr - previouslyPaidInr),
          referenceId: input.referenceId?.trim() || 'INVALID',
          status: 'Failed',
          createdAt: intent.createdAt,
          updatedAt: now,
          note: 'Invalid UPI reference ID format.',
        },
      };
    }

    return {
      ok: true,
      record: {
        id: intent.id,
        kind: intent.kind,
        method: 'upi-qr',
        methodLabel: PAYMENT_METHOD_LABELS['upi-qr'],
        amountInr: intent.amountInr,
        amountPaidAfterInr: previouslyPaidInr, // Verified only after admin checks reference
        balanceDueAfterInr: Math.max(0, totalOrderInr - previouslyPaidInr),
        referenceId: cleanRef,
        status: 'Submitted',
        createdAt: intent.createdAt,
        updatedAt: now,
        note: `UPI QR transfer submitted to ${input.upiId || DEMO_UPI_CONFIG.upiId} — awaiting admin verification.`,
      },
    };
  }

  if (intent.method === 'bank-transfer') {
    const cleanRef = (input.referenceId ?? '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (cleanRef.length < 6 || cleanRef.length > 24) {
      return {
        ok: false,
        error: 'Please enter your bank transfer reference / UTR ID (6–24 characters).',
        record: {
          id: intent.id,
          kind: intent.kind,
          method: 'bank-transfer',
          methodLabel: PAYMENT_METHOD_LABELS['bank-transfer'],
          amountInr: intent.amountInr,
          amountPaidAfterInr: previouslyPaidInr,
          balanceDueAfterInr: Math.max(0, totalOrderInr - previouslyPaidInr),
          referenceId: cleanRef || 'INVALID',
          status: 'Failed',
          createdAt: intent.createdAt,
          updatedAt: now,
          note: 'Invalid bank transfer reference ID.',
        },
      };
    }

    return {
      ok: true,
      record: {
        id: intent.id,
        kind: intent.kind,
        method: 'bank-transfer',
        methodLabel: PAYMENT_METHOD_LABELS['bank-transfer'],
        amountInr: intent.amountInr,
        amountPaidAfterInr: previouslyPaidInr,
        balanceDueAfterInr: Math.max(0, totalOrderInr - previouslyPaidInr),
        referenceId: cleanRef,
        status: 'Submitted',
        createdAt: intent.createdAt,
        updatedAt: now,
        note: 'DEMO bank transfer reference submitted — awaiting admin verification.',
      },
    };
  }

  // Demo card payment
  const check = validateCardForm({
    cardNumber: input.cardNumber ?? '',
    cardHolder: input.cardHolder ?? '',
    cardExpiry: input.cardExpiry ?? '',
    cardCvv: input.cardCvv ?? '',
  });

  if (!check.valid) {
    return {
      ok: false,
      error: check.error,
      record: {
        id: intent.id,
        kind: intent.kind,
        method: 'demo-card',
        methodLabel: PAYMENT_METHOD_LABELS['demo-card'],
        amountInr: intent.amountInr,
        amountPaidAfterInr: previouslyPaidInr,
        balanceDueAfterInr: Math.max(0, totalOrderInr - previouslyPaidInr),
        referenceId: `DECLINED-${Date.now().toString(36).toUpperCase()}`,
        status: 'Failed',
        cardBrand: check.brand,
        cardLast4: check.last4,
        createdAt: intent.createdAt,
        updatedAt: now,
        note: check.error,
      },
    };
  }

  // Explicit declined test card: 4000 0000 0000 0002
  if (check.digits === '4000000000000002') {
    return {
      ok: false,
      error:
        'Card declined by issuer (Demo test card 4000 •••• •••• 0002). Please retry with 4111 1111 1111 1111.',
      record: {
        id: intent.id,
        kind: intent.kind,
        method: 'demo-card',
        methodLabel: PAYMENT_METHOD_LABELS['demo-card'],
        amountInr: intent.amountInr,
        amountPaidAfterInr: previouslyPaidInr,
        balanceDueAfterInr: Math.max(0, totalOrderInr - previouslyPaidInr),
        referenceId: `CARD-DEC-${Date.now().toString(36).toUpperCase()}`,
        status: 'Failed',
        cardBrand: check.brand,
        cardLast4: check.last4,
        createdAt: intent.createdAt,
        updatedAt: now,
        note: 'Simulated issuer decline (code DEMO_05). No real payment taken.',
      },
    };
  }

  // Require simulated OTP step if not provided yet
  if (input.otp === undefined) {
    return {
      ok: false,
      requiresOtp: true,
      record: {
        id: intent.id,
        kind: intent.kind,
        method: 'demo-card',
        methodLabel: PAYMENT_METHOD_LABELS['demo-card'],
        amountInr: intent.amountInr,
        amountPaidAfterInr: previouslyPaidInr,
        balanceDueAfterInr: Math.max(0, totalOrderInr - previouslyPaidInr),
        referenceId: intent.id,
        status: 'Pending',
        cardBrand: check.brand,
        cardLast4: check.last4,
        createdAt: intent.createdAt,
        updatedAt: now,
        note: 'Awaiting simulated 3DS OTP verification.',
      },
    };
  }

  if (stripDigits(input.otp) !== DEMO_VALID_OTP) {
    return {
      ok: false,
      error: `Incorrect OTP. For this demo store, enter ${DEMO_VALID_OTP} to succeed.`,
      record: {
        id: intent.id,
        kind: intent.kind,
        method: 'demo-card',
        methodLabel: PAYMENT_METHOD_LABELS['demo-card'],
        amountInr: intent.amountInr,
        amountPaidAfterInr: previouslyPaidInr,
        balanceDueAfterInr: Math.max(0, totalOrderInr - previouslyPaidInr),
        referenceId: `OTP-FAIL-${Date.now().toString(36).toUpperCase()}`,
        status: 'Failed',
        cardBrand: check.brand,
        cardLast4: check.last4,
        createdAt: intent.createdAt,
        updatedAt: now,
        note: 'Simulated OTP verification failed.',
      },
    };
  }

  // Success — keep ONLY brand and last 4 digits!
  const newPaid = Math.min(totalOrderInr, previouslyPaidInr + intent.amountInr);
  const newBalance = Math.max(0, totalOrderInr - newPaid);
  return {
    ok: true,
    record: {
      id: intent.id,
      kind: intent.kind,
      method: 'demo-card',
      methodLabel: PAYMENT_METHOD_LABELS['demo-card'],
      amountInr: intent.amountInr,
      amountPaidAfterInr: newPaid,
      balanceDueAfterInr: newBalance,
      referenceId: `DEMO-CARD-${Date.now().toString(36).toUpperCase()}`,
      status: 'Verified',
      cardBrand: check.brand,
      cardLast4: check.last4,
      createdAt: intent.createdAt,
      updatedAt: now,
      verifiedAt: now,
      note: `Demo card approved (${check.brand} •••• ${check.last4}). Demo store: no real payment is taken.`,
    },
  };
}
