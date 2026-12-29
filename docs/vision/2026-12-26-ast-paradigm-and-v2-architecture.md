# Kolko Paradigm Research & v2 Architecture Specification

* **Created:** 2026-12-26
* **Updated:** 2026-12-26
* **Status:** Settled conceptual architecture & v1 → v2.0 → v2.1+ boundary (from structured grilling rounds Q1–Q17, synthesized with [2026-12-26-conversation-defining-the-goal.md](2026-12-26-conversation-defining-the-goal.md))
* **Purpose:** Provide future human sessions and coding agents with a high-signal, unambiguous mental model of Kolko's data-structures-first paradigm, core ontology, semantic VCS, `Verifier`/Runner execution bridge, and concrete staging boundaries—without bloating `docs/GLOSSARY.md` or active v1 task context.

---

## 1. Core Thesis: Flipping Software & Knowledge from Strings-First to Data-Structures-First

> *"The core problem of extending languages lies in the parsers, which analyze strings to build data structures."* — JetBrains MPS Concepts

Traditional software development and knowledge work are trapped in a **strings-first** paradigm:
* **Traditional Paradigm:** Flat text files are the source of truth. Parsers transiently reconstruct an Abstract Syntax Tree (AST) only when compiling or analyzing. Version control tools like Git compare raw text snapshots before and after an edit and *guess* what happened using heuristic line diffs.
* **Kolko's Paradigm:** Flip the direction completely—**data structures first**, and only when needed for backward compatibility with external tools (`tsc`, Node, bundlers, Git, external readers), compile/export those data structures into flat strings, files, and folders.

In Kolko, a persistent **graph of nodes** (expressions, code declarations, UI components, prose paragraphs, inline claims, goals, workflows, verifiers) is the sole source of truth:
* **Explicit, Permanent Node Identity:** Every node is a unique entity with a permanent UUID, so references are always exact and unambiguous—whether a function calls another function, or a claim inside documentation references a code block, script, or human-in-the-loop workflow as its proof.
* **Storage vs. Display Decoupling:** *"Once text is no longer the storage format, how code is displayed becomes decoupled from how it is stored."* Current software engineering is locked into the highly opinionated display preferences imposed by text-based languages and ecosystems. In Kolko, formatting, syntax presentation, and visual layout are purely **projection/view concerns**, never stored data.
* **Zero Artificial Walls Between Code and Knowledge:** Prose documentation, claims, Standard Operating Procedures (SOPs), issues/tasks, UI components, and executable code all live in the exact same node substrate, using the exact same referencing mechanism and semantic version control. Boundaries between node kinds are never hardcoded silos; they emerge from schemas, traits, and `Verifier` policies attached to relationships.

---

## 2. Core Value Propositions of the Paradigm

1. **Lossless Capture of Developer Intent (No More Guessing Diffs):**
   In Git, renaming a function, extracting a helper block, or moving logic across modules appears only as *"lines deleted here, lines added there."* Because Kolko captures edits through structured UI and semantic actions (e.g., `Rename(node_id, newName)`, `Move(node_id, target_parent_id)`, `ExtractBlock(...)`), the version control system records the **exact semantic operation**. Code reviews, history, and tools know with 100% certainty whether a function was renamed vs. deleted and rewritten.
2. **Elimination of Entire Classes of Merge Conflicts:**
   * **Formatting & whitespace conflicts vanish:** Indentation, trailing commas, and line breaks are view preferences, not stored data.
   * **Spatial sibling conflicts vanish:** Two independent additions to the same module target distinct node identities in a graph rather than colliding on adjacent text line numbers.
   * **Refactor + Edit commutes cleanly:** Renaming a function while another edit modifies its body or adds a call site targets different properties/edges of the same Node UUID—merging without conflict.
3. **True Non-Linear Undo & Surgical Cherry-Picking (The Pijul Advantage, Upgraded):**
   Because operations reference **stable Node UUIDs** rather than fragile line offsets, reverting or cherry-picking an old change works even if the surrounding function was later renamed, indented, or moved to another module.
4. **Perfect History & Provenance (Unbreakable "Blame"):**
   Moving a snippet across modules or refactoring surrounding syntax never breaks history. Because every node carries a permanent UUID, its full lineage and rationale follow it everywhere across the graph.
