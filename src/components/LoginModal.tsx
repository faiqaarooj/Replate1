import React, { useState } from 'react';
import { X, ArrowUpRight, Check } from 'lucide-react';
import { CustomerPreferences, Reservation } from '../data/surplusMeals';

export interface UserSession {
  name: string;
  email: string;
  role: 'student' | 'partner';
  preferences?: CustomerPreferences;
}

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession | null;
  reservations: Reservation[];
  onSignIn: (user: UserSession) => void;
  onSignOut: () => void;
  onOpenExplorer: () => void;
  onOpenVendorModal: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  session,
  reservations,
  onSignIn,
  onSignOut,
  onOpenExplorer,
  onOpenVendorModal,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'student' | 'partner'>('student');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || !email.includes('@')) {
      setError('Please enter your name and a valid email address.');
      return;
    }
    onSignIn({
      name: name.trim(),
      email: email.trim(),
      role,
    });
    setName('');
    setEmail('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#101420]/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-[#101420]/15 bg-[#F6F6F3] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#101420]/10 bg-[#1B6CE8] px-6 py-5 text-white">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#D9FF54] uppercase">
              RePlate Account
            </p>
            <h2 id="login-modal-title" className="font-display text-xl font-extrabold">
              {session ? `Welcome back, ${session.name}` : 'Sign in to RePlate'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account dialog"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white hover:text-[#101420]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {session ? (
            <div className="space-y-5">
              <div className="rounded-2xl border border-[#101420]/12 bg-white p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#D9FF54] text-[#101420]">
                    <Check className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-display text-base font-bold text-[#101420]">
                      {session.name}
                    </p>
                    <p className="text-xs text-[#101420]/65">
                      {session.email} ·{' '}
                      {session.role === 'student' ? 'Food Lover / Student' : 'Food Partner'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#101420]/12 bg-white p-5">
                <p className="text-xs font-bold tracking-wider text-[#2454EE] uppercase">
                  Active Pickup Passes
                </p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-[#101420] tabular-nums">
                  {reservations.length}
                </p>
                <p className="mt-1 text-xs text-[#101420]/70">
                  {reservations.length > 0
                    ? `Latest code: ${reservations[0].code} at ${reservations[0].vendorName}`
                    : 'No reserved plates yet. Browse nearby surplus meals.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (session.role === 'partner') {
                      onOpenVendorModal();
                    } else {
                      onOpenExplorer();
                    }
                  }}
                  className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#2454EE] px-5 text-xs font-bold text-white"
                >
                  {session.role === 'partner' ? 'List Surplus Batch' : 'Browse Surplus Meals'}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="h-11 rounded-full border border-[#101420]/15 bg-white px-5 text-xs font-bold text-[#101420]/80 hover:border-[#101420]"
                >
                  Sign out
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-white p-1 border border-[#101420]/10">
                <button
                  type="button"
                  onClick={() => setRole('student')}
                  className={`h-10 rounded-lg text-xs font-bold transition-colors ${
                    role === 'student'
                      ? 'bg-[#101420] text-white'
                      : 'text-[#101420]/70 hover:text-[#101420]'
                  }`}
                >
                  Student / Eater
                </button>
                <button
                  type="button"
                  onClick={() => setRole('partner')}
                  className={`h-10 rounded-lg text-xs font-bold transition-colors ${
                    role === 'partner'
                      ? 'bg-[#2454EE] text-white'
                      : 'text-[#101420]/70 hover:text-[#101420]'
                  }`}
                >
                  Food Partner
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800"
                >
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="login-name" className="mb-1 block text-xs font-bold text-[#101420]">
                  Your Name
                </label>
                <input
                  id="login-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aarav Mehta"
                  className="h-11 w-full rounded-xl border border-[#101420]/15 bg-white px-3.5 text-sm text-[#101420] focus:border-[#2454EE] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="login-email" className="mb-1 block text-xs font-bold text-[#101420]">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@campus.edu"
                  className="h-11 w-full rounded-xl border border-[#101420]/15 bg-white px-3.5 text-sm text-[#101420] focus:border-[#2454EE] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#D9FF54] px-6 text-xs font-extrabold text-[#101420] transition-transform hover:scale-[1.01]"
              >
                Continue to RePlate
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
