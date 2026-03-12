// /components/countdown-timer.js

import { Component } from '@theme/component';
import { requestYieldCallback, onAnimationEnd, prefersReducedMotion } from '@theme/utilities';

/**
 * @element countdown-timer
 * @fires countdown-finished - When the countdown reaches zero
 *
 * @attr {string} ends-at - Required ISO 8601 datetime string
 * @attr {boolean} paused - Pauses the timer (useful for SSR/hydration)
 * @attr {string} expiration-behavior - "none" or "hide" (removes parent section)
 *
 * @slot label - Optional label before the timer
 * @slot days - Customize "Days" label
 * @slot hours - Hrs
 * @slot minutes - Mins
 * @slot seconds - Secs
 */
export class CountdownTimer extends Component {
  static get observedAttributes() {
    return ['ends-at', 'paused', 'expiration-behavior'];
  }

  constructor() {
    super();
    this._interval = null;
    this._endTime = null;
    this._observer = null;
  }

  connectedCallback() {
    super.connectedCallback();

    this._parseEndTime();
    this._setupIntersectionObserver();
    this._updateDisplay();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;

    if (name === 'ends-at') {
      this._parseEndTime();
      this._restartTimer();
    } else if (name === 'paused') {
      this._restartTimer();
    } else if (name === 'expiration-behavior') {
      // No immediate action
    }
  }

  updatedCallback() {
    // Re-init after section reload
    this._parseEndTime();
    this._restartTimer();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._stopTimer();
    this._observer?.disconnect();
  }

  // --- Private Methods ---

  _parseEndTime() {
    const isoString = this.getAttribute('ends-at');
    if (!isoString) {
      console.warn('<countdown-timer> missing required `ends-at` attribute');
      return;
    }

    const date = new Date(isoString);
    if (isNaN(date.getTime())) {
      console.error('<countdown-timer> invalid date format:', isoString);
      return;
    }

    this._endTime = date;
  }

  _restartTimer() {
    this._stopTimer();

    const isPaused = this.hasAttribute('paused');
    const isVisible = this._isVisible ?? true;

    if (!isPaused && isVisible) {
      this._startTimer();
    }
  }

  _startTimer() {
    if (this._interval || !this._endTime) return;

    this._updateDisplay(); // Immediate update

    this._interval = setInterval(() => {
      this._updateDisplay();
    }, 1000);
  }

  _stopTimer() {
    if (this._interval) {
      clearInterval(this._interval);
      this._interval = null;
    }
  }

  _setupIntersectionObserver() {
    this._observer = new IntersectionObserver(
      (entries) => {
        const isIntersecting = entries.some((e) => e.isIntersecting);
        this._isVisible = isIntersecting;

        if (isIntersecting && !this.hasAttribute('paused')) {
          this._startTimer();
        } else {
          this._stopTimer();
        }
      },
      { rootMargin: '500px' }
    );

    this._observer.observe(this);
  }

  async _updateDisplay() {
    const now = new Date();
    const diff = this._endTime - now;

    if (diff <= 0) {
      this._stopTimer();

      // Handle expiration behavior
      if (this.getAttribute('expiration-behavior') === 'hide') {
        const section = this.closest('.shopify-section');
        if (section) {
          // Animate out before removing
                          if (!prefersReducedMotion()) {
                            const anim = this.animate(
                              { opacity: [1, 0], transform: ['translateY(0)', 'translateY(-10px)'] },
                              { duration: 300, easing: 'ease-out' }
                            );

                            await onAnimationEnd(anim);
                          }

          section.remove();
        }
      }

      this.dispatchEvent(new CustomEvent('countdown-finished', {
        bubbles: true,
        composed: true
      }));
      return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    this._setTime(days, hours, minutes, seconds);
  }

  _setTime(days, hours, minutes, seconds) {
    const updateWithYield = (refName, value) => {
      const el = this.refs[refName];
      if (!el) return;

      const newValue = value.toString().padStart(2, '0');
      const oldValue = el.textContent || '00';

      if (newValue !== oldValue) {
        // Trigger visual update in next microtask to avoid layout thrashing
        requestYieldCallback(() => {
          el.textContent = newValue;
        });
      }
    };

    updateWithYield('daysValue', days);
    updateWithYield('hoursValue', hours);
    updateWithYield('minutesValue', minutes);
    updateWithYield('secondsValue', seconds);

    // Hide/show days unit and separator based on whether days is 0
    const daysValue = this.refs.daysValue;
    if (daysValue) {
      const daysUnit = daysValue.closest('.unit');
      const daysSeparator = daysUnit?.nextElementSibling;
      
      requestYieldCallback(() => {
        if (days === 0) {
          if (daysUnit) daysUnit.style.display = 'none';
          if (daysSeparator && daysSeparator.textContent.trim() === ':') {
            daysSeparator.style.display = 'none';
          }
        } else {
          if (daysUnit) daysUnit.style.display = '';
          if (daysSeparator && daysSeparator.textContent.trim() === ':') {
            daysSeparator.style.display = '';
          }
        }
      });
    }

    // Update CSS for styling
    this.style.setProperty('--countdown-days', days);
    this.style.setProperty('--countdown-hours', hours);
    this.style.setProperty('--countdown-minutes', minutes);
    this.style.setProperty('--countdown-seconds', seconds);
  }
}

if (!customElements.get('countdown-timer')) {
  customElements.define('countdown-timer', CountdownTimer);
}