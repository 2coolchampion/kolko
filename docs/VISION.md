> **Agents MUST NOT read `docs/VISION.md` by default. Only read it when the owner explicitly asks (e.g., brainstorming, roadmap alignment, or reconnecting with long-term direction). Nothing in `docs/VISION.md` is an active requirement or architectural constraint.**

# kolko vision index

- **Created** 2026-12-22
- **Updated** 2026-12-29

For the full conceptual model, read [2026-12-26-ast-paradigm-and-v2-architecture.md](vision/2026-12-26-ast-paradigm-and-v2-architecture.md) and the [2026-12-29 Kolko Ontology & Empty-Shell UI Addendum](vision/2026-12-29-kolko-ontology-and-empty-shell.md).
For a worked conversation example on crafting rigorous ontology and glossary definitions, see [2026-12-26-conversation-defining-the-goal.md](vision/2026-12-26-conversation-defining-the-goal.md).
Jump to the [Q1–Q17 decision log](vision/2026-12-26-ast-paradigm-and-v2-architecture.md#5-architectural-decisions-log-settled-via-grilling-rounds-q1q17) or [Walkthroughs A–D](vision/2026-12-26-ast-paradigm-and-v2-architecture.md#9-concrete-end-to-end-walkthroughs-reference-mental-models) for worked examples of verification, launching, infrastructure and living documentation.

## From v1 to self-hosting

1. **Self-hosting in three stages (v1 → v2.0 → v2.1+).**
   Use v1 to author, export and launch v2.0. Retire v1 once v2.0 can edit, checkpoint, rebuild and reboot itself.
   Build the richer tools below inside v2.1+.

2. **Data structures first.**
   Keep code in a persistent graph and generate files for external tools. Start with TypeScript declarations and blocks in v2.0.
   Eventually edit the full abstract syntax tree (AST), down to each expression, `if` and operator such as `+`.

3. **Cross-file transclusion.**
   Use Loro cursors to track a live span from another document, even a single character.
   Detach or fork the span when the two copies should evolve independently.

## From Goals to working systems

4. **Fractal Goals and multiple realizations.**
   A solution to one Goal can introduce smaller Goals for its parts. Depending on the environment, the same Goal could be met by TypeScript, Rust, C, assembly, a binary blob or a human standard operating procedure (SOP).

5. **Language-agnostic I/O contracts.**
   Attach Verifiers to graph interfaces to check whether one component's outputs satisfy another's inputs before compilation.
   The same check could connect a typed module, a script and a binary.

6. **Independent UI libraries and an empty-shell runtime.**
   Share components across apps in `shadcn`-style libraries. An empty shell could load a component when its data requirements and environment capabilities match, such as React and Tailwind support.

7. **Composable infrastructure & conditional State Machines (High-ROI v2.1 Priority).**
   Model `StateMachine` as the runnable supertype (`State` nodes + guarded `transitions_to` links, with linear `Pipeline` as a subtype) driven by a generic Execution Runner / State Machine viewer—separate from pure information inspection—before specializing UIs for backups, apps, and human-in-the-loop AI orchestrators. Model remote Runners and Verifiers as nodes that provision and check services such as Redis or Cloudflare.

## History and discovery

8. **Distributed semantic version control.**
   Extend the local operation history with Tree CRDTs for concurrent moves and Pijul-style commutative patches for sync.
   Independent changes could travel separately while preserving the identities of the affected Nodes.

9. **Emerging structure and playback.**
   Let rough notes acquire structure through Links. Replay a journal of actions to recover context, and let AI resurface earlier work relevant to the current Goal.
   External agent adapters would use the same semantic Action bus as the UI.

10. **Optional 2D spatial graph.**
    Add a spatial view when following one path at a time obscures relationships.
    A map of shared children and dependencies could complement the Command Palette, Canvas and PeekStack.
