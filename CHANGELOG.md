# Changelog

## 1.0.0 — 2026-12-13

First public release of the Agent board plugin for DeepSeek Harness.

Added
- A right-sidebar page **Board** (`agentBoard` kind) that appears in the panel's
  entry list while agent teamwork is on, and an always-registered base tab type
  so an open board survives teamwork being switched off.
- Six stage columns: Queued, In progress, In review, Done, Waiting for user,
  Cancelled, derived from the `agentTeam` projection, the agent roster and the
  unified Session UI status.
- Agent roster with one colour per agent, inline renaming, and double-click
  navigation into that agent's conversation.
- Cards whose border turns into the owning agent's colour while that agent works
  on the task, with a one-off highlight when a task changes column.
- Fixed three-line card meta block (agent, activity, dependency warning) and a
  stacked stage layout below 700 px that becomes real columns in a wide or
  fullscreen panel.
- **Answer** on waiting cards, including the question text, its options and a
  free-form answer, sent through the pending question's own channel.
- Drag a waiting card into **Done** (or press **Accept**) to stop the agent's wait
  and have it close the task.
- **Return to work** / **Re-check** from every stage, with the agent asked to
  check its own decision again; the pin retires on the agent's next mutation.
- **Stop** (parks the task in Cancelled) and **Restore** (returns the task to the
  stage it left and re-sends it to the agent).
- English and Russian UI dictionaries and Plugin Manager metadata.