5. **Fine-Grained Composition, Reuse, and Impact Analysis:**
   Dependencies exist at the **declaration/expression/claim level** instead of coarse file boundaries. You can query the graph directly (*"show every caller of this node"*, *"open just this single block in isolation"*), and perform hyper-incremental compilation, verification, and impact analysis.
6. **Multi-Modal / Projectional Views:**
   The exact same underlying graph can be projected simultaneously as traditional code text, a node-and-edge dependency graph, a Linear-style Kanban/table of issues, a prose document with live claim verification badges, or personalized formatting per viewer.

---

## 3. Prior Art Synthesis & Trade-Offs (Why Kolko Combines Them)

| System | Core Mechanism & Strength | Known Limitation / Trade-Off | What Kolko Adopts vs. Defers |
| :--- | :--- | :--- | :--- |
| **Pijul** | **Patch Theory** (category theory) over graphs of text lines ("graggles"); commutative patches allow clean non-linear undo ("unrecord") and cherry-picking without rebasing. | Still operates on **text lines**, not ASTs or semantic nodes. | **Adopts:** Commutative change-first thinking & surgical node-level undo via explicit op-log. **Defers:** Full distributed patch algebra to post-v2.0. |
| **JetBrains MPS** | True **projectional / structural editing** over persistent UUID AST nodes; pluggable language schemas & target generators; trace-info/source-maps linking generated code back to AST nodes; non-blocking type/constraint checkers. | **Editing viscosity:** pure expression-level projectional editors (where every `+`, `if`, and `(` is a tree command) are notoriously difficult to build and slow to type in. | **Adopts:** Stable UUIDs, pluggable language schemas + one-way generators, sidecar source-maps, non-blocking diagnostics. **Defers:** Full expression-level AST editing to post-v2.0 (v2.0 uses declaration/block-level nodes + inline UUID reference pills). |
| **Unison** | **Content-addressed ASTs:** functions identified by cryptographic hash of nameless AST; names are metadata; airtight caching/memoization (*"never run the same test twice"*). | Editing deep logic cascades hash changes upward to dependents; awkward for evolving mutable prose; **cryptographic Merkle DAGs cannot hash cycles**, which real knowledge & code graphs naturally contain. | **Adopts:** Separating lexical labels/words from node identity; cache invalidation ideas. **Replaces Merkle-DAG hashing** with `op_seq` revision tracking (cycle-safe!) + optional flat leaf hashes where acyclic. |
| **Hazel / Tylr** | **Gradual structural editing** with first-class **typed holes**, allowing incomplete or temporarily invalid code to persist and even run/analyze smoothly during edits. | Research-heavy expression tile mechanics. | **Adopts:** Non-blocking incomplete/invalid states during authoring (soft diagnostics + hard gates only on explicit Actions like Export/Build). |
| **Kleppmann Tree CRDTs / Loro / Peritext** | Operation-based replicated move-tree CRDTs (cycle-safe concurrent moves) and character-level stable IDs for rich text transclusion. | Distributed concurrent conflict math is overkill for solo local-first bootstrap. | **Adopts:** Append-only semantic op-log architecture that stays directly compatible with layering Tree CRDTs and character-level transclusion post-v2.0. |

---

## 4. Aligned Core Ontology (Synthesized from [2026-12-26-conversation-defining-the-goal.md](2026-12-26-conversation-defining-the-goal.md))

### 4.1 Map vs. Territory: `Node` vs. `Thing` (and `Information`)
* **`Node` (Storage / Plumbing Layer — the Map):** The database record itself (UUID, payload bytes, `op_seq` history, storage timestamps, tombstones). Solves the Map-vs-Territory bug (e.g., when a record was created in SQLite vs. when Napoleon was born).
* **`Thing` (Ontology Root — the Territory):** The maximally neutral universal semantic supertype for *anything identifiable, referenceable, or relatable* (preferred over `Entity`, which carries DDD/philosophical baggage contrasting it against Values, Events, and Relations).
* **`Information` (The Substrate):** Preferred over `Knowledge` because `Information` is **epistemically neutral**—drafts, unverified hypotheses, false claims, bugs, and executable instructions/code are all `Information`. `Knowledge` is simply a verified/justified *subgraph* within `Information`.

