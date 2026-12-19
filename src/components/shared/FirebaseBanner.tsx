"use client";

import React, { useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { isFirebaseConfigured } from "@/services/firebase/config";

export function FirebaseBanner() {
  const [dismissed, setDismissed] = useState(false);

  if (isFirebaseConfigured || dismissed) return null;

  return (
    <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
      <div className="flex items-center gap-2.5">
        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
        <span>
          <strong>Firebase setup pending:</strong> Browsing local Assets &amp; 115+
          sample prompts. Add your{" "}
          <code className="rounded bg-black/30 px-1.5 py-0.5 text-amber-100">
            NEXT_PUBLIC_FIREBASE_*
          </code>{" "}
          keys to <code className="rounded bg-black/30 px-1.5 py-0.5">.env.local</code>{" "}
          to enable Auth, Cloud Firestore &amp; Storage uploads.
        </span>
      </div>
      <button
        onClick={() => setDismissed(true)}
        className="rounded-lg p-1 hover:bg-white/10"
        aria-label="Dismiss Firebase notice"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
