import React, { useState } from 'react';
import { X, ArrowUpRight, Check, Mail } from 'lucide-react';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ContactModal: React.FC<ContactModalProps> = ({ isOpen, onClose }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || !email.includes('@') || !message.trim()) {
      setError('Please enter your name, a valid email, and your message.');
      return;
    }
    setSent(true);
  };

  const handleClose = () => {
    setSent(false);
    setError('');
    setName('');
    setEmail('');
    setMessage('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#101420]/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-[#101420]/15 bg-[#F6F6F3] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#101420]/10 bg-[#0F214A] px-6 py-5 text-white">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#D9FF54] uppercase">
              Contact RePlate
            </p>
            <h2 id="contact-modal-title" className="font-display text-xl font-extrabold">
              Get in touch with us
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close contact dialog"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white hover:text-[#101420]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {sent ? (
            <div className="rounded-2xl border border-[#101420]/12 bg-white p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#D9FF54] text-[#101420]">
                <Check className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-lg font-extrabold text-[#101420]">
                Message received
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#101420]/70">
                Thanks for reaching out. Our team at{' '}
                <span className="font-semibold text-[#101420]">hello@replate.in</span> will reply
                soon.
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="mt-5 rounded-full bg-[#2454EE] px-6 py-2.5 text-xs font-bold text-white"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-[#101420]/10 bg-white px-4 py-3 text-xs">
                <span className="inline-flex items-center gap-2 font-semibold text-[#101420]">
                  <Mail className="h-4 w-4 text-[#2454EE]" />
                  hello@replate.in
                </span>
                <span className="text-[#101420]/55">Direct support</span>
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
                <label htmlFor="contact-name" className="mb-1 block text-xs font-bold text-[#101420]">
                  Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="h-11 w-full rounded-xl border border-[#101420]/15 bg-white px-3.5 text-sm text-[#101420] focus:border-[#2454EE] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="contact-email" className="mb-1 block text-xs font-bold text-[#101420]">
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-xl border border-[#101420]/15 bg-white px-3.5 text-sm text-[#101420] focus:border-[#2454EE] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="contact-msg" className="mb-1 block text-xs font-bold text-[#101420]">
                  Message
                </label>
                <textarea
                  id="contact-msg"
                  rows={3}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Questions about campus pickup, vendor onboarding, or partnerships..."
                  className="w-full rounded-xl border border-[#101420]/15 bg-white p-3.5 text-sm text-[#101420] focus:border-[#2454EE] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleClose}
                  className="h-11 rounded-full px-5 text-xs font-bold text-[#101420]/70 hover:text-[#101420]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#D9FF54] px-6 text-xs font-extrabold text-[#101420] transition-transform hover:scale-[1.02]"
                >
                  Send Message
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
