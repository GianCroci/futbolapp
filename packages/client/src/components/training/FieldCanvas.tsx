import { useId, type PointerEventHandler, type RefObject } from 'react';
import { FieldItem } from '../../types';
import { FieldItemIcon } from './FieldItemIcon';
import { ITEM_UNIT, toPitch, type Point } from './pitchGeometry';
export type Camera = { x: number; y: number; zoom: number };
const labels = { player: 'Jugador', cone: 'Cono', ball: 'Balón', arrow: 'Flecha' };
interface Props {
  items: FieldItem[];
  selectedIds: string[];
  camera: Camera;
  grid: boolean;
  drawing?: { start: Point; end: Point; kind: 'arrow' | 'select' } | null;
  svgRef: RefObject<SVGSVGElement | null>;
  cursor: string;
  disabled?: boolean;
  onPointerDown: PointerEventHandler<SVGSVGElement>;
  onPointerMove: PointerEventHandler<SVGSVGElement>;
  onPointerUp: PointerEventHandler<SVGSVGElement>;
  onCancel: () => void;
}
export function FieldCanvas({
  items,
  selectedIds,
  camera,
  grid,
  drawing,
  svgRef,
  cursor,
  disabled,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onCancel,
}: Props) {
  const pattern = useId().replaceAll(':', '');
  const w = 113 / camera.zoom,
    h = 76 / camera.zoom;
  return (
    <div className="tactical-stage">
      <svg
        ref={svgRef}
        viewBox={[camera.x - w / 2, camera.y - h / 2, w, h].join(' ')}
        preserveAspectRatio="xMidYMid meet"
        className="tactical-pitch"
        style={{ cursor, touchAction: 'none' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onCancel}
        onLostPointerCapture={onCancel}
        role="group"
        aria-label="Pizarra de ejercicios. Cancha horizontal de 105 por 68 metros."
      >
        <defs>
          <pattern id={pattern} width="5" height="5" patternUnits="userSpaceOnUse">
            <path d="M 5 0 H 0 V 5" fill="none" stroke="white" strokeWidth=".12" opacity=".25" />
          </pattern>
        </defs>
        <rect x="-4" y="-4" width="113" height="76" fill="#316d58" rx="1" />
        <rect width="105" height="68" fill="#367f60" />
        {Array.from({ length: 10 }, (_, i) => (
          <rect
            key={i}
            x={i * 10.5}
            y="0"
            width="10.5"
            height="68"
            fill={i % 2 ? '#ffffff' : '#000000'}
            opacity=".035"
          />
        ))}
        {grid && <rect width="105" height="68" fill={'url(#' + pattern + ')'} />}
        <g fill="none" stroke="#e0eee4" strokeWidth=".24">
          <rect width="105" height="68" />
          <path d="M 52.5 0 V 68" />
          <circle cx="52.5" cy="34" r="9.15" />
          <rect x="0" y="13.84" width="16.5" height="40.32" />
          <rect x="88.5" y="13.84" width="16.5" height="40.32" />
          <rect x="0" y="24.84" width="5.5" height="18.32" />
          <rect x="99.5" y="24.84" width="5.5" height="18.32" />
          <rect x="-2" y="30.34" width="2" height="7.32" />
          <rect x="105" y="30.34" width="2" height="7.32" />
          <path d="M 16.5 26.69 A 9.15 9.15 0 0 1 16.5 41.31 M 88.5 26.69 A 9.15 9.15 0 0 0 88.5 41.31" />
          <path d="M 0 1 A 1 1 0 0 0 1 0 M 104 0 A 1 1 0 0 0 105 1 M 0 67 A 1 1 0 0 1 1 68 M 104 68 A 1 1 0 0 1 105 67" />
        </g>
        {[11, 52.5, 94].map((x) => (
          <circle key={x} cx={x} cy="34" r=".24" fill="#e0eee4" />
        ))}
        <g
          fill="#d2e4d8"
          fontSize="1.3"
          fontFamily="Inter, sans-serif"
          opacity=".65"
          pointerEvents="none"
        >
          <text x="52.5" y="-1.5" textAnchor="middle">
            105 m
          </text>
          <text x="108" y="34" textAnchor="middle" transform="rotate(90 108 34)">
            68 m
          </text>
        </g>
        {items.map((item) => {
          const pos = toPitch(item),
            selected = selectedIds.includes(item.id);
          return (
            <g
              key={item.id}
              data-item-id={item.id}
              role="button"
              tabIndex={disabled ? -1 : 0}
              aria-label={labels[item.type] + (item.label ? ' ' + item.label : '') + ' en cancha'}
              aria-pressed={selected}
              transform={'translate(' + pos.x + ' ' + pos.y + ')'}
              style={{ cursor: disabled ? 'default' : 'grab' }}
            >
              <circle data-hit-area="" r={Math.max(3, 3 * (item.scale ?? 1))} fill="transparent" />
              {item.type === 'arrow' && (
                <line
                  x1={
                    (-Math.sin((item.rotation * Math.PI) / 180) * (item.length ?? 10) * ITEM_UNIT) /
                    2
                  }
                  y1={
                    (Math.cos((item.rotation * Math.PI) / 180) * (item.length ?? 10) * ITEM_UNIT) /
                    2
                  }
                  x2={
                    (Math.sin((item.rotation * Math.PI) / 180) * (item.length ?? 10) * ITEM_UNIT) /
                    2
                  }
                  y2={
                    (-Math.cos((item.rotation * Math.PI) / 180) * (item.length ?? 10) * ITEM_UNIT) /
                    2
                  }
                  stroke="transparent"
                  strokeWidth="4"
                />
              )}
              <g transform={'scale(' + ITEM_UNIT + ')'}>
                <FieldItemIcon item={{ ...item, x: 0, y: 0 }} />
              </g>
              {selected && (
                <circle
                  r={3.5 * (item.scale ?? 1)}
                  fill="none"
                  stroke="#d6ee98"
                  strokeWidth=".24"
                  strokeDasharray=".7 .5"
                  pointerEvents="none"
                />
              )}
              {selected &&
                selectedIds.length === 1 &&
                !disabled &&
                (() => {
                  const angle = (item.rotation * Math.PI) / 180;
                  const reach =
                    item.type === 'arrow'
                      ? ((item.length ?? 10) * ITEM_UNIT) / 2
                      : 4.5 * (item.scale ?? 1);
                  const x = Math.sin(angle) * reach,
                    y = -Math.cos(angle) * reach;
                  return (
                    <g
                      data-handle={item.type === 'arrow' ? 'tip' : 'rotate'}
                      data-item-id={item.id}
                      style={{ cursor: 'crosshair' }}
                    >
                      <path
                        d={'M 0 0 L ' + x + ' ' + y}
                        stroke="#d6ee98"
                        strokeWidth=".2"
                        pointerEvents="none"
                      />
                      <circle cx={x} cy={y} r="2.2" fill="transparent" />
                      <circle cx={x} cy={y} r=".9" fill="#fff" stroke="#254e42" strokeWidth=".25" />
                    </g>
                  );
                })()}
            </g>
          );
        })}
        {drawing?.kind === 'arrow' && (
          <g pointerEvents="none" stroke="#d6ee98" strokeWidth=".45" strokeDasharray=".7 .6">
            <line x1={drawing.start.x} y1={drawing.start.y} x2={drawing.end.x} y2={drawing.end.y} />
            <circle cx={drawing.end.x} cy={drawing.end.y} r=".8" fill="#d6ee98" />
          </g>
        )}
        {drawing?.kind === 'select' && (
          <rect
            pointerEvents="none"
            x={Math.min(drawing.start.x, drawing.end.x)}
            y={Math.min(drawing.start.y, drawing.end.y)}
            width={Math.abs(drawing.end.x - drawing.start.x)}
            height={Math.abs(drawing.end.y - drawing.start.y)}
            fill="#d6ee98"
            fillOpacity=".15"
            stroke="#d6ee98"
            strokeWidth=".2"
          />
        )}
      </svg>
    </div>
  );
}
