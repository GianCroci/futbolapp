const slots = [
  [160, 195, 1],
  [48, 150, 3], [123, 150, 6], [197, 150, 2], [272, 150, 4],
  [48, 95, 11], [123, 95, 5], [197, 95, 8], [272, 95, 7],
  [115, 40, 9], [205, 40, 10],
];

/** Static, illustrative 4-4-2 team sheet, attacking upward. */
export function FormationPreview() {
  return (
    <svg data-testid="preview-formation" viewBox="0 0 320 230" className="h-auto max-h-60 w-full" role="img" aria-label="Ejemplo de formación 4-4-2 con once jugadores">
      <rect width="320" height="230" rx="8" fill="#237A4C" />
      <g fill="#F2F4EC" opacity="0.035" aria-hidden="true">
        <path d="M0 0h320v46H0zM0 92h320v46H0zM0 184h320v46H0z" />
      </g>
      <g stroke="#F2F4EC" strokeOpacity="0.45" fill="none" aria-hidden="true">
        <rect x="12" y="12" width="296" height="206" />
        <path d="M12 115h296M105 12v32h110V12M105 218v-32h110v32M140 12v10h40V12M140 218v-10h40v10" />
        <circle cx="160" cy="115" r="28" />
      </g>
      {slots.map(([x, y, number]) => (
        <g key={number} data-player transform={`translate(${x} ${y})`} aria-hidden="true">
          <circle r="12" fill={number === 1 ? '#E9B949' : '#F2F4EC'} stroke="#11402B" strokeWidth="2" />
          <text textAnchor="middle" dominantBaseline="central" fontSize="10" fontWeight="700" fill="#0B2E1E">{number}</text>
        </g>
      ))}
    </svg>
  );
}
