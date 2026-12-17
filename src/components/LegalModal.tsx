import React from 'react';
import { X } from 'lucide-react';

interface LegalModalProps {
  topic: 'privacy' | 'terms' | null;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ topic, onClose }) => {
  if (!topic) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#101420]/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div className="w-full max-w-lg rounded-3xl border border-[#101420]/15 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#101420]/10 pb-4">
          <h2 id="legal-modal-title" className="font-display text-xl font-extrabold text-[#101420]">
            {topic === 'privacy' ? 'RePlate Privacy Notice' : 'RePlate Food Safety & Terms'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal information"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#101420]/15 text-[#101420] hover:bg-[#101420] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#101420]/80">
          {topic === 'privacy' ? (
            <>
              <p>
                RePlate stores your active meal reservations and partner surplus listings locally
                in your browser so you can browse nearby plates and track pickup codes without
                creating an account.
              </p>
              <p>
                We never sell personal data to third-party advertisers. Reservation details are
                used solely to match food lovers with participating local restaurants, cafes,
                bakeries, and hostel messes during their designated collection windows.
              </p>
            </>
          ) : (
            <>
              <p>
                All food partners on RePlate agree to offer only freshly prepared, unserved
                surplus meals stored at safe food-grade temperatures and collected within the
                stated evening or afternoon window.
              </p>
              <p>
                Reservations guarantee your discounted meal portion for the listed window. If
                plans change, please release your pass so another student or neighbor can claim
                the plate before kitchen closing.
              </p>
            </>
          )}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-[#2454EE] px-5 py-2.5 text-xs font-bold text-white"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
