"use client";

import { useEffect } from "react";
import { markRead } from "@/app/admin/(portal)/inbox/actions";

/** Marks a message read once it is actually shown (not when a link to it is prefetched). */
export function MarkRead({ id }: { id: string }) {
  useEffect(() => {
    void markRead(id);
  }, [id]);
  return null;
}
