"use client";

import { useFormStatus } from "react-dom";

/** "Save draft" and "Publish" for a form whose action reads the `intent` field. */
export function PublishButtons({ draftLabel = "Save draft", publishLabel = "Publish" }: { draftLabel?: string; publishLabel?: string }) {
  const { pending } = useFormStatus();
  return (
    <>
      <button type="submit" name="intent" value="draft" className="adm-btn adm-btn-ghost" disabled={pending}>
        {draftLabel}
      </button>
      <button type="submit" name="intent" value="publish" className="adm-btn" disabled={pending}>
        {pending ? "Saving…" : publishLabel}
      </button>
    </>
  );
}

export function SaveButton({ label = "Save changes" }: { label?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="adm-btn" disabled={pending}>
      {pending ? "Saving…" : label}
    </button>
  );
}

/** A submit button that asks before going ahead, for deleting things. */
export function ConfirmButton({ label, confirm, className = "adm-btn adm-btn-danger" }: { label: string; confirm: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      onClick={(event) => {
        if (!window.confirm(confirm)) event.preventDefault();
      }}
    >
      {label}
    </button>
  );
}

export function FormMessage({ error, saved }: { error?: string; saved?: string | false }) {
  if (error) {
    return (
      <p className="adm-error" role="alert">
        {error}
      </p>
    );
  }
  if (saved) {
    return (
      <p className="adm-flash" role="status">
        {saved}
      </p>
    );
  }
  return null;
}
