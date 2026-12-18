const icons = {
  fish: '<path d="M2 6l6 4q7-8 14 2-7 10-14 2l-6 4z"/><circle cx="17" cy="11" r="1"/>',
  banana: '<path d="M3 15Q15 19 16 3l4 1q1 19-17 14zm13-8Q13 15 5 17"/>',
  hop: '<path d="M5 18q-4-3-1-13l5 4h6l5-4q3 10-1 13Q12 23 5 18zM8 13h1m6 0h1M10 3l2-2 2 2"/>',
  book: '<path d="M5 4l13-2v16L5 21a2 2 0 0 1-2-2V6q0-2 2-2zm-2 15l15-4M8 8l6-1"/>',
  bus: '<rect x="4" y="3" width="16" height="16" rx="3"/><path d="M4 12h16M7 16h1m8 0h1M7 19v2m10-2v2M4 6h16"/>',
  cup: '<path d="M6 4h12v4c0 5-2.5 8-6 8s-6-3-6-8zM6 6H2c0 5 2 7 6 7m10-7h4c0 5-2 7-6 7M12 16v4M7 21h10"/>',
  clock: '<circle cx="12" cy="14" r="8"/><path d="M10 2h4m-2 0v3m6 3 2-2m-8 8 3-3"/>',
  left: '<path d="m15.5 5-7 7 7 7"/>',
  right: '<path d="m8.5 5 7 7-7 7"/>',
  dash: '<path d="m4 5 6 7-6 7m10-14 6 7-6 7"/>',
  audio: '<path d="M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
  settings:
    '<path d="M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  full: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
  help: '<path d="M7 8c0-6 10-6 10 0 0 3.6-5 3.4-5 7"/><circle cx="12" cy="19.5" r="1" fill="currentColor"/>',
  camera: '<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13" r="3.6"/>',
  pause: '<path stroke-width="4.4" d="M8 5v14m8-14v14"/>',
  bolt: '<path d="M14 2 4 14h7l-1 8 10-13h-7z" fill="currentColor"/>',
  plane: '<path d="M22 2 2 10l8 4 4 8zM10 14 22 2"/>',
  bell: '<path d="M4 18h16l-2-4v-4a6 6 0 0 0-12 0v4zM12 2v2m-2 17h4"/>',
  flower: '<path d="M12 2 4 5v6c0 6 4 9 8 11 4-2 8-5 8-11V5zM8 11l3 3 5-6"/>',
};
export function icon(key) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round">' +
    icons[key] +
    '</svg>'
  );
}

export function avatar(cat) {
  const hex = (x) => '#' + x.toString(16).padStart(6, '0');
  const fur = hex(cat.fur),
    bib = hex(cat.bib);
  return (
    '<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="' +
    fur +
    '" stroke="#583628" stroke-width="2" d="M7 28 8 8Q9 4 13 6L26 16Q32 14 38 16L51 6Q55 4 56 8L57 28C69 48 52 59 32 59S-5 48 7 28Z"/>' +
    '<path fill="#fc9480" d="m12 13 9 6-9 6zm40 0-9 6 9 6z"/><ellipse cx="32" cy="46" rx="17" ry="11" fill="' +
    bib +
    '"/>' +
    '<g fill="#1b3d48" stroke="#f4b53f" stroke-width="2.5"><ellipse cx="23" cy="22" rx="8.5" ry="6.7"/><ellipse cx="41" cy="22" rx="8.5" ry="6.7"/></g>' +
    '<g fill="#251a27"><ellipse cx="20" cy="36.5" rx="3.8" ry="5.5"/><ellipse cx="44" cy="36.5" rx="3.8" ry="5.5"/><ellipse cx="32" cy="42" rx="3" ry="2.2"/></g>' +
    '<path d="M26 45q3 4 6-1 3 5 6 1" fill="none" stroke="#41232b" stroke-width="2" stroke-linecap="round"/><g fill="#fff"><circle cx="21" cy="35" r="1.5"/><circle cx="45" cy="35" r="1.5"/></g></svg>'
  );
}
