"use client";
import { useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { GuidedInterview } from "./guided-interview";
import type { InterviewState } from "@/lib/contracts/interview";
import type { GuidedOperation } from "@/lib/contracts/interview/guided";
import type { AppLocale } from "@/i18n/routing";
import type { ContractSection } from "@/lib/contracts/schema";

export function GuidedWorkspace({ contractId, locale, canEdit, initialState, initialRevision }: {
  contractId: string; locale: AppLocale; canEdit: boolean; initialState: InterviewState; initialRevision: number;
}) {
  const router = useRouter();
  const [state, setState] = useState(initialState);
  const [revision, setRevision] = useState(initialRevision);
  const [pending, setPending] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [done, setDone] = useState(false);
  const [sections, setSections] = useState<ContractSection[]>([]);
  const [error, setError] = useState<"generic" | "stale" | "limit" | "invalid" | "notReady" | null>(() =>
    (initialState.guided?.draftLockUntil ?? 0) > Date.now() ? "stale" : null);
  const locked = useRef(false);
  const fail = (code?: string) => setError(code === "stale_state" || code === "state_unreadable" ? "stale"
    : code === "operation_limit_reached" ? "limit" : code === "invalid_input" ? "invalid" : code === "not_ready" ? "notReady" : "generic");
  const operate = async (operation: GuidedOperation) => {
    if (locked.current || !canEdit || done) return false;
    locked.current = true; setPending(true); setError(null);
    try {
      const response = await fetch(`/api/contracts/${contractId}/guided`, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ operation, revision, locale }) });
      const body = await response.json();
      if (!response.ok) { fail(body.error); return false; }
      setState(body.state); setRevision(body.revision);
      return true;
    } catch { setError("generic"); return false; }
    finally { locked.current = false; setPending(false); }
  };
  const generate = async () => {
    if (locked.current || !canEdit || done) return;
    locked.current = true; setGenerating(true); setError(null);
    try {
      const response = await fetch(`/api/contracts/${contractId}/draft`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ locale, revision }) });
      const body = await response.json();
      if (!response.ok) { fail(body.error); if (typeof body.revision === "number") setRevision(body.revision); return; }
      setSections(body.sections); setDone(true);
    } catch { setError("generic"); }
    finally { locked.current = false; setGenerating(false); }
  };
  return <GuidedInterview state={state} locale={locale} pending={pending} disabled={!canEdit} error={error}
    onOperation={operate} onGenerate={generate} generating={generating} done={done} sections={sections}
    onOpen={() => router.refresh()} onReload={() => window.location.reload()} />;
}
