// Import your utilities (adjust path as needed)
import { requestYieldCallback, debounce, scheduler } from './utilities.js';

class TabsContainer extends HTMLElement {
  connectedCallback() {
    this.tabTitles = Array.from(this.querySelectorAll('.tab-panel__title'));
    this.panels = Array.from(this.querySelectorAll('.tab-panel'));

    this.style.setProperty('--tab-count', this.panels.length);

    // Debounce hash changes to avoid rapid re-triggers
    this._boundHashChangeHandler = debounce(this.#handleHashChange.bind(this), 100);

    this.#setInitialActiveTab();
    this.#addEventListeners();

    window.addEventListener('hashchange', this._boundHashHandler);
  }

  #handleHashChange() {
    const hash = location.hash.slice(1);
    if (hash && this.#isValidTabId(hash)) {
      this.#activateTab(hash);
    }
  }

  #setInitialActiveTab() {
    const hash = location.hash.slice(1);
    if (hash && this.#isValidTabId(hash)) {
      this.#activateTab(hash);
      return;
    }

    // Check for server-rendered active panel
    const activePanel = this.panels.find(p => p.hasAttribute('active'));
    if (activePanel) {
      const tabId = activePanel.id.replace('tab-panel-', '');
      if (this.#isValidTabId(tabId)) {
        this.#activateTab(tabId);
        return;
      }
    }

    // Fallback: activate first tab
    if (this.tabTitles[0]) {
      const firstId = this.tabTitles[0].getAttribute('aria-controls').replace('tab-panel-', '');
      this.#activateTab(firstId);
    }
  }

  #isValidTabId(tabId) {
    return this.panels.some(panel => panel.id === `tab-panel-${tabId}`);
  }

  #addEventListeners() {
    this.tabTitles.forEach((title, index) => {

      title.style.setProperty('--tab-index', index);

      title.addEventListener('click', () => {
        console.log('Setting --tab-index', index, 'on', title);
        const tabId = title.getAttribute('aria-controls').replace('tab-panel-', '');
        this.#activateTab(tabId);
      });

      title.addEventListener('keydown', (e) => {
        const titles = this.tabTitles;
        const index = titles.indexOf(title);
        let nextIndex = -1;

        switch (e.key) {
          case 'ArrowRight':
            nextIndex = (index + 1) % titles.length;
            break;
          case 'ArrowLeft':
            nextIndex = (index - 1 + titles.length) % titles.length;
            break;
          case 'Home':
            nextIndex = 0;
            break;
          case 'End':
            nextIndex = titles.length - 1;
            break;
          default:
            return;
        }

        e.preventDefault();
        const nextTitle = titles[nextIndex];
        nextTitle.focus();

        const tabId = nextTitle.getAttribute('aria-controls').replace('tab-panel-', '');
        this.#activateTab(tabId);
      });
    });
  }

  #activateTab(tabId) {
    const panelId = `tab-panel-${tabId}`;

    // --- 🔹 Render-Critical: Update UI (must happen now) ---
    this.tabTitles.forEach((title) => {
      const isSelected = title.getAttribute('aria-controls') === panelId;

      title.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      title.setAttribute('tabindex', isSelected ? '0' : '-1');
    });

    this.panels.forEach((panel) => {
      if (panel.id === panelId) {
        panel.setAttribute('active', '');
      } else {
        panel.removeAttribute('active');
      }
    });

    // --- ⚡ Non-Critical: Yielded Tasks (don't block next frame) ---

    // Update history (non-visual)
    requestYieldCallback(() => {
      history.replaceState({}, '', `#${tabId}`);
    });

    // Optional: Schedule analytics or side effects
    scheduler.schedule(() => {
      // Example: Track tab view
      // Theme.event?.dispatch('tab_view', { tab_id: tabId });
    });
  }

  disconnectedCallback() {
    if (this._boundHashHandler) {
      window.removeEventListener('hashchange', this._boundHashHandler);
    }
    // Cancel debounce on teardown
    this._boundHashHandler?.cancel?.();
  }
}

if (!customElements.get('tabs-container')) {
  customElements.define('tabs-container', TabsContainer);
}