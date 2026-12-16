import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { load } from '@cashfreepayments/cashfree-js';
import {
  CheckCircle2,
  Crown,
  Loader2,
  Receipt,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  createCashfreeOrder,
  fetchMyPayments,
  fetchPaymentPlans,
  verifyCashfreeOrder,
} from '../lib/api';
import { useAppAuth } from '../lib/clerkSafe';
import type {
  ActiveMembership,
  MembershipPlan,
  PaymentRecord,
} from '../types/matrimony';

export default function MembershipPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isLoaded, isSignedIn, userFullName, userEmail, getToken } = useAppAuth();

  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [cashfreeEnv, setCashfreeEnv] = useState<'production' | 'sandbox'>('production');
  const [cashfreeConfigured, setCashfreeConfigured] = useState(true);
  const [activeMembership, setActiveMembership] = useState<ActiveMembership | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [payingPlanId, setPayingPlanId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const planRes = await fetchPaymentPlans();
      setPlans(planRes.plans);
      setCashfreeEnv(planRes.environment);
      setCashfreeConfigured(planRes.cashfreeConfigured);

      if (isSignedIn) {
        const myRes = await fetchMyPayments(getToken);
        setActiveMembership(myRes.activeMembership);
        setPayments(myRes.payments);
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load membership plans.',
      });
    } finally {
      setLoading(false);
    }
  }, [isSignedIn, getToken]);

  useEffect(() => {
    if (!isLoaded) return;
    loadData();
  }, [isLoaded, loadData]);

  // Verify redirect return (?order_id=...) automatically when signed in
  useEffect(() => {
    const orderId = searchParams.get('order_id');
    if (!orderId || !isLoaded || !isSignedIn) return;

    let cancelled = false;
    (async () => {
      setStatusMessage({
        type: 'info',
        text: `Verifying Cashfree payment for order ${orderId}...`,
      });
      try {
        const res = await verifyCashfreeOrder(orderId, getToken);
        if (cancelled) return;
        if (res.verified) {
          setStatusMessage({
            type: 'success',
            text: `Payment confirmed! Your ${res.payment.plan_name} membership is now active.`,
          });
        } else {
          setStatusMessage({
            type: 'info',
            text: `Order ${orderId} status: ${res.order_status}.`,
          });
        }
        await loadData();
      } catch (err) {
        if (!cancelled) {
          setStatusMessage({
            type: 'error',
            text: err instanceof Error ? err.message : 'Payment verification failed.',
          });
        }
      } finally {
        if (!cancelled) {
          searchParams.delete('order_id');
          setSearchParams(searchParams, { replace: true });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [searchParams, setSearchParams, isLoaded, isSignedIn, getToken, loadData]);

  async function handleCheckout(plan: MembershipPlan) {
    if (!isSignedIn) {
      navigate('/sign-in');
      return;
    }

    setPayingPlanId(plan.id);
    setStatusMessage(null);

    try {
      const order = await createCashfreeOrder(
        {
          plan_id: plan.id,
          customer_name: userFullName || 'Mangalashtak Member',
          customer_email: userEmail || undefined,
          customer_phone: phone || undefined,
        },
        getToken
      );

      const sdkMode =
        (import.meta.env.VITE_CASHFREE_ENV as 'production' | 'sandbox' | undefined) ||
        order.environment ||
        cashfreeEnv;

      const cashfree = await load({ mode: sdkMode });
      if (!cashfree) {
        throw new Error('Could not initialize Cashfree Checkout SDK.');
      }

      const result = await cashfree.checkout({
        paymentSessionId: order.payment_session_id,
        redirectTarget: '_modal',
      });

      if (result.error) {
        setStatusMessage({
          type: 'error',
          text: result.error.message || 'Payment window closed or failed.',
        });
      }

      // Always check final order status with backend after modal closes
      const verify = await verifyCashfreeOrder(order.order_id, getToken);
      if (verify.verified) {
        setStatusMessage({
          type: 'success',
          text: `Payment successful! ${plan.name} is now active.`,
        });
      } else if (!result.error) {
        setStatusMessage({
          type: 'info',
          text: `Payment status for ${order.order_id}: ${verify.order_status}.`,
        });
      }

      await loadData();
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to start Cashfree payment.',
      });
    } finally {
      setPayingPlanId(null);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF3C7] text-[#92400E] text-xs font-semibold mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span className="font-marathi">मंगलाष्टक प्रीमियम •</span>
          <span>Secured by Cashfree ({cashfreeEnv})</span>
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1F1A17]">
          Maharashtra Matrimony Membership Plans
        </h1>
        <p className="text-sm text-[#6E6058] mt-2">
          Upgrade your family profile for priority visibility across Maharashtra districts,
          verified badges, and direct contact access.
        </p>
      </div>

      {!cashfreeConfigured && (
        <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          Cashfree keys are not configured on the server yet. Add{' '}
          <code>CASHFREE_APP_ID</code> and <code>CASHFREE_SECRET_KEY</code> to{' '}
          <code>Server/.env</code>.
        </div>
      )}

      {statusMessage && (
        <div
          className={`mb-6 rounded-2xl border px-5 py-4 text-sm flex items-center gap-3 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : statusMessage.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{statusMessage.text}</span>
        </div>
      )}

      {activeMembership && (
        <div className="mb-8 rounded-2xl paithani-gradient text-white p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center">
              <Crown className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-amber-200 font-semibold">
                Active Membership
              </p>
              <h2 className="font-display text-2xl font-bold">
                {activeMembership.plan_name}
              </h2>
            </div>
          </div>
          <div className="text-sm text-amber-100">
            Valid until{' '}
            <strong className="text-white">
              {new Date(activeMembership.expires_at).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </strong>
          </div>
        </div>
      )}

      {/* Optional Mobile Number Input for Cashfree Checkout */}
      {isSignedIn && (
        <div className="max-w-md mx-auto mb-8 bg-white rounded-2xl border border-[#E8DFD1] p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <label
            htmlFor="cf-phone"
            className="text-xs font-semibold text-[#5C4D44] whitespace-nowrap"
          >
            Mobile for Receipt:
          </label>
          <input
            id="cf-phone"
            type="tel"
            maxLength={13}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit Indian mobile (optional)"
            className="flex-1 rounded-xl border border-[#D9CBB8] px-3 py-2 text-sm focus:outline-none focus:border-[#7A1C24]"
          />
        </div>
      )}

      {/* Plans Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="bg-white rounded-2xl border border-[#E8DFD1] p-6 h-80 animate-pulse"
            />
          ))}
        </div>
      ) : plans.length === 0 ? (
        <div className="rounded-2xl border border-[#E8DFD1] bg-white p-8 text-center text-sm text-[#6E6058]">
          No membership plans are currently available. Please check back later.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const isPaying = payingPlanId === plan.id;
            return (
              <div
                key={plan.id}
                className={`bg-white rounded-2xl border p-6 flex flex-col justify-between transition ${
                  plan.popular
                    ? 'border-[#7A1C24] ring-2 ring-[#7A1C24]/15 shadow-lg relative'
                    : 'border-[#E8DFD1] shadow-sm'
                }`}
              >
                {plan.popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#7A1C24] text-white">
                    Most Popular
                  </span>
                )}

                <div>
                  <p className="font-marathi text-xs font-semibold text-[#B45309]">
                    {plan.marathi}
                  </p>
                  <h3 className="font-display text-2xl font-bold text-[#1F1A17] mt-1">
                    {plan.name}
                  </h3>
                  <p className="text-xs text-[#6E6058] mt-0.5">{plan.durationLabel}</p>

                  <div className="mt-4 pb-4 border-b border-[#F1E9DC] flex items-baseline gap-1">
                    <span className="font-display text-4xl font-bold text-[#7A1C24]">
                      ₹{plan.amountInr}
                    </span>
                    <span className="text-xs text-[#6E6058]">INR • One-time</span>
                  </div>

                  <ul className="mt-5 space-y-3 text-sm text-[#4B3F39]">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={Boolean(payingPlanId) || !cashfreeConfigured}
                  onClick={() => handleCheckout(plan)}
                  className={`mt-7 w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition disabled:opacity-60 ${
                    plan.popular
                      ? 'paithani-gradient text-white shadow-md hover:opacity-95'
                      : 'bg-[#FAF6F0] text-[#7A1C24] border border-[#7A1C24]/30 hover:bg-[#7A1C24] hover:text-white'
                  }`}
                >
                  {isPaying ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Opening Cashfree...
                    </>
                  ) : isSignedIn ? (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      Pay ₹{plan.amountInr} with Cashfree
                    </>
                  ) : (
                    'Sign In to Upgrade'
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Payment History */}
      {isSignedIn && payments.length > 0 && (
        <section className="mt-12 bg-white rounded-2xl border border-[#E8DFD1] p-6">
          <h2 className="font-display text-xl font-bold text-[#1F1A17] mb-4 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#7A1C24]" />
            Recent Cashfree Transactions
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-[#E8DFD1] text-xs uppercase text-[#6E6058]">
                  <th className="py-2.5 pr-4">Order ID</th>
                  <th className="py-2.5 pr-4">Plan</th>
                  <th className="py-2.5 pr-4">Amount</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4EDE2]">
                {payments.map((pay) => (
                  <tr key={pay.id}>
                    <td className="py-3 pr-4 font-mono text-xs">{pay.order_id}</td>
                    <td className="py-3 pr-4 font-medium">{pay.plan_name}</td>
                    <td className="py-3 pr-4">₹{pay.amount_inr}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          pay.status === 'PAID'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {pay.status}
                      </span>
                    </td>
                    <td className="py-3 text-xs text-[#6E6058]">
                      {new Date(pay.created_at).toLocaleDateString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
