# Identifiable product decisions

The working assumption is that a client services organisation needs a shared view of work while preserving the context behind each decision. Forma Studio gives that problem a concrete setting. A team can discuss the same project from an account lead’s, contributor’s or reviewer’s perspective.

## Design references

[Osmo, CSS Design Awards Website of the Day](https://www.cssdesignawards.com/sites/osmo/48491) uses expressive type and colour for a practical toolkit. [Supabase Select26, featured on One Page Love](https://onepagelove.com/select26) pairs Inter and Manrope with a strict grid. Identifiable uses Manrope for larger headings and Inter for tables, labels and form inputs. A single, locally illustrated landscape gives the overview its identity. The work screens keep a quieter background and consistent spacing.

The [Awwwards mobile guidance](https://www.awwwards.com/mobile-excellence-guidelines.pdf) informed the small-screen navigation, spacing and type review. On a phone, team photos move out of the project table, the search command becomes an icon, and focus work gets the full content width.

## Product research and implementation

| Question | External reference | Decision in Identifiable |
| --- | --- | --- |
| How can a team lead see that a project needs help? | [Linear project updates](https://linear.app/docs/initiative-and-project-updates) combines status with written context. | Project health and completion are independent. Open a project to see the lead’s update, pending tasks, people and deadline. |
| How should project context stay discoverable? | [Glean’s knowledge graph](https://docs.glean.com/security/knowledge-graph) connects people, content and activity. | Knowledge → Connections gathers contributors, source records, open work, reviews and observed results around a selected project. It uses direct record links in the browser. |
| What makes a generated answer inspectable? | [Microsoft’s explanation of Copilot grounding](https://support.microsoft.com/en-us/microsoft-365-copilot/what-information-does-copilot-use-to-answer-my-prompt) describes citations and permitted sources. | Insighto provides record links. The simulator excludes private notes. New task drafts preserve the text of their input documents for comparison after edits. |
| Where does a person intervene? | [Copilot Studio human review](https://learn.microsoft.com/en-us/microsoft-copilot-studio/guidance/workflows-human-in-the-loop) identifies decision points where work should pause for input. | A generated task output needs human review. A paused agent cannot start another operation through its normal controls. There is no automatic external execution. |
| How does review avoid losing earlier decisions? | [Asana approvals](https://help.asana.com/s/article/approvals) offers approval, change requests and rejection. | Each submission preserves its own output. A negative decision needs a reason. The author can revise and resubmit. Approval completes the task and adds the reviewed output to project memory. |
| What indicates an improvement? | [Atlassian success measures](https://support.atlassian.com/platform-experiences/docs/what-are-success-measures-and-key-results/) describes a measurable result attached to a goal. | Outcome history compares observed values with a baseline and target. A separate note records what the team learned. |

## Assumptions to validate with real teams

- An admin acts as a reviewer and can approve their own submission in the demo. Ask buyers which work needs an independent reviewer, financial limits or a second signature.
- Task counts give every task equal weight. Check whether time, effort or milestone weighting would reflect delivery better.
- Project membership is a useful starting point for discovering expertise. Test whether teams also need cross-project topic tags or explicit skill profiles.
- The demo treats activity and generated outputs as durable within one browser. A deployed multi-user service would need explicit decisions about identity, access, retention, backups, evidence and deletion.

## Suggested usability study

Ask a contributor to locate the reason a project is at risk, identify the blocking task and find its owner. Ask a reviewer to check a generated deliverable against its sources, request a change and verify the revision. Ask a team lead to record a result and later retrieve the related learning. Measure successful completion, wrong decisions, time to find the source and requests for help. These are proposed tests. No user study or business impact is claimed.

