"use client";

import { t } from "@/lib/i18n";
import { newId } from "@/lib/store";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import styles from "./Toast.module.css";

/**
 * Figma: Toast (2030:9029). Type = Sucess | Error | Informative | Warning, AR = true/false.
 * Gradient fill with a 1px stroke, radius 12, padding 20, gap 16: icon (24, black 30%),
 * title (AR/labelMedium white) + optional message (12, light), optional action, close.
 * In the screens it sits at the bottom of the page on the start side, title only.
 */
export type ToastType = "success" | "error" | "info" | "warning";

type ToastItem = {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  action?: { label: string; onClick: () => void };
  leaving?: boolean;
};

type Show = (title: string, opts?: { message?: string; action?: ToastItem["action"] }) => void;
type ToastApi = { success: Show; error: Show; info: Show; warning: Show };

const ToastContext = createContext<ToastApi | null>(null);
const TOAST_EVENT = "teddynest:toast";

/** For code outside React (e.g. file export helpers): shows a toast through the provider. */
export function showToast(type: ToastType, title: string, message?: string) {
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: { type, title, message } }));
}

const DURATION = 4000;
/** Matches the leave animation in Toast.module.css. */
const LEAVE_MS = 260;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  // Mark the toast as leaving so it can slide out, then drop it.
  const dismiss = useCallback((id: string) => {
    setItems((list) => list.map((x) => (x.id === id ? { ...x, leaving: true } : x)));
    window.setTimeout(() => setItems((list) => list.filter((x) => x.id !== id)), LEAVE_MS);
  }, []);

  const api = useMemo<ToastApi>(() => {
    const show =
      (type: ToastType): Show =>
      (title, opts) => {
        const id = newId("toast");
        // Newest at the bottom; keep at most three on screen.
        setItems((list) => [...list.filter((x) => !x.leaving).slice(-2), { id, type, title, ...opts }]);
      };
    return { success: show("success"), error: show("error"), info: show("info"), warning: show("warning") };
  }, []);

  useEffect(() => {
    const on = (e: Event) => {
      const { type, title, message } = (e as CustomEvent<{ type: ToastType; title: string; message?: string }>).detail;
      api[type](title, { message });
    };
    window.addEventListener(TOAST_EVENT, on);
    return () => window.removeEventListener(TOAST_EVENT, on);
  }, [api]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className={styles.region} role="status" aria-live="polite">
        {items.map((x) => (
          <Toast key={x.id} {...x} onClose={() => dismiss(x.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/** success(title) for a finished action, error(title, { message }) when it could not be done. */
export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error("useToast must be used inside ToastProvider");
  return api;
}

function Toast({ type, title, message, action, leaving, onClose }: ToastItem & { onClose: () => void }) {
  return (
    <div className={styles.slot} data-leaving={leaving || undefined}>
      <div className={styles.toast} data-type={type} role={type === "error" ? "alert" : undefined}>
        <span className={styles.icon} aria-hidden>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none">
            {type === "success" && (
              <path
                d="M8.5 12.2l2.4 2.4 4.6-5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {type === "error" && (
              <path d="M9 9l6 6M15 9l-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            )}
            {(type === "info" || type === "warning") && (
              <>
                <path
                  d={type === "info" ? "M12 11v5" : "M12 8v5"}
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <circle cx="12" cy={type === "info" ? 8 : 16} r="1" fill="currentColor" />
              </>
            )}
          </svg>
        </span>
        <div className={styles.text}>
          <p className={styles.title}>{title}</p>
          {message && <p className={styles.message}>{message}</p>}
        </div>
        {action && (
          <button
            type="button"
            className={styles.action}
            onClick={() => {
              action.onClick();
              onClose();
            }}
          >
            {action.label}
          </button>
        )}
        <button type="button" className={styles.close} onClick={onClose} aria-label={t("إغلاق")}>
          <svg viewBox="0 0 18 18" width="18" height="18" fill="none" aria-hidden>
            <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
        <span
          className={styles.timer}
          style={{ animationDuration: `${type === "error" ? DURATION + 2000 : DURATION}ms` }}
          // The countdown ends the toast, so hovering (which pauses it) keeps the toast open.
          onAnimationEnd={leaving ? undefined : onClose}
          aria-hidden
        />
      </div>
    </div>
  );
}