### 4.2 Core Subsumption Hierarchy Under `Thing` (Seeded as Graph Data, Not Hardcoded Tables)
* **`Goal`:** *A criterion over possible states or trajectories that functions as a reference standard—orienting a system's behavior and defining how actual states are evaluated.*
  * Subtypes: **`Target / Attainment Goal`** (has a terminal "done" predicate), **`Constraint / Invariant`** (boundary holding across a trajectory), **`Value / Gradient`** (unbounded ranking direction), **`Policy / Habit`** (recurring conditional rule).
* **`System`:** *A bounded whole composed of interrelated elements whose organized interactions generate or sustain properties, structure, or behavior distinct from those elements in isolation* (fractally nested: every element can zoom in as a subsystem).
* **`Feature`** *(domain-scoped to systems/software, NOT a universal substrate primitive)*: *A named, distinguishable aspect carved out of a larger whole for the purpose of reference, evaluation, or use.*
  * Subtypes: **`Attribute`** (passive measurable trait, e.g., latency, offline-capable) and **`Capability`** (active behavior, e.g., export to TypeScript).
* **`Event` → `Action` ↔ `Process`:**
  * **`Event`:** A bounded state change or occurrence.
  * **`Action`:** Subtype of `Event` where an operator/mechanism is explicitly attributed inside the current frame of reference.
  * **`Process`:** The zoomed-in observer perspective revealing an `Action`'s internal graph of sub-steps (observer/granularity-relative).
* **`Verifier` ("How Do We Know?"):** A `Thing` (graph query, AST inspector, test script, policy checker, external ping, or human-in-the-loop review) connected via `verified_by` that evaluates whether a Claim, Definition, Goal, or Relationship holds.
* **Words vs. Concepts:** Lexical words/labels (e.g., the string `"feature"`) are separate `Thing` nodes from the distinct concepts they name (Software `Feature` vs. ML `Feature`), eliminating homonym collisions.

### 4.3 Emergent `Context` & Reified Extensible Connections (`Links`)
* **No `Context` Column in the Database:** `Context` is **not** a hardcoded 4th database column. The widest context is the entire graph (*Everything*); connecting `Things` dynamically carves out narrower contexts via graph topology and traversal. Project/domain artifacts (e.g., `Kolko Core Ontology`) are simply ordinary `Thing` nodes linked via normal edges.
* **Reified Extensible Connections (Zero-Tension Binary → Hyperedge):**
  * Every connection/link is itself a first-class `Thing` with its own UUID, allowing connections to be annotated, verified, or scoped by other nodes (e.g., `Kolko Core Ontology —asserts→ Link #402`).
  * **Frictionless capture:** Day-1 links start as a broad 2-slot binary `relates_to` connection—zero upfront schema ceremony or ontology fatigue.
  * **Progressive formalization:** Over time, that exact same connection node can be narrowed (`subtype_of`, `depends_on`, `defined_as`, `verified_by`) and organically grow extra role-slots (`scope`, `verifier`, `environment`) into an n-ary hyperedge without schema migrations or fake wrapper nouns.

### 4.4 The Progressive Formalization Ladder
Everything in Kolko—whether software or personal notes—can start messy and crystallize only where rigor pays off:
1. **Stub:** A raw `Thing` with a title or rough thought, loosely linked via `relates_to`.
2. **Broad Prose Definition:** Natural-language description narrower than `Thing`, broad enough to hold across contexts.
3. **Structured Subgraph Definition:** Phrases, claims, and references decomposed into linked `Thing` nodes.
4. **Executable `Verifier` Node:** Formal, automated (or human-attested) checks turning definitions, claims, and policies into provable contracts.

---

## 5. Architectural Decisions Log (Settled via Grilling Rounds Q1–Q17)

