import { useDroppable } from '@dnd-kit/core';
import { SlotAssignment } from '../../../store/formationStore';
import { PitchPlayerName } from '../PitchPlayerName';
interface Props {
  slots: SlotAssignment[];
  selectedSlot: string | null;
  onSlotClick: (slot: string) => void;
  children?: React.ReactNode;
}
function PitchSlot({
  slot,
  selected,
  onClick,
}: {
  slot: SlotAssignment;
  selected: boolean;
  onClick: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `slot-${slot.slotPosition}` });
  return (
    <button
      ref={setNodeRef}
      onClick={onClick}
      aria-label={`${slot.slotPosition}: ${slot.playerName || 'posición vacía'}`}
      aria-pressed={selected}
      className={`pitch-slot ${selected || isOver ? 'selected' : ''} ${slot.playerId ? 'occupied' : ''}`}
      style={{ left: `${8 + slot.positionX * 0.84}%`, top: `${8 + slot.positionY * 0.84}%` }}
    >
      <span className="pitch-shirt">{slot.playerId ? (slot.playerDorsal ?? '•') : '+'}</span>
      {slot.playerName ? <PitchPlayerName name={slot.playerName} /> : <strong>{slot.slotPosition}</strong>}
      {slot.playerId && <small>{slot.slotPosition}</small>}
    </button>
  );
}
export function FootballPitch({ slots, selectedSlot, onSlotClick, children }: Props) {
  return (
    <div className="tactics-pitch">
      <div className="pitch-lines">
        <div className="pitch-center" />
        <div className="pitch-half" />
        <div className="pitch-box top" />
        <div className="pitch-box bottom" />
        <div className="pitch-goal top" />
        <div className="pitch-goal bottom" />
      </div>
      <span className="pitch-direction">↓ ATAQUE</span>
      {slots.map((slot) => (
        <PitchSlot
          key={slot.slotPosition}
          slot={slot}
          selected={slot.slotPosition === selectedSlot}
          onClick={() => onSlotClick(slot.slotPosition)}
        />
      ))}
      {children}
    </div>
  );
}
