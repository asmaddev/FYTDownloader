import { useEffect, useState } from 'react';
import { House, ListOrdered, Library, Settings as SettingsIcon, Minus, Square, X, Sun, Moon } from 'lucide-react';
import { Logo, DOT_COLORS } from './ui.jsx';
import Home from './views/Home.jsx';
import Queue from './views/Queue.jsx';
import LibraryView from './views/Library.jsx';
import SettingsView from './views/Settings.jsx';
import { useUpdate, UpdateCard, UpdateBanner } from './Updates.jsx';

const NAV = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'queue', label: 'Queue', icon: ListOrdered },
  { id: 'library', label: 'Library', icon: Library },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];
const SOURCES = ['YouTube', 'TikTok', 'Instagram', 'Facebook'];

export default function App() {
  const [view, setView] = useState('home');
  const [queue, setQueue] = useState([]);
  const [library, setLibrary] = useState([]);
  const [theme, setThemeState] = useState('system');
  const updateState = useUpdate();

  useEffect(() => {
    window.fyt.getSettings().then((s) => setThemeState(s.theme || 'system'));
    window.fyt.listQueue().then(setQueue);
    return window.fyt.onQueueUpdate(setQueue);
  }, []);

  // Resolve the theme ("system" follows Windows) and apply it to the document.
  const [resolved, setResolved] = useState('dark');
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const r = theme === 'system' ? (mq.matches ? 'dark' : 'light') : theme;
      setResolved(r);
      document.documentElement.dataset.theme = r;
    };
    apply();
    if (theme === 'system') {
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [theme]);

  const doneCount = queue.filter((j) => j.status === 'done').length;
  useEffect(() => {
    window.fyt.listLibrary().then(setLibrary);
  }, [doneCount]);

  function setTheme(value) {
    setThemeState(value);
    window.fyt.setSettings({ theme: value });
  }

  const active = queue.filter((j) => j.status === 'downloading').length;
  const pending = queue.filter((j) => ['queued', 'downloading', 'paused'].includes(j.status)).length;
  const ctl = (action) => window.fyt.windowControl(action);

  return (
    <div className="flex h-full flex-col">
      <header className="drag flex h-10 shrink-0 items-center justify-between bg-side text-sideInk">
        <div className="flex items-center gap-2 pl-4 text-xs font-medium">
          <Logo size={16} />
          <span>FYTDownloader</span>
          <span className="text-sideMuted">by Asmadhouss</span>
        </div>
        <div className="no-drag flex h-full">
          <WinBtn label="Minimize" onClick={() => ctl('min')}>
            <Minus size={14} />
          </WinBtn>
          <WinBtn label="Maximize" onClick={() => ctl('max')}>
            <Square size={11} />
          </WinBtn>
          <WinBtn label="Close" danger onClick={() => ctl('close')}>
            <X size={15} />
          </WinBtn>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="flex w-60 shrink-0 flex-col bg-side px-3 py-5 text-sideInk">
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-sideMuted">Main</p>
          <nav className="space-y-1">
            {NAV.map(({ id, label, icon: Icon }) => {
              const on = view === id;
              return (
                <button
                  key={id}
                  onClick={() => setView(id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                    on ? 'bg-white/10 text-sideInk' : 'text-sideMuted hover:bg-white/5 hover:text-sideInk'
                  }`}
                >
                  <Icon size={18} />
                  {label}
                  {id === 'queue' && pending > 0 && (
                    <span className="ml-auto rounded-md bg-accent px-1.5 text-[11px] font-semibold text-onAccent">
                      {pending}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <p className="mb-2 mt-8 px-3 text-[10px] font-semibold uppercase tracking-widest text-sideMuted">Sources</p>
          <div className="space-y-1">
            {SOURCES.map((name) => (
              <div key={name} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-sideMuted">
                <span className={`h-2 w-2 rounded-full ${DOT_COLORS[name]}`} />
                <span className="flex-1">{name}</span>
                <span className="text-xs">{library.filter((i) => i.platform === name).length}</span>
              </div>
            ))}
          </div>

          <div className="mt-auto space-y-2">
            <UpdateCard state={updateState} />
            {active > 0 && (
              <p className="px-3 text-xs text-sideMuted">
                {active} downloading now
              </p>
            )}
            <button
              onClick={() => setTheme(resolved === 'dark' ? 'light' : 'dark')}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-sideMuted transition hover:bg-white/5 hover:text-sideInk"
            >
              {resolved === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              {resolved === 'dark' ? 'Light mode' : 'Dark mode'}
            </button>
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto bg-bg p-8">
          <UpdateBanner state={updateState} />
          {view === 'home' && <Home onNavigate={setView} />}
          {view === 'queue' && <Queue queue={queue} />}
          {view === 'library' && <LibraryView queue={queue} />}
          {view === 'settings' && <SettingsView theme={theme} onTheme={setTheme} />}
        </main>
      </div>
    </div>
  );
}

function WinBtn({ children, onClick, label, danger }) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`grid w-12 place-items-center text-sideMuted transition hover:bg-white/10 hover:text-sideInk ${
        danger ? 'hover:bg-red-600 hover:text-white' : ''
      }`}
    >
      {children}
    </button>
  );
}
