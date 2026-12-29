import { dispatchAction } from './actions.ts';
import type { V2Store } from './store.ts';

function stable(n: number) {
  return '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
}

export const ONTOLOGY_IDS = {
  Thing: stable(1), Information: stable(2), Goal: stable(3), TargetGoal: stable(4),
  ConstraintGoal: stable(5), ValueGoal: stable(6), PolicyGoal: stable(7), System: stable(8),
  Feature: stable(9), AttributeFeature: stable(10), CapabilityFeature: stable(11),
  Event: stable(12), Action: stable(13), Process: stable(14), Verifier: stable(15),
  Runner: stable(16), UIComponent: stable(17), CodeModule: stable(18), CodeBlock: stable(19),
  CoreOntology: stable(20),
  RelationType: stable(21), FilterLens: stable(22), StateMachine: stable(23),
  Pipeline: stable(24), ActionStep: stable(25),
  OntologyGoalsIndex: stable(26), RelationTypesIndex: stable(27),
  GoalMapVsTerritory: stable(30),
  GoalReifiedBinaryLinks: stable(31),
  GoalInfoVsExecution: stable(32),
  GoalInstanceOfClassification: stable(33),
  GoalSelfExplainingOntology: stable(34),
};

export const RELATION_TYPE_IDS = {
  contains: stable(40),
  belongs_to_module: stable(41),
  realizes: stable(42),
  references: stable(43),
  subtype_of: stable(44),
  instance_of: stable(45),
  verified_by: stable(46),
  depends_on: stable(47),
  relates_to: stable(48),
  asserts: stable(49),
  defines_lens: stable(50),
  has_routine: stable(51),
  has_step: stable(52),
  targets: stable(53),
};

export const RELATION_GOAL_IDS = {
  contains: stable(60),
  belongs_to_module: stable(61),
  realizes: stable(62),
  references: stable(63),
  subtype_of: stable(64),
  instance_of: stable(65),
  verified_by: stable(66),
  depends_on: stable(67),
  relates_to: stable(68),
  asserts: stable(69),
  defines_lens: stable(70),
  has_routine: stable(71),
  has_step: stable(72),
  targets: stable(73),
};

const {
  CoreOntology, OntologyGoalsIndex, RelationTypesIndex,
  GoalMapVsTerritory, GoalReifiedBinaryLinks, GoalInfoVsExecution,
  GoalInstanceOfClassification, GoalSelfExplainingOntology,
  ...terms
} = ONTOLOGY_IDS;

type Term = keyof typeof terms;
const conceptDescriptions: Partial<Record<Term, string>> = {
  RelationType: 'A first-class node defining a link predicate, its inverse label, hierarchy behavior, and justifying Goal.',
  FilterLens: 'A subgraph-scoped filter preset attached via defines_lens so the universal Explorer discovers domain filters from the graph.',
  StateMachine: 'Universal runnable execution graph of State nodes connected by reified binary transitions_to links with guard conditions.',
  Pipeline: 'Linear subtype of StateMachine composed of ordered ActionStep nodes linked via has_step.',
  ActionStep: 'A single inspectable step inside a Pipeline or Routine executed by the separate Execution Runner.',
};

const parents: Partial<Record<Term, Term>> = {
  TargetGoal: 'Goal', ConstraintGoal: 'Goal', ValueGoal: 'Goal', PolicyGoal: 'Goal',
  CapabilityFeature: 'Feature', AttributeFeature: 'Feature', Action: 'Event', Process: 'Event',
  CodeBlock: 'Information', CodeModule: 'Information', UIComponent: 'System',
  RelationType: 'Thing', FilterLens: 'Information', StateMachine: 'Process',
  Pipeline: 'StateMachine', ActionStep: 'Action',
};

const conceptGoals: Partial<Record<Term, string[]>> = {
  RelationType: [GoalSelfExplainingOntology, GoalReifiedBinaryLinks],
  FilterLens: [GoalInstanceOfClassification],
  StateMachine: [GoalInfoVsExecution],
  Pipeline: [GoalInfoVsExecution],
  ActionStep: [GoalInfoVsExecution],
};

