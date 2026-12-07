import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Info, LayoutGrid, Menu, Moon, Search, Star, Sun } from 'lucide-react';
import { ALL_TOOLS, getToolById, getToolSections, loadTool } from './tools/registry';
import { categoryStyle, getCategoryMeta } from './tools/categories';
import type { CustomToolDefinition, ToolDefinition, ToolSummary } from './tools/types';
import {
  loadFavourites,
  loadRecent,
  loadSavedTheme,
  loadTheme,
  saveFavourites,
  saveRecent,
  saveTheme,
  systemTheme,
  type Theme,
} from './utils/storage';
import { Sidebar } from './components/Sidebar';
import { SearchModal } from './components/SearchModal';
import { AboutModal } from './components/AboutModal';
import { PrivacyView } from './components/PrivacyView';
import { TextToolView } from './components/TextToolView';
import { HomeView } from './components/HomeView';
import { AllToolsView } from './components/AllToolsView';
import { ReferencePanel } from './components/ReferencePanel';
import { ToolErrorBoundary } from './components/ToolErrorBoundary';
import { BRAND } from './brand';
import { allPath, isModifiedClick, navigate, NAVIGATE_EVENT, parseLocation, PRIVACY_PATH, toolPath, type Route } from './utils/route';

/** Reads the address (see utils/route.ts); old "#tool=" links and "x.html" are rewritten in place. */
function readRoute(): Route {
  const { route, redirect } = parseLocation(window.location, (id) => getToolById(id) !== undefined);
  if (redirect) history.replaceState(null, '', redirect);
  return route;
}

/**
 * Theme switch kept in its own component so switching does not re-render the whole app (and its long
 * sidebar). Transitions are paused for one frame so every colour changes at the same moment, without a blink.
 */
