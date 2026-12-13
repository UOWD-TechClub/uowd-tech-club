"use server";

import { tryGetDb } from "@/lib/cms/db";
import { CONTACT_TOPICS } from "./contactContent";

export type ContactValues = { name: string; email: string; topic: string; message: string };

// React resets a form after its action runs, so an error hands the typed
// values back for the fields to show again.
export type ContactState =
  | { status: "idle" }
  | { status: "sent" }
  | { status: "error"; message: string; values: ContactValues };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

// Checks the message on the server and files it in the admin portal's inbox.
export async function sendContactMessage(_previous: ContactState, formData: FormData): Promise<ContactState> {
  const name = field(formData, "name");
  const email = field(formData, "email");
  const topic = field(formData, "topic");
  const message = field(formData, "message");
  const values = { name, email, topic, message };

  if (!name || !email || !message) {
    return { status: "error", message: "Please fill in your name, email and message.", values };
  }
  if (!EMAIL.test(email)) {
    return { status: "error", message: "That email address doesn't look right.", values };
  }
  if (!CONTACT_TOPICS.includes(topic)) {
    return { status: "error", message: "Please pick a topic.", values };
  }
  if (name.length > 120 || email.length > 200 || message.length > 5000) {
    return { status: "error", message: "That message is too long.", values };
  }

  const db = await tryGetDb();
  if (!db) {
    console.error("[contact] no database: message not saved", { topic, length: message.length });
    return { status: "error", message: "Sorry, messages can't be sent right now. Please try again later.", values };
  }
  try {
    await db
      .prepare("INSERT INTO messages (id, name, email, topic, message, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(crypto.randomUUID(), name, email, topic, message, Date.now())
      .run();
  } catch (error) {
    console.error("[contact] could not save message", error);
    return { status: "error", message: "Sorry, your message couldn't be sent. Please try again.", values };
  }
  return { status: "sent" };
}
