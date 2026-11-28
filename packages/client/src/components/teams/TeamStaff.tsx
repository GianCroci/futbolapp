import { useState } from 'react';
import { Users, Link as LinkIcon, Trash2 } from 'lucide-react';
import { Modal } from '../common/Modal';
import api, { errorMessage } from '../../services/api';
import { Team } from '../../types';
import { useAuthStore } from '../../store/authStore';
interface Member {
  id: string;
  role: string;
  user: { name: string; email: string };
}
export function TeamStaff({ team }: { team: Team }) {
  const userId = useAuthStore((s) => s.user?.id);
  const [open, setOpen] = useState(false);
  const [members, setMembers] = useState<Member[]>([]);
  const [role, setRole] = useState('VIEWER');
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const load = () =>
    api
      .get<Member[]>(`/collaboration/teams/${team.id}/members`)
      .then((r) => setMembers(r.data))
      .catch((e) => setError(errorMessage(e)));
  if (userId !== team.userId) return null;
  return (
    <>
      <button
        className="button-secondary"
        onClick={() => {
          setOpen(true);
          void load();
        }}
      >
        <Users size={15} />
        Cuerpo técnico
      </button>
      <Modal isOpen={open} onClose={() => setOpen(false)} title="Cuerpo técnico">
        <p className="text-xs text-slate-500 leading-relaxed mb-5">
          Generá un enlace para una persona. Se puede usar una sola vez y vence en 7 días.
        </p>
        <label>
          <span className="field-label">Permiso de la invitación</span>
          <select
            className="workspace-input"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="VIEWER">Lector · puede consultar</option>
            <option value="EDITOR">Ayudante · puede editar el equipo</option>
          </select>
        </label>
        <button
          className="button-primary w-full mt-4"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              const { data } = await api.post(`/collaboration/teams/${team.id}/invitations`, {
                role,
              });
              setLink(`${window.location.origin}/invitacion/${data.token}`);
              setCopied(false);
            } catch (e) {
              setError(errorMessage(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          <LinkIcon size={15} />
          Generar enlace de invitación
        </button>
        {link && (
          <div className="panel p-3 my-4">
            <input
              className="workspace-input !text-[10px]"
              readOnly
              value={link}
              aria-label="Enlace de invitación"
              onFocus={(e) => e.target.select()}
            />
            <button
              className="text-link mt-2"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link);
                  setCopied(true);
                } catch {
                  setError('Seleccioná y copiá el enlace manualmente');
                }
              }}
            >
              {copied ? 'Enlace copiado' : 'Copiar enlace'}
            </button>
          </div>
        )}
        <div className="mt-5">
          <p className="eyebrow mb-3">PERSONAS CON ACCESO</p>
          {members.map((member) => (
            <div key={member.id} className="draft-row">
              <span>
                <strong>{member.user.name || member.user.email}</strong>
                <small>{member.role === 'EDITOR' ? 'Ayudante' : 'Lector'}</small>
              </span>
              <button
                className="icon-button"
                aria-label="Revocar acceso"
                onClick={async () => {
                  try {
                    await api.delete(`/collaboration/teams/${team.id}/members/${member.id}`);
                    await load();
                  } catch (e) {
                    setError(errorMessage(e));
                  }
                }}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
          {!members.length && (
            <p className="text-xs text-slate-500">Todavía no hay colaboradores.</p>
          )}
        </div>
        <button
          className="text-link mt-5"
          onClick={async () => {
            try {
              await api.delete(`/collaboration/teams/${team.id}/invitations`);
              setLink('');
            } catch (e) {
              setError(errorMessage(e));
            }
          }}
        >
          Revocar invitaciones pendientes
        </button>
        {error && <p className="notice-error mt-4">{error}</p>}
      </Modal>
    </>
  );
}
