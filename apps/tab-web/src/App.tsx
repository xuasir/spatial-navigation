import { ConsoleUIProvider, Focusable, FocusScope, useConsoleUI } from '@spatial-navigation/react'
import { useEffect } from 'react'

interface TabItem {
  id: string
  label: string
}

interface CardItem {
  id: string
  title: string
  subtitle: string
}

const primaryTabs: TabItem[] = [
  { id: 'primary-home', label: 'Home' },
  { id: 'primary-store', label: 'Store' },
  { id: 'primary-cloud', label: 'Cloud' },
  { id: 'primary-library', label: 'Library' },
]

const secondaryTabs: TabItem[] = [
  { id: 'secondary-all', label: 'All Games' },
  { id: 'secondary-installed', label: 'Installed' },
  { id: 'secondary-multiplayer', label: 'Multiplayer' },
  { id: 'secondary-rpg', label: 'RPG' },
]

const cards: CardItem[] = [
  { id: 'card-01', title: 'Neon Drift', subtitle: 'Racing' },
  { id: 'card-02', title: 'Ashen Keep', subtitle: 'Action RPG' },
  { id: 'card-03', title: 'Dust Circuit', subtitle: 'Shooter' },
  { id: 'card-04', title: 'Skyline Ops', subtitle: 'Strategy' },
  { id: 'card-05', title: 'Titan Forge', subtitle: 'Adventure' },
  { id: 'card-06', title: 'Night Relay', subtitle: 'Stealth' },
  { id: 'card-07', title: 'Storm Atlas', subtitle: 'Open World' },
  { id: 'card-08', title: 'Mirage Protocol', subtitle: 'Co-op' },
]

function DebugPanel() {
  const { state, runtime } = useConsoleUI()

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.altKey || event.metaKey || event.ctrlKey) {
        return
      }

      if (event.key === 'q') {
        event.preventDefault()
        runtime.setInputMode('keyboard')
        runtime.dispatch({ type: 'TAB_NAV', level: 'primary', dir: 'prev' })
      }
      else if (event.key === 'e') {
        event.preventDefault()
        runtime.setInputMode('keyboard')
        runtime.dispatch({ type: 'TAB_NAV', level: 'primary', dir: 'next' })
      }
      else if (event.key === 'z') {
        event.preventDefault()
        runtime.setInputMode('keyboard')
        runtime.dispatch({ type: 'TAB_NAV', level: 'secondary', dir: 'prev' })
      }
      else if (event.key === 'c') {
        event.preventDefault()
        runtime.setInputMode('keyboard')
        runtime.dispatch({ type: 'TAB_NAV', level: 'secondary', dir: 'next' })
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [runtime])

  return (
    <section className="debug-panel">
      <h2>Tab Navigation Debug</h2>
      <p>Gamepad: LB/RB switch primary tabs, LT/RT switch secondary tabs.</p>
      <p>Keyboard helper: `Q/E` for primary, `Z/C` for secondary.</p>
      <div className="status-row">
        <span>
          Focused:
          {' '}
          {state.focusedNodeId ?? 'none'}
        </span>
        <span>
          Input Mode:
          {' '}
          {state.inputMode}
        </span>
      </div>
      <div className="trigger-row">
        <button type="button" onClick={() => runtime.dispatch({ type: 'TAB_NAV', level: 'primary', dir: 'prev' })}>Primary Prev</button>
        <button type="button" onClick={() => runtime.dispatch({ type: 'TAB_NAV', level: 'primary', dir: 'next' })}>Primary Next</button>
        <button type="button" onClick={() => runtime.dispatch({ type: 'TAB_NAV', level: 'secondary', dir: 'prev' })}>Secondary Prev</button>
        <button type="button" onClick={() => runtime.dispatch({ type: 'TAB_NAV', level: 'secondary', dir: 'next' })}>Secondary Next</button>
      </div>
    </section>
  )
}

export default function App() {
  return (
    <ConsoleUIProvider className="tab-demo-shell" inputSources={{ keyboard: true, gamepad: true }}>
      <FocusScope id="tab-demo" defaultFocusId="primary-home">
        <main className="layout">
          <header className="hero">
            <h1>Two-Level Tab Navigation Demo</h1>
            <p>Use arrows to move in content grid. Use LB/RB and LT/RT to jump between tab levels.</p>
          </header>

          <section className="tab-section">
            <h3>Primary Tabs</h3>
            <div className="tab-row">
              {primaryTabs.map((tab, index) => (
                <Focusable
                  key={tab.id}
                  id={tab.id}
                  as="button"
                  className="focusable tab-item primary"
                  tabLevel="primary"
                  index={{ order: index }}
                  neighbors={{
                    left: primaryTabs[index - 1]?.id,
                    right: primaryTabs[index + 1]?.id,
                    down: secondaryTabs[Math.min(index, secondaryTabs.length - 1)]?.id,
                  }}
                >
                  {tab.label}
                </Focusable>
              ))}
            </div>
          </section>

          <section className="tab-section">
            <h3>Secondary Tabs</h3>
            <div className="tab-row">
              {secondaryTabs.map((tab, index) => (
                <Focusable
                  key={tab.id}
                  id={tab.id}
                  as="button"
                  className="focusable tab-item secondary"
                  tabLevel="secondary"
                  index={{ order: 10 + index }}
                  neighbors={{
                    left: secondaryTabs[index - 1]?.id,
                    right: secondaryTabs[index + 1]?.id,
                    up: primaryTabs[Math.min(index, primaryTabs.length - 1)]?.id,
                    down: cards[index]?.id,
                  }}
                >
                  {tab.label}
                </Focusable>
              ))}
            </div>
          </section>

          <section className="grid-section">
            <h3>Content Grid</h3>
            <div className="card-grid">
              {cards.map((item, index) => {
                const col = index % 4
                const row = Math.floor(index / 4)
                return (
                  <Focusable
                    key={item.id}
                    id={item.id}
                    as="button"
                    className="focusable game-card"
                    index={{ row, col, order: 100 + index }}
                    neighbors={{
                      up: row === 0 ? secondaryTabs[col]?.id : cards[index - 4]?.id,
                      down: cards[index + 4]?.id,
                      left: col > 0 ? cards[index - 1]?.id : undefined,
                      right: col < 3 ? cards[index + 1]?.id : undefined,
                    }}
                  >
                    <strong>{item.title}</strong>
                    <span>{item.subtitle}</span>
                  </Focusable>
                )
              })}
            </div>
          </section>

          <DebugPanel />
        </main>
      </FocusScope>
    </ConsoleUIProvider>
  )
}