const archGoals = [
  {
    id: GoalMapVsTerritory,
    title: 'Goal: Separate Kernel Record Details (Map) from Graph Information (Territory)',
    text: 'SQLite storage metadata (UUID, kind, created_at, updated_at, op_seq) lives in the Kernel Record Envelope rather than domain properties so database bookkeeping never collides with real-world facts or causes infinite timestamp recursion.',
  },
  {
    id: GoalReifiedBinaryLinks,
    title: 'Goal: Use Regular Nodes + Reified Binary Links Instead of Special N-ary Hyperedges',
    text: 'Every binary Link already has a UUID (reified node) and optional slots, while 3+ participant constructs (like a Build Pipeline) are modeled cleanly as regular Process/Event nodes. Dropping special n-ary endpoints[] tables cuts UI and kernel complexity with zero loss of expressive power.',
  },
  {
    id: GoalInfoVsExecution,
    title: 'Goal: Strictly Separate Pure Information Inspection from Action Execution',
    text: 'Viewing and editing nodes in the Explorer and Inspector must never trigger side effects. Execution belongs to a dedicated Execution Runner operating on explicit StateMachine, Pipeline, and ActionStep graph nodes.',
  },
  {
    id: GoalInstanceOfClassification,
    title: 'Goal: Classify Nodes via instance_of Links Instead of Hidden Payload Booleans',
    text: 'Type and contract membership are expressed through ordinary instance_of edges rather than undocumented camelCase payload flags such as isRelationType, isLensContract, or isRoutine.',
  },
  {
    id: GoalSelfExplainingOntology,
    title: 'Goal: Anchor Every Ontology Concept and Predicate to an Explicit Goal',
    text: 'Humans and AI agents must be able to traverse any concept, predicate, or convention inside the graph itself to learn why it exists—and detect orphaned solutions immediately when a Goal is retired.',
  },
];

type PredicateName = keyof typeof RELATION_TYPE_IDS;
type PredicateSpec = {
  predicate: PredicateName;
  isHierarchical: boolean;
  inverseLabel: string;
  text: string;
  goalTitle: string;
  goalText: string;
};

