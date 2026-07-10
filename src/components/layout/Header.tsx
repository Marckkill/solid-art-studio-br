import { useAppStore } from '../../store/useAppStore';

export function Header() {
  const mode = useAppStore((s) => s.mode);
  const setMode = useAppStore((s) => s.setMode);

  return (
    <header className="header">
      <div className="logo">
        <svg width="38" height="38" viewBox="0 0 44 44" aria-hidden>
          <rect x="7" y="25" width="30" height="12" rx="3.6" fill="#a9d1ec" stroke="#2b2f36" strokeWidth="2" />
          <rect x="7" y="15" width="30" height="12" rx="3.6" fill="#f2b3bf" stroke="#2b2f36" strokeWidth="2" />
          <rect x="7" y="5" width="30" height="12" rx="3.6" fill="#f7ead0" stroke="#2b2f36" strokeWidth="2" />
          <circle cx="30" cy="10.5" r="1.4" fill="#f5c542" />
        </svg>
        <div className="brand">
          <span className="brand-name">SOLID ART</span>
          <span className="brand-sub">STUDIO BR</span>
        </div>
      </div>
      <span className="spacer" />
      <div className="mode-seg" role="group" aria-label="Modo">
        <button className={mode === 'simple' ? 'active' : ''} onClick={() => setMode('simple')}>
          Simples
        </button>
        <button className={mode === 'advanced' ? 'active' : ''} onClick={() => setMode('advanced')}>
          Avançado
        </button>
      </div>
    </header>
  );
}
