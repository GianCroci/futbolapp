import { useState, useRef } from 'react';
import { Upload, Download, FileDown } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Player } from '../../types';
import { PLAYER_POSITIONS } from './PlayerForm';
import { parseCsv, csvCell, downloadFile } from '../../utils/csv';
import api, { errorMessage } from '../../services/api';
import { ArchivedPlayers } from './ArchivedPlayers';
export function RosterTools({
  teamId,
  players,
  refresh,
}: {
  teamId: string;
  players: Player[];
  refresh: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<{ name: string; position: string; dorsal: number | null }[]>([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="mb-5">
      <div className="flex flex-wrap gap-2">
        <button className="button-secondary" onClick={() => fileRef.current?.click()}>
          <Upload size={14} />
          Importar plantel
        </button>
        <button
          className="button-secondary"
          onClick={() =>
            downloadFile(
              'plantel.csv',
              '\uFEFFname,position,dorsal\n' +
                players
                  .map((p) => [p.name, p.position, p.dorsal].map(csvCell).join(','))
                  .join('\n'),
              'text/csv;charset=utf-8',
            )
          }
        >
          <Download size={14} />
          Exportar CSV
        </button>
        <button
          className="button-secondary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              const { data } = await api.get(`/workspace/teams/${teamId}/export`);
              downloadFile('equipo-futbolapp.json', JSON.stringify(data, null, 2));
            } catch (e) {
              setError(errorMessage(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          <FileDown size={14} />
          Respaldo del equipo
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          aria-label="Archivo CSV del plantel"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
              if (file.size > 128000) throw new Error('El archivo debe pesar menos de 128 kB');
              const parsed = parseCsv(await file.text());
              const headers = parsed.shift()?.map((h) => h.toLowerCase()) || [];
              if (headers.join(',') !== 'name,position,dorsal')
                throw new Error(
                  'Usá las columnas name,position,dorsal. Descargá el modelo para ver un ejemplo.',
                );
              if (parsed.length > 200 || !parsed.length)
                throw new Error('Importá entre 1 y 200 jugadores');
              const mapped = parsed.map((row, i) => {
                if (!row[0] || !PLAYER_POSITIONS.some((p) => p.value === row[1]))
                  throw new Error(`Fila ${i + 2}: revisá nombre y posición`);
                const dorsal = row[2] ? Number(row[2]) : null;
                if (dorsal !== null && (!Number.isInteger(dorsal) || dorsal < 1 || dorsal > 99))
                  throw new Error(`Fila ${i + 2}: dorsal inválido`);
                return { name: row[0], position: row[1], dorsal };
              });
              setRows(mapped);
              setOpen(true);
              setError('');
            } catch (e) {
              setError(errorMessage(e));
            } finally {
              e.target.value = '';
            }
          }}
        />
      </div>
      <button
        className="text-link mt-3"
        onClick={() =>
          downloadFile(
            'modelo-plantel.csv',
            'name,position,dorsal\nJuan Pérez,ARQUERO,1\nAna López,DEFENSOR_CENTRAL,2',
            'text/csv',
          )
        }
      >
        Descargar modelo de importación
      </button>
      {error && (
        <div className="notice-error mt-3" role="alert">
          {error}
        </div>
      )}
      <ArchivedPlayers teamId={teamId} refresh={refresh} />
      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title={`Importar ${rows.length} jugadores`}
      >
        <p className="text-xs text-slate-500 mb-4">
          Se agregan al plantel. Si hay un dorsal duplicado, no se importa ninguna fila.
        </p>
        <div className="max-h-64 overflow-auto text-xs">
          {rows.map((r, i) => (
            <div key={i} className="flex gap-3 py-2 border-b border-slate-100">
              <span className="w-6">{r.dorsal || '—'}</span>
              <strong>{r.name}</strong>
              <span className="ml-auto text-slate-500">{r.position}</span>
            </div>
          ))}
        </div>
        {error && <p className="notice-error mt-3">{error}</p>}
        <button
          className="button-primary w-full mt-4"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await api.post(`/workspace/teams/${teamId}/import-players`, { players: rows });
              setOpen(false);
              refresh();
            } catch (e) {
              setError(errorMessage(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? 'Importando…' : 'Confirmar importación'}
        </button>
      </Modal>
    </div>
  );
}
