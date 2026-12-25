import { t } from "@/lib/i18n";
import { asset } from "@/lib/routes";
import styles from "./Loader.module.css";

/**
 * TeddyNest loading indicator: the teddy logo mark (Figma "Property 1=icon") with a soft
 * bounce, and three Basic/Accent dots under it. Shown while a page loads its saved data.
 */
export function Loader({ label = t("جاري التحميل") }: { label?: string }) {
  return (
    <div className={styles.loader} role="status" aria-live="polite">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.mark} src={asset("/brand/teddynest-mark.svg")} alt="" width={64} height={64} />
      <span className={styles.dots} aria-hidden>
        <span />
        <span />
        <span />
      </span>
      <span className="sr-only">{label}</span>
    </div>
  );
}