const predicateSpecs: PredicateSpec[] = [
  {
    predicate: 'contains',
    isHierarchical: true,
    inverseLabel: 'contained in',
    text: 'Structural parent-to-child containment between an index or container and its members.',
    goalTitle: 'Goal: Organize any information hierarchically without locking identity to folders',
    goalText: 'Enables tree navigation while allowing the same node to appear under multiple parents with one preserved UUID.',
  },
  {
    predicate: 'belongs_to_module',
    isHierarchical: true,
    inverseLabel: 'in module',
    text: 'Links an executable source module to its ordered declaration/code blocks.',
    goalTitle: 'Goal: Export clean source files deterministically from fine-grained code blocks',
    goalText: 'Gives the one-way TypeScript exporter an explicit module boundary and declaration ordering.',
  },
  {
    predicate: 'realizes',
    isHierarchical: false,
    inverseLabel: 'realized by',
    text: 'Connects a concrete solution (Feature, Predicate, Pipeline, CodeBlock) to the Goal that justifies its existence.',
    goalTitle: 'Goal: Make every node in Kolko self-justifying and traceable to its purpose',
    goalText: 'Allows humans and AI agents to traverse any node to its Goal and safely detect orphaned solutions when a Goal is retired.',
  },
  {
    predicate: 'references',
    isHierarchical: false,
    inverseLabel: 'referenced by',
    text: 'Direct UUID reference or transclusion dependency from one node to another.',
    goalTitle: 'Goal: Preserve lossless identity across renames and moves',
    goalText: 'Replaces fragile string names with explicit UUID edges so renames never break references.',
  },
  {
    predicate: 'subtype_of',
    isHierarchical: false,
    inverseLabel: 'has subtype',
    text: 'Ontology subsumption link declaring a narrower concept beneath a broader one.',
    goalTitle: 'Goal: Evolve the Kolko Ontology as graph data rather than hardcoded database tables',
    goalText: 'Lets new concepts specialize existing ones cleanly inside the graph without schema migrations.',
  },
  {
    predicate: 'instance_of',
    isHierarchical: false,
    inverseLabel: 'instances',
    text: 'Classifies a concrete node as an instance of an ontology concept (replacing ad-hoc boolean flags).',
    goalTitle: 'Goal: Classify nodes through explicit graph links instead of hidden payload booleans',
    goalText: 'Eliminates undocumented camelCase flags like isRelationType or isLensContract in favor of traversable ontology links.',
  },
  {
    predicate: 'verified_by',
    isHierarchical: false,
    inverseLabel: 'verifies',
    text: 'Attaches a Verifier or Verification Event proving a node, claim, or build holds.',
    goalTitle: 'Goal: Turn claims and builds into checkable, auditable evidence inside the graph',
    goalText: 'Connects assertions and software artifacts to verifiable proofs pinned to an op_seq.',
  },
  {
    predicate: 'depends_on',
    isHierarchical: false,
    inverseLabel: 'depended on by',
    text: 'Declares an operational, runtime, or capability dependency between nodes.',
    goalTitle: 'Goal: Surface capability and infrastructure requirements before execution',
    goalText: 'Lets systems declare which runners, verifiers, or external services they require.',
  },
  {
    predicate: 'relates_to',
    isHierarchical: false,
    inverseLabel: 'related to',
    text: 'Frictionless Day-1 association that can later be narrowed without losing identity.',
    goalTitle: 'Goal: Support zero-ceremony capture before formal structure emerges',
    goalText: 'Prevents ontology fatigue by letting users connect anything immediately and formalize later via NarrowLink.',
  },
  {
    predicate: 'asserts',
    isHierarchical: false,
    inverseLabel: 'asserted by',
    text: 'Meta-link asserting a claim or qualifying another reified Link node.',
    goalTitle: 'Goal: Scope or annotate relationships without inventing wrapper nouns',
    goalText: 'Because every binary Link has a UUID, other nodes can point to it via asserts or qualifies.',
  },
  {
    predicate: 'defines_lens',
    isHierarchical: false,
    inverseLabel: 'lens for',
    text: 'Explorer contract: attaches a FilterLens node to a subgraph ancestor so the Explorer surfaces relevant filters without hardcoding them.',
    goalTitle: 'Goal: Keep the Explorer domain-agnostic while enabling subgraph-specific filter presets',
    goalText: 'Prevents hardcoded filters like Taxonomy or Goals & Proof in the UI; subgraphs declare their own lenses and the Explorer reads from the nearest ancestor.',
  },
  {
    predicate: 'has_routine',
    isHierarchical: false,
    inverseLabel: 'routine of',
    text: 'Links a System or Runner to a runnable Pipeline/StateMachine node stored explicitly in the graph.',
    goalTitle: 'Goal: Keep Kolko a true empty shell where executable routines live as graph nodes',
    goalText: 'Separates pure information inspection from execution: routines are discoverable, inspectable graph nodes executed by the separate Execution Runner.',
  },
  {
    predicate: 'has_step',
    isHierarchical: true,
    inverseLabel: 'step of',
    text: 'Links a Pipeline or Routine node to its ordered ActionStep child nodes.',
    goalTitle: 'Goal: Make every execution step inspectable, discoverable, and reusable inside the graph',
    goalText: 'Allows the Execution Runner to execute any pipeline purely by traversing its ordered has_step nodes without leaving orphans or cycles.',
  },
  {
    predicate: 'targets',
    isHierarchical: false,
    inverseLabel: 'targeted by',
    text: 'Connects an Event (such as a verification, build, or error record) to the project or diagnostic nodes it evaluates.',
    goalTitle: 'Goal: Trace every verification, build, and error event directly to the nodes it evaluates',
    goalText: 'Lets humans and AI agents traverse from any Event directly to the affected project and source blocks without scanning logs.',
  },
];

function ensureLink(store: V2Store, sourceId: string, predicate: string, targetId: string, orderIndex = 0) {
  if (store.getNode(sourceId)?.deleted_at !== null || store.getNode(targetId)?.deleted_at !== null) return;
  if (!store.listLinks({ sourceId, targetId, predicate, includeDeleted: true }).length) {
    dispatchAction(store, { type: 'CreateLink', sourceId, targetId, predicate, orderIndex });
  }
}