function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() => loadTheme());
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);
  const apply = (next: Theme) => {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    root.setAttribute('data-theme', next);
    setTheme(next);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')));
  };
  // Follow the system theme live (Windows light/dark, night schedules) unless the user picked the other one.
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: light)');
    if (!mq) return;
    const onChange = () => {
      if (!loadSavedTheme()) apply(systemTheme());
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    saveTheme(next);
    apply(next);
  };
  return (
    <button
      type="button"
      className="btn btn-ghost btn-icon"
      onClick={toggle}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
    >
      {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}

/** Loads the open tool's code (the catalogue only has its name and description), then shows it. */
function LoadedToolView({ summary }: { summary: ToolSummary }) {
  const [state, setState] = useState<{ tool: ToolDefinition } | { error: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setState(null);
    loadTool(summary.id).then(
      (tool) => live && setState({ tool }),
      (e: unknown) => live && setState({ error: e instanceof Error ? e.message : String(e) }),
    );
    return () => {
      live = false;
    };
  }, [summary.id, attempt]);

  if (!state) {
    return (
      <div className="loading-state" role="status" aria-live="polite">
        Loading {summary.name}…
      </div>
    );
  }
  if ('error' in state) {
    return (
      <div className="inline-error" role="alert">
        {summary.name} could not be loaded ({state.error}). Check your connection and{' '}
        <button type="button" className="btn btn-sm" onClick={() => setAttempt((n) => n + 1)}>
          try again
        </button>
      </div>
    );
  }
  const tool = state.tool;
  return tool.kind === 'text' ? (
    <ToolErrorBoundary key={tool.id} toolName={tool.name}>
      <TextToolView tool={tool} />
    </ToolErrorBoundary>
  ) : (
    <CustomToolView tool={tool} />
  );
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
  const [initialRoute] = useState(readRoute);
  const [activeToolId, setActiveToolId] = useState<string | null>(initialRoute.kind === 'tool' ? initialRoute.id : null);
  const [notFound, setNotFound] = useState<string | null>(initialRoute.kind === 'not-found' ? initialRoute.path : null);
  const [privacy, setPrivacy] = useState(initialRoute.kind === 'privacy');
  const [favouriteIds, setFavouriteIds] = useState<string[]>(() => loadFavourites());
  const [recentIds, setRecentIds] = useState<string[]>(() => loadRecent());
  const [searchOpen, setSearchOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [allPage, setAllPage] = useState<{ cat: string | null } | null>(initialRoute.kind === 'all' ? { cat: initialRoute.cat } : null);
  const [allQuery, setAllQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  /** Where the open tool was opened from, so the Back button returns there (null when opened by link). */
  const [cameFrom, setCameFrom] = useState<{ kind: 'home' } | { kind: 'all'; cat: string | null } | null>(null);
  const pageRef = useRef({ allPage, activeToolId });
  pageRef.current = { allPage, activeToolId };

  const sections = useMemo(() => getToolSections(), []);

  const activeTool = useMemo(
    () => (activeToolId ? getToolById(activeToolId) ?? null : null),
    [activeToolId],
  );

  const favourites = useMemo(
    () =>
      favouriteIds
        .map((id) => getToolById(id))
        .filter((t): t is ToolSummary => t !== undefined),
    [favouriteIds],
  );

  const recent = useMemo(
    () =>
      recentIds
        .map((id) => getToolById(id))
        .filter((t): t is ToolSummary => t !== undefined),
    [recentIds],
  );

  // Back/forward, links that change the address from inside a tool (navigate()), and old "#tool=" links typed in.
  useEffect(() => {
    const follow = () => {
      const route = readRoute();
      setActiveToolId(route.kind === 'tool' ? route.id : null);
      setAllPage(route.kind === 'all' ? { cat: route.cat } : null);
      setNotFound(route.kind === 'not-found' ? route.path : null);
      setPrivacy(route.kind === 'privacy');
      setMenuOpen(false);
    };
    const onHash = () => {
      if (window.location.hash.startsWith('#tool=') || window.location.hash.startsWith('#all')) follow();
    };
    window.addEventListener('popstate', follow);
    window.addEventListener(NAVIGATE_EVENT, follow);
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener('popstate', follow);
      window.removeEventListener(NAVIGATE_EVENT, follow);
      window.removeEventListener('hashchange', onHash);
    };
  }, []);

  // A tool opened by address (link, reload, back) also counts as recently used.
  useEffect(() => {
    if (!activeToolId) return;
    setRecentIds((prev) => {
      if (prev[0] === activeToolId) return prev;
      const next = [activeToolId, ...prev.filter((x) => x !== activeToolId)].slice(0, 10);
      saveRecent(next);
      return next;
    });
  }, [activeToolId]);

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
    const { allPage: from, activeToolId: current } = pageRef.current;
    // tool → tool (search, related) keeps the original page to go back to
    if (!current) setCameFrom(from ? { kind: 'all', cat: from.cat } : { kind: 'home' });
    navigate(toolPath(id));
    document.getElementById('main-content')?.scrollTo?.(0, 0);
    window.scrollTo(0, 0);
  }, []);

  const handleOpenAll = useCallback((cat?: string | null) => {
    // a new category (or the header button) starts a fresh search, so an old query can't hide everything
    setAllQuery('');
    navigate(allPath(cat));
  }, []);

  const handleGoHome = useCallback(() => {
    navigate('/');
  }, []);

  const toggleFavourite = useCallback((id: string) => {
    setFavouriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveFavourites(next);
      return next;
    });
  }, []);

  const isFavourite = activeTool ? favouriteIds.includes(activeTool.id) : false;

  // Each page gets its own title (WCAG 2.4.2), so tabs, history and screen readers say where you are.
  useEffect(() => {
    const site = `${BRAND.product} · ${BRAND.studio}`;
    document.title = notFound
      ? `Page not found · ${site}`
      : privacy
      ? `Privacy · ${site}`
      : activeTool
      ? `${activeTool.name} · ${site}`
      : allPage
        ? `${allPage.cat ? `${allPage.cat} tools` : 'All tools'} · ${site}`
        : site;
  }, [activeTool, allPage, notFound, privacy]);

  return (
    <div className="app-shell">
      <a
        href="#main-content"
        className="skip-link"
        onClick={(e) => {
          // A plain #main-content link would change the hash, which this app uses for routing.
          e.preventDefault();
          document.getElementById('main-content')?.focus();
        }}
      >
        Skip to main content
      </a>
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="btn btn-ghost btn-icon menu-btn"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Menu"
            aria-expanded={menuOpen}
            aria-controls="tool-nav"
          >
            <Menu size={18} />
          </button>
          <a href="/" className="brand-btn" onClick={(e) => { if (isModifiedClick(e)) return; e.preventDefault(); handleGoHome(); }}>
            <span className="brand-mark brand-mark-text">{BRAND.monogram}</span>
            <span className="brand-text">
              <span className="brand-studio">{BRAND.studio}</span>
              <span>{BRAND.product}</span>
            </span>
          </a>
          <span className="offline-badge" title="Tools run in your browser. What you paste is not uploaded anywhere.">
            Private
          </span>
        </div>

        {activeTool ? (
          <button
            type="button"
            className="search-trigger"
            onClick={() => setSearchOpen(true)}
            title="Jump to another tool (Ctrl+K)"
          >
            <Search size={15} />
            <span className="search-trigger-text">Search tools...</span>
            <kbd className="kbd">Ctrl+K</kbd>
          </button>
        ) : (
          <span />
        )}

        <div className="topbar-right">
          <button
            type="button"
            className={`btn btn-ghost btn-sm all-tools-btn ${allPage && !activeTool ? 'is-active' : ''}`}
            onClick={() => handleOpenAll()}
            title="Every tool on one page, with search"
          >
            <LayoutGrid size={16} />
            <span className="all-tools-btn-text">All tools</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => setAboutOpen(true)}
            title="About"
            aria-label="About"
          >
            <Info size={17} />
          </button>
