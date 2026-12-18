import { useState, useEffect } from "react";
import { ShieldAlert } from "lucide-react";
import { appConfig } from "../config/appConfig";

export const AGE_STORAGE_KEY = "camfox_age_verified";

interface AgeDisclaimerModalProps {
  forceOpen?: boolean;
  onCloseForce?: () => void;
}

export default function AgeDisclaimerModal({
  forceOpen = false,
  onCloseForce,
}: AgeDisclaimerModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [declined, setDeclined] = useState(false);

  useEffect(() => {
    try {
      const verified = localStorage.getItem(AGE_STORAGE_KEY) === "true";
      if (!verified || forceOpen) {
        setIsOpen(true);
        setDeclined(false);
      }
    } catch {
      setIsOpen(true);
    }
  }, [forceOpen]);

  const handleConfirm = () => {
    try {
      localStorage.setItem(AGE_STORAGE_KEY, "true");
    } catch {
      // Ignore if localStorage is restricted
    }
    setIsOpen(false);
    setDeclined(false);
    if (onCloseForce) onCloseForce();
  };

  const handleDecline = () => {
    try {
      localStorage.removeItem(AGE_STORAGE_KEY);
    } catch {
      // Ignore if localStorage is restricted
    }
    setDeclined(true);
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/92 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-900 p-6 sm:p-8 shadow-2xl">
        {!declined ? (
          <>
            <div className="flex items-center gap-3 text-orange-400">
              <ShieldAlert className="h-6 w-6 shrink-0" aria-hidden="true" />
              <span className="font-mono text-xs font-semibold tracking-wider uppercase">
                18+ Adult Content Notice
              </span>
            </div>

            <h2
              id="age-modal-title"
              className="mt-4 font-display text-2xl font-bold tracking-tight text-zinc-50 text-balance"
            >
              Age Verification Required
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-zinc-300">
              <strong className="text-zinc-100">{appConfig.SITE_NAME}</strong> is a live stream
              directory and editorial platform intended strictly for adults aged{" "}
              <strong className="text-zinc-100">18 years or older</strong> (or the age of majority
              in your jurisdiction).
            </p>

            <p className="mt-3 text-xs leading-relaxed text-zinc-400">
              By entering, you confirm that you meet the legal age requirement to view adult-oriented
              live stream listings and agree to store this preference in your browser.
            </p>

            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleConfirm}
                className="flex-1 rounded-lg bg-orange-500 px-5 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-orange-400 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              >
                I am 18+ &amp; Enter
              </button>
              <button
                type="button"
                onClick={handleDecline}
                className="rounded-lg border border-zinc-700 bg-zinc-950 px-5 py-3 text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-zinc-50 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500"
              >
                Leave Site
              </button>
            </div>
          </>
        ) : (
          <div className="text-center py-2">
            <h2
              id="age-modal-title"
              className="font-display text-xl font-bold text-zinc-50"
            >
              Access Restricted (18+)
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              You chose to exit because this directory is restricted to visitors aged 18 and over.
              Please close this browser tab, or return below if you clicked Leave by mistake.
            </p>
            <button
              type="button"
              onClick={() => setDeclined(false)}
              className="mt-6 inline-flex items-center justify-center rounded-lg border border-zinc-700 px-5 py-2.5 text-sm font-medium text-zinc-200 transition-colors hover:bg-zinc-800 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              Return to Verification
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
