import { useCallback, useEffect, useState } from 'react';
import { Delete, Globe, Play } from 'lucide-react';
import { FEATURE_MOVIES_CATALOG } from '../data/catalog';
import { MyReelLogo } from './MyReelLogo';

interface PasscodeGateProps {
  onUnlock: () => void;
  onOpenWebsite?: () => void;
}

const PASSCODE = '1234';

export function PasscodeGate({ onUnlock, onOpenWebsite }: PasscodeGateProps) {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');

  const submitDigits = useCallback(
    (next: string) => {
      if (next === PASSCODE) {
        setError('');
        onUnlock();
        return;
      }
      if (next.length === 4) {
        setError('Incorrect access code. Please try again.');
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
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter' && digits.length === 4) {
        submitDigits(digits);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [digits, handleDigit, handleBackspace, submitDigits]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#09090B] px-6 py-10 text-[#F4F4F5]">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#131317] p-8 text-center shadow-2xl shadow-black/60">
        <div className="flex justify-center">
          <MyReelLogo size="lg" showTagline />
        </div>

        <h1 className="sr-only">MyReel Guest Access</h1>

        <p className="mt-4 text-sm text-zinc-400 tabular-nums">
          Cartoon seasons · {FEATURE_MOVIES_CATALOG.length} feature films · Live TV search · Custom
          games
        </p>

        <p className="mt-2.5 text-xs text-zinc-400">
          Guest PIN: <span className="font-mono font-semibold text-[#F2B705]">1234</span> · Reverse
          PIN unlocks VIP Cinema
        </p>

        <div
          className="mt-6 flex items-center justify-center gap-3"
          aria-label="Passcode digits"
        >
          {[0, 1, 2, 3].map((slot) => {
            const filled = slot < digits.length;
            return (
              <div
                key={slot}
                className={`flex h-12 w-12 items-center justify-center rounded-xl border font-mono text-lg font-semibold transition-colors ${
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
          <p className="mt-4 text-xs text-rose-400" role="alert">
            {error}
          </p>
        )}

        <div className="mt-6 grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => handleDigit(num)}
              className="h-12 rounded-xl border border-white/10 bg-[#09090B] font-mono text-base font-medium text-[#F4F4F5] transition-colors hover:border-[#F2B705]/50 hover:bg-white/5"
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
            className="h-12 rounded-xl border border-white/10 bg-[#09090B] text-xs font-medium text-zinc-400 transition-colors hover:text-white"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-12 rounded-xl border border-white/10 bg-[#09090B] font-mono text-base font-medium text-[#F4F4F5] transition-colors hover:border-[#F2B705]/50 hover:bg-white/5"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Delete last digit"
            className="flex h-12 items-center justify-center rounded-xl border border-white/10 bg-[#09090B] text-zinc-400 transition-colors hover:text-white"
          >
            <Delete className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => submitDigits(digits)}
          disabled={digits.length < 4}
          className="mt-5 w-full rounded-xl bg-[#F2B705] py-3 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] disabled:opacity-40"
        >
          Enter MyReel
        </button>

        <button
          type="button"
          onClick={onUnlock}
          className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#F2B705]/40 bg-[#F2B705]/10 py-2.5 text-xs font-semibold text-[#F2B705] transition-colors hover:bg-[#F2B705]/20"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>Continue as Guest (1234)</span>
        </button>

        {onOpenWebsite && (
          <button
            type="button"
            onClick={onOpenWebsite}
            className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#09090B] py-2.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#F2B705]/50 hover:text-white"
          >
            <Globe className="h-3.5 w-3.5 text-[#F2B705]" />
            <span>Explore MyReel Website</span>
          </button>
        )}

        <p className="mt-5 text-[11px] text-zinc-500">
          Rated 4+ · Free Streaming Platform
        </p>
      </div>
    </div>
  );
}