| ID | Topic | Settled Decision | Rationale & Horizon Notes |
| :--- | :--- | :--- | :--- |
| **Q1** | **Paradigm Role vs. v2.0** | **Full North Star + Meaningful v2.0 Proof-of-Concept:** TypeScript-first, sub-file structural building blocks, self-hosting UI components, and semantic VCS v1. | Avoids both "just `.ts` file blobs wrapped in metadata" and multi-year universal-compiler paralysis before v2 ever runs. |
| **Q2** | **Node Identity Model** | **Permanent UUIDs + `op_seq` Revision Tracking** (plus optional flat leaf/export hashes where acyclic). | Stable UUIDs preserve references/provenance across edits. Replacing recursive Merkle-DAG subgraph hashing with `op_seq` avoids breaking on natural graph cycles. |
| **Q3** | **Language Universality** | **Universal Node Substrate + Pluggable Language Schemas & Target Generators** (TypeScript first). | Graph metadata, goals, I/O contracts, and verification work universally across prose, TS, C, assembly, or binary blobs without inventing a universal programming IR. |
| **Q4** | **Backward Compatibility** | **One-Way Compilation / Export Only.** Kolko's graph is the sole source of truth. | Exported `.ts`/`.md` files are read-only artifacts for external tools (`tsc`, Node, Git). Bidirectional text round-tripping would reintroduce parser diff-guessing and corrupt UUIDs/intent. |
| **Q5** | **Substrate Unification** | **Single Unified Node Graph** for prose, claims, goals, workflows, UI components, and code. | Zero artificial walls. Interaction rules between node kinds are enforced by explicit relationship policies / `Verifier` contracts, not separate databases. |
| **Q6** | **Sub-File AST Granularity (v2.0)** | **Declaration/Block-Level Graph Nodes + Inline UUID Reference Pills + On-Demand Extraction.** | Top-level/named constructs (modules, functions, types, components, extracted blocks) are UUID nodes; internal references to other nodes are stored as UUID pills (lossless renames/moves). *Full expression-level AST editing (every `+`, `if`) is preserved in `VISION.md`.* |
| **Q7 / Q7b** | **Semantic VCS v1** | **Append-Only Semantic Operation Log (`op_seq`) + Lightweight Named Checkpoint Pointers.** | Every edit emits atomic typed primitive + composite semantic ops (`RenameSymbol`, `MoveNode`, `ExtractBlock`, etc.). Named pointers (e.g., `"last-good-build" → op_seq 1420`) provide 1-click rollback during self-hosting without duplicating DBs. Distributed Tree CRDTs / Pijul patch algebra layer cleanly on top post-v2.0. |
| **Q8** | **v2.0 Storage & Ontology Seeding** | **Minimal Generic `Node` + Extensible Reified `Link` Tables + Data-Seeded Ontology.** | No hardcoded SQLite tables for `features`, `goals`, `claims`, etc. Core ontology terms (`Thing`, `Goal`, `Feature`, `System`, `Verifier`, etc.) are seeded as ordinary graph nodes. |
| **Q9 / Q10** | **Unified `Verifier` Nodes & Policies** | **One Unified `Verifier` Mechanism** for prose claims, AST assertions, tests, and edge policies—**optional & non-blocking during authoring**, hard-gated only on explicit Actions. | Eliminates separate policy vs. claim engines. Results are stored as scoped Verification `Events` pinned to `(Verifier, Target Subgraph, op_seq)` with 3 triggers: `op_seq` invalidation, time-based TTL, and just-in-time pre-action hooks. |
| **Q11** | **AI Agent Authoring Interface** | **Human-First Action Layer in v2.0; Defer AI Agent Adapters (API/CLI/MCP) to post-v2.0.** | All UI writes go through one clean semantic Action layer. Keeping v2.0 human-first reduces cutover complexity; exposing those exact same actions (+ structured block ingestion with UUID handles) to AI agents later becomes a thin adapter. |
| **Q12** | **Compiler / Runtime Error Traceability** | **Clean Exported `.ts` Files + Sidecar `line ↔ node_uuid` Source Map** (wired into native `ErrorEvent → CodeBlock` tracing in v2.1+). | Keeps exported `.ts` files pristine (no ugly metadata comments) while allowing `tsc` errors and runtime stack traces to resolve straight back to exact Kolko Node UUIDs. |
| **Q13** | **Repo Documentation & Progressive Discovery** | **Slim Active `docs/GLOSSARY.md` + Timestamped `docs/VISION.md` Index → `docs/vision/` Archive** (during v1→v2; compiled from graph nodes inside v2). | Kills FOMO (nothing lost) while protecting agent context windows and preventing premature scope creep. |
| **Q14** | **3-Stage Transition Boundary** | **Minimal v1 Cradle → Lean Self-Hosting v2.0 Kernel Cutover → Rich Features Built Inside v2.1+.** | Retires v1 as fast as safely possible so real paradigm features are dogfooded and shaped inside v2 itself. |
| **Q15** | **v2.0 UI Component Principles** | **Strict "Dumb Projections + Shared Semantic Action Bus."** *(Exact v2.0 component set deferred to codebase-grounded audit with coding agent.)* | Components are read-only projections over queried graph shapes with zero hidden business state; all writes dispatch named semantic Actions to the op-log. |
| **Q16** | **v2.0 UI Component Authoring** | **Standard TypeScript/React (`.tsx`) Code Nodes Compiled via Kolko's Exporter + Vite.** | Avoids inventing a custom UI DSL/interpreter while keeping components 100% native code nodes realizing UI features. |
| **Q17** | **v1 Naming Continuity (`Entity` vs. `Node`/`Thing`)** | **Do NOT Refactor v1's Existing `Entity` Codebase.** Document mapping in `GLOSSARY.md`; use `Node`/`Thing` cleanly in v2. | Avoids throwaway refactoring churn in a temporary v1 bootstrap cradle. |

