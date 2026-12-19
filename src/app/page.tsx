"use client";

import React, { useEffect, useState } from "react";
import { SplashScreen } from "@/components/shared/SplashScreen";
import { HomeView } from "@/features/home/HomeView";

export default function RootPage() {
  const [showSplash, setShowSplash] = useState(false);

  useEffect(() => {
    const seen = sessionStorage.getItem("ourprompt_splash_seen");
    if (!seen) {
      sessionStorage.setItem("ourprompt_splash_seen", "1");
      const frame = requestAnimationFrame(() => setShowSplash(true));
      return () => cancelAnimationFrame(frame);
    }
  }, []);

  return (
    <>
      {showSplash && (
        <SplashScreen
          durationMs={1400}
          onComplete={() => setShowSplash(false)}
        />
      )}
      <HomeView />
    </>
  );
}
