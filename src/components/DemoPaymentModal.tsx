import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  KeyRound,
  Lock,
  QrCode,
  RotateCcw,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  DEMO_TEST_CARDS,
  DEMO_VALID_OTP,
  buildDemoQrMatrix,
  confirmPayment,
  createPayment,
  detectCardBrand,
  formatCardNumber,
  formatExpiryInput,
  stripDigits,
  type PaymentIntent,
} from '../lib/paymentService';
import type { PaymentMethod, PaymentRecord } from '../types/roamora';

interface DemoPaymentModalProps {
  open: boolean;
  initialMethod?: PaymentMethod;
  allowMethodSwitch?: boolean;
  kind?: 'deposit' | 'full' | 'balance';
  orderNumber?: string;
  amountInr: number;
  totalOrderInr?: number;
  previouslyPaidInr?: number;
  label: string;
  onClose: () => void;
  onComplete: (record: PaymentRecord) => Promise<void> | void;
}

export function DemoPaymentModal({
  open,
  initialMethod = 'upi-qr',
  allowMethodSwitch = true,
  kind = 'balance',
  orderNumber,
  amountInr,
  totalOrderInr,
  previouslyPaidInr = 0,
  label,
  onClose,
  onComplete,
}: DemoPaymentModalProps) {
  const { siteSettings, formatPrice, currency } = useStore();
  const [method, setMethod] = useState<PaymentMethod>(initialMethod);
  const [intent, setIntent] = useState<PaymentIntent | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // UPI & Bank transfer reference ID
  const [referenceId, setReferenceId] = useState('');

  // Demo card inputs (held only in volatile component state — never persisted)
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [otp, setOtp] = useState('');

  const [stage, setStage] = useState<'form' | 'otp' | 'processing' | 'success' | 'failed'>(
    'form',
  );
  const [errorMsg, setErrorMsg] = useState('');
  const [completedRecord, setCompletedRecord] = useState<PaymentRecord | null>(null);

  useEffect(() => {
    if (!open) return;
    setMethod(initialMethod);
    setReferenceId('');
    setCardNumber('');
    setCardHolder('');
    setCardExpiry('');
    setCardCvv('');
    setOtp('');
    setStage('form');
    setErrorMsg('');
    setCompletedRecord(null);
  }, [open, initialMethod]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    createPayment({
      orderNumber,
      kind,
      method,
      amountInr,
      upiId: siteSettings.upiId,
      upiPayeeName: siteSettings.upiPayeeName,
    }).then((created) => {
      if (active) setIntent(created);
    });
    return () => {
      active = false;
    };
  }, [open, orderNumber, kind, method, amountInr, siteSettings.upiId, siteSettings.upiPayeeName]);

  const qrMatrix = useMemo(() => {
    const seed = intent?.upiUri || `upi://pay?pa=${siteSettings.upiId}&am=${amountInr}`;
    return buildDemoQrMatrix(seed);
  }, [intent?.upiUri, siteSettings.upiId, amountInr]);

  if (!open) return null;

  const effectiveTotal = totalOrderInr ?? previouslyPaidInr + amountInr;
  const detectedBrand = detectCardBrand(cardNumber);

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!intent) return;
    setErrorMsg('');
    setStage('processing');

    window.setTimeout(async () => {
      const res = await confirmPayment({
        intent,
        totalOrderInr: effectiveTotal,
        previouslyPaidInr,
        upiId: siteSettings.upiId,
        referenceId: method === 'demo-card' ? undefined : referenceId,
        cardNumber: method === 'demo-card' ? cardNumber : undefined,
        cardHolder: method === 'demo-card' ? cardHolder : undefined,
        cardExpiry: method === 'demo-card' ? cardExpiry : undefined,
        cardCvv: method === 'demo-card' ? cardCvv : undefined,
      });

      if (res.requiresOtp) {
        setStage('otp');
        setOtp('');
        return;
      }

      if (!res.ok) {
        setErrorMsg(res.error || 'Payment could not be processed.');
        setStage(method === 'demo-card' ? 'failed' : 'form');
        return;
      }

      // Immediately clear sensitive card state before passing record upward
      setCardNumber('');
      setCardCvv('');
      setCompletedRecord(res.record);
      setStage('success');
    }, 350);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!intent) return;
    setErrorMsg('');
    setStage('processing');

    window.setTimeout(async () => {
      const res = await confirmPayment({
        intent,
        totalOrderInr: effectiveTotal,
        previouslyPaidInr,
        cardNumber,
        cardHolder,
        cardExpiry,
        cardCvv,
        otp,
      });

      if (!res.ok) {
        setErrorMsg(res.error || 'OTP verification failed.');
        setStage('failed');
        return;
      }

      setCardNumber('');
      setCardCvv('');
      setOtp('');
      setCompletedRecord(res.record);
      setStage('success');
    }, 450);
  };

  const handleFinishSuccess = async () => {
    if (!completedRecord) return;
    await onComplete(completedRecord);
  };

  const handleRetry = () => {
    setErrorMsg('');
    setOtp('');
    setStage('form');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 no-print overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Payment Modal"
    >
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
        onClick={stage === 'processing' || stage === 'success' ? undefined : onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg rounded-2xl bg-white dark:bg-[#15221F] text-[#202522] dark:text-[#EEF1ED] shadow-2xl border border-[#153C35]/15 dark:border-white/15 overflow-hidden max-h-[94vh] flex flex-col">
        {/* Header */}
        <div className="bg-[#153C35] dark:bg-[#091210] text-[#F7F5EF] px-5 py-4 flex items-center justify-between shrink-0">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-[#D8C7A7]">
              ROAMORA Payment Desk
            </p>
            <h3 className="font-serif text-lg font-semibold">{label}</h3>
          </div>
          {stage !== 'success' && (
            <button
              type="button"
              disabled={stage === 'processing'}
              onClick={onClose}
              aria-label="Close payment modal"
              className="p-1.5 rounded-lg text-[#F7F5EF]/80 hover:text-white hover:bg-white/10 cursor-pointer disabled:opacity-40"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Mandatory Demo Banner */}
        <div className="px-5 py-2.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-700/40 flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200 shrink-0">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span className="font-semibold">Demo store: no real payment is taken.</span>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* Amount Due + Copy Amount */}
          <div className="flex items-center justify-between gap-3 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] px-4 py-3 border border-[#153C35]/12 dark:border-white/10">
            <div>
              <span className="text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65 block">
                Exact Amount Due
              </span>
              <span className="font-display text-2xl font-bold text-[#153C35] dark:text-[#D8C7A7] tabular-nums">
                {formatPrice(amountInr)}
              </span>
              {currency !== 'INR' && (
                <span className="block text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65 tabular-nums">
                  ₹{Math.round(amountInr).toLocaleString('en-IN')} INR settlement reference
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => copyText('amount', String(Math.round(amountInr)))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#153C35]/20 dark:border-white/20 bg-white dark:bg-[#15221F] text-xs font-medium hover:border-[#D98254] cursor-pointer"
            >
              {copiedKey === 'amount' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#D98254]" />
                  <span>Copy amount</span>
                </>
              )}
            </button>
          </div>

          {/* Method Switcher */}
          {allowMethodSwitch && stage === 'form' && (
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] text-[11px]">
              {[
                { id: 'upi-qr' as const, label: 'UPI (QR)', Icon: QrCode },
                { id: 'bank-transfer' as const, label: 'Bank Transfer', Icon: Building2 },
                { id: 'demo-card' as const, label: 'Demo Card', Icon: CreditCard },
              ].map(({ id, label: tabLabel, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setMethod(id);
                    setErrorMsg('');
                    setReferenceId('');
                  }}
                  className={`inline-flex items-center justify-center gap-1 py-2 px-2 rounded-lg font-medium transition-colors cursor-pointer ${
                    method === id
                      ? 'bg-[#153C35] text-white dark:bg-[#D98254]'
                      : 'text-[#202522]/75 dark:text-[#EEF1ED]/75 hover:bg-white/60 dark:hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{tabLabel}</span>
                </button>
              ))}
            </div>
          )}

          {/* SUCCESS SCREEN */}
          {stage === 'success' && completedRecord && (
            <div className="rounded-xl border border-emerald-300 dark:border-emerald-600/50 bg-emerald-50 dark:bg-emerald-950/30 p-5 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <div>
                <p className="font-serif text-xl font-semibold text-emerald-900 dark:text-emerald-200">
                  {completedRecord.status === 'Verified'
                    ? 'Demo Payment Approved'
                    : 'Payment Reference Submitted'}
                </p>
                <p className="text-xs text-emerald-800/85 dark:text-emerald-200/80 mt-1">
                  {completedRecord.status === 'Verified'
                    ? `${completedRecord.cardBrand ?? 'Card'} •••• ${completedRecord.cardLast4 ?? '1111'} approved. Status: Verified.`
                    : 'Status: Payment submitted: awaiting verification by ROAMORA admin.'}
                </p>
              </div>
              <div className="text-left bg-white/85 dark:bg-[#0E1715]/80 rounded-lg p-3 text-xs space-y-1 border border-emerald-200 dark:border-emerald-700/40">
                <div className="flex justify-between">
                  <span className="opacity-70">Method</span>
                  <span className="font-medium">{completedRecord.methodLabel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-70">Reference ID</span>
                  <span className="font-mono font-semibold">{completedRecord.referenceId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-70">Amount</span>
                  <span className="font-semibold tabular-nums">
                    {formatPrice(completedRecord.amountInr)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-70">Payment Status</span>
                  <span className="font-semibold">{completedRecord.status}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleFinishSuccess}
                className="w-full py-3 rounded-lg bg-[#153C35] dark:bg-[#D98254] text-white text-sm font-semibold hover:opacity-95 cursor-pointer"
              >
                Continue &amp; View Printable Receipt
              </button>
            </div>
          )}

          {/* FAILURE SCREEN */}
          {stage === 'failed' && (
            <div className="rounded-xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-950/30 p-5 space-y-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-serif text-lg font-semibold text-red-800 dark:text-red-200">
                    Demo Payment Failed
                  </p>
                  <p className="text-xs text-red-700 dark:text-red-200/85 mt-1">{errorMsg}</p>
                  <p className="text-[11px] text-red-700/75 dark:text-red-200/70 mt-1.5">
                    Your seats remain held. Retry with test card{' '}
                    <code className="font-mono font-semibold">4111 1111 1111 1111</code> and OTP{' '}
                    <code className="font-mono font-semibold">{DEMO_VALID_OTP}</code>.
                  </p>
                </div>
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={handleRetry}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[#153C35] text-white text-xs font-semibold hover:bg-[#0F2C27] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Retry Payment
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-lg border border-[#153C35]/25 dark:border-white/20 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* SIMULATED OTP STEP */}
          {stage === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] p-4 border border-[#153C35]/15 dark:border-white/15 space-y-2 text-xs">
                <p className="font-semibold text-sm text-[#153C35] dark:text-[#D8C7A7] flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-[#D98254]" />
                  Simulated 3D-Secure OTP Verification
                </p>
                <p className="text-[#202522]/75 dark:text-[#EEF1ED]/75">
                  Authorising <strong>{detectedBrand}</strong> ending in{' '}
                  <strong className="font-mono">{stripDigits(cardNumber).slice(-4)}</strong> for{' '}
                  <strong>{formatPrice(amountInr)}</strong>.
                </p>
                <p className="text-[11px] text-[#D98254] font-medium">
                  Demo OTP: enter <code className="font-mono font-bold">{DEMO_VALID_OTP}</code> to
                  approve (any other code tests failure).
                </p>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium">Enter 6-digit OTP</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(stripDigits(e.target.value).slice(0, 6))}
                  placeholder="123456"
                  className="w-full px-4 py-3 text-center font-mono text-lg tracking-[0.4em] rounded-lg border border-[#153C35]/25 dark:border-white/20 bg-[#F7F5EF] dark:bg-[#0E1715]"
                />
              </label>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setStage('form')}
                  className="px-4 py-2.5 rounded-lg border border-[#153C35]/20 dark:border-white/20 text-xs font-medium cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-lg bg-[#D98254] text-white text-sm font-semibold hover:bg-[#C57044] cursor-pointer"
                >
                  Verify OTP &amp; Pay {formatPrice(amountInr)}
                </button>
              </div>
            </form>
          )}

          {/* PROCESSING */}
          {stage === 'processing' && (
            <div className="py-10 text-center space-y-2">
              <div className="w-8 h-8 border-2 border-[#D98254] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm font-medium text-[#153C35] dark:text-[#D8C7A7]">
                Processing demo payment…
              </p>
              <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
                Demo store: no real payment is taken.
              </p>
            </div>
          )}

          {/* MAIN FORMS */}
          {stage === 'form' && (
            <form onSubmit={handleSubmitForm} className="space-y-4">
              {/* 1. UPI QR */}
              {method === 'upi-qr' && (
                <div className="space-y-4">
                  <div className="rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] p-4 border border-[#153C35]/12 dark:border-white/12 flex flex-col sm:flex-row items-center gap-4">
                    <div className="bg-white p-2.5 rounded-xl border border-[#153C35]/15 shrink-0">
                      <svg
                        viewBox={`0 0 ${qrMatrix.length} ${qrMatrix.length}`}
                        className="w-32 h-32 block"
                        role="img"
                        aria-label={`Sample UPI QR code for ${siteSettings.upiId}`}
                      >
                        <rect width={qrMatrix.length} height={qrMatrix.length} fill="#ffffff" />
                        {qrMatrix.map((row, r) =>
                          row.map(
                            (on, c) =>
                              on && (
                                <rect
                                  key={`${r}-${c}`}
                                  x={c}
                                  y={r}
                                  width={1}
                                  height={1}
                                  fill="#153C35"
                                />
                              ),
                          ),
                        )}
                      </svg>
                      <p className="text-[9px] text-center font-mono text-[#153C35]/70 mt-1">
                        SAMPLE DEMO QR
                      </p>
                    </div>
                    <div className="space-y-2 text-xs flex-1 w-full">
                      <p className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                        Pay by UPI (QR) — Placeholder
                      </p>
                      <div className="flex items-center justify-between gap-2 bg-white dark:bg-[#15221F] px-3 py-2 rounded-lg border border-[#153C35]/15 dark:border-white/15">
                        <span className="font-mono font-bold text-[#153C35] dark:text-[#F7F5EF]">
                          {siteSettings.upiId}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText('upi', siteSettings.upiId)}
                          className="text-[11px] text-[#D98254] font-semibold hover:underline cursor-pointer"
                        >
                          {copiedKey === 'upi' ? 'Copied' : 'Copy UPI'}
                        </button>
                      </div>
                      <p className="text-[11px] text-[#202522]/70 dark:text-[#EEF1ED]/70">
                        Scan the sample QR or use <strong>{siteSettings.upiId}</strong>, then
                        enter your 12-digit UPI reference ID (UTR) below. Order status will be set
                        to <em>&ldquo;Payment submitted: awaiting verification&rdquo;</em>.
                      </p>
                    </div>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                      12-digit UPI Reference ID (UTR) *
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={12}
                      required
                      value={referenceId}
                      onChange={(e) => setReferenceId(stripDigits(e.target.value).slice(0, 12))}
                      placeholder="e.g. 634012345678"
                      className="w-full px-3.5 py-2.5 text-sm font-mono tracking-wider rounded-lg border border-[#153C35]/20 dark:border-white/15 bg-[#F7F5EF] dark:bg-[#0E1715]"
                    />
                    <span className="text-[10px] text-[#202522]/60 dark:text-[#EEF1ED]/60">
                      {referenceId.length}/12 digits entered (use any 12 digits to test demo flow)
                    </span>
                  </label>
                </div>
              )}

              {/* 2. BANK TRANSFER */}
              {method === 'bank-transfer' && (
                <div className="space-y-4">
                  <div className="rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] p-4 border border-[#153C35]/15 dark:border-white/15 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                        Bank Transfer Details
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-200 dark:bg-amber-900/60 text-amber-950 dark:text-amber-200 text-[10px] font-bold tracking-wider">
                        {siteSettings.bankLabel}
                      </span>
                    </div>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <div>
                        <dt className="text-[10px] opacity-65">Account Name</dt>
                        <dd className="font-medium">{siteSettings.bankAccountName}</dd>
                      </div>
                      <div>
                        <dt className="text-[10px] opacity-65">Bank</dt>
                        <dd className="font-medium">{siteSettings.bankName}</dd>
                      </div>
                      <div>
                        <dt className="text-[10px] opacity-65">Account Number (DEMO)</dt>
                        <dd className="font-mono font-semibold flex items-center gap-2">
                          <span>{siteSettings.bankAccountNumber}</span>
                          <button
                            type="button"
                            onClick={() =>
                              copyText('acct', siteSettings.bankAccountNumber.replace(/\s/g, ''))
                            }
                            className="text-[10px] text-[#D98254] underline cursor-pointer"
                          >
                            {copiedKey === 'acct' ? 'Copied' : 'Copy'}
                          </button>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] opacity-65">IFSC Code (DEMO)</dt>
                        <dd className="font-mono font-semibold">{siteSettings.bankIfsc}</dd>
                      </div>
                    </dl>
                    <p className="text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65 pt-1">
                      Placeholder DEMO bank details only — do not transfer real funds.
                    </p>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                      Bank Transfer Reference / UTR ID *
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={24}
                      value={referenceId}
                      onChange={(e) => setReferenceId(e.target.value.toUpperCase())}
                      placeholder="e.g. NEFT6340987654"
                      className="w-full px-3.5 py-2.5 text-sm font-mono uppercase tracking-wider rounded-lg border border-[#153C35]/20 dark:border-white/15 bg-[#F7F5EF] dark:bg-[#0E1715]"
                    />
                  </label>
                </div>
              )}

              {/* 3. DEMO CARD */}
              {method === 'demo-card' && (
                <div className="space-y-3.5 text-xs">
                  <div className="rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] p-3 border border-[#153C35]/12 dark:border-white/12 space-y-2">
                    <p className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                      Demo Test Cards (click to autofill · OTP: {DEMO_VALID_OTP})
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {DEMO_TEST_CARDS.map((tc) => (
                        <button
                          key={tc.number}
                          type="button"
                          onClick={() => {
                            setCardNumber(tc.number);
                            setCardHolder('ROAMORA Demo User');
                            setCardExpiry('08/29');
                            setCardCvv('123');
                            setErrorMsg('');
                          }}
                          className="text-left p-2 rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/15 dark:border-white/15 hover:border-[#D98254] cursor-pointer"
                        >
                          <p className="font-semibold text-[11px]">{tc.label}</p>
                          <p className="font-mono text-[10px] text-[#153C35] dark:text-[#D8C7A7]">
                            {tc.number}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="block space-y-1">
                    <span className="font-medium flex items-center justify-between">
                      <span>Card Number (Luhn validated) *</span>
                      <span className="text-[11px] text-[#D98254] font-semibold">
                        {stripDigits(cardNumber).length >= 4 ? detectedBrand : ''}
                      </span>
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={cardNumber}
                      onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                      placeholder="4111 1111 1111 1111"
                      className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border border-[#153C35]/20 dark:border-white/15 bg-[#F7F5EF] dark:bg-[#0E1715]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="font-medium">Cardholder Name *</span>
                    <input
                      type="text"
                      required
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      placeholder="Name on card"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#153C35]/20 dark:border-white/15 bg-[#F7F5EF] dark:bg-[#0E1715]"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="font-medium">Expiry (MM/YY) *</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                        placeholder="08/29"
                        className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border border-[#153C35]/20 dark:border-white/15 bg-[#F7F5EF] dark:bg-[#0E1715]"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="font-medium">CVV *</span>
                      <input
                        type="password"
                        inputMode="numeric"
                        required
                        maxLength={4}
                        value={cardCvv}
                        onChange={(e) => setCardCvv(stripDigits(e.target.value).slice(0, 4))}
                        placeholder="123"
                        className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border border-[#153C35]/20 dark:border-white/15 bg-[#F7F5EF] dark:bg-[#0E1715]"
                      />
                    </label>
                  </div>
                  <p className="text-[10px] text-[#202522]/60 dark:text-[#EEF1ED]/60">
                    For security, card numbers and CVV are never stored — only the card brand and
                    last 4 digits are saved on the receipt.
                  </p>
                </div>
              )}

              {errorMsg && (
                <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-500/40 rounded-lg p-3">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-lg bg-[#D98254] text-white text-sm font-semibold hover:bg-[#C57044] cursor-pointer"
              >
                {method === 'demo-card'
                  ? `Continue to OTP Verification (${formatPrice(amountInr)})`
                  : `Submit Reference ID (${formatPrice(amountInr)})`}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
