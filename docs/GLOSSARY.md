# kolko

kolko connects notes, files and code in a shared graph. Across the v1 → v2 transition, **`Entity` (v1 legacy) → `Node` (storage) / `Thing` (ontology)**.

## Language

### Identity and relationships

**Entity**:
A v1 item with the same identity and content wherever it appears.

**Node**:
A persistent graph record representing a Thing.

**Thing**:
Anything identifiable that can be referenced or related to something else, including a relationship.

**Information**:
Content expressed in the graph, including drafts, false claims and executable instructions.
_Avoid_: Knowledge when truth or justification is uncertain

**Link**:
A pure reified binary connection (`source → target`) with a permanent UUID and optional `slots`. Constructs with three or more participants are modeled as ordinary `Process`, `Event` or `Thing` Nodes linked by binary edges.
_Avoid_: N-ary hyperedge

**RelationType**:
A first-class editable Node defining a Link predicate, its inverse label and the justifying Goal it serves.

**FilterLens**:
A subgraph-scoped filter contract attached to an ancestor Node via `defines_lens` to expose relevant predicates dynamically.

**Edge**:
A directed v1 relationship between Entities. A containment Edge points from parent to child.

**Backlink**:
An incoming Edge seen from its target.

**Root Node**:
An Entity explicitly marked as a top-level index or entry point, even when it has parents.
_Avoid_: Pin, bookmark

**Orphan**:
A parentless Entity without a Root Node designation. Orphans appear together in a virtual group.
_Avoid_: Inbox, pin

### Purpose and change

**Goal**:
A criterion for evaluating possible states or courses of action.

**System**:
A bounded whole whose interacting parts produce shared structure or behavior.

**Feature**:
A named attribute or capability of a System.

**Verifier**:
A check that determines whether a claim, Goal or relationship holds.

**Runner**:
A host process or person with the capabilities to carry out an action or check.

**StateMachine**:
A runnable graph supertype of `Process` made of states connected by guarded transitions.

**Pipeline**:
A linear, step-by-step subtype of `StateMachine`.

**ActionStep**:
An ordered executable step linked via `has_step`.

**Execution Runner**:
A separate generic runtime surface executing graph `StateMachine` and `Pipeline` Nodes apart from pure information inspection.

**Semantic Action**:
A named operation expressing the intent of a graph change, such as moving a Node.

**Checkpoint**:
A named point in the history of the graph that can be revisited.

### v1 workspace

**Text Document**:
The single editable body of an Entity.

**Blob**:
An optional file attached to an Entity.

**`KOLKO_DATA_DIR`**:
The setting that selects the local workspace directory.

**Canvas**:
The main surface for discovery and editing one or two Entities.

**PeekStack**:
A stack of nested, read-only previews that preserve the current Canvas.

**Command Palette**:
The keyboard-accessible menu for browsing, searching and running actions.
