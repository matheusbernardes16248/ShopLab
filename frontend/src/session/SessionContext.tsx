import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const API = process.env.EXPO_PUBLIC_BACKEND_URL + "/api";

const genId = () => "s_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

interface SessionCtx {
  sessionId: string;
  consented: boolean;
  giveConsent: () => Promise<void>;
  resetSession: () => Promise<void>;
  track: (eventType: string, payload?: any, extra?: { x?: number; y?: number; duration_ms?: number; screen?: string }) => void;
  trackScreenTime: (screen: string, duration_ms: number) => void;
}

const Ctx = createContext<SessionCtx | null>(null);

export const SessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sessionId, setSessionId] = useState<string>("");
  const [consented, setConsented] = useState<boolean>(false);
  const [ready, setReady] = useState(false);
  const queueRef = useRef<any[]>([]);

  useEffect(() => {
    (async () => {
      let sid = await AsyncStorage.getItem("shoplab_session_id");
      if (!sid) {
        sid = genId();
        await AsyncStorage.setItem("shoplab_session_id", sid);
      }
      const c = await AsyncStorage.getItem("shoplab_consent");
      setSessionId(sid);
      setConsented(c === "yes");
      setReady(true);
    })();
  }, []);

  const flush = useCallback(async () => {
    if (!queueRef.current.length) return;
    const items = queueRef.current.splice(0, queueRef.current.length);
    for (const it of items) {
      try {
        await fetch(`${API}/events`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(it),
        });
      } catch (_e) {
        // silently drop for research app
      }
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    const iv = setInterval(flush, 2500);
    return () => clearInterval(iv);
  }, [ready, flush]);

  const track = useCallback((eventType: string, payload?: any, extra?: any) => {
    if (!sessionId) return;
    queueRef.current.push({
      session_id: sessionId,
      event_type: eventType,
      screen: extra?.screen,
      payload: payload || {},
      duration_ms: extra?.duration_ms,
      x: extra?.x,
      y: extra?.y,
    });
    if (queueRef.current.length >= 5) flush();
  }, [sessionId, flush]);

  const trackScreenTime = useCallback((screen: string, duration_ms: number) => {
    track("screen_time", { screen }, { screen, duration_ms });
  }, [track]);

  const giveConsent = useCallback(async () => {
    await AsyncStorage.setItem("shoplab_consent", "yes");
    setConsented(true);
    track("consent_given");
  }, [track]);

  const resetSession = useCallback(async () => {
    const sid = genId();
    await AsyncStorage.setItem("shoplab_session_id", sid);
    await AsyncStorage.removeItem("shoplab_consent");
    await AsyncStorage.removeItem("shoplab_cart");
    setSessionId(sid);
    setConsented(false);
  }, []);

  const value = useMemo<SessionCtx>(() => ({
    sessionId,
    consented,
    giveConsent,
    resetSession,
    track,
    trackScreenTime,
  }), [sessionId, consented, giveConsent, resetSession, track, trackScreenTime]);

  if (!ready) return null;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

export const useSession = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useSession must be inside SessionProvider");
  return c;
};

export function useScreenTracker(screen: string) {
  const { track, trackScreenTime } = useSession();
  const startRef = useRef<number>(Date.now());
  useEffect(() => {
    startRef.current = Date.now();
    track("screen_view", { screen }, { screen });
    return () => {
      const dur = Date.now() - startRef.current;
      trackScreenTime(screen, dur);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);
}