<ThemeToggle />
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
          onOpenAll={() => handleOpenAll()}
          isHome={!activeTool && !allPage && !notFound && !privacy}
          isAll={!activeTool && !!allPage}
          mobileOpen={menuOpen}
          onCloseMobile={() => setMenuOpen(false)}
        />

        <main id="main-content" className="main-content" tabIndex={-1}>
          {activeTool ? (
            <div className="tool-container">
              <div className="tool-header">
                <div>
                  <div className="tool-nav">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm tool-back"
                      onClick={() => {
                        if (cameFrom?.kind === 'home') handleGoHome();
                        else handleOpenAll(cameFrom?.kind === 'all' ? cameFrom.cat : activeTool.category);
                      }}
                    >
                      <ArrowLeft size={15} />
                      {cameFrom?.kind === 'home'
                        ? 'Back to Home'
                        : cameFrom?.kind === 'all'
                          ? `Back to ${cameFrom.cat ?? 'All tools'}`
                          : `All ${activeTool.category} tools`}
                    </button>
                    <button
                      type="button"
                      className="tool-breadcrumb"
                      style={categoryStyle(activeTool.category)}
                      onClick={() => handleOpenAll(activeTool.category)}
                      title={`See all ${activeTool.category} tools`}
                    >
                      {(() => {
                        const Icon = getCategoryMeta(activeTool.category).icon;
                        return <Icon size={13} />;
                      })()}
                      <span>{activeTool.category}</span>
                    </button>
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

              <LoadedToolView key={activeTool.id} summary={activeTool} />
            </div>
          ) : (
            allPage ? (
              <AllToolsView
                sections={sections}
                category={allPage.cat}
                query={allQuery}
                onQueryChange={setAllQuery}
                onCategoryChange={handleOpenAll}
                onSelectTool={handleSelectTool}
                onHome={handleGoHome}
              />
            ) : privacy ? (
              <PrivacyView onSelectTool={handleSelectTool} />
            ) : notFound ? (
              <div className="not-found" role="alert">
                <h1 className="tool-title">Page not found</h1>
                <p className="tool-description">
                  There is no tool at <code>{notFound}</code>. It may have been renamed. Search for it, or{' '}
                  <a href={allPath(null)} onClick={(e) => { if (isModifiedClick(e)) return; e.preventDefault(); handleOpenAll(null); }}>
                    browse all tools
                  </a>
                  .
                </p>
              </div>
            ) : (
              <HomeView sections={sections} favourites={favourites} recent={recent} onSelectTool={handleSelectTool} onOpenAll={handleOpenAll} />
            )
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
        onOpenPrivacy={() => {
          setAboutOpen(false);
          navigate(PRIVACY_PATH);
        }}
      />
    </div>
  );
}
