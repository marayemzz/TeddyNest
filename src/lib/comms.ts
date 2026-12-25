import { t } from "@/lib/i18n";
import type { State } from "./store";
import type { Announcement, AnnouncementAudience, Child, Message } from "./types";

/** Who an announcement goes to, in words. */
export function audienceLabel(a: AnnouncementAudience, state: Pick<State, "branches" | "rooms">): string {
  if (a.kind === "all") return t("كل أولياء الأمور");
  if (a.kind === "branch") return t("فرع {0}", state.branches.find((b) => b.id === a.id)?.name ?? "—");
  return t("فصل {0}", state.rooms.find((r) => r.id === a.id)?.name ?? "—");
}

/** Does the announcement reach this child's family? */
export function reachesChild(a: Announcement, c: Child): boolean {
  if (a.audience.kind === "all") return true;
  if (a.audience.kind === "branch") return c.branch === a.audience.id;
  return c.info.classId === a.audience.id;
}

/** Families (one per primary guardian phone) that an announcement reaches. */
export function audienceFamilies(a: Announcement, children: Child[]): string[] {
  const phones = children
    .filter((c) => c.status === "active" && reachesChild(a, c))
    .map((c) => (c.guardians.find((g) => g.primary) ?? c.guardians[0])?.phone)
    .filter((p): p is string => Boolean(p));
  return [...new Set(phones)];
}

export function threadOf(messages: Message[], childId: string): Message[] {
  return messages.filter((m) => m.childId === childId).sort((a, b) => a.at.localeCompare(b.at));
}

/** Messages the reader has not opened yet: staff read parents' messages and the other way round. */
export function unreadFor(messages: Message[], childIds: string[], reader: Message["from"]): number {
  return messages.filter((m) => childIds.includes(m.childId) && m.from !== reader && !m.read).length;
}