---

## 6. Key Emergent Paradigm Principles

### 6.1 Fractal Means-Ends & Environment-Constrained Multiple Realizations
Code is **not** the feature or the goal—code is merely one **Realization** (declaration/implementation) that makes a Goal and its Claims true under specific **Environment / Context constraints**:
* One Goal/Feature can have multiple Realizations (e.g., TypeScript for web, Rust for native, C/assembly/binary blobs, or even a human SOP) and dynamically switch realizations whenever the target environment's capabilities allow it.
* The hierarchy is fractal: what looks like a *Solution/Feature* to a higher-level Goal immediately creates *sub-Goals* for the pieces below it.

### 6.2 App-Independent, Environment-Constrained Component Libraries (`shadcn`-Style)
UI Components are independent `Thing` nodes in reusable libraries, not locked inside a single app:
* Compatibility is governed by explicit **environment/capability requirements** (e.g., requires `React Runtime` + `Tailwind CSS`). Dropping a React/Tailwind component into an incompatible environment (like a native Kotlin Android app) is caught immediately by capability checking.
* Compatible components plug directly into an application's module nodes as regular code nodes.

### 6.3 Goal-Anchored Plug-In / Plug-Out Feature & Documentation Hygiene (User-Authored, Never Hardcoded)
Anchoring code, components, tests, and documentation claims to **Goal nodes** unlocks automatic codebase and knowledge hygiene:
* **Clean Plug-Out:** Removing a Goal immediately reveals (1) every downstream node that breaks, (2) every helper function and test that *only* existed to satisfy that Goal (eliminating leftover dead code and orphaned tests), and (3) every **documentation Claim** whose proof linked to that code—immediately flagging potentially false documentation!
* **Progressively-Scoped User `Verifiers`:** Rules like *"every code node must anchor to a Goal"* are **never hardcoded** into Kolko's core. You author them as `Verifier` nodes scoped narrowly at first (e.g., only to `Kolko` or `Web App Project`). If dogfooding proves the constraint genuinely valuable, you widen that same `Verifier` node higher up the graph (`Native App Project` → `Software Project` → even non-software `SOPs`, ensuring every procedure step still has a valid Goal).

### 6.4 Language-Agnostic Graph-Level I/O `Verifier` Contracts *(Long-Term Horizon)*
Code, Feature, and Component nodes can attach explicit Input/Output contract `Verifier` nodes so Kolko validates interface compatibility *inside the graph* before external compilation—even bringing static-like contract checking to languages without native static type systems (JS, Python, Bash, binary blobs). In v2.0, `tsc` handles deep internal TypeScript type-checking while lightweight boundary contracts emerge iteratively through dogfooding.

---

## 7. Bridging the Graph World to Reality: `Kernel ↔ Runner ↔ Environment`

A graph database is inert information on disk—it does not know what OS it runs on and cannot execute code by itself. Kolko bridges pure data to physical reality cleanly through three distinct roles:

1. **`Verifier` / `Action` Node (Data / Recipe):** Pure graph data describing *what* to check or execute, plus required **Capabilities** (e.g., `kolko-db-read`, `fs-write`, `shell:tsc`, `browser:playwright`, or `human-approval`).
2. **The Kolko Kernel (Graph Authority):** The core server managing the Graph DB (`Nodes`, `Links`, `Op-Log`), committing semantic Actions, storing durable Verification `Events`, and dispatching jobs to compatible Runners.
   * *Storage split:* Meaningful **Verification `Events`** (build passes, AST checks, human attestations) are persisted durably in the Graph DB (in v2.0). High-frequency noisy telemetry (2-second liveness heartbeats, streaming stdout) stays in ephemeral memory or an external cache/log store so it never bloats the semantic op-log.
