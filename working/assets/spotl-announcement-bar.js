import { Component } from '@theme/component';

/**
 * Announcement banner custom element that allows fading between content.
 * Spotlight customization of Horizon 3.4.0 announcement-bar.js.
 * Adds:
 *   - Close button handler (removes sticky, persists dismissal for 24h via localStorage)
 *   - Sets --announcement-bar-height and --header-announcement-is-sticky CSS vars on connect
 *   - Restores close state from localStorage on connect (hides bar if closed within 24h)
 *
 * @typedef {object} Refs
 * @property {HTMLElement} slideshowContainer
 * @property {HTMLElement[]} [slides]
 * @property {HTMLButtonElement} [previous]
 * @property {HTMLButtonElement} [next]
 *
 * @extends {Component<Refs>}
 */
export class AnnouncementBar extends Component {
  #current = 0;

  /**
   * The interval ID for automatic playback.
   * @type {number|undefined}
   */
  #interval = undefined;

  static STORAGE_KEY = 'announcementBarClosed';

  connectedCallback() {
    super.connectedCallback();

    // Check if the bar should be hidden (closed within last 24 hours)
    if (this.constructor.hasBeenClosedRecently()) {
      this.#hidePermanently();
      return;
    }

    // Set CSS variables so sticky header can offset correctly
    const bar = this.closest('#header-announcements');
    if (bar?.hasAttribute('sticky')) {
      document.documentElement.style.setProperty('--header-announcement-is-sticky', '1');
      document.documentElement.style.setProperty('--announcement-bar-height', `${bar.offsetHeight}px`);
    }

    // Wire up close button
    const closeButton = bar?.querySelector('.announcement-bar__close');
    if (closeButton) {
      closeButton.addEventListener('click', () => {
        this.#hidePermanently();
        localStorage.setItem(this.constructor.STORAGE_KEY, Date.now().toString());
      }, { once: true });
    }

    this.addEventListener('mouseenter', this.suspend);
    this.addEventListener('mouseleave', this.resume);
    document.addEventListener('visibilitychange', this.#handleVisibilityChange);

    this.play();
  }

  disconnectedCallback() {
    super.disconnectedCallback();

    this.suspend();
    this.removeEventListener('mouseenter', this.suspend);
    this.removeEventListener('mouseleave', this.resume);
    document.removeEventListener('visibilitychange', this.#handleVisibilityChange);
  }

  /**
   * Remove sticky behaviour and update CSS vars.
   */
  #hidePermanently() {
    const bar = this.closest('#header-announcements');
    if (bar) {
      bar.removeAttribute('sticky');
    }
    document.documentElement.style.setProperty('--header-announcement-is-sticky', '0');
  }

  next() {
    this.current += 1;
  }

  previous() {
    this.current -= 1;
  }

  play(interval = this.autoplayInterval) {
    if (!this.autoplay) return;

    this.paused = false;
    this.suspend();

    this.#interval = setInterval(() => {
      if (this.matches(':hover') || document.hidden) return;
      this.next();
    }, interval);
  }

  pause() {
    this.paused = true;
    this.suspend();
  }

  get paused() {
    return this.hasAttribute('paused');
  }

  set paused(paused) {
    this.toggleAttribute('paused', paused);
  }

  suspend() {
    clearInterval(this.#interval);
    this.#interval = undefined;
  }

  resume() {
    if (!this.autoplay || this.paused) return;
    this.pause();
    this.play();
  }

  get autoplay() {
    return Boolean(this.autoplayInterval);
  }

  get autoplayInterval() {
    const interval = this.getAttribute('autoplay');
    const value = parseInt(`${interval}`, 10);
    if (Number.isNaN(value)) return undefined;
    return value * 1000;
  }

  get current() {
    return this.#current;
  }

  set current(current) {
    this.#current = current;

    let relativeIndex = current % (this.refs.slides ?? []).length;
    if (relativeIndex < 0) {
      relativeIndex += (this.refs.slides ?? []).length;
    }

    this.refs.slides?.forEach((slide, index) => {
      slide.setAttribute('aria-hidden', `${index !== relativeIndex}`);
    });
  }

  #handleVisibilityChange = () => (document.hidden ? this.pause() : this.resume());

  /**
   * Returns true if the bar was dismissed within the last 24 hours.
   * @returns {boolean}
   */
  static hasBeenClosedRecently() {
    const closedTimeStr = localStorage.getItem(this.STORAGE_KEY);
    if (!closedTimeStr) return false;

    const closedTime = parseInt(closedTimeStr, 10);
    const twentyFourHours = 24 * 60 * 60 * 1000;
    return Date.now() - closedTime < twentyFourHours;
  }
}

if (!customElements.get('announcement-bar-component')) {
  customElements.define('announcement-bar-component', AnnouncementBar);
}
