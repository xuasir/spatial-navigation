import { ConsoleUIProvider, Focusable, FocusScope, useConsoleUI } from '@spatial-navigation/react'

interface GameCard {
  id: string
  title: string
  subtitle: string
  image: string
}

const jumpBackIn: GameCard[] = [
  {
    id: 'game-dark-ages',
    title: 'The Dark Ages',
    subtitle: 'Game Pass',
    image: 'https://images.unsplash.com/photo-1627856013091-fed6e4e30025?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'game-blockverse',
    title: 'Blockverse',
    subtitle: 'Cloud Ready',
    image: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'game-tomb-runner',
    title: 'Tomb Runner',
    subtitle: 'Installed',
    image: 'https://images.unsplash.com/photo-1579373903781-fd5c0c30c4cd?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'game-halo-frontier',
    title: 'Halo Frontier',
    subtitle: 'Game Pass',
    image: 'https://images.unsplash.com/photo-1640955014216-75201056c829?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'game-gear-squad',
    title: 'Gear Squad',
    subtitle: 'Owned',
    image: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=800&q=80',
  },
]

const featured: GameCard[] = [
  {
    id: 'feature-battlefield',
    title: 'Battlefield 2042',
    subtitle: 'Available with Game Pass',
    image: 'https://images.unsplash.com/photo-1548686304-89d188a80029?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'feature-play-anywhere',
    title: 'Xbox Play Anywhere',
    subtitle: 'Buy once, play anywhere',
    image: 'https://images.unsplash.com/photo-1547394765-185e1e68f34e?auto=format&fit=crop&w=1200&q=80',
  },
]

const sidebarItems = [
  { id: 'nav-home', label: 'Home', glyph: '⌂' },
  { id: 'nav-library', label: 'Library', glyph: '▦' },
  { id: 'nav-pass', label: 'Game Pass', glyph: '◎' },
  { id: 'nav-cloud', label: 'Cloud', glyph: '☁' },
  { id: 'nav-store', label: 'Store', glyph: '⌁' },
]

function FocusStatus() {
  const { state } = useConsoleUI()
  return (
    <div className="focus-status" aria-live="polite">
      <span className="focus-status-label">Focused</span>
      <span className="focus-status-value">{state.focusedNodeId ?? 'none'}</span>
    </div>
  )
}

function AppShell() {
  return (
    <ConsoleUIProvider
      className="console-ui-shell"
      inputSources={{ gamepad: true, keyboard: true }}
      spatialNavigation={{ secondaryAxisWeight: 10 }}
    >
      <FocusScope id="dashboard" defaultFocusId="search-bar">
        <div className="scene-glow" aria-hidden="true" />

        <aside className="sidebar" aria-label="Sidebar">
          <div className="sidebar-top">
            <div className="brand-orb" />
          </div>

          <div className="sidebar-actions">
            {sidebarItems.map((item) => {
              const upId = sidebarItems[sidebarItems.findIndex(it => it.id === item.id) - 1]?.id
              const downId = sidebarItems[sidebarItems.findIndex(it => it.id === item.id) + 1]?.id
              return (
                <Focusable
                  key={item.id}
                  id={item.id}
                  as="button"
                  className="focusable nav-item"
                  neighbors={{
                    up: upId,
                    down: downId,
                    right: 'search-bar',
                  }}
                >
                  <span className="nav-glyph">{item.glyph}</span>
                  <span className="nav-label">{item.label}</span>
                </Focusable>
              )
            })}
          </div>

          <Focusable id="nav-profile" as="button" className="focusable nav-item nav-profile" neighbors={{ up: 'nav-store', right: 'search-bar' }}>
            <span className="nav-glyph">◌</span>
            <span className="nav-label">Profile</span>
          </Focusable>
        </aside>

        <main className="content">
          <header className="topbar">
            <Focusable id="search-bar" as="button" className="focusable search-pill" neighbors={{ left: 'nav-home', down: jumpBackIn[0].id }}>
              Search for games, add-ons, and more
            </Focusable>
            <div className="topbar-meta">12:44 AM</div>
          </header>

          <FocusStatus />

          <section className="section-block">
            <h2 className="section-title">Jump back in</h2>
            <div className="card-row">
              {jumpBackIn.map((game, index) => (
                <Focusable
                  key={game.id}
                  id={game.id}
                  as="button"
                  className="focusable game-card"
                  neighbors={{
                    left: jumpBackIn[index - 1]?.id,
                    right: jumpBackIn[index + 1]?.id,
                    up: 'search-bar',
                    down: index < 2 ? featured[0].id : featured[1].id,
                  }}
                >
                  <img src={game.image} alt={game.title} loading="lazy" />
                  <div className="game-meta">
                    <strong>{game.title}</strong>
                    <span>{game.subtitle}</span>
                  </div>
                </Focusable>
              ))}
            </div>
          </section>

          <section className="section-block">
            <h2 className="section-title">Featured</h2>
            <div className="feature-grid">
              {featured.map((item, index) => (
                <Focusable
                  key={item.id}
                  id={item.id}
                  as="button"
                  className={`focusable feature-card feature-card-${index}`}
                  neighbors={{
                    up: jumpBackIn[index + 1]?.id ?? jumpBackIn[0].id,
                    left: index === 1 ? featured[0].id : 'nav-store',
                    right: index === 0 ? featured[1].id : undefined,
                  }}
                >
                  <img src={item.image} alt={item.title} loading="lazy" />
                  <div className="feature-meta">
                    <strong>{item.title}</strong>
                    <span>{item.subtitle}</span>
                  </div>
                </Focusable>
              ))}
            </div>
          </section>
        </main>
      </FocusScope>
    </ConsoleUIProvider>
  )
}

export default AppShell
