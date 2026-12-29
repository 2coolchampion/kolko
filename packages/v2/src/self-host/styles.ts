/* Kolko v2.0 Self-Hosted Outliner Studio — Pure CSS Design System
 * OpenAI/ChatGPT monochrome surfaces, 1px hairlines, crisp editorial Blue accent.
 * Supports Light & Dark ([data-theme="dark"]). Zero Tailwind dependency.
 */

export const styles = `/* ==========================================================================
   Design Tokens — Monochrome Surfaces + Blue Accent (Light & Dark)
   ========================================================================== */

:root,
[data-theme='light'] {
  --bg-canvas: #f8f9fa;
  --bg-surface: #ffffff;
  --bg-subtle: #f3f4f6;
  --bg-hover: rgba(15, 23, 42, 0.04);
  --bg-elevated: #ffffff;

  --text-primary: #0f172a;
  --text-secondary: #525d6d;
  --text-muted: #7c8796;
  --text-inverse: #ffffff;

  --border-subtle: rgba(15, 23, 42, 0.08);
  --border-strong: rgba(15, 23, 42, 0.16);

  --accent: #2563eb;
  --accent-hover: #1d4ed8;
  --accent-tint: rgba(37, 99, 235, 0.08);
  --accent-ring: rgba(37, 99, 235, 0.35);

  --danger: #b42318;
  --danger-bg: rgba(180, 35, 24, 0.08);
  --valid: #15803d;
  --valid-bg: rgba(21, 128, 61, 0.09);
  --warn: #b45309;
  --warn-bg: rgba(180, 83, 9, 0.09);

  --highlight-bg: rgba(37, 99, 235, 0.14);

  --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.04);
  --shadow-md: 0 6px 20px rgba(15, 23, 42, 0.08);
  --shadow-float: 0 12px 36px rgba(15, 23, 42, 0.14);

  --radius-xs: 4px;
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --radius-pill: 9999px;

  --font-sans: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  --font-mono: ui-monospace, 'SFMono-Regular', Menlo, Monaco, Consolas, monospace;

  color-scheme: light;
}

[data-theme='dark'] {
  --bg-canvas: #14171c;
  --bg-surface: #1b1f26;
  --bg-subtle: #232830;
  --bg-hover: rgba(255, 255, 255, 0.05);
  --bg-elevated: #222730;

  --text-primary: #edf1f7;
  --text-secondary: #a0aab8;
  --text-muted: #707b8a;
  --text-inverse: #0f172a;

  --border-subtle: rgba(255, 255, 255, 0.08);
  --border-strong: rgba(255, 255, 255, 0.16);

  --accent: #60a5fa;
  --accent-hover: #93c5fd;
  --accent-tint: rgba(96, 165, 250, 0.12);
  --accent-ring: rgba(96, 165, 250, 0.45);

  --danger: #f87171;
  --danger-bg: rgba(248, 113, 113, 0.13);
  --valid: #4ade80;
  --valid-bg: rgba(74, 222, 128, 0.12);
  --warn: #fbbf24;
  --warn-bg: rgba(251, 191, 36, 0.12);

  --highlight-bg: rgba(96, 165, 250, 0.18);

  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.28);
  --shadow-md: 0 8px 24px rgba(0, 0, 0, 0.42);
  --shadow-float: 0 14px 40px rgba(0, 0, 0, 0.56);

  color-scheme: dark;
}

*,
*::before,
*::after {
  box-sizing: border-box;
  min-width: 0;
}

html,
body,
#root {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--bg-canvas);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}

button,
input,
select,
textarea {
  font: inherit;
  color: inherit;
}

button {
  cursor: pointer;
}

button:focus-visible,
input:focus-visible,
select:focus-visible,
textarea:focus-visible {
  outline: 2px solid var(--accent-ring);
  outline-offset: 1px;
}

.mono {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

/* ==========================================================================
   Shared Primitives (.ko-*)
   ========================================================================== */

.ko-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 30px;
  padding: 0 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-size: 12.5px;
  font-weight: 500;
  white-space: nowrap;
  transition: background 120ms ease, border-color 120ms ease, color 120ms ease;
}

.ko-btn:hover:not(:disabled) {
  background: var(--bg-subtle);
  border-color: var(--border-strong);
}

.ko-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

.ko-btn-primary {
  background: var(--accent);
  color: var(--text-inverse);
  border-color: transparent;
}

.ko-btn-primary:hover:not(:disabled) {
  background: var(--accent-hover);
  border-color: transparent;
}

.ko-btn-ghost {
  background: transparent;
  border-color: transparent;
}

.ko-btn-ghost:hover:not(:disabled) {
  background: var(--bg-hover);
  border-color: transparent;
}

.ko-btn-danger {
  color: var(--danger);
}

.ko-btn-danger:hover:not(:disabled) {
  background: var(--danger-bg);
  border-color: rgba(180, 35, 24, 0.25);
}

.ko-btn-icon {
  width: 28px;
  height: 28px;
  padding: 0;
}

.ko-btn-pill {
  border-radius: var(--radius-pill);
}

.ko-input,
.ko-select,
.ko-textarea {
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-size: 13px;
  transition: border-color 120ms ease;
}

.ko-input,
.ko-select {
  height: 30px;
  padding: 0 9px;
}

.ko-textarea {
  width: 100%;
  padding: 8px 10px;
  resize: vertical;
  line-height: 1.5;
}

.ko-input:focus,
.ko-select:focus,
.ko-textarea:focus {
  border-color: var(--border-strong);
}

.ko-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-subtle);
  color: var(--text-primary);
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.35;
  white-space: nowrap;
}

.ko-pill-muted {
  color: var(--text-secondary);
  background: transparent;
}

@keyframes koHighlightPulse {
  0% {
    background: var(--highlight-bg);
    box-shadow: 0 0 0 2px var(--accent-ring);
  }
  70% {
    background: var(--highlight-bg);
    box-shadow: 0 0 0 1px var(--accent-ring);
  }
  100% {
    background: transparent;
    box-shadow: none;
  }
}

.ko-highlight-flash {
  animation: koHighlightPulse 1.6s ease-out;
  border-radius: var(--radius-sm);
}

/* ==========================================================================
   Shell & Centered Push-Split Stage (.vs-*)
   ========================================================================== */

.vs-shell {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  background: var(--bg-canvas);
  color: var(--text-primary);
  overflow: hidden;
}

.vs-header {
  flex: 0 0 auto;
  display: grid;
  grid-template-columns: minmax(140px, 1fr) minmax(240px, 460px) minmax(140px, 1fr);
  align-items: center;
  gap: 16px;
  height: 54px;
  padding: 0 20px;
  background: var(--bg-canvas);
  border-bottom: 1px solid var(--border-subtle);
  z-index: 20;
}

.vs-header-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.vs-header-center {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-width: 0;
}

.vs-header-right {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  min-width: 0;
}

.vs-brand {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: none;
  background: transparent;
  padding: 4px 6px;
  margin-left: -6px;
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  font-size: 14.5px;
  font-weight: 600;
  letter-spacing: -0.02em;
  white-space: nowrap;
}

.vs-brand:hover {
  background: var(--bg-hover);
}

.vs-brand-dot {
  width: 8px;
  height: 8px;
  border-radius: var(--radius-pill);
  background: var(--accent);
  flex: 0 0 auto;
}

.vs-op-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 8px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-muted);
  font-family: var(--font-mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.vs-status-dot {
  width: 6px;
  height: 6px;
  border-radius: var(--radius-pill);
  background: var(--text-muted);
  flex: 0 0 auto;
}

.vs-status-dot--valid {
  background: var(--valid);
}

.vs-status-dot--invalid {
  background: var(--danger);
}

.vs-status-dot--stale {
  background: var(--warn);
}

.vs-status-dot--running {
  background: var(--accent);
}

.vs-lens-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 8px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--accent-ring);
  background: var(--accent-tint);
  color: var(--accent);
  font-size: 11px;
  font-weight: 500;
  white-space: nowrap;
}

.vs-lens-pill-clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  padding: 0;
  border: none;
  border-radius: var(--radius-pill);
  background: transparent;
  color: inherit;
  opacity: 0.75;
}

.vs-lens-pill-clear:hover {
  opacity: 1;
  background: var(--accent-tint);
}

.vs-body {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
  display: flex;
  justify-content: center;
  padding: 14px 20px 0;
}

.vs-stage {
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  border-radius: 12px 12px 0 0;
  border: 1px solid var(--border-subtle);
  border-bottom: none;
  background: var(--bg-surface);
  box-shadow: var(--shadow-sm);
  transition: max-width 200ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.vs-stage--solo {
  max-width: 880px;
}

.vs-stage--split {
  max-width: 1320px;
}

.vs-outliner-pane {
  flex: 1 1 0;
  min-width: 0;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: var(--bg-surface);
}

.vs-inspector-pane {
  flex: 0 0 auto;
  width: 430px;
  max-width: 52%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  display: flex;
  border-left: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  animation: vsInspectorIn 160ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.vs-inspector-pane > .ui-inspector {
  width: 100%;
  max-width: 100%;
  height: 100%;
  border-left: none;
}

@keyframes vsInspectorIn {
  from {
    opacity: 0;
    transform: translateX(10px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.vs-toast {
  position: fixed;
  left: 20px;
  bottom: 20px;
  z-index: 900;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 12px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-subtle);
  background: var(--bg-elevated);
  color: var(--text-primary);
  font-size: 12px;
  font-weight: 500;
  box-shadow: var(--shadow-md);
  pointer-events: none;
  animation: vsToastIn 150ms ease-out;
}

.vs-toast--error {
  border-color: var(--danger);
  color: var(--danger);
}

.vs-toast-dot {
  width: 6px;
  height: 6px;
  border-radius: var(--radius-pill);
  background: var(--accent);
}

.vs-toast--error .vs-toast-dot {
  background: var(--danger);
}

@keyframes vsToastIn {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.vs-boot-error {
  max-width: 520px;
  margin: 12vh auto;
  padding: 20px 24px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  box-shadow: var(--shadow-md);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.vs-boot-error h1 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.vs-boot-error p {
  margin: 0;
  color: var(--text-secondary);
  font-size: 13px;
}

@media (max-width: 860px) {
  .vs-header {
    grid-template-columns: auto 1fr auto;
    padding: 0 12px;
    gap: 8px;
  }
  .vs-op-badge {
    display: none;
  }
  .vs-body {
    padding: 10px 10px 0;
  }
  .vs-inspector-pane {
    max-width: 56%;
  }
}

/* ==========================================================================
   Universal Outliner Explorer (.og-*)
   ========================================================================== */

.og-root {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: var(--bg-surface);
  color: var(--text-primary);
  position: relative;
}

/* Sticky non-scrolling Path Rail */
.og-rail {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 12px;
  min-height: 38px;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
  position: relative;
  z-index: 20;
}

.og-rail-left {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex: 1;
}

.og-rail-right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.og-back-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 7px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-size: 11.5px;
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background 120ms ease, color 120ms ease, border-color 120ms ease;
}

.og-back-btn:hover {
  background: var(--bg-subtle);
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.og-rail-nav {
  display: flex;
  align-items: center;
  gap: 2px;
  min-width: 0;
  flex: 1;
  overflow: visible;
}

.og-rail-placeholder {
  font-size: 11.5px;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.og-rail-sep {
  color: var(--text-muted);
  flex-shrink: 0;
  opacity: 0.7;
}

.og-rail-ellipsis {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 11px;
  color: var(--text-muted);
  padding: 0 3px;
  flex-shrink: 0;
}

.og-crumb {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-width: 0;
  max-width: 210px;
}

.og-crumb-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  max-width: 100%;
  padding: 2px 6px;
  border-radius: var(--radius-xs);
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-secondary);
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.3;
  transition: background 120ms ease, color 120ms ease, border-color 120ms ease;
}

.og-crumb-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.og-crumb-btn--active {
  background: var(--bg-surface);
  border-color: var(--border-subtle);
  color: var(--text-primary);
  font-weight: 600;
}

.og-crumb-depth {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 10px;
  color: var(--text-muted);
  flex-shrink: 0;
}

.og-crumb-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.og-crumb-caret {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 20px;
  border-radius: var(--radius-xs);
  border: none;
  background: transparent;
  color: var(--text-muted);
  flex-shrink: 0;
  padding: 0;
  transition: background 120ms ease, color 120ms ease;
}

.og-crumb-caret:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.og-crumb-menu {
  position: absolute;
  left: 0;
  top: calc(100% + 4px);
  z-index: 60;
  width: 260px;
  max-height: 280px;
  overflow-y: auto;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--bg-elevated);
  box-shadow: var(--shadow-md);
  padding: 4px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.og-crumb-menu-header {
  flex-shrink: 0;
  padding: 4px 8px 5px;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-muted);
  border-bottom: 1px solid var(--border-subtle);
  margin-bottom: 2px;
}

.og-crumb-menu-item {
  display: block;
  flex-shrink: 0;
  width: 100%;
  min-height: 30px;
  line-height: 1.35;
  text-align: left;
  padding: 6px 10px;
  border-radius: var(--radius-xs);
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: background 120ms ease, color 120ms ease;
}

.og-crumb-menu-item:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.og-crumb-menu-item--current {
  background: var(--accent-tint);
  color: var(--text-primary);
  font-weight: 600;
}

/* Sliding Window Badge */
.og-window-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 7px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-muted);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 10.5px;
  white-space: nowrap;
}

.og-window-badge--shifted {
  border-color: var(--border-strong);
  background: var(--accent-tint);
  color: var(--text-primary);
}

.og-window-badge-shift {
  opacity: 0.78;
}

@media (max-width: 720px) {
  .og-window-badge {
    display: none;
  }
}

/* Rail Action Buttons & View/Grouping/Lens Filter Popover */
.og-new-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 26px;
  padding: 0 8px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-size: 11.5px;
  font-weight: 500;
  white-space: nowrap;
  transition: background 120ms ease, color 120ms ease, border-color 120ms ease;
}

.og-new-btn:hover {
  background: var(--bg-subtle);
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.og-popover-root {
  position: relative;
  flex-shrink: 0;
}

.og-popover-trigger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 8px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-size: 11.5px;
  font-weight: 500;
  white-space: nowrap;
  transition: background 120ms ease, color 120ms ease, border-color 120ms ease;
}

.og-popover-trigger:hover {
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.og-popover-trigger--active {
  border-color: var(--border-strong);
  background: var(--bg-elevated);
  color: var(--text-primary);
}

.og-filter-ratio {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 10px;
  font-weight: 600;
  line-height: 1;
  padding: 2px 5px;
  border-radius: var(--radius-xs);
  background: var(--accent);
  color: var(--text-inverse);
}

.og-popover {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  z-index: 60;
  width: 336px;
  max-width: calc(100vw - 24px);
  border-radius: var(--radius-md);
  border: 1px solid var(--border-strong);
  background: var(--bg-elevated);
  box-shadow: var(--shadow-float);
  overflow: hidden;
}

.og-popover-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
}

.og-popover-title {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text-primary);
}

.og-popover-close {
  width: 22px;
  height: 22px;
  border-radius: var(--radius-xs);
  border: none;
  background: transparent;
  color: var(--text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
}

.og-popover-close:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.og-popover-body {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 460px;
  overflow-y: auto;
}

.og-popover-divider {
  height: 1px;
  background: var(--border-subtle);
}

.og-popover-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.og-section-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.og-section-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 10.5px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-muted);
}

.og-section-hint {
  font-family: var(--font-mono);
  font-size: 10.5px;
  color: var(--text-muted);
}

/* Subgraph Lenses */
.og-lens-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.og-lens-row {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  padding: 6px 8px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
  transition: border-color 120ms ease, background 120ms ease;
}

.og-lens-row:hover {
  border-color: var(--border-strong);
  background: var(--bg-subtle);
}

.og-lens-row--active {
  border-color: var(--accent);
  background: var(--accent-tint);
}

.og-lens-apply {
  flex: 1;
  min-width: 0;
  text-align: left;
  border: none;
  background: transparent;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.og-lens-name-line {
  display: flex;
  align-items: center;
  gap: 6px;
}

.og-lens-name {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary);
}

.og-lens-count {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 10px;
  color: var(--text-muted);
}

.og-lens-desc {
  font-size: 11px;
  line-height: 1.35;
  color: var(--text-secondary);
}

.og-lens-inspect {
  width: 22px;
  height: 22px;
  border-radius: var(--radius-xs);
  border: none;
  background: transparent;
  color: var(--text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  padding: 0;
}

.og-lens-inspect:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

/* Ordering Toggle */
.og-mode-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.og-mode-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
  color: var(--text-secondary);
  font-size: 11.5px;
  font-weight: 500;
  transition: background 120ms ease, color 120ms ease, border-color 120ms ease;
}

.og-mode-btn:hover {
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.og-mode-btn--active {
  border-color: var(--accent);
  background: var(--accent);
  color: var(--text-inverse);
}

.og-checkbox-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 9px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
  color: var(--text-secondary);
  font-size: 11.5px;
  cursor: pointer;
}

.og-checkbox-row input {
  accent-color: var(--accent);
  cursor: pointer;
}

.og-sort-options {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.og-sort-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 500;
  transition: background 120ms ease, color 120ms ease, border-color 120ms ease;
}

.og-sort-chip:hover {
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.og-sort-chip--active {
  border-color: var(--border-strong);
  background: var(--accent-tint);
  color: var(--text-primary);
  font-weight: 600;
}

/* Searchable Relation List */
.og-inline-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
}

.og-link-btn {
  border: none;
  background: transparent;
  padding: 0;
  color: var(--text-secondary);
  text-decoration: underline;
  text-underline-offset: 2px;
  font-size: 11px;
}

.og-link-btn:hover {
  color: var(--text-primary);
}

.og-search-wrap {
  position: relative;
}

.og-search-icon {
  position: absolute;
  left: 8px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  pointer-events: none;
}

.og-search-input {
  width: 100%;
  height: 30px;
  padding: 0 9px 0 28px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
  color: var(--text-primary);
  font-size: 12px;
  outline: none;
}

.og-search-input::placeholder {
  color: var(--text-muted);
}

.og-search-input:focus {
  border-color: var(--border-strong);
}

.og-rel-list {
  max-height: 176px;
  overflow-y: auto;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
}

.og-rel-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 9px;
  border: none;
  border-bottom: 1px solid var(--border-subtle);
  background: transparent;
  text-align: left;
  transition: background 120ms ease;
}

.og-rel-item:last-child {
  border-bottom: none;
}

.og-rel-item:hover {
  background: var(--bg-hover);
}

.og-rel-left {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.og-checkbox-box {
  width: 14px;
  height: 14px;
  border-radius: 3px;
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--text-inverse);
}

.og-checkbox-box--checked {
  border-color: var(--accent);
  background: var(--accent);
}

.og-rel-name {
  font-size: 12px;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.og-rel-tree-badge {
  font-family: var(--font-mono);
  font-size: 9.5px;
  color: var(--text-muted);
  padding: 1px 4px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  flex-shrink: 0;
}

.og-rel-count {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 10.5px;
  color: var(--text-muted);
  flex-shrink: 0;
}

.og-rel-empty {
  padding: 12px;
  text-align: center;
  font-size: 11.5px;
  color: var(--text-muted);
}

/* Scroll Viewport (ONLY this region scrolls) */
.og-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding-bottom: 28px;
}

.og-list {
  display: flex;
  flex-direction: column;
}

.og-empty {
  padding: 36px 20px;
  text-align: center;
  color: var(--text-muted);
  font-size: 13px;
}

/* Inline Create Row */
.og-create-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--accent-tint);
}

.og-create-input {
  flex: 1;
  min-width: 140px;
  height: 28px;
  padding: 0 8px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-size: 13px;
  outline: none;
}

.og-create-input:focus {
  border-color: var(--accent);
}

.og-create-context {
  font-family: var(--font-mono);
  font-size: 10.5px;
  color: var(--text-muted);
  white-space: nowrap;
  flex-shrink: 0;
}

.og-create-confirm {
  height: 26px;
  padding: 0 9px;
  border-radius: var(--radius-xs);
  border: none;
  background: var(--accent);
  color: var(--text-inverse);
  font-size: 11.5px;
  font-weight: 500;
  flex-shrink: 0;
}

.og-create-confirm:hover {
  background: var(--accent-hover);
}

.og-create-cancel {
  width: 24px;
  height: 24px;
  border-radius: var(--radius-xs);
  border: none;
  background: transparent;
  color: var(--text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  padding: 0;
}

.og-create-cancel:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

/* Tree Rows & Guides */
.og-row {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-right: 12px;
  border-bottom: 1px solid var(--border-subtle);
  user-select: none;
  transition: padding-left 180ms ease, background-color 120ms ease;
}

.og-row:hover {
  background: var(--bg-hover);
}

.og-row--cursor {
  background: var(--accent-tint);
}

.og-row--cursor:hover {
  background: var(--accent-tint);
}

.og-row--cursor::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 2.5px;
  background: var(--accent);
  pointer-events: none;
}

.og-density-compact .og-row {
  padding-top: 3px;
  padding-bottom: 3px;
  min-height: 28px;
}

.og-density-comfortable .og-row {
  padding-top: 6px;
  padding-bottom: 6px;
  min-height: 34px;
}

.og-density-spacious .og-row {
  padding-top: 9px;
  padding-bottom: 9px;
  min-height: 42px;
}

.og-guides {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  display: flex;
  pointer-events: none;
}

.og-guide-shifted {
  height: 100%;
  border-right: 2px dashed var(--border-strong);
  opacity: 0.45;
  flex-shrink: 0;
}

.og-guide-line {
  height: 100%;
  border-right: 1px solid var(--border-subtle);
  flex-shrink: 0;
}

.og-row-left {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  flex: 1;
}

.og-level-pill {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 9.5px;
  line-height: 1.2;
  padding: 1px 4px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
  color: var(--text-muted);
  flex-shrink: 0;
}

.og-chevron-slot {
  width: 20px;
  height: 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.og-chevron-btn {
  width: 20px;
  height: 20px;
  border-radius: var(--radius-xs);
  border: none;
  background: transparent;
  color: var(--text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  transition: background 120ms ease, color 120ms ease;
}

.og-chevron-btn:hover {
  background: var(--bg-subtle);
  color: var(--text-primary);
}

.og-leaf-dot {
  width: 4px;
  height: 4px;
  border-radius: 9999px;
  background: var(--text-muted);
  opacity: 0.4;
}

.og-dir-badge {
  font-family: var(--font-mono);
  font-size: 10.5px;
  line-height: 1.3;
  color: var(--text-muted);
  background: var(--bg-canvas);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  padding: 1px 5px;
  white-space: nowrap;
  flex-shrink: 0;
}

.og-title-wrap {
  display: inline-flex;
  min-width: 0;
  max-width: 100%;
}

.og-title-wrap--editing {
  flex: 1;
  min-width: 180px;
}

.og-title {
  color: var(--text-primary);
  font-weight: 500;
  word-break: break-word;
  cursor: text;
}

.og-title--root {
  font-weight: 600;
}

.og-title--match {
  text-decoration: underline;
  text-decoration-color: var(--accent);
  text-underline-offset: 3px;
}

.og-density-compact .og-title {
  font-size: 12.5px;
}

.og-density-comfortable .og-title {
  font-size: 13.5px;
}

.og-density-spacious .og-title {
  font-size: 14px;
}

.og-title-input {
  width: 100%;
  min-width: 160px;
  padding: 2px 6px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 500;
  outline: none;
}

.og-title-input:focus {
  border-color: var(--accent);
}

/* Right zone: Value-only Pills (hover reveals Role: Value) + Hover Icon Strip */
.og-row-right {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex-shrink: 0;
  max-width: 46%;
}

.og-pills {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
}

.og-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-subtle);
  color: var(--text-primary);
  font-weight: 500;
  line-height: 1.3;
  white-space: nowrap;
  transition: background 120ms ease, border-color 120ms ease;
}

.og-pill:hover,
.og-pill:focus-visible {
  border-color: var(--border-strong);
  background: var(--bg-surface);
}

.og-density-compact .og-pill {
  padding: 1px 5px;
  font-size: 10.5px;
}

.og-density-comfortable .og-pill {
  padding: 2px 6px;
  font-size: 11px;
}

.og-density-spacious .og-pill {
  padding: 2px 7px;
  font-size: 11.5px;
}

.og-pill-role {
  display: none;
  color: var(--text-muted);
  font-weight: 400;
}

.og-pill:hover .og-pill-role,
.og-pill:focus-visible .og-pill-role {
  display: inline;
}

.og-pill-more {
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: transparent;
  color: var(--text-muted);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  padding: 1px 5px;
  font-size: 10.5px;
  white-space: nowrap;
}

.og-pill-more:hover {
  background: var(--bg-subtle);
  color: var(--text-primary);
}

.og-row-tail {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  min-width: 78px;
  flex-shrink: 0;
}

.og-edge-count {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 11px;
  color: var(--text-muted);
  white-space: nowrap;
  transition: opacity 130ms ease;
}

.og-edge-count-dim {
  opacity: 0.55;
}

.og-hover-strip {
  position: absolute;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--bg-elevated);
  box-shadow: var(--shadow-sm);
  opacity: 0;
  pointer-events: none;
  transition: opacity 130ms ease;
}

.og-row:hover .og-edge-count,
.og-row:focus-within .og-edge-count {
  opacity: 0;
}

.og-row:hover .og-hover-strip,
.og-row:focus-within .og-hover-strip {
  opacity: 1;
  pointer-events: auto;
}

.og-hover-btn {
  width: 22px;
  height: 22px;
  border-radius: var(--radius-xs);
  border: none;
  background: transparent;
  color: var(--text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  transition: background 120ms ease, color 120ms ease;
}

.og-hover-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

/* Relation Container Divider Rows */
.og-container-row {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 12px;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
  cursor: pointer;
  user-select: none;
  transition: padding-left 180ms ease, background-color 120ms ease;
}

.og-container-row:hover {
  background: var(--bg-hover);
}

.og-container-row--cursor {
  background: var(--accent-tint);
}

.og-container-label {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 11px;
  color: var(--text-secondary);
}

.og-container-glyph {
  opacity: 0.72;
}

.og-container-name {
  font-weight: 500;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.og-container-count {
  color: var(--text-muted);
}

.og-container-state {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--text-muted);
}

/* Virtual Orphans Section */
.og-orphans-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 7px 12px;
  border: none;
  border-top: 1px solid var(--border-subtle);
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
  color: var(--text-secondary);
  font-size: 11.5px;
  font-weight: 500;
  text-align: left;
  margin-top: 8px;
  transition: background 120ms ease, color 120ms ease;
}

.og-orphans-header:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.og-orphans-left {
  display: flex;
  align-items: center;
  gap: 6px;
}

.og-orphans-count {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 10.5px;
  color: var(--text-muted);
}

.og-orphans-hint {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--text-muted);
}

/* ==========================================================================
   UniversalInspector Shell (.ui-*)
   ========================================================================== */

.ui-inspector {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 390px;
  max-width: 100%;
  flex: 0 0 auto;
  background: var(--bg-surface);
  color: var(--text-primary);
  border-left: 1px solid var(--border-subtle);
  overflow: hidden;
  font-size: 13px;
}

.ui-header {
  position: sticky;
  top: 0;
  z-index: 4;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 14px 11px;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  flex-shrink: 0;
}

.ui-nav-strip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 0 8px;
  margin-bottom: 2px;
  border-bottom: 1px solid var(--border-subtle);
  min-width: 0;
}

.ui-back-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 7px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-subtle);
  color: var(--text-primary);
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background 120ms ease, border-color 120ms ease, color 120ms ease;
}

.ui-back-btn:hover {
  border-color: var(--accent-ring);
  background: var(--accent-tint);
  color: var(--accent);
}

.ui-breadcrumbs {
  display: flex;
  align-items: center;
  gap: 2px;
  min-width: 0;
  flex: 1 1 auto;
  overflow: hidden;
}

.ui-crumb-group {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  min-width: 0;
  flex-shrink: 1;
}

.ui-crumb-group:first-child {
  flex-shrink: 2;
}

.ui-crumb-sep {
  color: var(--text-muted);
  flex-shrink: 0;
  opacity: 0.7;
}

.ui-crumb-ellipsis {
  color: var(--text-muted);
  font-size: 11px;
  padding: 0 2px;
  user-select: none;
  flex-shrink: 0;
}

.ui-crumb {
  max-width: 112px;
  padding: 1px 4px;
  border: none;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: background 120ms ease, color 120ms ease;
}

button.ui-crumb:hover {
  background: var(--bg-hover);
  color: var(--accent);
}

.ui-crumb--current {
  color: var(--text-primary);
  font-weight: 600;
  cursor: default;
}

.ui-header-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.ui-header-badges {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex-wrap: wrap;
}

.ui-kind-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-subtle);
  color: var(--text-secondary);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 600;
  text-transform: lowercase;
  letter-spacing: 0.01em;
}

.ui-root-toggle {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 6px;
  border-radius: var(--radius-xs);
  color: var(--text-secondary);
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  user-select: none;
  transition: background 120ms ease, color 120ms ease;
}

.ui-root-toggle:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.ui-root-toggle input[type='checkbox'] {
  width: 13px;
  height: 13px;
  margin: 0;
  accent-color: var(--accent);
  cursor: pointer;
}

.ui-header-actions {
  display: flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}

.ui-delete-confirm {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 4px 2px 8px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--danger);
  background: var(--danger-bg);
  font-size: 11.5px;
  color: var(--danger);
}

.ui-delete-confirm-btn {
  height: 22px;
  padding: 0 7px;
  border-radius: var(--radius-xs);
  border: none;
  background: var(--danger);
  color: var(--text-inverse);
  font-size: 11px;
  font-weight: 600;
}

.ui-delete-cancel-btn {
  height: 22px;
  padding: 0 5px;
  border-radius: var(--radius-xs);
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 11px;
}

.ui-delete-cancel-btn:hover {
  color: var(--text-primary);
}

.ui-title-input {
  width: calc(100% + 12px);
  padding: 4px 6px;
  margin: 0 -6px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-primary);
  font-size: 16px;
  font-weight: 600;
  letter-spacing: -0.015em;
  line-height: 1.3;
  transition: border-color 120ms ease, background 120ms ease;
}

.ui-title-input:hover {
  background: var(--bg-hover);
}

.ui-title-input:focus {
  outline: none;
  background: var(--bg-canvas);
  border-color: var(--accent-ring);
}

.ui-body {
  flex: 1 1 auto;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 12px 14px 28px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.ui-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ui-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--border-subtle);
}

.ui-section-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.ui-section-count {
  font-family: var(--font-mono);
  font-size: 10.5px;
  font-weight: 500;
  color: var(--text-muted);
  background: var(--bg-subtle);
  padding: 1px 5px;
  border-radius: var(--radius-pill);
}

.ui-empty-note {
  margin: 0;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  border: 1px dashed var(--border-subtle);
  color: var(--text-muted);
  font-size: 12px;
}

.ui-missing {
  padding: 28px 18px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  color: var(--text-secondary);
}

/* Reified Binary Link Card */
.ui-reified-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 11px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
}

.ui-field-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.ui-field-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 500;
  color: var(--text-secondary);
}

.ui-predicate-controls {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.ui-predicate-controls .ko-select {
  flex: 1 1 150px;
  font-family: var(--font-mono);
  font-size: 12px;
}

.ui-inline-link-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 7px;
  border-radius: var(--radius-xs);
  border: 1px solid transparent;
  background: transparent;
  color: var(--accent);
  font-size: 11.5px;
  font-weight: 500;
  white-space: nowrap;
  transition: background 120ms ease, border-color 120ms ease;
}

.ui-inline-link-btn:hover {
  background: var(--accent-tint);
  border-color: var(--accent-ring);
}

.ui-binary-endpoints {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.ui-arrow-sep {
  color: var(--text-muted);
  font-size: 13px;
  flex-shrink: 0;
  cursor: help;
}

.ui-node-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  padding: 4px 8px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-size: 12.5px;
  font-weight: 500;
  text-align: left;
  transition: border-color 120ms ease, background 120ms ease;
}

.ui-node-chip:hover {
  border-color: var(--accent-ring);
  background: var(--accent-tint);
}

.ui-node-chip-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ui-add-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
}

.ui-add-box-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.ui-add-box-row > .ko-input,
.ui-add-box-row > .ko-select {
  flex: 1 1 0;
  min-width: 0;
  height: 28px;
  font-size: 12px;
}

.ui-slots-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.ui-slot-row {
  display: grid;
  grid-template-columns: minmax(76px, 108px) minmax(0, 1fr) auto;
  align-items: center;
  gap: 6px;
}

.ui-slot-key {
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Dynamic Payload Properties CRUD */
.ui-props-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ui-prop-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px 8px;
  margin: 0 -8px;
  border-radius: var(--radius-sm);
  transition: background 120ms ease;
}

.ui-prop-row:hover {
  background: var(--bg-hover);
}

.ui-prop-row--inline {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.ui-prop-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.ui-prop-key {
  font-family: var(--font-mono);
  font-size: 11.5px;
  font-weight: 500;
  color: var(--text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ui-prop-head-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.ui-prop-bool-label {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  cursor: pointer;
  user-select: none;
  font-size: 12.5px;
  color: var(--text-primary);
}

.ui-prop-bool-label input[type='checkbox'] {
  width: 14px;
  height: 14px;
  margin: 0;
  accent-color: var(--accent);
  cursor: pointer;
}

.ui-prop-input {
  width: 100%;
  height: 29px;
  padding: 0 8px;
  font-size: 12.5px;
}

.ui-prop-textarea {
  font-size: 12.5px;
  min-height: 68px;
  background: var(--bg-canvas);
}

.ui-prop-textarea--mono {
  font-family: var(--font-mono);
  font-size: 12px;
}

.ui-prop-error {
  margin: 0;
  font-size: 11px;
  color: var(--danger);
}

.ui-ref-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 2px;
}

.ui-mini-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: none;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--text-muted);
  flex-shrink: 0;
  transition: background 120ms ease, color 120ms ease;
}

.ui-mini-icon-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.ui-mini-icon-btn--danger:hover {
  background: var(--danger-bg);
  color: var(--danger);
}

.ui-mini-text-btn {
  height: 22px;
  padding: 0 6px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 500;
}

.ui-mini-text-btn:hover {
  color: var(--text-primary);
  border-color: var(--border-strong);
}

.ui-mini-text-btn--accent {
  background: var(--accent);
  color: var(--text-inverse);
  border-color: transparent;
}

.ui-mini-text-btn--accent:hover {
  background: var(--accent-hover);
  color: var(--text-inverse);
}

.ui-tags-wrap {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  padding: 6px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
}

.ui-tag-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 6px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--text-primary);
}

.ui-tag-remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  padding: 0;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: var(--text-muted);
}

.ui-tag-remove:hover {
  background: var(--danger-bg);
  color: var(--danger);
}

.ui-tag-input {
  flex: 1 1 80px;
  min-width: 72px;
  height: 22px;
  padding: 0 4px;
  border: none;
  background: transparent;
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--text-primary);
}

.ui-tag-input:focus {
  outline: none;
}

.ui-add-prop-form {
  display: grid;
  grid-template-columns: minmax(80px, 112px) minmax(0, 1fr) auto;
  align-items: center;
  gap: 6px;
  padding-top: 6px;
  border-top: 1px dashed var(--border-subtle);
}

.ui-add-prop-form .ko-input {
  height: 28px;
  font-size: 12px;
}

.ui-add-prop-key {
  font-family: var(--font-mono);
}

/* Relationships Section */
.ui-rel-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.ui-rel-group-label {
  font-size: 10.5px;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin-top: 4px;
}

.ui-rel-row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 6px;
  margin: 0 -6px;
  border-radius: var(--radius-sm);
  transition: background 120ms ease;
}

.ui-rel-row:hover {
  background: var(--bg-hover);
}

.ui-pred-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 6px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-subtle);
  color: var(--text-secondary);
  font-family: var(--font-mono);
  font-size: 11px;
  white-space: nowrap;
  flex-shrink: 0;
  transition: border-color 120ms ease, background 120ms ease, color 120ms ease;
}

button.ui-pred-chip:hover {
  border-color: var(--accent-ring);
  background: var(--accent-tint);
  color: var(--accent);
}

.ui-rel-dir {
  color: var(--text-muted);
  font-size: 12px;
  flex-shrink: 0;
  width: 14px;
  text-align: center;
  cursor: help;
}

.ui-rel-target {
  flex: 1 1 auto;
  min-width: 0;
  padding: 2px 4px;
  border: none;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--text-primary);
  font-size: 12.5px;
  font-weight: 500;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ui-rel-target:hover {
  color: var(--accent);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.ui-rel-actions {
  display: inline-flex;
  align-items: center;
  gap: 1px;
  flex-shrink: 0;
  opacity: 0.45;
  transition: opacity 120ms ease;
}

.ui-rel-row:hover .ui-rel-actions,
.ui-rel-row:focus-within .ui-rel-actions {
  opacity: 1;
}

/* Searchable Node Picker */
.ui-picker {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
}

.ui-picker-input {
  width: 100%;
  height: 28px;
  padding: 0 8px 0 26px;
  font-size: 12px;
}

.ui-picker-icon {
  position: absolute;
  left: 8px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  pointer-events: none;
}

.ui-picker-dropdown {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 4px);
  z-index: 60;
  max-height: 196px;
  overflow-y: auto;
  padding: 4px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--bg-elevated);
  box-shadow: var(--shadow-md);
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.ui-picker-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 5px 7px;
  border: none;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--text-primary);
  font-size: 12px;
  text-align: left;
}

.ui-picker-option:hover,
.ui-picker-option--active {
  background: var(--accent-tint);
}

.ui-picker-option-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
}

.ui-picker-option-meta {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--text-muted);
  flex-shrink: 0;
}

.ui-picker-empty {
  padding: 8px;
  font-size: 11.5px;
  color: var(--text-muted);
  text-align: center;
}

.ui-selected-target {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  width: 100%;
  height: 28px;
  padding: 0 4px 0 8px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--accent-ring);
  background: var(--accent-tint);
  font-size: 12px;
  font-weight: 500;
  color: var(--text-primary);
}

.ui-selected-target span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ui-create-link-toggle {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 7px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-size: 11.5px;
  font-weight: 500;
}

.ui-create-link-toggle:hover {
  color: var(--text-primary);
  border-color: var(--border-strong);
  background: var(--bg-subtle);
}

/* Quiet Collapsible Record Details Footer */
.ui-record-details {
  margin-top: 4px;
  border-top: 1px solid var(--border-subtle);
  padding-top: 10px;
}

.ui-record-details summary {
  cursor: pointer;
  list-style: none;
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  font-weight: 500;
  color: var(--text-muted);
  user-select: none;
}

.ui-record-details summary::-webkit-details-marker {
  display: none;
}

.ui-record-details summary:hover {
  color: var(--text-secondary);
}

.ui-record-chevron {
  transition: transform 140ms ease;
}

.ui-record-details[open] .ui-record-chevron {
  transform: rotate(90deg);
}

.ui-record-grid {
  display: grid;
  grid-template-columns: 82px minmax(0, 1fr);
  gap: 5px 10px;
  margin-top: 10px;
  padding: 9px 10px;
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  font-size: 11.5px;
}

.ui-record-label {
  color: var(--text-muted);
  font-family: var(--font-mono);
}

.ui-record-val {
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--text-secondary);
  font-family: var(--font-mono);
  word-break: break-all;
}

/* Quiet Bottom Routine Handoff Strip */
.ui-handoff-strip {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  border-top: 1px solid var(--border-subtle);
  background: var(--bg-subtle);
  font-size: 12px;
  color: var(--text-secondary);
}

.ui-handoff-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ui-handoff-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 26px;
  padding: 0 9px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-size: 11.5px;
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
  transition: border-color 120ms ease, color 120ms ease, background 120ms ease;
}

.ui-handoff-btn:hover {
  border-color: var(--accent-ring);
  background: var(--accent-tint);
  color: var(--accent);
}

/* ==========================================================================
   Command Palette (.cp-*) — Portaled z-index: 1000
   ========================================================================== */

.cp-trigger {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  max-width: 460px;
  height: 34px;
  padding: 0 10px 0 12px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-muted);
  font-size: 13px;
  text-align: left;
  box-shadow: var(--shadow-sm);
  transition: background 140ms ease, border-color 140ms ease, box-shadow 140ms ease, color 140ms ease;
}

.cp-trigger:hover {
  border-color: var(--border-strong);
  color: var(--text-secondary);
  box-shadow: var(--shadow-md);
}

.cp-trigger-icon {
  flex: 0 0 auto;
  color: var(--text-muted);
}

.cp-trigger-label {
  flex: 1 1 auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cp-trigger-lens-dot {
  flex: 0 0 auto;
  width: 6px;
  height: 6px;
  border-radius: var(--radius-pill);
  background: var(--accent);
}

.cp-trigger-keys {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.cp-kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 19px;
  padding: 0 5px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-subtle);
  color: var(--text-secondary);
  font-family: var(--font-mono);
  font-size: 10.5px;
  font-weight: 500;
  line-height: 1;
}

.cp-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 11vh 16px 24px;
  background: rgba(15, 23, 42, 0.28);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  animation: cpFadeIn 120ms ease-out;
}

[data-theme='dark'] .cp-backdrop {
  background: rgba(0, 0, 0, 0.52);
}

@keyframes cpFadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes cpPopIn {
  from {
    opacity: 0;
    transform: translateY(-6px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.cp-modal {
  width: 100%;
  max-width: 600px;
  max-height: min(74vh, 620px);
  display: flex;
  flex-direction: column;
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-strong);
  background: var(--bg-elevated);
  box-shadow: var(--shadow-float);
  overflow: hidden;
  animation: cpPopIn 140ms cubic-bezier(0.16, 1, 0.3, 1);
}

.cp-input-row {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--border-subtle);
}

.cp-input-icon {
  flex: 0 0 auto;
  color: var(--text-muted);
}

.cp-input {
  flex: 1 1 auto;
  border: none;
  background: transparent;
  color: var(--text-primary);
  font-size: 15px;
  line-height: 1.4;
  outline: none;
  padding: 2px 0;
}

.cp-input:focus-visible {
  outline: none;
}

.cp-input::placeholder {
  color: var(--text-muted);
}

.cp-clear-btn {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border: none;
  border-radius: var(--radius-pill);
  background: var(--bg-subtle);
  color: var(--text-secondary);
}

.cp-clear-btn:hover {
  background: var(--border-subtle);
  color: var(--text-primary);
}

.cp-body {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 6px;
}

.cp-section {
  padding: 4px 0;
}

.cp-section + .cp-section {
  margin-top: 2px;
  padding-top: 8px;
  border-top: 1px solid var(--border-subtle);
}

.cp-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 10px 5px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.cp-section-scope {
  font-weight: 500;
  text-transform: none;
  letter-spacing: 0;
  color: var(--text-secondary);
}

.cp-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-primary);
  text-align: left;
  cursor: pointer;
  transition: background 90ms ease;
}

.cp-item:hover,
.cp-item--active {
  background: var(--bg-hover);
}

.cp-item--active {
  background: var(--accent-tint);
}

.cp-item-icon {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: var(--radius-xs);
  background: var(--bg-subtle);
  color: var(--text-secondary);
}

.cp-item--active .cp-item-icon {
  background: var(--bg-surface);
  color: var(--accent);
}

.cp-item-icon--accent {
  color: var(--accent);
}

.cp-item-main {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  gap: 1px;
  overflow: hidden;
}

.cp-item-title-row {
  display: flex;
  align-items: center;
  gap: 7px;
  overflow: hidden;
}

.cp-item-title {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cp-item-desc {
  font-size: 12px;
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cp-item-tag {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  padding: 1px 6px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-subtle);
  color: var(--text-secondary);
  font-family: var(--font-mono);
  font-size: 10.5px;
  line-height: 1.4;
}

.cp-item-tag--active {
  border-color: var(--accent-ring);
  background: var(--accent-tint);
  color: var(--accent);
}

.cp-item-actions {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  opacity: 0.72;
  transition: opacity 100ms ease;
}

.cp-item:hover .cp-item-actions,
.cp-item--active .cp-item-actions {
  opacity: 1;
}

.cp-mini-btn {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 24px;
  padding: 0 7px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 500;
  white-space: nowrap;
}

.cp-mini-btn:hover {
  border-color: var(--border-strong);
  color: var(--text-primary);
  background: var(--bg-subtle);
}

.cp-mini-btn--icon {
  width: 24px;
  padding: 0;
  justify-content: center;
}

.cp-empty {
  padding: 28px 16px;
  text-align: center;
  color: var(--text-muted);
  font-size: 13px;
}

.cp-create-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
}

.cp-create-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.cp-create-title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-primary);
}

.cp-create-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.cp-create-field {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.cp-create-label {
  font-size: 11.5px;
  font-weight: 500;
  color: var(--text-secondary);
}

.cp-checkbox-row {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12.5px;
  color: var(--text-secondary);
  cursor: pointer;
  user-select: none;
}

.cp-create-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 6px;
  border-top: 1px solid var(--border-subtle);
}

.cp-footer {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 14px;
  border-top: 1px solid var(--border-subtle);
  background: var(--bg-subtle);
  font-size: 11.5px;
  color: var(--text-muted);
}

.cp-footer-hints {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.cp-hint {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

/* ==========================================================================
   Execution Runner Modal (.er-*) — Portaled z-index: 1100
   ========================================================================== */

.er-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1100;
  background: rgba(15, 23, 42, 0.42);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  animation: erFadeIn 140ms ease;
}

[data-theme='dark'] .er-backdrop {
  background: rgba(0, 0, 0, 0.58);
}

@keyframes erFadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.er-modal {
  width: min(760px, 100%);
  max-height: calc(100vh - 48px);
  display: flex;
  flex-direction: column;
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-strong);
  background: var(--bg-elevated);
  box-shadow: var(--shadow-float);
  overflow: hidden;
  animation: erPopIn 160ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

@keyframes erPopIn {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.er-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 15px 18px;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  flex-shrink: 0;
}

.er-header-left {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.er-kicker {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--font-mono);
  font-size: 10.5px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--accent);
}

.er-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.er-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: -0.015em;
  color: var(--text-primary);
}

.er-contract-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--accent-ring);
  background: var(--accent-tint);
  color: var(--accent);
  font-size: 11px;
  font-weight: 600;
}

.er-header-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.er-tabs {
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 0 18px;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
  flex-shrink: 0;
}

.er-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 12px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 12.5px;
  font-weight: 500;
  transition: color 120ms ease;
}

.er-tab:hover {
  color: var(--text-primary);
}

.er-tab--active {
  color: var(--accent);
  font-weight: 600;
}

.er-tab--active::after {
  content: '';
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 0;
  height: 2px;
  background: var(--accent);
  border-radius: 2px 2px 0 0;
}

.er-body {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.er-isolation-note {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 9px 11px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-subtle);
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.4;
}

.er-isolation-note code,
.er-body .ui-empty-note code {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-primary);
}

.er-section-label {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
  margin: 0 0 8px;
}

.er-routine-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.er-routine-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px 6px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  transition: border-color 120ms ease, background 120ms ease;
}

.er-routine-row:hover {
  border-color: var(--border-strong);
  background: var(--bg-subtle);
}

.er-routine-row--active {
  border-color: var(--accent-ring);
  background: var(--accent-tint);
}

.er-routine-select {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 2px 0;
  border: none;
  background: transparent;
  color: var(--text-primary);
  text-align: left;
}

.er-routine-title-line {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.er-routine-title {
  font-size: 13px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.er-routine-desc {
  font-size: 11.5px;
  color: var(--text-secondary);
  line-height: 1.35;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.er-routine-meta {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-muted);
  flex-shrink: 0;
}

.er-routine-inspect-btn {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 24px;
  padding: 0 7px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
  transition: border-color 120ms ease, color 120ms ease, background 120ms ease;
}

.er-routine-inspect-btn:hover {
  border-color: var(--accent-ring);
  background: var(--accent-tint);
  color: var(--accent);
}

/* Step Timeline */
.er-pipeline-card {
  padding: 14px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.er-pipeline-status-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.er-status-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: var(--radius-pill);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  border: 1px solid var(--border-subtle);
  background: var(--bg-subtle);
  color: var(--text-secondary);
}

.er-status-pill--running {
  border-color: var(--accent-ring);
  background: var(--accent-tint);
  color: var(--accent);
}

.er-status-pill--valid {
  border-color: rgba(21, 128, 61, 0.35);
  background: var(--valid-bg);
  color: var(--valid);
}

.er-status-pill--invalid {
  border-color: rgba(180, 35, 24, 0.35);
  background: var(--danger-bg);
  color: var(--danger);
}

.er-status-pill--stale {
  border-color: rgba(180, 83, 9, 0.35);
  background: var(--warn-bg);
  color: var(--warn);
}

.er-pipeline-track {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.er-step-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  position: relative;
  padding-bottom: 12px;
}

.er-step-item:last-child {
  padding-bottom: 0;
}

.er-step-rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 22px;
  flex-shrink: 0;
  position: relative;
}

.er-step-dot {
  width: 22px;
  height: 22px;
  border-radius: 9999px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-mono);
  font-size: 10.5px;
  font-weight: 600;
  border: 1.5px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-muted);
  z-index: 1;
  transition: all 150ms ease;
}

.er-step-dot--active {
  border-color: var(--accent);
  background: var(--accent-tint);
  color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-tint);
}

.er-step-dot--passed {
  border-color: var(--valid);
  background: var(--valid-bg);
  color: var(--valid);
}

.er-step-dot--failed {
  border-color: var(--danger);
  background: var(--danger-bg);
  color: var(--danger);
}

.er-step-item:not(:last-child)::after {
  content: '';
  position: absolute;
  left: 10.5px;
  top: 22px;
  bottom: 0;
  width: 1.5px;
  background: var(--border-subtle);
}

.er-step-item--passed:not(:last-child)::after {
  background: var(--valid);
  opacity: 0.45;
}

.er-step-content {
  flex: 1 1 auto;
  min-width: 0;
  padding-top: 1px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.er-step-title-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  align-self: flex-start;
  max-width: 100%;
  padding: 0;
  border: none;
  background: transparent;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
  text-align: left;
}

.er-step-title-btn span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.er-step-title-btn:hover {
  color: var(--accent);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.er-step-link-icon {
  color: var(--text-muted);
  flex-shrink: 0;
  opacity: 0.6;
  transition: opacity 120ms ease, color 120ms ease;
}

.er-step-title-btn:hover .er-step-link-icon {
  opacity: 1;
  color: var(--accent);
}

.er-step-item--pending .er-step-title-btn {
  color: var(--text-secondary);
}

.er-step-item--failed .er-step-title-btn {
  color: var(--danger);
}

.er-step-desc {
  font-size: 11.5px;
  color: var(--text-secondary);
  line-height: 1.35;
}

.er-step-sub {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-muted);
}

.er-log {
  margin: 0;
  padding: 9px 11px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  font-family: var(--font-mono);
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--text-secondary);
  max-height: 140px;
  overflow-y: auto;
}

.er-log-line--valid {
  color: var(--valid);
}

.er-log-line--invalid {
  color: var(--danger);
}

/* Clickable tsc Diagnostics */
.er-diag-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.er-diag-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
  width: 100%;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid rgba(180, 35, 24, 0.25);
  background: var(--danger-bg);
  color: var(--text-primary);
  text-align: left;
  transition: border-color 120ms ease, background 120ms ease;
}

button.er-diag-item:hover {
  border-color: var(--danger);
}

.er-diag-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--danger);
  font-weight: 600;
}

.er-diag-msg {
  font-size: 12px;
  color: var(--text-primary);
  white-space: pre-wrap;
  word-break: break-word;
}

/* Live Export Preview Pane */
.er-preview-grid {
  display: grid;
  grid-template-columns: 200px minmax(0, 1fr);
  gap: 10px;
  min-height: 280px;
  max-height: 400px;
}

.er-preview-files {
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow-y: auto;
  padding: 4px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
}

.er-preview-file {
  width: 100%;
  padding: 6px 8px;
  border: none;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--text-secondary);
  font-family: var(--font-mono);
  font-size: 11px;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.er-preview-file:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.er-preview-file--active {
  background: var(--accent-tint);
  color: var(--accent);
  font-weight: 600;
}

.er-preview-code {
  margin: 0;
  padding: 10px 12px;
  overflow: auto;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
  color: var(--text-primary);
  font-family: var(--font-mono);
  font-size: 11.5px;
  line-height: 1.5;
  white-space: pre;
}

/* Checkpoints & Op-Log Section */
.er-checkpoint-form {
  display: flex;
  align-items: center;
  gap: 8px;
}

.er-checkpoint-form .ko-input {
  flex: 1 1 auto;
}

.er-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.er-list-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
}

.er-list-main {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.er-list-title {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.er-list-meta {
  font-family: var(--font-mono);
  font-size: 10.5px;
  color: var(--text-muted);
}

.er-event-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  flex-wrap: wrap;
}

.er-event-banner--valid {
  border-color: rgba(21, 128, 61, 0.3);
  background: var(--valid-bg);
}

.er-event-banner--invalid {
  border-color: rgba(180, 35, 24, 0.3);
  background: var(--danger-bg);
}

.er-event-info {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  font-size: 12.5px;
  color: var(--text-primary);
}

.er-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 18px;
  border-top: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  flex-wrap: wrap;
  flex-shrink: 0;
}

.er-controls {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.er-spin {
  animation: erSpin 900ms linear infinite;
}

@keyframes erSpin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 680px) {
  .er-preview-grid {
    grid-template-columns: 1fr;
  }
  .er-preview-files {
    max-height: 120px;
  }
}
`;
