import { useState } from 'react';
import { Check, Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'secondary';
}

export function PWAInstallButton({ variant = 'primary' }: PWAInstallButtonProps) {
  const { canInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showInstructions, setShowInstructions] = useState(false);

  if (isInstalled) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-400 whitespace-nowrap shrink-0">
        <Check className="h-3.5 w-3.5" />
        <span>Installed on Device</span>
      </span>
    );
  }

  const handleClick = async () => {
    if (canInstall) {
      await promptInstall();
      return;
    }
    setShowInstructions(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
          variant === 'primary'
            ? 'bg-[#F2B705] text-[#09090B] hover:bg-[#F5C531]'
            : 'border border-white/15 bg-[#131317] text-zinc-100 hover:bg-white/10'
        }`}
      >
        <Download className="h-3.5 w-3.5" />
        <span>{canInstall ? 'Install App' : 'Get App / Play Store PWA'}</span>
      </button>

      {showInstructions && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Install MyReel App"
        >
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#131317] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src="/icon.svg"
                  alt="MyReel icon"
                  className="h-11 w-11 rounded-xl border border-white/10"
                />
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#F4F4F5]">
                    Install MyReel
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Standalone Android &amp; Desktop Web App
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                aria-label="Close install instructions"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-5 space-y-3 text-sm text-zinc-300">
                <li className="flex items-start gap-3">
                  <span className="font-mono text-xs text-[#F2B705]">01</span>
                  <span>
                    Tap the <Share className="mx-1 inline h-4 w-4 text-[#F2B705]" /> Share button
                    in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono text-xs text-[#F2B705]">02</span>
                  <span>Scroll down and select &ldquo;Add to Home Screen&rdquo;.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono text-xs text-[#F2B705]">03</span>
                  <span>Tap &ldquo;Add&rdquo; to launch MyReel like a native app.</span>
                </li>
              </ol>
            ) : (
              <ol className="mt-5 space-y-3 text-sm text-zinc-300">
                <li className="flex items-start gap-3">
                  <span className="font-mono text-xs text-[#F2B705]">01</span>
                  <span>
                    Open this app in Chrome or Edge on Android or desktop (outside embedded preview).
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono text-xs text-[#F2B705]">02</span>
                  <span>
                    Select <Smartphone className="mx-1 inline h-4 w-4 text-[#F2B705]" />{' '}
                    &ldquo;Install app&rdquo; from the browser menu or address bar.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono text-xs text-[#F2B705]">03</span>
                  <span>
                    MyReel includes a full Web App Manifest and Service Worker ready for TWA
                    Google Play Store packaging.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowInstructions(false)}
              className="mt-6 w-full rounded-xl bg-[#F2B705] py-2.5 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
