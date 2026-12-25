import type { ReactNode } from "react";
import styles from "./Conversation.module.css";

/**
 * TN Conversation Item: one family thread in the conversations list.
 * Built from the Sidebar item and Status chip tokens: grey-50 row, Basic/Primary
 * text, 3px Basic/Accent start border when selected. Figma frame to be added
 * to the TeddyNest design-system page alongside the messaging screens.
 */
export function ConversationItem({
  title,
  subtitle,
  preview,
  time,
  unread,
  selected,
  onClick,
}: {
  title: string;
  subtitle?: string;
  preview: string;
  time: string;
  unread?: ReactNode;
  selected?: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" className={styles.item} aria-current={selected || undefined} onClick={onClick}>
      <span className={styles.itemHead}>
        <span className={styles.itemTitle}>{title}</span>
        <span className={styles.itemTime}>{time}</span>
      </span>
      {subtitle && <span className={styles.itemSub}>{subtitle}</span>}
      <span className={styles.itemFoot}>
        <span className={styles.itemPreview}>{preview}</span>
        {unread}
      </span>
    </button>
  );
}

/**
 * TN Message Bubble: own messages sit at the start (RTL: right) on Accent-100,
 * the other side's at the end on white with the card elevation. Author and time
 * underneath in AR/bodySmall grey-600.
 */
export function MessageBubble({
  mine,
  author,
  time,
  children,
}: {
  mine: boolean;
  author: string;
  time: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.bubbleRow} data-mine={mine || undefined}>
      <div className={styles.bubble}>{children}</div>
      <span className={styles.meta}>
        {author} · {time}
      </span>
    </div>
  );
}

/** Scrolling message area plus the composer row under it. */
export function ConversationPane({ children, composer }: { children: ReactNode; composer?: ReactNode }) {
  return (
    <div className={styles.pane}>
      <div className={styles.messages}>{children}</div>
      {composer && <div className={styles.composer}>{composer}</div>}
    </div>
  );
}
