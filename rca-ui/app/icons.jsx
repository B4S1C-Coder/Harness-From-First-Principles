const paths = {
  activity:"M2 12h5l3-8 4 15 3-8h5", chat:"M4 4h16v12H9l-5 4z",
  plus:"M12 5v14M5 12h14", layers:"m3 8 9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5",
  search:"M15 15l5 5 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0", pulse:"M3 18h3V9H3z M10 18h3V4h-3z M17 18h3v-6h-3z",
  send:"m4 11 15-7-6 16-2-7z M11 13l8-9", branch:"M6 3v14m0-4h6a5 5 0 0 0 5-5V5 M4 19a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M15 4a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  terminal:"m4 6 6 6-6 6 M12 18h8", book:"M3 4h8l1 2 1-2h8v15h-8l-1 2-1-2H3z",
  clock:"M12 7v5l3 2 M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0", diamond:"m12 3 9 9-9 9-9-9z",
  cross:"M4 12h16M12 4v16", check:"m4 12 5 5L20 6", chevron:"m8 5 7 7-7 7"
};
export function Icon({name,size=18,...props}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}><path d={paths[name]}/></svg>;
}
