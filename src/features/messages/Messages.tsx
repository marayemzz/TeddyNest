"use client";

import { t } from "@/lib/i18n";

import { Add, Call, Clock, MagicStar, SearchNormal1, Send2, Trash } from "iconsax-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ds/Button";
import { ConfirmDialog, FormDialog } from "@/components/ds/ConfirmDialog";
import { ConversationItem, ConversationPane, MessageBubble } from "@/components/ds/Conversation";
import { DataTable } from "@/components/ds/DataTable";
import { EmptyState } from "@/components/ds/EmptyState";
import { InfoItem } from "@/components/ds/InfoItem";
import { FieldRow, Section } from "@/components/ds/Section";
import { Select } from "@/components/ds/Select";
import { StatisticCard, StatisticRow } from "@/components/ds/StatisticCard";
import { Status } from "@/components/ds/Status";
import { TextArea, TextField } from "@/components/ds/TextField";
import l from "@/components/ds/layout.module.css";
import { useAccess, useLookups } from "@/lib/access";
import { audienceFamilies, audienceLabel, reachesChild, threadOf, unreadFor } from "@/lib/comms";
import { ar, fmtDate, fmtDateTime, fmtTime } from "@/lib/format";
import { newId, nextNumber, nowIso, todayIso, useStore } from "@/lib/store";
import { suggestFor } from "@/lib/suggest";
import type { Announcement, AnnouncementAudience, Child, Message } from "@/lib/types";
import styles from "./Messages.module.css";
import { useToast } from "@/components/ds/Toast";

const when = (at: string) => (at.slice(0, 10) === todayIso() ? fmtTime(at.slice(11, 16)) : fmtDate(at));

