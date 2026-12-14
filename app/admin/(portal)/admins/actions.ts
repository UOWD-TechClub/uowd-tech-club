"use server";

import { redirect } from "next/navigation";
import { FormError, text, type FormState } from "@/lib/admin/forms";
import { hashPassword, MIN_PASSWORD_LENGTH, verifyPassword } from "@/lib/auth/password";
import { ROLE_LABELS, rolesFrom } from "@/lib/auth/roles";
import { requireRole } from "@/lib/auth/session";
import { logActivity } from "@/lib/cms/activity";
import { getDb } from "@/lib/cms/db";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The roles ticked in the form: at least one. */
function pickedRoles(form: FormData) {
  const roles = rolesFrom(form.getAll("roles"));
  if (roles.length === 0) throw new FormError("Pick at least one role.");
  return roles;
}

function newPassword(form: FormData, name = "password") {
  const password = String(form.get(name) ?? "");
  if (password.length < MIN_PASSWORD_LENGTH) throw new FormError(`Passwords need at least ${MIN_PASSWORD_LENGTH} characters.`);
  if (password.length > 200) throw new FormError("That password is too long.");
  return password;
}

export async function addAdmin(_previous: FormState, form: FormData): Promise<FormState> {
  const admin = await requireRole("admin");
  let email: string;
  try {
    const name = text(form, "name", { required: true, label: "Name", max: 80 });
    email = text(form, "email", { required: true, label: "Email", max: 200 }).toLowerCase();
    if (!EMAIL.test(email)) throw new FormError("That email address doesn't look right.");
    const roles = pickedRoles(form);
    const hash = await hashPassword(newPassword(form));
    const db = await getDb();
    const exists = await db.prepare("SELECT 1 FROM admins WHERE email = ?").bind(email).first();
    if (exists) throw new FormError(`${email} is already a user.`);
    await db
      .prepare("INSERT INTO admins (id, email, name, password_hash, roles, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(crypto.randomUUID(), email, name, hash, roles.join(","), Date.now())
      .run();
    await logActivity(admin.name, "added", `user ${name}`);
  } catch (error) {
    if (error instanceof FormError) return { error: error.message };
    throw error;
  }
  redirect(`/admin/admins?added=${encodeURIComponent(email)}`);
}

export async function removeAdmin(form: FormData) {
  const admin = await requireRole("admin");
  const id = String(form.get("id") ?? "");
  // No one removes themselves (so the portal always keeps an admin).
  if (id && id !== admin.id) {
    const db = await getDb();
    const removed = await db.prepare("SELECT name FROM admins WHERE id = ?").bind(id).first<{ name: string }>();
    // Their sessions go with them (ON DELETE CASCADE needs foreign keys on, so delete explicitly too).
    await db.batch([db.prepare("DELETE FROM sessions WHERE admin_id = ?").bind(id), db.prepare("DELETE FROM admins WHERE id = ?").bind(id)]);
    if (removed) await logActivity(admin.name, "removed", `user ${removed.name}`);
  }
  redirect("/admin/admins");
}

/** A user's roles. No one changes their own, so an admin can't lock themselves (and the portal) out. */
export async function updateRoles(_previous: FormState, form: FormData): Promise<FormState> {
  const admin = await requireRole("admin");
  const id = String(form.get("id") ?? "");
  try {
    if (!id || id === admin.id) throw new FormError("You can't change your own roles.");
    const roles = pickedRoles(form);
    const db = await getDb();
    const user = await db.prepare("SELECT name FROM admins WHERE id = ?").bind(id).first<{ name: string }>();
    if (!user) throw new FormError("This user was removed by someone else. Reload the page.");
    await db.prepare("UPDATE admins SET roles = ? WHERE id = ?").bind(roles.join(","), id).run();
    await logActivity(admin.name, "set the roles of", `${user.name} to ${roles.map((role) => ROLE_LABELS[role]).join(", ")}`);
  } catch (error) {
    if (error instanceof FormError) return { error: error.message };
    throw error;
  }
  redirect(`/admin/admins?roles=${encodeURIComponent(id)}`);
}

/** Your own name, and your password when a new one is filled in (which needs the current one). */
export async function updateAccount(_previous: FormState, form: FormData): Promise<FormState> {
  // Settings is for admins only.
  const admin = await requireRole("admin");
  try {
    const name = text(form, "name", { required: true, label: "Name", max: 80 });
    const changingPassword = Boolean(String(form.get("next") ?? "") || String(form.get("confirm") ?? ""));
    const db = await getDb();
    const updates = [];
    if (changingPassword) {
      const row = await db.prepare("SELECT password_hash FROM admins WHERE id = ?").bind(admin.id).first<{ password_hash: string }>();
      if (!row || !(await verifyPassword(String(form.get("current") ?? ""), row.password_hash))) {
        throw new FormError("Your current password is wrong.");
      }
      const password = newPassword(form, "next");
      if (password !== String(form.get("confirm") ?? "")) throw new FormError("The new passwords don't match.");
      updates.push(db.prepare("UPDATE admins SET password_hash = ? WHERE id = ?").bind(await hashPassword(password), admin.id));
    }
    if (name !== admin.name) updates.push(db.prepare("UPDATE admins SET name = ? WHERE id = ?").bind(name, admin.id));
    if (updates.length) await db.batch(updates);
    if (name !== admin.name) await logActivity(name, "changed their name from", admin.name);
  } catch (error) {
    if (error instanceof FormError) return { error: error.message };
    throw error;
  }
  redirect("/admin/settings?saved=1");
}
