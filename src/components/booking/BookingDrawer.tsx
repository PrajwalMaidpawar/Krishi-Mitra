import React, { useState } from 'react';
import { Booking, UserRole } from '../../types';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  MapPin,
  MessageSquare,
  Phone,
  Shield,
  Tractor,
  User,
  X
} from 'lucide-react';

interface BookingDrawerProps {
  booking: Booking | null;
  currentUserRole: UserRole | null;
  currentUserId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onPayNow: (booking: Booking) => void;
  onAccept: (bookingId: string, notes?: string) => void;
  onReject: (bookingId: string, reason: string) => void;
  onStartRental: (bookingId: string) => void;
  onCompleteRental: (bookingId: string) => void;
  onCancel: (bookingId: string, reason: string) => void;
  onOpenReview: (booking: Booking) => void;
  onOpenDispute: (booking: Booking) => void;
}

export const BookingDrawer: React.FC<BookingDrawerProps> = ({
  booking,
  currentUserRole,
  currentUserId,
  isOpen,
  onClose,
  onPayNow,
  onAccept,
  onReject,
  onStartRental,
  onCompleteRental,
  onCancel,
  onOpenReview,
  onOpenDispute
}) => {
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('Machinery scheduled for regular servicing on those dates.');
  const [cancelReason, setCancelReason] = useState('Change in farming schedule due to weather.');
  const [ownerAcceptNotes, setOwnerAcceptNotes] = useState('Equipment will be fully fueled and ready at pickup yard.');

  if (!isOpen || !booking) return null;

  const isFarmer = currentUserRole === 'FARMER' || booking.farmerId === currentUserId;
  const isOwner = currentUserRole === 'OWNER' || booking.ownerId === currentUserId;

  // Timeline step calculation
  const steps = [
    { label: 'Requested', status: 'COMPLETED' },
    {
      label: 'Owner Accepted',
      status: ['PENDING', 'REJECTED'].includes(booking.status)
        ? booking.status === 'REJECTED' ? 'REJECTED' : 'UPCOMING'
        : 'COMPLETED'
    },
    {
      label: 'Payment Verified',
      status: ['PENDING', 'ACCEPTED', 'PAYMENT_PENDING', 'REJECTED'].includes(booking.status)
        ? 'UPCOMING'
        : 'COMPLETED'
    },
    {
      label: 'In Field / Active',
      status: ['ACTIVE', 'RETURNED', 'COMPLETED'].includes(booking.status)
        ? 'COMPLETED'
        : booking.status === 'CONFIRMED' ? 'CURRENT' : 'UPCOMING'
    },
    {
      label: 'Completed',
      status: booking.status === 'COMPLETED' ? 'COMPLETED' : 'UPCOMING'
    }
  ];

  const handleDownloadInvoice = () => {
    const invoiceContent = `
=====================================================
            KRISHI MITRA RENTAL INVOICE
=====================================================
Invoice / Booking Ref: ${booking.bookingCode}
Date of Generation   : ${new Date().toLocaleDateString('en-IN')}
-----------------------------------------------------
EQUIPMENT DETAILS:
Machinery Name       : ${booking.equipmentName}
Category             : ${booking.categoryName}
Pickup Location      : ${booking.pickupAddress}

PARTIES:
Farmer / Renter      : ${booking.farmerName} (${booking.farmerPhone})
Machinery Owner      : ${booking.ownerName} (${booking.ownerPhone})

RENTAL SCHEDULE:
Start Date           : ${booking.startDate}
End Date             : ${booking.endDate}
Total Duration       : ${booking.durationDays} Days

FINANCIAL BREAKDOWN:
Daily Rate           : Rs. ${booking.pricePerDay.toLocaleString('en-IN')}
Base Rental Amount   : Rs. ${booking.baseAmount.toLocaleString('en-IN')}
Operator Charges     : Rs. ${booking.operatorAmount.toLocaleString('en-IN')}
Platform Escrow Fee  : Rs. ${booking.platformFee.toLocaleString('en-IN')}
-----------------------------------------------------
TOTAL PAID           : Rs. ${booking.totalAmount.toLocaleString('en-IN')}
PAYMENT STATUS       : ${booking.paymentStatus}
Razorpay Order ID    : ${booking.razorpayOrderId || 'N/A'}
Razorpay Payment ID  : ${booking.razorpayPaymentId || 'N/A'}
=====================================================
Authorized by Krishi Mitra Escrow & AgTech Protocol
    `;
    const blob = new Blob([invoiceContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Invoice-${booking.bookingCode}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-stone-950/60 backdrop-blur-xs flex justify-end">
      <div className="bg-white w-full max-w-2xl h-full shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
        
        {/* Header */}
        <div className="p-5 border-b border-stone-200 bg-stone-50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
              <Tractor className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-stone-900 text-base">{booking.bookingCode}</h3>
                <span
                  className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                    booking.status === 'CONFIRMED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : booking.status === 'ACTIVE'
                      ? 'bg-blue-100 text-blue-800'
                      : booking.status === 'COMPLETED'
                      ? 'bg-stone-200 text-stone-800'
                      : booking.status === 'PAYMENT_PENDING'
                      ? 'bg-amber-100 text-amber-900'
                      : booking.status === 'PENDING'
                      ? 'bg-yellow-100 text-yellow-900'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {booking.status.replace('_', ' ')}
                </span>
              </div>
              <p className="text-xs text-stone-500 mt-0.5">
                Created on {new Date(booking.createdAt).toLocaleDateString('en-IN')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-200/50 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* Stepper Timeline */}
          <div className="bg-stone-50 p-4 rounded-xl border border-stone-200">
            <h4 className="text-xs font-bold text-stone-700 uppercase tracking-wider mb-3">
              Rental Progress Timeline
            </h4>
            <div className="grid grid-cols-5 gap-2 text-center text-[10px]">
              {steps.map((st, idx) => (
                <div key={idx} className="flex flex-col items-center">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center font-bold mb-1 ${
                      st.status === 'COMPLETED'
                        ? 'bg-emerald-600 text-white'
                        : st.status === 'CURRENT'
                        ? 'bg-blue-600 text-white animate-pulse'
                        : st.status === 'REJECTED'
                        ? 'bg-red-600 text-white'
                        : 'bg-stone-200 text-stone-500'
                    }`}
                  >
                    {st.status === 'COMPLETED' ? '✓' : idx + 1}
                  </div>
                  <span
                    className={`font-semibold ${
                      st.status === 'COMPLETED'
                        ? 'text-emerald-800'
                        : st.status === 'CURRENT'
                        ? 'text-blue-800 font-bold'
                        : 'text-stone-400'
                    }`}
                  >
                    {st.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Action Alerts depending on state */}
          {booking.status === 'PAYMENT_PENDING' && isFarmer && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Clock className="w-6 h-6 text-amber-600 shrink-0" />
                <div>
                  <h4 className="text-xs font-bold text-amber-900">Owner has Accepted Your Request!</h4>
                  <p className="text-xs text-amber-700 mt-0.5">
                    Pay ₹{booking.totalAmount.toLocaleString('en-IN')} via Razorpay to lock your booking.
                  </p>
                </div>
              </div>
              <button
                onClick={() => onPayNow(booking)}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-lg shadow-sm whitespace-nowrap"
              >
                Pay Now
              </button>
            </div>
          )}

          {booking.status === 'PENDING' && isOwner && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-3">
              <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs">
                <AlertTriangle className="w-4 h-4 text-emerald-700" />
                <span>Action Required: Review Farmer&apos;s Rental Request</span>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                  Optional Delivery / Pickup Note for Farmer
                </label>
                <input
                  type="text"
                  value={ownerAcceptNotes}
                  onChange={e => setOwnerAcceptNotes(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-stone-300 rounded-lg bg-white"
                  placeholder="e.g. Fuel tank is full, pickup from Gate 1"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => onAccept(booking.id, ownerAcceptNotes)}
                  className="flex-1 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg transition"
                >
                  Accept Booking Request
                </button>
                <button
                  onClick={() => setRejectModalOpen(true)}
                  className="px-4 py-2 bg-stone-200 hover:bg-stone-300 text-stone-800 text-xs font-semibold rounded-lg transition"
                >
                  Decline
                </button>
              </div>
            </div>
          )}

          {/* Machinery Snapshot */}
          <div className="p-4 border border-stone-200 rounded-xl flex gap-4 items-center">
            <img
              src={booking.equipmentImage}
              alt={booking.equipmentName}
              className="w-20 h-20 rounded-lg object-cover border border-stone-200 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">
                {booking.categoryName}
              </span>
              <h4 className="font-bold text-sm text-stone-900 truncate mt-0.5">
                {booking.equipmentName}
              </h4>
              <p className="text-xs text-stone-500 flex items-center gap-1 mt-1">
                <MapPin className="w-3.5 h-3.5 text-stone-400" />
                <span>{booking.equipmentLocation}</span>
              </p>
            </div>
          </div>

          {/* Schedule & Logistics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
              <div className="flex items-center gap-2 text-stone-700 font-bold text-xs">
                <Calendar className="w-4 h-4 text-emerald-700" />
                <span>Rental Dates</span>
              </div>
              <div className="text-xs text-stone-800">
                <p className="font-bold">{booking.startDate} to {booking.endDate}</p>
                <p className="text-stone-500 text-[11px] mt-0.5">Total Duration: {booking.durationDays} Days</p>
              </div>
            </div>

            <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
              <div className="flex items-center gap-2 text-stone-700 font-bold text-xs">
                <MapPin className="w-4 h-4 text-emerald-700" />
                <span>Pickup / Handover Yard</span>
              </div>
              <div className="text-xs text-stone-800">
                <p className="font-medium text-stone-700">{booking.pickupAddress}</p>
              </div>
            </div>
          </div>

          {/* Contacts Section */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3.5 border border-stone-200 rounded-xl space-y-1.5">
              <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Farmer (Renter)</span>
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-stone-500" />
                <span className="text-xs font-bold text-stone-900">{booking.farmerName}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-stone-600">
                <Phone className="w-3.5 h-3.5 text-stone-400" />
                <span>{booking.farmerPhone}</span>
              </div>
            </div>

            <div className="p-3.5 border border-stone-200 rounded-xl space-y-1.5">
              <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Equipment Owner</span>
              <div className="flex items-center gap-2">
                <Tractor className="w-4 h-4 text-stone-500" />
                <span className="text-xs font-bold text-stone-900">{booking.ownerName}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-stone-600">
                <Phone className="w-3.5 h-3.5 text-stone-400" />
                <span>{booking.ownerPhone}</span>
              </div>
            </div>
          </div>

          {/* Financial Breakdown */}
          <div className="p-4 border border-stone-200 rounded-xl bg-stone-50 space-y-2.5">
            <h4 className="text-xs font-bold text-stone-700 uppercase tracking-wider">
              Financial Breakdown
            </h4>
            <div className="space-y-1.5 text-xs text-stone-600">
              <div className="flex justify-between">
                <span>Machinery Rental ({booking.durationDays} Days @ ₹{booking.pricePerDay}/day)</span>
                <span className="font-semibold text-stone-900">₹{booking.baseAmount.toLocaleString('en-IN')}</span>
              </div>
              {booking.operatorIncluded && (
                <div className="flex justify-between">
                  <span>Certified Tractor Operator</span>
                  <span className="font-semibold text-stone-900">₹{booking.operatorAmount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Krishi Mitra Platform Escrow Fee (5%)</span>
                <span className="font-semibold text-stone-900">₹{booking.platformFee.toLocaleString('en-IN')}</span>
              </div>
              <div className="border-t border-stone-200 pt-2 flex justify-between text-sm font-bold text-stone-900">
                <span>Total Rental Amount</span>
                <span>₹{booking.totalAmount.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {booking.paymentStatus === 'SUCCESS' && (
              <div className="mt-3 pt-3 border-t border-stone-200 flex items-center justify-between text-xs">
                <span className="text-emerald-700 font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Paid via Razorpay ({booking.razorpayPaymentId})
                </span>
                <button
                  onClick={handleDownloadInvoice}
                  className="px-2.5 py-1 bg-stone-200 hover:bg-stone-300 text-stone-800 text-xs font-semibold rounded flex items-center gap-1.5 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  Invoice
                </button>
              </div>
            )}
          </div>

          {/* Notes / Special Requests */}
          {booking.notes && (
            <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 text-xs text-stone-700">
              <span className="font-bold text-stone-900 block mb-1">Farmer Notes:</span>
              <p>{booking.notes}</p>
            </div>
          )}

          {booking.rejectionReason && (
            <div className="p-3.5 bg-red-50 rounded-xl border border-red-200 text-xs text-red-700">
              <span className="font-bold text-red-900 block mb-1">Decline Reason:</span>
              <p>{booking.rejectionReason}</p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-stone-200 bg-stone-50 shrink-0 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => onOpenDispute(booking)}
              className="text-xs font-semibold text-stone-600 hover:text-stone-900 flex items-center gap-1.5 py-2 px-2.5 hover:bg-stone-200/60 rounded-lg transition"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-stone-500" />
              <span>Dispute / Report</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Owner Actions */}
            {isOwner && booking.status === 'CONFIRMED' && (
              <button
                onClick={() => onStartRental(booking.id)}
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs rounded-lg transition"
              >
                Mark Machinery Handed Over
              </button>
            )}

            {isOwner && booking.status === 'ACTIVE' && (
              <button
                onClick={() => onCompleteRental(booking.id)}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-lg transition"
              >
                Mark Returned & Complete
              </button>
            )}

            {/* Farmer Review Action */}
            {isFarmer && booking.status === 'COMPLETED' && (
              <button
                onClick={() => onOpenReview(booking)}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-lg transition flex items-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Rate & Review</span>
              </button>
            )}

            {/* Cancellation button if eligible */}
            {['PENDING', 'ACCEPTED', 'PAYMENT_PENDING', 'CONFIRMED'].includes(booking.status) && (
              <button
                onClick={() => setCancelModalOpen(true)}
                className="px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg transition"
              >
                Cancel Booking
              </button>
            )}
          </div>
        </div>

        {/* Reject Modal */}
        {rejectModalOpen && (
          <div className="fixed inset-0 z-60 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl p-5 max-w-md w-full shadow-2xl space-y-4">
              <h4 className="font-bold text-stone-900 text-sm">Decline Booking Request</h4>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Reason for Declining
                </label>
                <textarea
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                  rows={3}
                  className="w-full text-xs p-2 border border-stone-300 rounded-lg"
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setRejectModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-stone-600 hover:bg-stone-100 rounded-lg"
                >
                  Back
                </button>
                <button
                  onClick={() => {
                    onReject(booking.id, rejectReason);
                    setRejectModalOpen(false);
                  }}
                  className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg"
                >
                  Confirm Decline
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Cancel Modal */}
        {cancelModalOpen && (
          <div className="fixed inset-0 z-60 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl p-5 max-w-md w-full shadow-2xl space-y-4">
              <h4 className="font-bold text-stone-900 text-sm">Cancel Booking</h4>
              <p className="text-xs text-stone-500">
                Are you sure you want to cancel this booking? If already paid, refund will be initiated.
              </p>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Reason for Cancellation
                </label>
                <textarea
                  value={cancelReason}
                  onChange={e => setCancelReason(e.target.value)}
                  rows={3}
                  className="w-full text-xs p-2 border border-stone-300 rounded-lg"
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setCancelModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-stone-600 hover:bg-stone-100 rounded-lg"
                >
                  Keep Booking
                </button>
                <button
                  onClick={() => {
                    onCancel(booking.id, cancelReason);
                    setCancelModalOpen(false);
                  }}
                  className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg"
                >
                  Cancel Booking
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
