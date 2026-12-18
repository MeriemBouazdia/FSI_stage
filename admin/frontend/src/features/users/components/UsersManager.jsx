import { useState } from "react";
import useUsers from "../hooks/useUsers";
import { userService } from "../services/userService";
import { getApiError } from "../../../services/api";
import UserTable from "./UserTable";
import UserForm from "./UserForm";
import Modal from "../../../components/common/Modal";
import Button from "../../../components/common/Button";
import PageState from "../../../components/common/PageState";

// Liste, création, modification et activation/désactivation pour un rôle
export default function UsersManager({ role, title }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const { data, loading, error, reload } = useUsers(role, search);

  const close = () => { setOpen(false); setEditing(null); };
  const submit = async (u) => {
    setBusy(true); setErrorMessage("");
    try {
      if (editing) await userService.update(editing.id, u);
      else await userService.create(u);
      close();
      reload();
    } catch (error) {
      setErrorMessage(getApiError(error, "Enregistrement impossible."));
    } finally { setBusy(false); }
  };
  const toggle = async (u) => {
    setErrorMessage("");
    try { await userService.toggle(u.id); reload(); }
    catch (error) { setErrorMessage(getApiError(error, "Modification du compte impossible.")); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <Button onClick={() => { setErrorMessage(""); setOpen(true); }}>Ajouter</Button>
      </div>
      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher par nom, e-mail, matricule…" className="w-full max-w-md rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm" />
      {errorMessage && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{errorMessage}</p>}
      <PageState loading={loading} error={error} empty={data && !data.length} emptyText="Aucun compte pour le moment.">
        <UserTable users={data || []} onToggle={toggle} onEdit={(u) => { setEditing(u); setOpen(true); }} />
      </PageState>
      <Modal open={open} title={editing ? "Modifier le compte" : "Nouveau compte"} onClose={close}>
        <UserForm key={editing?.id || "new"} role={role} initial={editing} busy={busy} onSubmit={submit} />
      </Modal>
    </div>
  );
}
