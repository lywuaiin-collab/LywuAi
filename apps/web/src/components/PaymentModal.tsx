import React, { useState } from 'react';
import { X, Zap, CheckCircle2, Loader2, Shield } from 'lucide-react';
import { createPaymentOrder, verifyPayment } from '../api';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void; on: (event: string, cb: () => void) => void };
  }
}

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (sub: { status: string; plan: string; current_period_end: string }) => void;
  userEmail?: string;
  userName?: string;
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  userEmail,
  userName,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<'pro' | 'business'>('pro');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handlePay = async () => {
    setLoading(true);
    setError(null);

    try {
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setError('Could not load payment gateway. Please check your connection and try again.');
        setLoading(false);
        return;
      }

      const order = await createPaymentOrder(selectedPlan, 'monthly');
      if (order.error || !order.order_id) {
        setError(order.error || 'Could not initiate payment.');
        setLoading(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: order.key_id,
        amount: order.amount,
        currency: order.currency,
        name: 'LywuAi',
        description: selectedPlan === 'business' ? 'Pro / Business Plan' : 'Starter / Pro Plan',
        order_id: order.order_id,
        prefill: {
          name: userName || '',
          email: userEmail || '',
        },
        theme: { color: '#2563eb' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verified = await verifyPayment({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            plan: selectedPlan,
            period: 'monthly',
          });

          if (verified.success && verified.subscription) {
            setLoading(false);
            onSuccess(verified.subscription);
            onClose();
          } else {
            setError(verified.error || 'Payment verification failed.');
            setLoading(false);
          }
        },
        modal: {
          ondismiss: () => setLoading(false),
        },
      });

      rzp.on('payment.failed', () => {
        setError('Payment failed or was cancelled. Please try again.');
        setLoading(false);
      });

      rzp.open();
    } catch {
      setError('Something went wrong. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 sm:p-8 relative">
        <button
          onClick={onClose}
          disabled={loading}
          className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1 rounded-lg"
          aria-label="Close"
        >
          <X size={18} />
        </button>

        <div className="text-center mb-6">
          <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white mx-auto flex items-center justify-center shadow-md shadow-blue-500/25 mb-3">
            <Zap size={20} />
          </div>
          <h2 className="text-xl font-black text-slate-900">Activate &amp; Publish Live</h2>
          <p className="text-xs text-slate-500 mt-1">
            Complete your subscription to publish your website live immediately.
          </p>
        </div>

        <div className="space-y-3 mb-5">
          <button
            type="button"
            onClick={() => setSelectedPlan('pro')}
            className={`w-full text-left p-4 rounded-2xl border-2 transition ${
              selectedPlan === 'pro'
                ? 'border-blue-600 bg-blue-50/50'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900">Starter / Publish Plan</span>
              <span className="font-black text-sm text-blue-600">$1/mo</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Publish live site, custom domain, WhatsApp &amp; Call buttons, lead forms.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSelectedPlan('business')}
            className={`w-full text-left p-4 rounded-2xl border-2 transition ${
              selectedPlan === 'business'
                ? 'border-indigo-600 bg-indigo-50/50'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900">Pro Plan (with 24/7 AI Bot)</span>
              <span className="font-black text-sm text-indigo-600">$2.99/mo</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Everything in Starter + 24/7 AI Receptionist &amp; badge removal.
            </p>
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 text-red-700 text-xs border border-red-200">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handlePay}
          disabled={loading}
          className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-500/25 transition flex items-center justify-center space-x-2 disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              <span>Processing...</span>
            </>
          ) : (
            <>
              <CheckCircle2 size={16} />
              <span>Pay &amp; Publish Website Live</span>
            </>
          )}
        </button>

        <div className="mt-4 flex items-center justify-center space-x-1.5 text-[11px] text-slate-400">
          <Shield size={12} />
          <span>Secured by Razorpay (UPI, Cards, Net Banking)</span>
        </div>
      </div>
    </div>
  );
};