3. **A `Runner` (Native Host Bridge):** A tiny native OS process running inside an actual external environment (macOS laptop, remote Linux VPS, CI container).
   * *v2.0 Local Simplicity:* For single-Mac local dev, Kolko's local Node server **embeds a built-in Local Runner** out of the box—no separate daemon install needed.
   * *Remote / New Machine Bootstrap (1-Time Human Step):* To connect a new machine, a human runs a single generated pairing command once. The Runner phones home to the Kernel over WebSocket/HTTP, registers itself as an `Environment / Runner` node advertising its real capabilities (`os: macOS`, `node-22`, `tsc`, `fs-write:~/kolko-workspaces`), and maintains a continuous **heartbeat** (living, TTL-verified proof that the bridge is online). From that moment on, the human never manually copies files or runs terminal scripts.
   * *Human-in-the-Loop Unified:* A human is modeled identically as **just another `Runner` with unique capabilities machines lack** (`human-visual-review`, `human-approval`, `physical-machine-access`, 1-time 2FA/API-key signup).
   * *Ultra-Thin Kernel via Composable External Infrastructure:* Rather than hardcoding specialized databases or hosting features into the Kernel, Runners (with CLI or Playwright capabilities + optional human bootstrap) can provision and verify external services—like a managed **Redis** store for logs/telemetry or **Cloudflare** hosting—which then become verified **Capability Provider** nodes that other graph systems declare as dependencies.

---

## 8. The 3-Stage Transition Map (v1 → v2.0 → v2.1+)

1. **Stage 1 — Kolko v1 (Minimal Bootstrap Cradle):**
   * The existing traditionally-built React/TS/SQLite repo.
   * Receives **only** the bare-minimum additions needed to author v2's initial node graph, export v2's runnable files to disk, and launch v2.
   * Does **not** receive semantic VCS engines, `Verifier` runtimes, source-map error jumping, microapp frameworks, or `Entity → Node/Thing` codebase churn.
2. **Stage 2 — Kolko v2.0 (Lean Self-Hosting Cutover Kernel):**
   * Authored as nodes inside v1, exported, and launched against the **same graph database containing itself**.
   * Includes: generic `Node` + reified extensible `Link` + append-only semantic `Op-Log` storage, lightweight named `op_seq` checkpoint pointers + undo, TypeScript declaration/block-level nodes with inline UUID reference pills, minimal TypeScript exporter + built-in Local Runner, and the bare-minimum core UI components (strict projections + shared semantic Action bus) required to edit, version, export, and reboot itself.
   * **Cutover verification:** Edit a v2 node inside v2's own UI → create checkpoint → export & reboot v2 → verify change is live → **retire v1**.
3. **Stage 3 — Kolko v2.1+ (Built Inside v2 Using v2):**
   * Native `ErrorEvent → CodeBlock` source-map traceability, full user-authored `Verifier` execution + Action gating, graph-native docs compiled to `.md`, Linear-style Issue/Vision projection components, `shadcn`-style component libraries, AI agent API/CLI/MCP adapters over the existing semantic Action layer, remote Runners & external service composition (Redis/Cloudflare), full expression-level AST schemas, character-level transclusion, multi-language/binary realizations, and distributed Tree CRDT / Pijul patch sync.

---

## 9. Concrete End-to-End Walkthroughs (Reference Mental Models)

### Walkthrough A: Pure In-Graph Structural / AST Claim & Goal-Hygiene `Verifier` (Zero Files Exported)
*Scenario:* Verifying documentation Claim #12 (*"Root nodes are computed via `parents === 0`"*) or checking the user-authored `Goal-Anchored Hygiene Verifier` scoped to `Kolko Web App`.
1. User opens the Claim (or triggers a gated Action like `Export`).
2. Kernel checks for a fresh `Valid` Verification `Event` matching `(Verifier UUID, Target Subgraph UUID, current op_seq)`. If present and fresh (within `op_seq` and any TTL), returns cached `Valid` immediately—zero redundant work on UI renders.
3. If stale or missing, Kernel checks the `Verifier`'s required capabilities (`[js-runtime, kolko-db-read]`), matches its built-in Local Runner, and executes the Verifier's query/AST-inspection script directly against the local Graph DB.
4. Runner inspects the actual nodes/AST structure (e.g., confirming every `CodeBlock` links to a `Goal`, or that the expected `parents === 0` code exists) and writes an immutable Verification `Event` back to the Graph DB stamped with `(Verifier, Target, op_seq, timestamp, status, violatingNodeIds[])`.
5. Browser UI updates reactively with green `Valid` or red `Invalid` badges and clickable links straight to any offending nodes. **Not a single `.ts` file was exported.**

