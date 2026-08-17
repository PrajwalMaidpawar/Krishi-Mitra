import React, { useState } from 'react';
import { Booking, PaymentMethod, PaymentTransaction } from '../../types';
import { paymentApi } from '../../services/api';
import confetti from 'canvas-confetti';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
  X
} from 'lucide-react';

interface RazorpayModalProps {
  booking: Booking;
  isOpen: boolean;
  onClose: () => void;
  onPaymentSuccess: (transaction: PaymentTransaction, updatedBooking: Booking) => void;
}

export const RazorpayModal: React.FC<RazorpayModalProps> = ({
  booking,
  isOpen,
  onClose,
  onPaymentSuccess
}) => {
  const [selectedMethod, setSelectedMethod] = useState<'UPI' | 'CARD' | 'NETBANKING'>('UPI');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState<string>('');
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form states
  const [upiId, setUpiId] = useState('amit.farmer@okhdfcbank');
  const [cardNumber, setCardNumber] = useState('4532 8912 3456 7890');
  const [cardExpiry, setCardExpiry] = useState('08/28');
  const [cardCvv, setCardCvv] = useState('482');
  const [cardName, setCardName] = useState(booking.farmerName || 'Amit Kumar');
  const [selectedBank, setSelectedBank] = useState('State Bank of India');

  if (!isOpen) return null;

  const triggerConfetti = () => {
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch {
      // Fallback gracefully
    }
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);

    try {
      // 1. Create order
      setProcessingStep('Creating Razorpay order...');
      const order = await paymentApi.createRazorpayOrder(booking.id);
      await new Promise(r => setTimeout(r, 600));

      // 2. Transacting with gateway
      setProcessingStep('Processing with bank gateway...');
      await new Promise(r => setTimeout(r, 800));

      // 3. Verifying signature
      setProcessingStep('Verifying cryptographic signature...');
      const paymentMethodType: PaymentMethod =
        selectedMethod === 'UPI'
          ? 'RAZORPAY_UPI'
          : selectedMethod === 'CARD'
          ? 'RAZORPAY_CARD'
          : 'RAZORPAY_NETBANKING';

      const mockPaymentId = `pay_KM${Date.now().toString().slice(-8)}`;
      const mockSignature = `sig_sha256_${Math.random().toString(36).substring(2, 15)}`;

      const result = await paymentApi.verifyAndConfirmPayment({
        bookingId: booking.id,
        razorpayOrderId: order.orderId,
        razorpayPaymentId: mockPaymentId,
        razorpaySignature: mockSignature,
        paymentMethod: paymentMethodType
      });

      setIsProcessing(false);
      setPaymentSuccess(true);
      triggerConfetti();

      setTimeout(() => {
        onPaymentSuccess(result.transaction, result.booking);
      }, 1400);
    } catch (err: any) {
      setErrorMessage(err.message || 'Payment processing failed. Please try again.');
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-stone-200 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Razorpay Branded Top Header */}
        <div className="bg-stone-900 text-white p-5 flex items-center justify-between border-b border-stone-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center font-bold text-lg text-white shadow-md">
              ₹
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-white">Razorpay Secure Checkout</h3>
                <span className="bg-blue-500/20 text-blue-300 text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-blue-400/30">
                  TEST MODE
                </span>
              </div>
              <p className="text-stone-400 text-xs mt-0.5">
                Krishi Mitra Agro Services • {booking.bookingCode}
              </p>
            </div>
          </div>
          {!isProcessing && !paymentSuccess && (
            <button
              onClick={onClose}
              className="text-stone-400 hover:text-white p-1 rounded-lg hover:bg-stone-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {errorMessage && (
          <div className="p-3 bg-red-50 border-b border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {paymentSuccess ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto ring-8 ring-emerald-50">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-stone-900 font-display">Payment Successful!</h3>
              <p className="text-sm text-stone-600 mt-1">
                ₹{booking.totalAmount.toLocaleString('en-IN')} verified & received.
              </p>
              <p className="text-xs text-emerald-700 font-semibold mt-2 bg-emerald-50 py-1.5 px-3 rounded-lg inline-block">
                Booking status updated to CONFIRMED
              </p>
            </div>
            <p className="text-xs text-stone-400">
              Redirecting to your rental confirmation...
            </p>
          </div>
        ) : (
          <div>
            {/* Booking Summary Box */}
            <div className="p-4 bg-stone-50 border-b border-stone-200">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-bold text-xs text-stone-900">{booking.equipmentName}</h4>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    {booking.durationDays} Days ({booking.startDate} to {booking.endDate}) • Owner: {booking.ownerName}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-stone-500">Total Payable</span>
                  <div className="text-lg font-black text-stone-900 font-display">
                    ₹{booking.totalAmount.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              {/* Breakdown Accordion */}
              <div className="mt-3 pt-2.5 border-t border-stone-200 text-[11px] text-stone-600 space-y-1">
                <div className="flex justify-between">
                  <span>Base Machinery Rental ({booking.durationDays}d × ₹{booking.pricePerDay})</span>
                  <span className="font-medium text-stone-800">₹{booking.baseAmount.toLocaleString('en-IN')}</span>
                </div>
                {booking.operatorIncluded && (
                  <div className="flex justify-between">
                    <span>Certified Operator Charges</span>
                    <span className="font-medium text-stone-800">₹{booking.operatorAmount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Platform Service & Escrow Guarantee (5%)</span>
                  <span className="font-medium text-stone-800">₹{booking.platformFee.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="p-4 border-b border-stone-200">
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-2">
                Choose Payment Method
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedMethod('UPI')}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1.5 transition ${
                    selectedMethod === 'UPI'
                      ? 'border-emerald-600 bg-emerald-50/80 text-emerald-900 ring-1 ring-emerald-500'
                      : 'border-stone-200 hover:border-stone-300 text-stone-700'
                  }`}
                >
                  <Smartphone className="w-5 h-5 text-emerald-600" />
                  <span>UPI / QR</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedMethod('CARD')}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1.5 transition ${
                    selectedMethod === 'CARD'
                      ? 'border-emerald-600 bg-emerald-50/80 text-emerald-900 ring-1 ring-emerald-500'
                      : 'border-stone-200 hover:border-stone-300 text-stone-700'
                  }`}
                >
                  <CreditCard className="w-5 h-5 text-emerald-600" />
                  <span>Cards</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedMethod('NETBANKING')}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1.5 transition ${
                    selectedMethod === 'NETBANKING'
                      ? 'border-emerald-600 bg-emerald-50/80 text-emerald-900 ring-1 ring-emerald-500'
                      : 'border-stone-200 hover:border-stone-300 text-stone-700'
                  }`}
                >
                  <Lock className="w-5 h-5 text-emerald-600" />
                  <span>Net Banking</span>
                </button>
              </div>
            </div>

            {/* Form Details */}
            <form onSubmit={handlePay} className="p-4 space-y-4">
              {selectedMethod === 'UPI' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Enter UPI ID / VPA
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={upiId}
                        onChange={e => setUpiId(e.target.value)}
                        placeholder="mobile@upi or id@okhdfcbank"
                        required
                        className="flex-1 px-3 py-2 text-xs border border-stone-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-white rounded-lg border border-stone-200">
                        <QrCode className="w-6 h-6 text-stone-700" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-stone-800">Scan & Pay Instant QR</p>
                        <p className="text-[10px] text-stone-500">Supports GPay, PhonePe, Paytm, BHIM</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                      Zero Surcharge
                    </span>
                  </div>
                </div>
              )}

              {selectedMethod === 'CARD' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Card Number
                    </label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={e => setCardNumber(e.target.value)}
                      placeholder="4532 8912 3456 7890"
                      required
                      className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Expiry (MM/YY)
                      </label>
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={e => setCardExpiry(e.target.value)}
                        placeholder="MM/YY"
                        required
                        className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        CVV
                      </label>
                      <input
                        type="password"
                        maxLength={4}
                        value={cardCvv}
                        onChange={e => setCardCvv(e.target.value)}
                        placeholder="•••"
                        required
                        className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Cardholder Name
                    </label>
                    <input
                      type="text"
                      value={cardName}
                      onChange={e => setCardName(e.target.value)}
                      required
                      className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {selectedMethod === 'NETBANKING' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Select Popular Bank
                    </label>
                    <select
                      value={selectedBank}
                      onChange={e => setSelectedBank(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    >
                      <option value="State Bank of India">State Bank of India (SBI)</option>
                      <option value="HDFC Bank">HDFC Bank</option>
                      <option value="ICICI Bank">ICICI Bank</option>
                      <option value="Punjab National Bank">Punjab National Bank (PNB)</option>
                      <option value="Bank of Baroda">Bank of Baroda</option>
                      <option value="Axis Bank">Axis Bank</option>
                    </select>
                  </div>
                  <p className="text-[11px] text-stone-500">
                    You will be redirected to {selectedBank}&apos;s secure authorization gateway.
                  </p>
                </div>
              )}

              {/* Submit Button & Security Note */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="w-full py-3 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-sm font-bold shadow-md hover:shadow-lg transition disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isProcessing ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>{processingStep || 'Verifying Payment...'}</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Pay ₹{booking.totalAmount.toLocaleString('en-IN')} Securely</span>
                    </>
                  )}
                </button>

                <div className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-stone-400">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>256-Bit SSL Encrypted Escrow • Razorpay Certified Payment Hub</span>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
