import { useEffect, useRef, useState, type PointerEvent, type KeyboardEvent } from 'react';
import {
  MousePointer2,
  Hand,
  UserRound,
  Triangle,
  CircleDot,
  MoveUpRight,
  Undo2,
  Redo2,
  Copy,
  Trash2,
  ZoomIn,
  ZoomOut,
  Scan,
  Expand,
  Shrink,
  Grid2X2,
} from 'lucide-react';
import { FieldDiagram, FieldItem, FieldItemType } from '../../types';
import { FieldCanvas, type Camera } from './FieldCanvas';
import { clientToViewBox } from './svgCoords';
import {
  arrowBetween,
  clamp,
  ITEM_UNIT,
  moveSelection,
  toPitch,
  toStored,
  type Point,
} from './pitchGeometry';
type Tool = 'select' | 'hand' | FieldItemType;
type Gesture = {
  kind: 'move' | 'pan' | 'rotate' | 'tip' | 'arrow' | 'select';
  start: Point;
  end: Point;
  clientStart: Point;
  items: FieldItem[];
  ids: string[];
  camera: Camera;
  shift?: boolean;
};
interface Props {
  diagram: FieldDiagram;
  onChange: (diagram: FieldDiagram) => void;
  disabled?: boolean;
}
const fit: Camera = { x: 52.5, y: 34, zoom: 1 };
const tools = [
  { id: 'select', label: 'Seleccionar', icon: MousePointer2, key: 'V' },
  { id: 'hand', label: 'Mover vista', icon: Hand, key: 'H' },
  { id: 'player', label: 'Jugador', icon: UserRound, key: 'J' },
  { id: 'cone', label: 'Cono', icon: Triangle, key: 'C' },
  { id: 'ball', label: 'Balón', icon: CircleDot, key: 'B' },
  { id: 'arrow', label: 'Flecha', icon: MoveUpRight, key: 'F' },
] as const;
export function FieldEditor({ diagram, onChange, disabled }: Props) {
  const svg = useRef<SVGSVGElement | null>(null);
  const root = useRef<HTMLDivElement | null>(null);
  const [tool, setTool] = useState<Tool>('select');
  const [ids, setIds] = useState<string[]>([]);
  const [camera, setCamera] = useState<Camera>(fit);
  const [grid, setGrid] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [preview, setPreview] = useState<FieldItem[] | null>(null);
  const [drawing, setDrawing] = useState<{
    start: Point;
    end: Point;
    kind: 'arrow' | 'select';
  } | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const latestPreview = useRef<FieldItem[] | null>(null);
  const past = useRef<FieldDiagram[]>([]),
    future = useRef<FieldDiagram[]>([]);
  const [, setRevision] = useState(0);
  const space = useRef(false);
  const selected = diagram.items.find((item) => ids.length === 1 && item.id === ids[0]);
  const items = preview ?? diagram.items;
  function commit(next: FieldItem[]) {
    if (disabled || JSON.stringify(next) === JSON.stringify(diagram.items)) return;
    past.current = [...past.current.slice(-49), structuredClone(diagram)];
    future.current = [];
    onChange({ ...diagram, items: next });
    setRevision((n) => n + 1);
  }
  function undo() {
    const previous = past.current.pop();
    if (!previous || disabled) return;
    future.current.push(structuredClone(diagram));
    onChange(previous);
    setIds([]);
    setRevision((n) => n + 1);
  }
  function redo() {
    const next = future.current.pop();
    if (!next || disabled) return;
    past.current.push(structuredClone(diagram));
    onChange(next);
    setIds([]);
    setRevision((n) => n + 1);
  }
  function duplicate() {
    if (disabled || !ids.length || diagram.items.length + ids.length > 300) return;
    const selected = diagram.items.filter((i) => ids.includes(i.id));
    const copies = moveSelection(
      selected,
      ids,
      Math.max(...selected.map((i) => i.x)) > 97 ? -3 : 3,
      Math.max(...selected.map((i) => i.y)) > 97 ? -3 : 3,
    ).map((i) => ({ ...i, id: crypto.randomUUID() }));
    commit([...diagram.items, ...copies]);
    setIds(copies.map((i) => i.id));
    setTool('select');
  }
  function remove() {
    if (ids.length) {
      commit(diagram.items.filter((i) => !ids.includes(i.id)));
      setIds([]);
    }
  }
  function patch(values: Partial<FieldItem>) {
    if (selected)
      commit(diagram.items.map((i) => (i.id === selected.id ? { ...i, ...values } : i)));
  }
  function cancel() {
    gesture.current = null;
    latestPreview.current = null;
    setPreview(null);
    setDrawing(null);
  }
  function showPreview(items: FieldItem[]) {
    latestPreview.current = items;
    setPreview(items);
  }
  function zoom(factor: number) {
    setCamera((c) => ({ ...c, zoom: clamp(c.zoom * factor, 0.7, 3) }));
  }
  function point(e: PointerEvent<SVGSVGElement>): Point {
    return clientToViewBox(svg.current!, e.clientX, e.clientY);
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || (e.button !== 0 && e.button !== 1)) return;
    e.preventDefault();
    root.current?.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    const start = point(e);
    const target = (e.target as Element).closest<SVGElement>('[data-item-id]');
    const id = target?.dataset.itemId;
    const handle = (e.target as Element).closest<SVGElement>('[data-handle]')?.dataset.handle;
    const base = {
      start,
      end: start,
      clientStart: { x: e.clientX, y: e.clientY },
      items: diagram.items,
      ids,
      camera,
    };
    if (tool === 'hand' || space.current || e.button === 1) {
      gesture.current = { ...base, kind: 'pan' };
      return;
    }
    if (id) {
      if (disabled) {
        setIds([id]);
        return;
      }
      if (handle) {
        gesture.current = { ...base, ids: [id], kind: handle === 'tip' ? 'tip' : 'rotate' };
        return;
      }
      const next = e.shiftKey
        ? ids.includes(id)
          ? ids.filter((i) => i !== id)
          : [...ids, id]
        : ids.includes(id)
          ? ids
          : [id];
      setIds(next);
      gesture.current = { ...base, ids: next, kind: 'move' };
      return;
    }
    if (tool === 'select' || disabled) {
      if (!e.shiftKey) setIds([]);
      gesture.current = { ...base, kind: 'select', shift: e.shiftKey };
      return;
    }
    if (diagram.items.length >= 300 || start.x < 0 || start.x > 105 || start.y < 0 || start.y > 68)
      return;
    if (tool === 'arrow') {
      gesture.current = { ...base, kind: 'arrow' };
      setDrawing({ start, end: start, kind: 'arrow' });
      return;
    }
    const item: FieldItem = {
      id: crypto.randomUUID(),
      type: tool,
      ...toStored(start),
      rotation: 0,
      ...(tool === 'player'
        ? { label: String(diagram.items.filter((i) => i.type === 'player').length + 1) }
        : {}),
    };
    commit([...diagram.items, item]);
    setIds([item.id]);
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = gesture.current;
    if (!g) return;
    if (g.kind === 'pan') {
      const bounds = svg.current!.getBoundingClientRect();
      const unitsPerPixel = Math.max(
        113 / (bounds.width * g.camera.zoom),
        76 / (bounds.height * g.camera.zoom),
      );
      setCamera({
        ...g.camera,
        x: g.camera.x - (e.clientX - g.clientStart.x) * unitsPerPixel,
        y: g.camera.y - (e.clientY - g.clientStart.y) * unitsPerPixel,
      });
      return;
    }
    const end = point(e);
    g.end = { x: clamp(end.x, 0, 105), y: clamp(end.y, 0, 68) };
    if (g.kind === 'select' || g.kind === 'arrow') {
      setDrawing({ start: g.start, end: g.end, kind: g.kind });
      return;
    }
    if (g.kind === 'move') {
      const delta = toStored({ x: end.x - g.start.x, y: end.y - g.start.y });
      showPreview(moveSelection(g.items, g.ids, delta.x, delta.y));
      return;
    }
    const item = g.items.find((i) => i.id === g.ids[0]);
    if (!item) return;
    const pos = toPitch(item),
      dx = end.x - pos.x,
      dy = end.y - pos.y;
    const rotation = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    showPreview(
      g.items.map((i) =>
        i.id === item.id
          ? {
              ...i,
              rotation,
              ...(g.kind === 'tip'
                ? { length: clamp((Math.hypot(dx, dy) * 2) / ITEM_UNIT, 3, 60) }
                : {}),
            }
          : i,
      ),
    );
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    const g = gesture.current;
    if (!g) return;
    if (g.kind === 'move' || g.kind === 'rotate' || g.kind === 'tip') {
      if (latestPreview.current) commit(latestPreview.current);
    }
    if (g.kind === 'arrow' && !disabled) {
      const end = g.end;
      if (Math.hypot(end.x - g.start.x, end.y - g.start.y) > 0.6) {
        const arrow: FieldItem = {
          id: crypto.randomUUID(),
          type: 'arrow',
          ...arrowBetween(g.start, end),
        };
        commit([...g.items, arrow]);
        setIds([arrow.id]);
      }
    }
    if (g.kind === 'select') {
      const selectedIds = g.items
        .filter((i) => {
          const p = toPitch(i);
          return (
            p.x >= Math.min(g.start.x, g.end.x) &&
            p.x <= Math.max(g.start.x, g.end.x) &&
            p.y >= Math.min(g.start.y, g.end.y) &&
            p.y <= Math.max(g.start.y, g.end.y)
          );
        })
        .map((i) => i.id);
      setIds(g.shift ? [...new Set([...g.ids, ...selectedIds])] : selectedIds);
    }
    cancel();
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function keydown(e: KeyboardEvent<HTMLDivElement>) {
    if (expanded && e.key === 'Tab') {
      const controls = Array.from(
        root.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]),input:not([disabled]),[tabindex="0"]',
        ) ?? [],
      ).filter((element) => element.getClientRects().length);
      const first = controls[0],
        last = controls.at(-1);
      if (
        e.shiftKey &&
        (document.activeElement === first || document.activeElement === root.current)
      ) {
        e.preventDefault();
        last?.focus();
        return;
      }
      if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
        return;
      }
    }
    if ((e.target as HTMLElement).closest('input,textarea,select,[contenteditable=true]')) return;
    if (e.key === 'Escape') {
      cancel();
      setIds([]);
      setTool('select');
      setExpanded(false);
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      space.current = true;
      return;
    }
    const key = e.key.toLowerCase(),
      modifier = e.ctrlKey || e.metaKey;
    if (e.key === 'Enter') {
      const id = (e.target as Element).closest<SVGElement>('[data-item-id]')?.dataset.itemId;
      if (id) {
        setIds([id]);
        setTool('select');
      }
      return;
    }
    if (modifier && key === 'z') {
      e.preventDefault();
      e.shiftKey ? redo() : undo();
      return;
    }
    if (modifier && key === 'y') {
      e.preventDefault();
      redo();
      return;
    }
    if (modifier && key === 'd') {
      e.preventDefault();
      duplicate();
      return;
    }
    if (modifier && key === 'a') {
      e.preventDefault();
      setIds(diagram.items.map((i) => i.id));
      return;
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      remove();
      return;
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      const amount = e.shiftKey ? 3 : 0.5;
      commit(
        moveSelection(
          diagram.items,
          ids,
          e.key === 'ArrowLeft' ? -amount : e.key === 'ArrowRight' ? amount : 0,
          e.key === 'ArrowUp' ? -amount : e.key === 'ArrowDown' ? amount : 0,
        ),
      );
      return;
    }
    const next = tools.find((t) => t.key.toLowerCase() === key);
    if (next && !modifier) setTool(next.id);
  }
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      setCamera((c) => ({ ...c, zoom: clamp(c.zoom * Math.exp(-event.deltaY * 0.003), 0.7, 3) }));
    };
    element.addEventListener('wheel', wheel, { passive: false });
    return () => element.removeEventListener('wheel', wheel);
  }, []);
  useEffect(() => {
    if (!expanded) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const close = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', close);
    root.current?.focus();
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', close);
    };
  }, [expanded]);
  return (
    <div
      ref={root}
      className={'tactical-editor' + (expanded ? ' is-expanded' : '')}
      tabIndex={0}
      role={expanded ? 'dialog' : undefined}
      aria-modal={expanded ? true : undefined}
      aria-label={expanded ? 'Editor táctico ampliado' : 'Editor táctico'}
      onKeyDown={keydown}
      onKeyUp={(e) => {
        if (e.code === 'Space') space.current = false;
      }}
      onBlur={() => {
        space.current = false;
      }}
    >
      <div className="tactical-toolbar no-print">
        <div className="tactical-tools" role="toolbar" aria-label="Herramientas de la pizarra">
          {tools.map((t) => (
            <button
              key={t.id}
              type="button"
              disabled={disabled && !['select', 'hand'].includes(t.id)}
              aria-label={t.label}
              aria-pressed={tool === t.id}
              title={t.label + ' · ' + t.key}
              onClick={() => {
                setTool(t.id);
                root.current?.focus({ preventScroll: true });
              }}
            >
              <t.icon size={18} />
              <span>{t.label}</span>
              <kbd>{t.key}</kbd>
            </button>
          ))}
        </div>
        <div className="tactical-history">
          <button
            type="button"
            aria-label="Deshacer"
            title="Deshacer · Ctrl Z"
            disabled={disabled || !past.current.length}
            onClick={undo}
          >
            <Undo2 size={17} />
          </button>
          <button
            type="button"
            aria-label="Rehacer"
            title="Rehacer · Ctrl Shift Z"
            disabled={disabled || !future.current.length}
            onClick={redo}
          >
            <Redo2 size={17} />
          </button>
        </div>
      </div>
      <div className="tactical-viewbar no-print">
        <span className="tactical-caption">
          CANCHA COMPLETA <span>105 × 68 m</span>
        </span>
        <div className="tactical-view-controls">
          <button
            type="button"
            aria-label="Alejar"
            onClick={() => zoom(1 / 1.2)}
            disabled={camera.zoom <= 0.7}
          >
            <ZoomOut size={16} />
          </button>
          <output aria-label="Nivel de zoom">{Math.round(camera.zoom * 100)}%</output>
          <button
            type="button"
            aria-label="Acercar"
            onClick={() => zoom(1.2)}
            disabled={camera.zoom >= 3}
          >
            <ZoomIn size={16} />
          </button>
          <button
            type="button"
            aria-label="Ajustar cancha a la pantalla"
            title="Ajustar a pantalla"
            onClick={() => setCamera(fit)}
          >
            <Scan size={17} />
          </button>
          <button
            type="button"
            aria-label="Mostrar cuadrícula"
            aria-pressed={grid}
            onClick={() => setGrid(!grid)}
          >
            <Grid2X2 size={16} />
          </button>
          <button
            type="button"
            aria-label={expanded ? 'Salir de vista ampliada' : 'Ampliar pizarra'}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <Shrink size={17} /> : <Expand size={17} />}
          </button>
        </div>
      </div>
      <FieldCanvas
        items={items}
        selectedIds={ids}
        camera={camera}
        grid={grid}
        drawing={drawing}
        svgRef={svg}
        disabled={disabled}
        cursor={tool === 'hand' ? 'grab' : tool === 'select' ? 'default' : 'crosshair'}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onCancel={cancel}
      />
      <div className="tactical-inspector no-print">
        {selected ? (
          <>
            <span className="tactical-selection">
              {tools.find((t) => t.id === selected.type)?.label} seleccionado
            </span>
            <label>
              Etiqueta
              <input
                aria-label="Etiqueta del elemento seleccionado"
                maxLength={30}
                disabled={disabled}
                value={selected.label ?? ''}
                onChange={(e) => patch({ label: e.target.value })}
              />
            </label>
            <label>
              Giro
              <input
                aria-label="Giro del elemento"
                type="number"
                min="-360"
                max="360"
                disabled={disabled}
                value={Math.round(selected.rotation)}
                onChange={(e) => patch({ rotation: clamp(Number(e.target.value), -360, 360) })}
              />
              <span>°</span>
            </label>
            {selected.type !== 'arrow' && (
              <label>
                Tamaño
                <input
                  aria-label="Tamaño del elemento"
                  type="range"
                  min=".4"
                  max="3"
                  step=".1"
                  disabled={disabled}
                  value={selected.scale ?? 1}
                  onChange={(e) => patch({ scale: Number(e.target.value) })}
                />
              </label>
            )}
          </>
        ) : (
          <span className="tactical-selection">
            {ids.length
              ? ids.length + ' elementos seleccionados'
              : 'Seleccioná y arrastrá · Shift para sumar elementos'}
          </span>
        )}
        <div className="tactical-selection-actions">
          <button
            type="button"
            disabled={disabled || !ids.length}
            aria-label="Duplicar selección"
            title="Duplicar · Ctrl D"
            onClick={duplicate}
          >
            <Copy size={16} />
            <span>Duplicar</span>
          </button>
          <button
            type="button"
            disabled={disabled || !ids.length}
            aria-label="Eliminar seleccionado"
            onClick={remove}
          >
            <Trash2 size={16} />
            <span>Eliminar</span>
          </button>
        </div>
      </div>
      <div className="tactical-footer">
        <span>
          {diagram.items.length} elemento{diagram.items.length !== 1 ? 's' : ''}
        </span>
        <span className="no-print">
          {tool === 'arrow'
            ? 'Arrastrá desde el inicio hasta el final de la flecha'
            : tool === 'hand'
              ? 'Arrastrá para recorrer la cancha'
              : 'Espacio + arrastrar para mover la vista · Esc para volver a seleccionar'}
        </span>
      </div>
    </div>
  );
}
