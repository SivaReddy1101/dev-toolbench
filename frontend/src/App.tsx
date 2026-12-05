import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Info, Moon, Search, Star, Sun, Wrench } from 'lucide-react';
import { ALL_TOOLS, getToolById, getToolSections } from './tools/registry';
import { categoryStyle, getCategoryMeta } from './tools/categories';
import type { CustomToolDefinition, ToolDefinition } from './tools/types';
import {
  loadFavourites,
  loadRecent,
  loadTheme,
  saveFavourites,
  saveRecent,
  saveTheme,
  type Theme,
} from './utils/storage';
import { Sidebar } from './components/Sidebar';
import { SearchModal } from './components/SearchModal';
import { AboutModal } from './components/AboutModal';
import { TextToolView } from './components/TextToolView';
import { HomeView } from './components/HomeView';
import { ReferencePanel } from './components/ReferencePanel';
import { ToolErrorBoundary } from './components/ToolErrorBoundary';

function readToolIdFromHash(): string | null {
  const hash = window.location.hash;
  if (!hash.startsWith('#tool=')) return null;
  // Tools may append their own state after '&' (e.g. #tool=zpl-previewer&zpl=...).
  const id = decodeURIComponent(hash.slice('#tool='.length).split('&')[0]);
  return getToolById(id) ? id : null;
}

function CustomToolView({ tool }: { tool: CustomToolDefinition }) {
  const LazyComponent = useMemo(() => lazy(tool.component), [tool]);
  return (
    <>
      <ToolErrorBoundary key={tool.id} toolName={tool.name}>
        <Suspense fallback={<div className="loading-state">Loading {tool.name}...</div>}>
          <LazyComponent />
        </Suspense>
      </ToolErrorBoundary>
      {tool.reference && <ReferencePanel sections={tool.reference} />}
    </>
  );
}

export function App() {
  const [theme, setTheme] = useState<Theme>(() => loadTheme());
  const [activeToolId, setActiveToolId] = useState<string | null>(() => readToolIdFromHash());
  const [favouriteIds, setFavouriteIds] = useState<string[]>(() => loadFavourites());
  const [recentIds, setRecentIds] = useState<string[]>(() => loadRecent());
  const [searchOpen, setSearchOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);

  const sections = useMemo(() => getToolSections(), []);

  const activeTool = useMemo(
    () => (activeToolId ? getToolById(activeToolId) ?? null : null),
    [activeToolId],
  );

  const favourites = useMemo(
    () =>
      favouriteIds
        .map((id) => getToolById(id))
        .filter((t): t is ToolDefinition => t !== undefined),
    [favouriteIds],
  );

  const recent = useMemo(
    () =>
      recentIds
        .map((id) => getToolById(id))
        .filter((t): t is ToolDefinition => t !== undefined),
    [recentIds],
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    const onHashChange = () => {
      setActiveToolId(readToolIdFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectTool = useCallback((id: string) => {
    setActiveToolId(id);
    window.location.hash = `tool=${encodeURIComponent(id)}`;
    setRecentIds((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 10);
      saveRecent(next);
      return next;
    });
  }, []);

  const handleGoHome = useCallback(() => {
    setActiveToolId(null);
    if (window.location.hash) {
      history.pushState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  const toggleFavourite = useCallback((id: string) => {
    setFavouriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveFavourites(next);
      return next;
    });
  }, []);

  const isFavourite = activeTool ? favouriteIds.includes(activeTool.id) : false;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <button type="button" className="brand-btn" onClick={handleGoHome}>
            <span className="brand-mark">
              <Wrench size={15} />
            </span>
            <span>Dev Toolbench</span>
          </button>
          <span className="offline-badge" title="Runs 100% locally in your browser">
            Offline
          </span>
        </div>

        <button
          type="button"
          className="search-trigger"
          onClick={() => setSearchOpen(true)}
          title="Search all tools (Ctrl+K)"
        >
          <Search size={15} />
          <span className="search-trigger-text">Search tools...</span>
          <kbd className="kbd">Ctrl+K</kbd>
        </button>

        <div className="topbar-right">
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => setAboutOpen(true)}
            title="About & Third-Party Licences"
            aria-label="About & Third-Party Licences"
          >
            <Info size={17} />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </header>

      <div className="app-body">
        <Sidebar
          sections={sections}
          toolCount={ALL_TOOLS.length}
          activeCategory={activeTool?.category ?? null}
          favourites={favourites}
          recent={recent}
          activeToolId={activeToolId}
          onSelectTool={handleSelectTool}
          onGoHome={handleGoHome}
        />

        <main className="main-content">
          {activeTool ? (
            <div className="tool-container">
              <div className="tool-header">
                <div>
                  <div className="tool-breadcrumb" style={categoryStyle(activeTool.category)}>
                    {(() => {
                      const Icon = getCategoryMeta(activeTool.category).icon;
                      return <Icon size={13} />;
                    })()}
                    <span>{activeTool.category}</span>
                  </div>
                  <h1 className="tool-title">{activeTool.name}</h1>
                  <p className="tool-description">{activeTool.description}</p>
                </div>
                <button
                  type="button"
                  className={`btn btn-ghost btn-icon fav-btn ${isFavourite ? 'is-fav' : ''}`}
                  onClick={() => toggleFavourite(activeTool.id)}
                  title={isFavourite ? 'Remove from favourites' : 'Add to favourites'}
                  aria-label={isFavourite ? 'Remove from favourites' : 'Add to favourites'}
                >
                  <Star size={18} fill={isFavourite ? 'currentColor' : 'none'} />
                </button>
              </div>

              {activeTool.kind === 'text' ? (
                <ToolErrorBoundary key={activeTool.id} toolName={activeTool.name}><TextToolView tool={activeTool} /></ToolErrorBoundary>
              ) : (
                <CustomToolView tool={activeTool} />
              )}
            </div>
          ) : (
            <HomeView sections={sections} favourites={favourites} recent={recent} onSelectTool={handleSelectTool} />
          )}
        </main>
      </div>

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectTool={handleSelectTool}
      />

      <AboutModal
        open={aboutOpen}
        toolCount={ALL_TOOLS.length}
        onClose={() => setAboutOpen(false)}
      />
    </div>
  );
}
