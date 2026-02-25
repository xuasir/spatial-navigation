<script setup lang="ts">
import { ConsoleUIProvider, Focusable, FocusScope, useConsoleUI } from '@spatial-navigation/vue'
import { defineComponent, h, ref } from 'vue'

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

const isMenuOpen = ref(false)
const menuSourceId = ref<string>('')

function openMenu(nodeId: string): void {
  menuSourceId.value = nodeId
  isMenuOpen.value = true
}

function closeMenu(): void {
  isMenuOpen.value = false
}

const FocusStatus = defineComponent({
  name: 'FocusStatus',
  setup() {
    const { state } = useConsoleUI()

    return () => h(
      'div',
      {
        'class': 'focus-status',
        'aria-live': 'polite',
      },
      [
        h('span', { class: 'focus-status-label' }, 'Focused'),
        h('span', { class: 'focus-status-value' }, state.value.focusedNodeId ?? 'none'),
      ],
    )
  },
})
</script>

<template>
  <ConsoleUIProvider
    class="console-ui-shell"
    :input-sources="{ gamepad: true, keyboard: true }"
    :spatial-navigation="{ secondaryAxisWeight: 10 }"
  >
    <FocusScope id="dashboard" default-focus-id="search-bar">
      <div class="scene-glow" aria-hidden="true" />

      <aside class="sidebar" aria-label="Sidebar">
        <div class="sidebar-top">
          <div class="brand-orb" />
        </div>

        <div class="sidebar-actions">
          <Focusable
            v-for="(item, index) in sidebarItems"
            :id="item.id"
            :key="item.id"
            as="button"
            class="focusable nav-item"
            :on-menu="() => openMenu(item.id)"
            :neighbors="{
              up: sidebarItems[index - 1]?.id,
              down: sidebarItems[index + 1]?.id,
              right: 'search-bar',
            }"
          >
            <span class="nav-glyph">{{ item.glyph }}</span>
            <span class="nav-label">{{ item.label }}</span>
          </Focusable>
        </div>

        <Focusable
          id="nav-profile"
          as="button"
          class="focusable nav-item nav-profile"
          :on-menu="() => openMenu('nav-profile')"
          :neighbors="{ up: 'nav-store', right: 'search-bar' }"
        >
          <span class="nav-glyph">◌</span>
          <span class="nav-label">Profile</span>
        </Focusable>
      </aside>

      <main class="content">
        <header class="topbar">
          <Focusable
            id="search-bar"
            as="button"
            class="focusable search-pill"
            :on-menu="() => openMenu('search-bar')"
            :neighbors="{ left: 'nav-home', down: jumpBackIn[0].id }"
          >
            Search for games, add-ons, and more
          </Focusable>
          <div class="topbar-meta">
            12:44 AM
          </div>
        </header>

        <FocusStatus />

        <section class="section-block">
          <h2 class="section-title">
            Jump back in
          </h2>
          <div class="card-row">
            <Focusable
              v-for="(game, index) in jumpBackIn"
              :id="game.id"
              :key="game.id"
              as="button"
              class="focusable game-card"
              :on-menu="() => openMenu(game.id)"
              :neighbors="{
                left: jumpBackIn[index - 1]?.id,
                right: jumpBackIn[index + 1]?.id,
                up: 'search-bar',
                down: index < 2 ? featured[0].id : featured[1].id,
              }"
            >
              <img :src="game.image" :alt="game.title" loading="lazy">
              <div class="game-meta">
                <strong>{{ game.title }}</strong>
                <span>{{ game.subtitle }}</span>
              </div>
            </Focusable>
          </div>
        </section>

        <section class="section-block">
          <h2 class="section-title">
            Featured
          </h2>
          <div class="feature-grid">
            <Focusable
              v-for="(item, index) in featured"
              :id="item.id"
              :key="item.id"
              as="button"
              :class="`focusable feature-card feature-card-${index}`"
              :on-menu="() => openMenu(item.id)"
              :neighbors="{
                up: jumpBackIn[index + 1]?.id ?? jumpBackIn[0].id,
                left: index === 1 ? featured[0].id : 'nav-store',
                right: index === 0 ? featured[1].id : undefined,
              }"
            >
              <img :src="item.image" :alt="item.title" loading="lazy">
              <div class="feature-meta">
                <strong>{{ item.title }}</strong>
                <span>{{ item.subtitle }}</span>
              </div>
            </Focusable>
          </div>
        </section>
      </main>

      <FocusScope id="quick-menu" :active="isMenuOpen" trap restore-focus default-focus-id="menu-action-open">
        <div v-if="isMenuOpen" class="menu-overlay">
          <div class="menu-panel">
            <h3 class="menu-title">
              Quick Menu
            </h3>
            <p class="menu-subtitle">
              Source: {{ menuSourceId }}
            </p>
            <div class="menu-actions">
              <Focusable
                id="menu-action-open"
                as="button"
                class="focusable menu-item"
                :on-back="closeMenu"
                :on-menu="closeMenu"
                :neighbors="{ down: 'menu-action-favorite' }"
              >
                Open Details
              </Focusable>
              <Focusable
                id="menu-action-favorite"
                as="button"
                class="focusable menu-item"
                :on-back="closeMenu"
                :on-menu="closeMenu"
                :neighbors="{ up: 'menu-action-open', down: 'menu-action-close' }"
              >
                Add to Favorites
              </Focusable>
              <Focusable
                id="menu-action-close"
                as="button"
                class="focusable menu-item"
                :on-confirm="closeMenu"
                :on-back="closeMenu"
                :on-menu="closeMenu"
                :neighbors="{ up: 'menu-action-favorite' }"
              >
                Close Menu
              </Focusable>
            </div>
          </div>
        </div>
      </FocusScope>
    </FocusScope>
  </ConsoleUIProvider>
</template>
