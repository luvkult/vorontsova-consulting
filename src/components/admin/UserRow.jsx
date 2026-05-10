"use client";

import { useActionState } from "react";
import { updateUserAction } from "@/lib/actions/admin";

const initial = {};

export default function UserRow({ user }) {
    const [state, action, pending] = useActionState(updateUserAction, initial);
    return (
        <tr>
            <td><code>{user.email}</code></td>
            <td>{user.name ?? "—"}</td>
            <td>
                <form action={action} style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                    <input type="hidden" name="userId" value={user.id} />
                    <select name="role" defaultValue={user.role} className="auth-form__input" style={{ width: 130 }}>
                        <option value="STUDENT">STUDENT</option>
                        <option value="CURATOR">CURATOR</option>
                        <option value="ADMIN">ADMIN</option>
                    </select>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.85rem" }}>
                        <input type="checkbox" name="isActive" defaultChecked={user.isActive} />
                        active
                    </label>
                    <button type="submit" className="auth-form__submit" disabled={pending} style={{ padding: "8px 14px", fontSize: "0.85rem" }}>
                        {pending ? "…" : "Сохранить"}
                    </button>
                </form>
                {state?.error ? <small className="auth-form__field-error">{state.error}</small> : null}
            </td>
            <td>{user.isActive ? "✓" : "—"}</td>
            <td>{new Intl.DateTimeFormat("ru-RU").format(user.createdAt)}</td>
            <td />
        </tr>
    );
}
