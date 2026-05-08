// icons.jsx — minimal Lucide-style line icons (1.5px stroke)
const I = ({ d, vb = "0 0 24 24", style }) => (
  <svg viewBox={vb} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={style}>
    {d}
  </svg>
);
const Icons = {
  dashboard: <I d={<><rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/></>}/>,
  upload:    <I d={<><path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3"/></>}/>,
  board:     <I d={<><rect x="3" y="3" width="6" height="18"/><rect x="10" y="3" width="6" height="12"/><rect x="17" y="3" width="4" height="9"/></>}/>,
  edit:      <I d={<><rect x="3" y="3" width="18" height="18"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/><line x1="15" y1="21" x2="15" y2="9"/></>}/>,
  review:    <I d={<><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></>}/>,
  knowledge: <I d={<><path d="M4 4h12a3 3 0 013 3v13H7a3 3 0 01-3-3V4z"/><path d="M4 4v13a3 3 0 003 3"/><line x1="8" y1="9" x2="15" y2="9"/></>}/>,
  export:    <I d={<><path d="M12 4v12"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/></>}/>,
  search:    <I d={<><circle cx="11" cy="11" r="6"/><line x1="20" y1="20" x2="16" y2="16"/></>}/>,
  filter:    <I d={<><path d="M3 5h18l-7 8v6l-4-2v-4z"/></>}/>,
  chevron:   <I d={<><path d="M9 6l6 6-6 6"/></>}/>,
  chevDown:  <I d={<><path d="M6 9l6 6 6-6"/></>}/>,
  check:     <I d={<><path d="M5 12l4 4 10-10"/></>}/>,
  x:         <I d={<><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></>}/>,
  warn:      <I d={<><path d="M12 3l10 18H2z"/><line x1="12" y1="10" x2="12" y2="14"/><circle cx="12" cy="17" r="0.6" fill="currentColor"/></>}/>,
  bolt:      <I d={<><path d="M13 2L3 14h7l-1 8 10-12h-7z"/></>}/>,
  dot:       <I d={<><circle cx="12" cy="12" r="3" fill="currentColor"/></>}/>,
  arrow:     <I d={<><line x1="5" y1="12" x2="19" y2="12"/><polyline points="13 6 19 12 13 18"/></>}/>,
  download:  <I d={<><path d="M12 4v12"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/></>}/>,
  share:     <I d={<><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><line x1="8" y1="11" x2="16" y2="7"/><line x1="8" y1="13" x2="16" y2="17"/></>}/>,
  doc:       <I d={<><path d="M6 3h9l4 4v14H6z"/><polyline points="14 3 14 8 19 8"/></>}/>,
  link:      <I d={<><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 10-5.7-5.7L11 7"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 105.7 5.7L13 17"/></>}/>,
  plus:      <I d={<><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></>}/>,
  user:      <I d={<><circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0114 0"/></>}/>,
  bell:      <I d={<><path d="M6 16V11a6 6 0 0112 0v5l1.5 2H4.5L6 16z"/><path d="M10 20a2 2 0 004 0"/></>}/>,
  cmd:       <I d={<><path d="M9 6a3 3 0 11-3 3h12a3 3 0 11-3-3v12a3 3 0 11-3-3H6a3 3 0 113 3z"/></>}/>,
  cite:      <I d={<><path d="M6 7h4v6H6zm0 6c0 2-1 3-3 3"/><path d="M14 7h4v6h-4zm0 6c0 2-1 3-3 3"/></>}/>,
  refresh:   <I d={<><path d="M3 12a9 9 0 0115-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 01-15 6.7L3 16"/><path d="M3 21v-5h5"/></>}/>,
  pause:     <I d={<><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></>}/>,
  play:      <I d={<><polygon points="6 4 20 12 6 20"/></>}/>,
  collapse:  <I d={<><polyline points="9 18 15 12 9 6"/></>}/>,
  more:      <I d={<><circle cx="6"  cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="18" cy="12" r="1.2" fill="currentColor"/></>}/>,
  ai:        <I d={<><path d="M12 3l2.5 5L20 10l-5 3 1 6-4-3-4 3 1-6-5-3 5.5-2z"/></>}/>,
  database:  <I d={<><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/></>}/>,
};
window.Icons = Icons;
