# Bootstrap a self-hosting v2.0 kernel inside v1

Keep v1 as a minimal cradle for authoring, exporting and launching v2.0. Retain the v1 `Entity` code, tables and API because a rename would be discarded at cutover. Retire v1 once v2.0 can edit one of its own Nodes, create a Checkpoint, export, reboot against the same graph and show the change.

## Consequences

- A generic `Node` represents each Thing, including each reified `Link`. Stable UUIDs let a Link gain roles or annotations without losing its identity. The ontology lives in graph data.
- UI components strictly project queried graph data. All writes go through a shared semantic Action bus into an append-only `op_log`. Named Checkpoints point to an `op_seq` so a working build can be recovered without copying the database.
- TypeScript declarations and extracted blocks are Nodes with inline UUID reference pills. References survive renames and moves while expression bodies remain editable as text.
- The graph is authoritative. Export runs one way to clean `.ts` and `.tsx` files, with a sidecar source map from file and line range to Node UUID. This preserves traceability without inferring graph edits from generated text.
- The local server embeds a Local Runner to write the export and launch the build on the host without a separate daemon.