export function seedCoreOntology(store: V2Store, infrastructure: string[] = []) {
  // Restore in reverse deletion order so cascaded links always have live endpoints.
  const deleted = new Set([CoreOntology, ...infrastructure].filter(id => store.getNode(id)?.deleted_at != null));
  let beforeOpSeq: number | undefined;
  while (deleted.size) {
    const page = store.listOpLog({ beforeOpSeq });
    if (!page.length) break;
    for (const op of page) {
      if (op.op_type === 'DeleteNode' && op.target_id && deleted.delete(op.target_id)) {
        dispatchAction(store, { type: 'RestoreNode', nodeId: op.target_id });
      }
    }
    beforeOpSeq = page.at(-1)!.op_seq;
  }

  if (!store.getNode(CoreOntology)) {
    dispatchAction(store, {
      type: 'CreateNode',
      id: CoreOntology,
      title: 'Core Ontology',
      payload: {
        isIndex: true,
        text: 'Kolko’s self-explaining, Goal-anchored ontology stored as ordinary graph nodes and reified links.',
      },
    });
  }

  for (const title of Object.keys(terms) as Term[]) {
    const id = terms[title];
    if (!store.getNode(id)) {
      const description = conceptDescriptions[title];
      dispatchAction(store, {
        type: 'CreateNode',
        id,
        title,
        parentId: CoreOntology,
        ...(description ? { payload: { text: description } } : {}),
      });
    }
    if (title !== 'Thing') ensureLink(store, id, 'subtype_of', terms[parents[title] ?? 'Thing']);
  }

  if (!store.getNode(OntologyGoalsIndex)) {
    dispatchAction(store, {
      type: 'CreateNode',
      id: OntologyGoalsIndex,
      title: 'Kolko Ontology Goals',
      parentId: CoreOntology,
      orderIndex: 350,
      payload: {
        text: 'Every ontology concept, predicate, and convention in Kolko is justified by an explicit Goal node here so humans and AI agents can discover why it exists.',
      },
    });
  }

  if (!store.getNode(RelationTypesIndex)) {
    dispatchAction(store, {
      type: 'CreateNode',
      id: RelationTypesIndex,
      title: 'Relation Types',
      parentId: CoreOntology,
      orderIndex: 400,
      payload: {
        text: 'First-class predicate definitions in Kolko Ontology. Every predicate is an instance_of RelationType and links via realizes to the Goal explaining why it exists.',
      },
    });
  }

  archGoals.forEach((goal, index) => {
    if (!store.getNode(goal.id)) {
      dispatchAction(store, {
        type: 'CreateNode',
        id: goal.id,
        title: goal.title,
        parentId: OntologyGoalsIndex,
        instanceOfId: terms.Goal,
        orderIndex: (index + 1) * 10,
        payload: { text: goal.text },
      });
    } else {
      ensureLink(store, goal.id, 'instance_of', terms.Goal);
    }
  });

  for (const [term, goalIds] of Object.entries(conceptGoals) as [Term, string[]][]) {
    for (const goalId of goalIds) ensureLink(store, terms[term], 'realizes', goalId);
  }

  predicateSpecs.forEach((spec, index) => {
    const predicateId = RELATION_TYPE_IDS[spec.predicate];
    const goalId = RELATION_GOAL_IDS[spec.predicate];
    const orderIndex = (index + 1) * 10;

    if (!store.getNode(goalId)) {
      dispatchAction(store, {
        type: 'CreateNode',
        id: goalId,
        title: spec.goalTitle,
        parentId: OntologyGoalsIndex,
        instanceOfId: terms.Goal,
        orderIndex: 100 + orderIndex,
        payload: { text: spec.goalText },
      });
    } else {
      ensureLink(store, goalId, 'instance_of', terms.Goal);
    }

    if (!store.getNode(predicateId)) {
      dispatchAction(store, {
        type: 'CreateNode',
        id: predicateId,
        title: spec.predicate,
        parentId: RelationTypesIndex,
        instanceOfId: terms.RelationType,
        orderIndex,
        payload: {
          text: spec.text,
          inverseLabel: spec.inverseLabel,
          isHierarchical: spec.isHierarchical,
        },
      });
    } else {
      ensureLink(store, predicateId, 'instance_of', terms.RelationType);
    }

    ensureLink(store, predicateId, 'realizes', goalId);
  });
}
