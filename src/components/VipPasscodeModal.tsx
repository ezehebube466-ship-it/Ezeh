import { useCallback, useEffect, useState } from 'react';
import { Delete, X } from 'lucide-react';
import { MyReelLogo } from './MyReelLogo';

interface VipPasscodeModalProps {
  open: boolean;
  movieTitle?: string;
  onClose: () => void;
  onUnlock: () => void;
}

const VIP_PASSCODE = '4321';

export function VipPasscodeModal({
  open,
  movieTitle,
  onClose,
  onUnlock,
}: VipPasscodeModalProps) {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setDigits('');
      setError('');
    }
  }, [open]);

  const submitDigits = useCallback(
    (next: string) => {
      if (next === VIP_PASSCODE) {
        setError('');
        onUnlock();
        return;
      }
      if (next.length === 4) {
        setError('Incorrect VIP code. Please try again.');
        setDigits('');
      }
    },
    [onUnlock]
  );

  const handleDigit = useCallback(
    (digit: string) => {
      setError('');
      setDigits((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + digit;
        if (next.length === 4) {
          setTimeout(() => submitDigits(next), 90);
        }
        return next;
      });
    },
    [submitDigits]
  );

  const handleBackspace = useCallback(() => {
    setError('');
    setDigits((prev) => prev.slice(0, -1));
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter' && digits.length === 4) {
        submitDigits(digits);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, digits, onClose, handleDigit, handleBackspace, submitDigits]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="VIP Cinema Access"
    >
      <div className="relative w-full max-w-sm rounded-2xl border border-white/15 bg-[#131317] p-7 text-center shadow-2xl shadow-black/70">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close VIP access dialog"
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#09090B] text-zinc-400 transition-colors hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex justify-center">
          <MyReelLogo size="sm" />
        </div>

        <h2 className="mt-4 font-display text-xl font-bold text-[#F4F4F5]">
          VIP Cinema Selection
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
          {movieTitle
            ? `Enter the 4-digit VIP PIN to stream "${movieTitle}".`
            : 'Enter the 4-digit VIP PIN to unlock all VIP feature films.'}
        </p>
        <p className="mt-2 text-xs text-[#F2B705]">
          Access Clue: Guest PIN in reverse order.
        </p>

        <div className="mt-5 flex items-center justify-center gap-3">
          {[0, 1, 2, 3].map((slot) => {
            const filled = slot < digits.length;
            return (
              <div
                key={slot}
                className={`flex h-11 w-11 items-center justify-center rounded-xl border font-mono text-base font-semibold transition-colors ${
                  filled
                    ? 'border-[#F2B705] bg-[#F2B705]/15 text-[#F2B705]'
                    : 'border-white/15 bg-[#09090B] text-zinc-600'
                }`}
              >
                {filled ? '•' : ''}
              </div>
            );
          })}
        </div>

        {error && (
          <p className="mt-3 text-xs text-rose-400" role="alert">
            {error}
          </p>
        )}

        <div className="mt-5 grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => handleDigit(num)}
              className="h-11 rounded-xl border border-white/10 bg-[#09090B] font-mono text-sm font-medium text-[#F4F4F5] transition-colors hover:border-[#F2B705]/50 hover:bg-white/5"
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setDigits('');
              setError('');
            }}
            className="h-11 rounded-xl border border-white/10 bg-[#09090B] text-xs font-medium text-zinc-400 transition-colors hover:text-white"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-11 rounded-xl border border-white/10 bg-[#09090B] font-mono text-sm font-medium text-[#F4F4F5] transition-colors hover:border-[#F2B705]/50 hover:bg-white/5"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Delete last digit"
            className="flex h-11 items-center justify-center rounded-xl border border-white/10 bg-[#09090B] text-zinc-400 transition-colors hover:text-white"
          >
            <Delete className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => submitDigits(digits)}
          disabled={digits.length < 4}
          className="mt-4 w-full rounded-xl bg-[#F2B705] py-2.5 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] disabled:opacity-40"
        >
          Unlock VIP Cinema
        </button>
      </div>
    </div>
  );
}