### Walkthrough B: Automated `.ts` Export → `tsc` Verification → Native Error Trace-Back → Live Server Control (Zero Human File Copying)
*Scenario:* Editing a v2 UI component node inside Kolko and clicking **"Build & Launch"** in Chrome.
1. Sandboxed Browser UI dispatches one Semantic Action to the Kernel: `RunAction(ExportAndLaunch, target: KolkoV2)`.
2. **Pre-Action Hooks/Gates:** Kernel checks `requires_valid` edges on `ExportAndLaunch` (e.g., `Goal-Anchored Hygiene Verifier`), running Walkthrough A automatically if stale or hook-triggered. If invalid, blocks launch and surfaces failing node diagnostics.
3. **Capability Matching:** Kernel sees `ExportAndLaunch` requires `[fs-write, shell:tsc, shell:node]` and selects the connected macOS Local Runner whose heartbeat is `Online`.
4. **Automated Export:** Kernel sends the compiled clean `.ts` files + lightweight sidecar source-map (`(file, line_range) → node_uuid`) to the macOS Runner, which writes them straight into its managed directory (`~/kolko-workspaces/kolko-v2/`).
5. **External Verification (`tsc`) + Native Trace-Back:** Runner executes `tsc`.
   * *On failure:* Runner parses `tsc` errors (e.g., `src/graph.ts:47:12`), looks up line 47 in the sidecar source-map to resolve the exact `CodeBlock` UUID, and writes `ErrorEvent` nodes linked directly to that `CodeBlock` node + an `Invalid` Verification `Event` to the Graph DB. The CodeBlock Editor UI component queries active `ErrorEvent` links and highlights the exact broken node!
   * *On success:* Runner writes a `Valid` Verification `Event` (`tsc passed at op_seq 1420`) to the Graph DB.
6. **Launch & Live Control:** Passing `tsc` unlocks the launch step—Runner spawns/restarts the Kolko v2 process on macOS, confirms its local HTTP port responds, and streams status/controls back to the Kolko UI.

### Walkthrough C: Provisioning & Verifying an Outside-World Service (Redis / Cloudflare) via Runner + Human-in-the-Loop
*Scenario:* Keeping the Kolko Kernel ultra-thin by offloading noisy log/telemetry storage to an external managed Redis database (or deploying via Cloudflare).
1. User creates a `Hosted Redis` `System` node linked to a `Setup Action` (requiring capabilities: `browser:playwright` or `shell:cli` + `human-signup-approval`).
2. Kernel dispatches the setup steps: a Runner automates configuration via CLI/Playwright, pausing on a pending Human Runner task only for 1-time signup/2FA/API-key entry.
3. Once configured, a `Redis Reachability Verifier` (configured with a time-based TTL + pre-action hook) runs on a Runner with `network` capability, confirms live read/write access, and records a `Valid` Verification `Event`.
4. `Hosted Redis` is now a verified **Capability Provider** in the graph; any logging system or workflow declares `depends_on: Hosted Redis`, and if connectivity later drops, its Verification `Event` flips to `Invalid`, alerting dependent actions automatically.

### Walkthrough D: Living Documentation, Vision Tracking, and Multi-View Projections Inside v2
*Scenario:* Managing Kolko's own `VISION`, `GLOSSARY`, and development issues inside Kolko v2.
1. Vision items, Glossary terms, and Goals/Issues (`subtype: Issue/Task`) live as ordinary `Thing` nodes linked directly to the `CodeBlock` and `Verifier` nodes that realize and prove them.
2. Different UI Components project the exact same graph nodes in different ways: a Glossary view, a Linear-style Kanban/table component filtering `Issue` nodes, or an *"Unfulfilled Vision"* query that automatically moves a Vision node out of the backlog once its linked implementation & `Verifier` turn `Valid`.
3. Whenever external tools or external AI agents need flat files (`GLOSSARY.md`, `VISION.md`), an Exporter Action compiles clean Markdown directly from the living graph.