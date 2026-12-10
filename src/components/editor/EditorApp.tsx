"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CardView } from "@/components/CardView";
import { LIQUID_PROFILE_CARD } from "@/lib/flags";
import { DemoNotice } from "@/components/DemoNotice";
import { GlassTabs } from "@/components/liquid-glass";
import { GlassButton } from "@/components/ui/glass-button";
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";
import { GlassToaster, toast } from "@/components/liquid-glass/glass-toast";
import { CopyLink } from "@/components/lucian/CopyLink";
import { Delete02Icon, Logout01Icon, UserCircleIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { RESERVED_USERNAMES, USERNAME_RE, defaultCard } from "@/lib/defaults";
import { deleteAccount, getMyProfile, getUser, isUsernameTaken, saveProfile, signOut, type User } from "@/lib/store";
import type { Card } from "@/lib/types";
import { BlockList } from "./BlockList";
import { SwitchControl } from "./controls";
import { DesignPanel } from "./DesignPanel";

type Status = "loading" | "choose-username" | "ready";

export function EditorApp() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState("");
  const [card, setCard] = useState<Card>(() => defaultCard());
  const [published, setPublished] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState<"blocks" | "design">("blocks");
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    (async () => {
      const u = await getUser();
      if (!u) {
        router.replace("/login");
        return;
      }
      setUser(u);
      const p = await getMyProfile(u.id);
      if (p) {
        setUsername(p.username);
        setCard(p.card);
        setPublished(p.published);
        setStatus("ready");
      } else {
        setStatus("choose-username");
      }
    })().catch((e) => setMessage((e as Error).message));
  }, [router]);

  // 저장 안 한 변경이 있으면 페이지를 떠날 때 확인
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  function update(c: Card) {
    setCard(c);
    setDirty(true);
    setMessage("");
  }

  async function save(nextPublished = published) {
    if (!user) return;
    setSaving(true);
    setMessage("");
    try {
      await saveProfile({ id: user.id, username, card, published: nextPublished });
      setPublished(nextPublished);
      setDirty(false);
      // 성공은 잠깐 떴다 사라지는 알림으로, 실패는 아래 배너로 남겨 둔다
      toast.success(nextPublished ? "저장하고 공개했어요" : "저장했어요 (비공개)", {
        action: nextPublished
          ? { label: "열기", onAction: () => void window.open(`/${username}`, "_blank", "noopener") }
          : undefined,
      });
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (status === "loading") {
    return <main className="grid flex-1 place-items-center text-ink-soft">{message || "불러오는 중..."}</main>;
  }

  if (status === "choose-username" && user) {
    return (
      <UsernameStep
        userId={user.id}
        onDone={async (name) => {
          const c = defaultCard();
          // 처음에는 비공개로 시작한다. 내용을 채운 뒤 사용자가 직접 "공개"를 켠다.
          await saveProfile({ id: user.id, username: name, card: c, published: false });
          setUsername(name);
          setCard(c);
          setPublished(false);
          setStatus("ready");
        }}
      />
    );
  }

  const publicPath = `/${username}`;
  const host = typeof window !== "undefined" ? location.host : "";
  const publicUrl = typeof window !== "undefined" ? `${location.origin}${publicPath}` : publicPath;

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex h-14 items-center gap-3 border-b border-white/60 bg-white/55 px-4">
        <Link href="/" className="font-bold">
          CardProfile
        </Link>
        <CopyLink url={publicUrl} host={host} path={publicPath} size="sm" className="hidden w-[300px] md:block" />
        <div className="ml-auto flex items-center gap-2">
          <SwitchControl label="공개" showLabel checked={published} disabled={saving} onChange={(v) => save(v)} />
          <GlassButton material="tinted" className="bg-cobalt text-white" onClick={() => save()} disabled={saving || !dirty}>
            {saving ? "저장 중..." : dirty ? "저장" : "저장됨"}
          </GlassButton>
          <AccountMenu
            onSignOut={async () => {
              await signOut();
              router.push("/");
            }}
            onDelete={() => setConfirmDelete(true)}
          />
        </div>
      </header>

      {message && (
        <p role="alert" className="border-b border-line bg-red-50 px-4 py-2 text-sm text-red-700">
          {message}
        </p>
      )}

      <GlassToaster side="bottom" labels={{ less: "접기", clear: "모두 지우기" }} aria-label="알림" />
      <GlassDialog alert open={confirmDelete} onOpenChange={setConfirmDelete}>
        <GlassDialogContent>
          <GlassDialogTitle>계정을 삭제할까요?</GlassDialogTitle>
          <GlassDialogDescription>카드와 올린 이미지가 모두 지워지고, 되돌릴 수 없어요.</GlassDialogDescription>
          <GlassDialogFooter>
            <GlassDialogClose>취소</GlassDialogClose>
            <GlassDialogClose
              variant="solid"
              className="!bg-red-600"
              action={async () => {
                if (!user) return;
                try {
                  await deleteAccount(user.id);
                  router.push("/");
                } catch (e) {
                  setMessage((e as Error).message);
                }
              }}
            >
              계정 삭제
            </GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>

      {/* 휴대폰에서는 편집과 미리보기를 번갈아 본다 */}
      <div className="border-b border-white/60 bg-white/55 px-4 py-2 md:hidden">
        <GlassTabs
          aria-label="화면"
          className="w-full"
          value={mobileView}
          onValueChange={setMobileView}
          options={[
            { value: "edit", label: "편집" },
            { value: "preview", label: "미리보기" },
          ]}
        />
      </div>

      <div className="flex min-h-0 flex-1">
        <aside
          className={`w-full shrink-0 overflow-y-auto border-r border-white/60 bg-transparent md:block md:w-[400px] ${
            mobileView === "edit" ? "block" : "hidden"
          }`}
        >
          <div className="sticky top-0 z-10 bg-white/40 px-4 pb-2 pt-4 backdrop-blur-md">
            <GlassTabs
              aria-label="편집 항목"
              value={tab}
              onValueChange={setTab}
              options={[
                { value: "blocks", label: "블록" },
                { value: "design", label: "디자인" },
              ]}
            />
          </div>
          <div className="px-4 pb-10 pt-2">
            <CopyLink url={publicUrl} host={host} path={publicPath} className="mb-4 md:hidden" />
            <DemoNotice className="mb-4" />
            {tab === "blocks" ? (
              <BlockList blocks={card.blocks} design={card.design} onChange={(blocks) => update({ ...card, blocks })} />
            ) : (
              <DesignPanel card={card} onChange={update} />
            )}

          </div>
        </aside>

        <section
          className={`min-w-0 flex-1 flex-col md:flex ${mobileView === "preview" ? "flex" : "hidden"}`}
        >
          <div className="hidden justify-center pt-3 md:flex">
            <GlassTabs
              aria-label="미리보기 기기"
              size="sm"
              value={device}
              onValueChange={setDevice}
              options={[
                { value: "mobile", label: "휴대폰" },
                { value: "desktop", label: "데스크톱" },
              ]}
            />
          </div>
          <div className="flex min-h-0 flex-1 justify-center overflow-auto md:p-5">
            <div
              className={`overflow-y-auto bg-white transition-[width] ${
                device === "mobile"
                  ? "w-full md:h-[760px] md:max-h-full md:w-[390px] md:rounded-[36px] md:border-[10px] md:border-ink"
                  : "w-full md:rounded-xl"
              }`}
            >
              <CardView card={card} className="min-h-full" liquid={LIQUID_PROFILE_CARD} />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function UsernameStep({ userId, onDone }: { userId: string; onDone: (name: string) => Promise<void> }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const v = name.trim().toLowerCase();
    if (!USERNAME_RE.test(v)) {
      setError("영문 소문자, 숫자, -, _ 로 3~20자를 써주세요. 첫 글자는 영문이나 숫자여야 해요.");
      return;
    }
    if (RESERVED_USERNAMES.has(v)) {
      setError("이 주소는 쓸 수 없어요. 다른 이름을 골라주세요.");
      return;
    }
    setBusy(true);
    try {
      if (await isUsernameTaken(v, userId)) {
        setError("이미 누군가 쓰고 있는 주소예요.");
        return;
      }
      await onDone(v);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <form onSubmit={submit} className="w-full max-w-md">
        <h1 className="text-3xl font-bold">카드 주소를 정해주세요</h1>
        <p className="mt-2 text-ink-soft">다른 사람들이 이 주소로 내 카드를 보게 돼요. 나중에는 바꿀 수 없어요.</p>
        <div className="mt-6 flex items-center rounded-xl border border-line bg-surface pl-3 focus-within:border-cobalt">
          <span className="text-ink-soft">{typeof window !== "undefined" ? location.host : ""}/</span>
          <input
            autoFocus
            className="w-full bg-transparent py-3 pr-3 outline-none"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
            placeholder="myname"
            aria-label="카드 주소"
          />
        </div>
        {error && <p className="mt-2 text-sm text-red-600" role="alert">{error}</p>}
        <GlassButton type="submit" size="lg" material="tinted" className="mt-4 w-full bg-cobalt text-white" disabled={busy || !name}>
          {busy ? "확인 중..." : "이 주소로 시작하기"}
        </GlassButton>
      </form>
    </main>
  );
}

/** 계정 메뉴: 아이콘 버튼만 글래스, 펼쳐지는 목록은 평범한 패널 */
function AccountMenu({ onSignOut, onDelete }: { onSignOut: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const item = "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-paper [&_svg]:size-4";
  return (
    <div ref={ref} className="relative">
      <GlassButton
        aria-label="계정"
        aria-haspopup="menu"
        aria-expanded={open}
        className="w-10 !px-0"
        icon={<HugeiconsIcon icon={UserCircleIcon} />}
        onClick={() => setOpen(!open)}
      />
      {open && (
        <div role="menu" className="absolute right-0 z-40 mt-2 w-44 rounded-xl border border-line bg-surface p-1 shadow-lg">
          <button
            role="menuitem"
            type="button"
            className={item}
            onClick={() => {
              setOpen(false);
              onSignOut();
            }}
          >
            <HugeiconsIcon icon={Logout01Icon} aria-hidden="true" />
            로그아웃
          </button>
          <button
            role="menuitem"
            type="button"
            className={`${item} text-red-600 hover:bg-red-50`}
            onClick={() => {
              setOpen(false);
              onDelete();
            }}
          >
            <HugeiconsIcon icon={Delete02Icon} aria-hidden="true" />
            계정 삭제
          </button>
        </div>
      )}
    </div>
  );
}
