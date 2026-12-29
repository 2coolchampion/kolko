# Bootstrap a self-hosting v2.0 kernel inside v1

Keep v1 as a minimal cradle for authoring, exporting and launching v2.0. Retain the v1 `Entity` code, tables and API because a rename would be discarded at cutover. Retire v1 once v2.0 can edit one of its own Nodes, create a Checkpoint, export, reboot against the same graph and show the change.

## Consequences

- A generic `Node` represents each Thing, including each pure reified binary `Link` (`source → target`, permanent UUID and optional `slots`). Special n-ary hyperedge tables are dropped; constructs with three or more participants are ordinary `Process`, `Event` or `Thing` Nodes linked by binary edges.
- The Kolko Ontology lives in graph data as a self-explaining, Goal-anchored system. Concepts, `RelationType`s, `FilterLens` contracts, routines and steps anchor to justifying `Goal` Nodes via `realizes`, and classification uses `instance_of` links rather than hidden camelCase payload booleans.
- Runnable execution models use a `StateMachine` → `Pipeline` + `ActionStep` ontology hierarchy: `StateMachine` is the graph supertype of `Process`, `Pipeline` is its linear step-by-step subtype, and ordered `ActionStep` Nodes attach via `has_step`.
- A universal empty-shell base UI replaces the earlier code-specific 3-column studio: `CommandPalette`, `OutlinerGuides` (with subgraph-scoped `FilterLens` contracts via `defines_lens`) and a pure-information `UniversalInspector` in Centered Push-Split with Tandem Preview. A separate generic `ExecutionRunner` executes `StateMachine` and `Pipeline` Nodes apart from information inspection.
- UI components strictly project queried graph data. All writes go through a shared semantic Action bus into an append-only `op_log`. Named Checkpoints point to an `op_seq` so a working build can be recovered without copying the database.
- TypeScript declarations and extracted blocks are Nodes with inline UUID reference pills. References survive renames and moves while expression bodies remain editable as text.
- The graph is authoritative. Export runs one way to clean `.ts` and `.tsx` files, with a sidecar source map from file and line range to Node UUID. This preserves traceability without inferring graph edits from generated text.
- The local server embeds a Local Runner to write the export and launch the build on the host without a separate daemon.