/** Family conversations: one thread per child between the nursery and the guardians. */
export function Conversations() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const { session, visibleChildren, can, displayName } = useAccess();
  const { roomName, teacherOf } = useLookups();
  const reader: Message["from"] = session.role === "parent" ? "parent" : "staff";
  const isParent = reader === "parent";
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");

  const threads = useMemo(() => {
    const kids = visibleChildren().filter((c) => c.status === "active");
    return kids
      .map((c) => {
        const msgs = threadOf(state.messages, c.id);
        return { child: c, last: msgs[msgs.length - 1], unread: unreadFor(state.messages, [c.id], reader) };
      })
      .sort(
        (a, b) =>
          (b.last?.at ?? "").localeCompare(a.last?.at ?? "") || a.child.info.name.localeCompare(b.child.info.name),
      );
  }, [state.messages, visibleChildren, reader]);

  const shown = threads.filter((th) => {
    const q = query.trim().toLowerCase();
    return (
      !q || th.child.info.name.toLowerCase().includes(q) || roomName(th.child.info.classId).toLowerCase().includes(q)
    );
  });
  const wanted = useSearchParams().get("child") ?? undefined;
  const [picked, setPicked] = useState<string | undefined>(wanted);
  const [done, setDone] = useState<string[]>([]);
  const [composing, setComposing] = useState(false);
  const selectedId = threads.some((th) => th.child.id === picked) ? picked : threads[0]?.child.id;
  const selected = threads.find((t) => t.child.id === selectedId)?.child;
  const msgs = selected ? threadOf(state.messages, selected.id) : [];
  const unreadHere = selected ? unreadFor(state.messages, [selected.id], reader) : 0;

  // Opening a thread marks the other side's messages as read.
  useEffect(() => {
    if (selectedId && unreadHere > 0) dispatch({ type: "readThread", childId: selectedId, reader });
  }, [selectedId, unreadHere, reader, dispatch]);

  if (threads.length === 0) {
    return (
      <EmptyState title={t("لا توجد محادثات")} description={t("تظهر هنا المحادثات مع أولياء أمور الأطفال المسجلين.")} />
    );
  }

  const send = () => {
    if (!selected || !draft.trim()) return;
    dispatch({
      type: "sendMessage",
      message: {
        id: newId("msg"),
        childId: selected.id,
        from: reader,
        author: displayName,
        text: draft.trim(),
        at: nowIso(),
        read: false,
      },
    });
    setDraft("");
  };

  const guardian = selected && (selected.guardians.find((g) => g.primary) ?? selected.guardians[0]);
  const lastMsg = msgs[msgs.length - 1];
  const firstName = selected?.info.name.split(" ")[0] ?? "";
  const suggestion =
    !isParent && can("messages", "add") && lastMsg?.from === "parent" ? suggestFor(lastMsg.text, firstName) : null;
  const doneKey = (k: string) => `${lastMsg?.id}:${k}`;

  const createRequest = (type: "sick" | "absence" | "early_pickup") => {
    if (!selected || !lastMsg) return;
    const number = nextNumber(
      "REQ",
      state.requests.map((r) => r.number),
    );
    const id = `req-${number.slice(4)}`;
    dispatch({
      type: "addRequest",
      request: {
        id,
        number,
        type,
        childId: selected.id,
        from: todayIso(),
        time: type === "early_pickup" ? "13:00" : undefined,
        reason: lastMsg.text,
        status: "review",
        createdAt: nowIso(),
      },
    });
    // Staff created it from the parent's own message, so it is approved straight away.
    if (type !== "early_pickup") dispatch({ type: "setRequestStatus", id, status: "approved" });
    setDone((d) => [...d, doneKey("request")]);
    toast.success(t("تم إنشاء الطلب {0}", number));
  };

  const markLate = () => {
    if (!selected || !lastMsg) return;
    const cur = state.attendance[todayIso()]?.[selected.id];
    dispatch({
      type: "setAttendance",
      date: todayIso(),
      childId: selected.id,
      record: { ...cur, status: "late", note: t("تأخير متوقع (رسالة ولي الأمر): {0}", lastMsg.text) },
    });
    setDone((d) => [...d, doneKey("late")]);
    toast.info(t("تم تسجيل الطفل متأخرًا اليوم"));
  };
  const totalUnread = threads.reduce((n, t) => n + t.unread, 0);

  return (
    <>
      {!isParent && (
        <StatisticRow>
          <StatisticCard title={t("رسائل غير مقروءة")} value={ar(totalUnread)} footer={t("من أولياء الأمور")} />
          <StatisticCard
            title={t("محادثات اليوم")}
            value={ar(threads.filter((t) => t.last?.at.startsWith(todayIso())).length)}
            footer={fmtDate(todayIso())}
          />
          <StatisticCard
            title={t("أسر بدون رد")}
            value={ar(threads.filter((t) => t.last?.from === "parent").length)}
            footer={t("آخر رسالة من ولي الأمر")}
          />
        </StatisticRow>
      )}

      <div className={styles.split}>
        <Section
          className={styles.list}
          title={isParent ? t("أطفالي") : t("المحادثات")}
          actions={
            !isParent && can("messages", "add") ? (
              <Button
                size="medium"
                icon={<Add variant="Linear" color="currentColor" />}
                onClick={() => setComposing(true)}
              >
                {t("رسالة جديدة")}
              </Button>
            ) : undefined
          }
        >
          {!isParent && (
            <TextField
              placeholder={t("ابحث باسم الطفل أو الفصل")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              endIcon={<SearchNormal1 variant="Linear" color="currentColor" />}
              aria-label={t("بحث")}
            />
          )}
          <div className={styles.items}>
            {shown.map((th) => (
              <ConversationItem
                key={th.child.id}
                title={th.child.info.name}
                subtitle={isParent ? t("فصل {0}", roomName(th.child.info.classId)) : roomName(th.child.info.classId)}
                preview={th.last ? th.last.text : t("لا توجد رسائل بعد")}
                time={th.last ? when(th.last.at) : ""}
                unread={th.unread > 0 ? <Status tone="info">{ar(th.unread)}</Status> : undefined}
                selected={th.child.id === selectedId}
                onClick={() => setPicked(th.child.id)}
              />
            ))}
          </div>
        </Section>

        {selected && (
          <Section
            className={styles.thread}
            title={isParent ? t("فصل {0}", roomName(selected.info.classId)) : selected.info.name}
            subheading={
              isParent
                ? t("المعلمة: {0}", teacherOf(selected.info.classId))
                : `${guardian?.name ?? "—"} (${guardian?.relation ?? ""}) · ${ar(guardian?.phone ?? "")}`
            }
            actions={
              !isParent && guardian?.phone ? (
                <Button
                  variant="secondary"
                  size="medium"
                  icon={<Call variant="Linear" color="currentColor" />}
                  onClick={() => window.open(`tel:${guardian.phone}`, "_self")}
                >
                  {t("اتصال بولي الأمر")}
                </Button>
              ) : undefined
            }
          >
            {suggestion && (
              <div className={styles.suggest}>
                <p className={styles.suggestTitle}>
                  <MagicStar variant="Linear" color="currentColor" size={18} />
                  {t("اقتراحات ذكية")}
                  <span className={styles.suggestSummary}>{suggestion.summary}</span>
                </p>
                <div className={styles.suggestActions}>
                  {suggestion.request && (
                    <Button
                      variant="confirm"
                      size="medium"
                      disabled={done.includes(doneKey("request"))}
                      onClick={() => createRequest(suggestion.request!.type as "sick" | "absence" | "early_pickup")}
                    >
                      {done.includes(doneKey("request")) ? t("تم إنشاء الطلب") : suggestion.request.label}
                    </Button>
                  )}
                  {suggestion.markLate && (
                    <Button
                      variant="confirm"
                      size="medium"
                      icon={<Clock variant="Linear" color="currentColor" />}
                      disabled={done.includes(doneKey("late"))}
                      onClick={markLate}
                    >
                      {done.includes(doneKey("late")) ? t("تم تسجيل التأخير") : t("تسجيل تأخير اليوم")}
                    </Button>
                  )}
                  {suggestion.replies.map((r) => (
                    <Button
                      key={r}
                      variant="secondary"
                      size="medium"
                      className={styles.reply}
                      onClick={() => setDraft(r)}
                    >
                      {r}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            <ConversationPane
              composer={
                can("messages", "add") ? (
                  <>
                    <TextField
                      placeholder={isParent ? t("اكتب رسالتك للمعلمة") : t("اكتب رسالتك لولي الأمر")}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          send();
                        }
                      }}
                      aria-label={t("الرسالة")}
                    />
                    <Button
                      onClick={send}
                      disabled={!draft.trim()}
                      icon={<Send2 variant="Linear" color="currentColor" />}
                    >
                      {t("إرسال")}
                    </Button>
                  </>
                ) : undefined
              }
            >
              {msgs.length === 0 ? (
                <div className={styles.hint}>
                  <p>
                    {isParent
                      ? t("لا توجد رسائل بعد. ابدأ المحادثة من هنا.")
                      : t("لا توجد محادثة سابقة مع {0}. ابدأ برسالة أو اتصل مباشرة.", guardian?.name ?? "")}
                  </p>
                  {!isParent && can("messages", "add") && (
                    <div className={styles.suggestActions}>
                      <Button
                        variant="secondary"
                        size="medium"
                        className={styles.reply}
                        onClick={() =>
                          setDraft(
                            t(
                              "أهلًا {0}، معاك {1} من حضانة تيدي نست بخصوص {2}. هل الوقت مناسب للتواصل؟",
                              guardian?.name.split(" ")[0] ?? "",
                              displayName,
                              firstName,
                            ),
                          )
                        }
                      >
                        {t("رسالة تعارف")}
                      </Button>
                      {guardian?.phone && (
                        <Button
                          variant="secondary"
                          size="medium"
                          icon={<Call variant="Linear" color="currentColor" />}
                          onClick={() => window.open(`tel:${guardian.phone}`, "_self")}
                        >
                          {t("اتصال {0}", ar(guardian.phone))}
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                msgs.map((m) => (
                  <MessageBubble key={m.id} mine={m.from === reader} author={m.author} time={fmtDateTime(m.at)}>
                    {m.text}
                  </MessageBubble>
                ))
              )}
            </ConversationPane>
          </Section>
        )}
      </div>

      {composing && (
        <NewMessageDialog
          threads={threads.map((th) => th.child)}
          roomName={roomName}
          onClose={() => setComposing(false)}
          onSend={(childId, text) => {
            dispatch({
              type: "sendMessage",
              message: {
                id: newId("msg"),
                childId,
                from: reader,
                author: displayName,
                text,
                at: nowIso(),
                read: false,
              },
            });
            setPicked(childId);
            setQuery("");
            setComposing(false);
            toast.success(t("تم إرسال الرسالة"));
          }}
        />
      )}
    </>
  );
}

/**
 * New message: search by class or child name, pick the child, write the first message.
 * Families with no conversation yet are listed too.
 */
function NewMessageDialog({
  threads,
  roomName,
  onSend,
  onClose,
}: {
  threads: Child[];
  roomName: (id: string) => string;
  onSend: (childId: string, text: string) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const [childId, setChildId] = useState("");
  const [text, setText] = useState("");
  const needle = q.trim().toLowerCase();
  const matches = threads.filter(
    (c) =>
      !needle ||
      c.info.name.toLowerCase().includes(needle) ||
      (c.info.nameEn ?? "").toLowerCase().includes(needle) ||
      roomName(c.info.classId).toLowerCase().includes(needle),
  );
  const chosen = threads.find((c) => c.id === childId);
  const guardian = chosen && (chosen.guardians.find((g) => g.primary) ?? chosen.guardians[0]);
  return (
    <FormDialog
      open
      wide
      title={t("رسالة جديدة")}
      confirmLabel={t("إرسال")}
      confirmDisabled={!chosen || !text.trim()}
      onConfirm={() => chosen && onSend(chosen.id, text.trim())}
      onClose={onClose}
    >
      {chosen ? (
        <InfoItem label={t("إلى")}>
          {t("{0} · فصل {1} · {2}", guardian?.name ?? "", roomName(chosen.info.classId), chosen.info.name)}{" "}
          <button type="button" className={l.metaLink} onClick={() => setChildId("")}>
            {t("تغيير")}
          </button>
        </InfoItem>
      ) : (
        <>
          <TextField
            label={t("ابحث باسم الفصل أو اسم الطفل")}
            placeholder={t("مثال: N2-A أو يوسف")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            endIcon={<SearchNormal1 variant="Linear" color="currentColor" />}
            autoFocus
          />
          <div className={styles.pickList}>
            {matches.length === 0 && <p className={styles.hint}>{t("لا توجد نتائج مطابقة للبحث")}</p>}
            {matches.map((c) => (
              <ConversationItem
                key={c.id}
                title={c.info.name}
                subtitle={t("فصل {0}", roomName(c.info.classId))}
                preview={(c.guardians.find((g) => g.primary) ?? c.guardians[0])?.name ?? ""}
                time=""
                onClick={() => setChildId(c.id)}
              />
            ))}
          </div>
        </>
      )}
      <TextArea
        label={t("الرسالة")}
        required
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={500}
        showCounter
      />
    </FormDialog>
  );
}

/** Announcements to all families, one branch or one room. Parents see the ones that reach their children. */
export function Announcements() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const { session, visibleChildren, visibleRooms, can, displayName } = useAccess();
  const isParent = session.role === "parent";
  const scoped = session.role === "teacher" || session.role === "assistant";
  const [open, setOpen] = useState(false);
  const [removing, setRemoving] = useState<Announcement | null>(null);

  const mine = visibleChildren();
  const list = state.announcements
    .filter((a) => (isParent ? mine.some((c) => reachesChild(a, c)) : !scoped || mine.some((c) => reachesChild(a, c))))
    .sort((a, b) => b.at.localeCompare(a.at));

  // A parent who opens the page has read what is shown.
  const phone = session.guardianPhone;
  const unreadIds = isParent && phone ? list.filter((a) => !a.readBy.includes(phone)).map((a) => a.id) : [];
  const unreadKey = unreadIds.join(",");
  const [seen] = useState(() => new Set(unreadIds));
  useEffect(() => {
    if (phone && unreadKey) dispatch({ type: "readAnnouncements", ids: unreadKey.split(","), phone });
  }, [unreadKey, phone, dispatch]);

  if (isParent) {
    if (list.length === 0)
      return <EmptyState title={t("لا توجد إعلانات")} description={t("تظهر هنا إعلانات الحضانة وفصل طفلك.")} />;
    return (
      <div className={l.stack}>
        {list.map((a) => (
          <Section
            key={a.id}
            title={a.title}
            subheading={`${fmtDateTime(a.at)} · ${audienceLabel(a.audience, state)} · ${a.by}`}
            actions={seen.has(a.id) ? <Status tone="info">{t("جديد")}</Status> : undefined}
          >
            <p className={styles.body}>{a.body}</p>
          </Section>
        ))}
      </div>
    );
  }

  return (
    <>
      <div className={l.toolbar}>
        <div className={l.filters} />
        {can("messages", "add") && (
          <div className={l.group}>
            <Button icon={<Add variant="Linear" color="currentColor" />} onClick={() => setOpen(true)}>
              {t("إعلان جديد")}
            </Button>
          </div>
        )}
      </div>

      <DataTable<Announcement>
        rows={list}
        rowKey={(a) => a.id}
        empty={t("لا توجد إعلانات بعد")}
        columns={[
          { key: "title", header: t("الإعلان"), render: (a) => a.title },
          { key: "aud", header: t("موجه إلى"), render: (a) => audienceLabel(a.audience, state) },
          { key: "at", header: t("التاريخ"), render: (a) => fmtDateTime(a.at) },
          { key: "by", header: t("بواسطة"), render: (a) => a.by },
          {
            key: "read",
            header: t("قرأه"),
            align: "center",
            render: (a) => {
              const families = audienceFamilies(a, state.children);
              const read = families.filter((p) => a.readBy.includes(p)).length;
              return (
                <Status tone={read === families.length && read > 0 ? "success" : "pending"}>
                  {t("{0} من {1} أسرة", ar(read), ar(families.length))}
                </Status>
              );
            },
          },
          {
            key: "actions",
            header: t("الاجراءات"),
            align: "center",
            width: 110,
            render: (a) =>
              can("messages", "edit") || a.by === displayName ? (
                <Button
                  variant="tertiary"
                  iconOnly
                  aria-label={t("حذف")}
                  title={t("حذف")}
                  icon={<Trash variant="Linear" color="currentColor" />}
                  onClick={() => setRemoving(a)}
                />
              ) : (
                "—"
              ),
          },
        ]}
      />

      <NewAnnouncement
        open={open}
        onClose={() => setOpen(false)}
        roomsOnly={scoped}
        rooms={visibleRooms}
        onSave={(title, body, audience) => {
          dispatch({
            type: "addAnnouncement",
            announcement: { id: newId("ann"), title, body, audience, at: nowIso(), by: displayName, readBy: [] },
          });
          setOpen(false);
          toast.success(t("تم نشر الإعلان"));
        }}
      />

      <ConfirmDialog
        open={!!removing}
        title={t("حذف الإعلان")}
        message={t("هل تريد حذف إعلان «{0}»؟ لن يظهر لأولياء الأمور بعد ذلك.", removing?.title ?? "")}
        confirmLabel={t("حذف")}
        tone="danger"
        onConfirm={() => {
          if (removing) {
            dispatch({ type: "removeAnnouncement", id: removing.id });
            toast.warning(t("تم حذف الإعلان"));
          }
          setRemoving(null);
        }}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}

function NewAnnouncement({
  open,
  onClose,
  onSave,
  roomsOnly,
  rooms,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (title: string, body: string, audience: AnnouncementAudience) => void;
  roomsOnly: boolean;
  rooms: { id: string; name: string }[];
}) {
  const toast = useToast();
  const { state } = useStore();
  const { branchOptions } = useLookups();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [kind, setKind] = useState<AnnouncementAudience["kind"]>(roomsOnly ? "room" : "all");
  const [target, setTarget] = useState("");
  const [tried, setTried] = useState(false);

  const kindOptions = [
    ...(roomsOnly
      ? []
      : [
          { value: "all", label: t("كل أولياء الأمور") },
          { value: "branch", label: t("فرع") },
        ]),
    { value: "room", label: t("فصل") },
  ];
  const targetOptions =
    kind === "branch" ? branchOptions : (roomsOnly ? rooms : state.rooms).map((r) => ({ value: r.id, label: r.name }));
  const errors = {
    title: !title.trim() ? t("اكتب عنوان الإعلان") : undefined,
    body: !body.trim() ? t("اكتب نص الإعلان") : undefined,
    target: kind !== "all" && !target ? (kind === "branch" ? t("اختر الفرع") : t("اختر الفصل")) : undefined,
  };
  const err = (k: keyof typeof errors) => (tried ? errors[k] : undefined);

  const reset = () => {
    setTitle("");
    setBody("");
    setTarget("");
    setTried(false);
  };

  return (
    <FormDialog
      open={open}
      title={t("إعلان جديد")}
      confirmLabel={t("نشر الإعلان")}
      wide
      onClose={() => {
        reset();
        onClose();
      }}
      onConfirm={() => {
        setTried(true);
        if (Object.values(errors).some(Boolean))
          return toast.error(t("تعذّر الحفظ"), { message: t("راجع الحقول المطلوبة وحاول مرة أخرى.") });
        const audience: AnnouncementAudience =
          kind === "all" ? { kind: "all" } : kind === "branch" ? { kind, id: target } : { kind: "room", id: target };
        onSave(title.trim(), body.trim(), audience);
        reset();
      }}
    >
      <TextField
        label={t("عنوان الإعلان")}
        required
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        error={err("title")}
      />
      <FieldRow columns={2}>
        <Select
          label={t("موجه إلى")}
          required
          options={kindOptions}
          value={kind}
          onChange={(v) => {
            setKind(v as AnnouncementAudience["kind"]);
            setTarget("");
          }}
        />
        {kind !== "all" && (
          <Select
            label={kind === "branch" ? t("الفرع") : t("الفصل")}
            required
            options={targetOptions}
            value={target}
            onChange={setTarget}
            error={err("target")}
          />
        )}
      </FieldRow>
      <TextArea
        label={t("نص الإعلان")}
        required
        showCounter
        value={body}
        onChange={(e) => setBody(e.target.value)}
        error={err("body")}
      />
    </FormDialog>
  );
}
