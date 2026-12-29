# Kolko Ontology, Self-Explaining Graph & Empty-Shell UI Architecture

- **Created:** 2026-12-29
- **Updated:** 2026-12-29
- **Status:** Settled design & ontology addendum extending [2026-12-26-ast-paradigm-and-v2-architecture.md](2026-12-26-ast-paradigm-and-v2-architecture.md) (derived from live v2 prototyping & owner review on 2026-12-28–2026-12-29)
- **Purpose:** Record the core philosophical, ontological, and universal UI boundary decisions settled during v2 universal-component prototyping so both human sessions and implementation agents share one unambiguous architectural target.

---

## 1. Self-Explaining Graph: Everything Has a Goal

Every concept, predicate (`RelationType`), filter lens (`FilterLens`), routine (`Routine`), step (`ActionStep`), and system convention seeded into Kolko must be anchored via `realizes` to an explicit **Goal node** explaining *why it exists* and *what value proposition it delivers*.

- **Why:** Both the owner and future AI agents must be able to explore the graph itself to learn *why* a predicate like `defines_lens` or `has_routine` exists—without hunting through external chat transcripts or markdown files.
- **Hygiene payoff:** When a Goal is revised or retired, every predicate, routine, or component that only existed to serve that Goal is immediately discoverable inside the graph.

---

## 2. Treating the "Kolko Ontology" as a Versioned System

Kolko's own ontology (`Core Ontology`) is not an implicit pile of ad-hoc JavaScript `camelCase` payload keys (`isRelationType`, `isLensContract`, `isIndex`); it is a **first-class System** stored inside the graph and iterated on like software:

1. **Classification via Links, Not Hidden Booleans:** Type and contract membership are expressed through ordinary `instance_of` edges (`contains —instance_of→ RelationType`, `"Goals & Proof" —instance_of→ FilterLens`, `"Build & Reload Self (v2)" —instance_of→ Routine`) rather than undocumented boolean flags in `payload`.
2. **First-Class Editable Predicate Nodes:** Every link predicate corresponds to an actual `Thing` node (`instance_of → RelationType`) carrying its human description (`text`), `inverseLabel`, `isHierarchical` flag, and a `realizes` link to its justifying Goal.
3. **Documented Conventions:** Any remaining primitive payload keys and naming rules are documented and justified inside the Kolko Ontology so they can be reviewed, challenged, and evolved deliberately.

---

## 3. Map vs. Territory: How "Record Details" Fit Into the Graph

Every stored node separates two distinct layers:
- **Territory (Graph Information):** Title, domain properties (`payload`), and relationships (`links`) representing the thing itself.
- **Map (Kernel Record Envelope):** Storage-layer bookkeeping maintained automatically by SQLite (`id` UUID, `kind`, `created_at`, `updated_at`, `op_seq`).

Record details are **not** stored as separate graph links because tracking timestamps on timestamp links would recurse infinitely and bloat every traversal. In the UI, the Universal Inspector surfaces them read-only inside a quiet, collapsed-by-default **"Record details"** footer—and this Map-vs.-Territory boundary is itself justified by a Goal node inside the Kolko Ontology.

---

## 4. Reified Binary Links Over Special N-ary Hyperedges (v2.0 Simplification)

**Settled Decision (2026-12-29):** Drop special n-ary `endpoints[]` hyperedge tables and dual-mode hyperedge UI from Kolko v2.0.

- **Regular Nodes for 3+ Participant Structures:** Any multi-party construct (e.g., a `Self-Host Build Pipeline` connecting a System, Runner, TypeScript Verifier, and Vite Bundler; or a Meeting/Decision) is represented cleanly as an ordinary `Process`, `Event`, or `Thing` node connected via standard binary links.
- **Reified Binary Links for Direct Relationships:** Every binary `Link` (`source → target`, `predicate`) **already has its own permanent UUID** (it is a first-class `Node` in SQLite with optional `slots`), so other nodes can still annotate, assert on, or scope a specific link directly whenever needed.
- **Value Proposition:** Eliminates special-case schema and dual-mode Inspector complexity with zero loss of expressive power.

---

## 5. Strict Separation of Information vs. Execution (True Empty Shell)

Viewing/editing information and executing routines are **two distinct worlds** and must never be blurred together:

### A. Information Layer (3 Minimal Universal Base Components)
1. **Top-Center Universal Search / Command Palette (v1 Anchor):** Always-visible top-center search bar opening a modal palette for universal node search, subgraph-scoped lenses, quick creation, and explicit entry points to tools/execution (extensible later to settings, context-aware actions, and shortcuts).
2. **Universal Tree Explorer (`Outliner Guides`):** Vertical hierarchical outliner with a 6-level sliding indentation window + crisp hairline guides, sticky non-scrolling Path Rail with sibling dropdowns, collapsible relation containers + cross-group flat sort inside a command-palette popover, right-rail value-only pills (click opens Inspector and highlights/scrolls that property), free manual cycle expansion (no loop-breakers), incoming/outgoing arrow tooltips, and locked triggers (single-click select, double-click title edit, double-click row inspect, icon-only hover strip for re-root / add child / inspect).
3. **Pure-Information Universal Inspector:** Centered push-split alongside the Outliner (never stretched awkwardly full-width, never covering right-rail pills). Provides full CRUD over properties and reified binary links, **Inspector `← Back` + breadcrumbs**, clicking a predicate pill opens the **reified Link instance first** (from which you can narrow, edit slots, or jump to the `RelationType` definition node), `"Focus as root"`, collapsed `"Record details"`, and **zero inline execution buttons** on ordinary nodes.

### B. Execution Layer (4th Core Component — Generic Execution Runner / State Machine)
- **Graph-Native State Machines & Pipelines (No Hardcoded Contracts):**
  - **`StateMachine` (Supertype):** The universal runnable execution concept—a graph of **`State` nodes** connected by reified binary **`transitions_to`** links carrying guard conditions (e.g., `on: 'pass' | 'fail' | 'retry'`, `verified_by` checks, or human-in-the-loop approval waits).
  - **`Pipeline` (Subtype of `StateMachine`):** The linear step-by-step degenerate case (`Routine` / `ActionStep` nodes linked via `has_step` where each step transitions linearly on success).
- **Generic State Machine Component (v2.0 Linear → High-ROI v2.1 Conditional Upgrade):**
  - In v2.0, the Inspector displays only a quiet handoff (`Open in Execution Runner ↗`) when a node links to a runnable routine (`has_routine`), and the separate Execution Runner steps through linear pipelines from graph data and records durable `Event` nodes via `verified_by`.
  - **High-ROI v2.1 Priority — Conditional State Machine Viewer & Engine:** Upgrade the generic Execution Runner to render and drive arbitrary branching/looping conditional `StateMachine` graphs (`State` + `transitions_to` guards + human-in-the-loop pause/resume states) generically across *any* domain—before layering specialized execution UIs on top (cross-machine backup orchestrators, Kolko's own app views, `Goal → Feature → Realizations → Verifier Claims` software explorers, and human-in-the-loop AI agent orchestrators).

---

## 6. Subgraph-Scoped Filter Contracts (`defines_lens`)

The Explorer must **never** hardcode domain presets like *"Taxonomy"* or *"Goals & Proof"*.
- Any subgraph container/ancestor may link via `defines_lens` to one or more `FilterLens` nodes specifying predicate sets.
- When exploring inside a subgraph, the Explorer walks upward to the **nearest ancestor** carrying `defines_lens` links (stopping there to avoid global filter bloat) and surfaces *only* those subgraph-relevant filters dynamically in the View popover and Command Palette.
