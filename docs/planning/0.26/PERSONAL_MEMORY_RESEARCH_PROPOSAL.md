# Personal memory research proposals

Status: Research proposals. Not scheduled, not on the roadmap, no version.
Date: 2026-12-20
Owner: CoJack Labs
Source: three ideas from the owner on 2026-12-20, reviewed here.

## Decision

Record the three ideas as research. Nothing here is built, promised or
announced, and none changes the order of 0.3.5 through 0.4.10. The memory work
in those releases is the foundation for all three.

## The product question

Priozar today is engineering memory for coding agents. It is scoped to a
repository and an organization, and it stores decisions, scope and standards.
All three ideas are personal memory for people across AI assistants. The data,
the customer and the risks differ, so this is a second product decision and not
a feature of 0.3.x or 0.4.x. The first question to answer is who the customer
is: developers who use coding agents, or general users of AI assistants.

## Proposal 1: shared working-style memory

A user states how they work best, and every connected AI reads it. The example
is a user with ADHD who needs tasks in short steps and not long, project-sized
assignments. The goal is that no AI needs an export to learn it.

- Feasible through the remote MCP memory tools planned for 0.4.3, because the
  AI assistants accept remote MCP connectors.
- It works only as well as the setup. Each AI has to be connected and told to
  read the memory at the start of a conversation. Nothing forces that.
- A health condition is the most sensitive data Priozar would hold. It changes
  the privacy statement, consent, deletion and breach duties. An AI could also
  write a false trait about a person, so a person approves every item and
  unapproved items stay marked as data, not instructions.
- A smaller version already has a home. `priozar profile` holds a user's
  standards locally. A working-style section, such as "give tasks in short
  steps", would reach every coding agent with no cloud and no health data. It
  needs no new infrastructure, so it is the candidate to try first.

## Proposal 2: a place to review lessons and key findings

A user visits priozar.sh to review what was learned and decided with each AI,
and finds a past finding with a query.

- It sits on top of the memory work. The 0.4.8 review inbox is terminal-only,
  and a web view is not planned.
- It needs the lessons to exist first, so it comes after 0.3.5 through 0.3.10
  and the 0.4.2 memory API.
- A web view of personal memory brings account, sharing and search design that
  the engineering use does not need.

## Proposal 3: a knowledge base other AIs can write to

A user tells an AI, such as a research assistant, to keep its findings in
Priozar. The AI calls an API to store documents and to generate Markdown files
or artifacts the user can view and share when the conversation ends.

- This is the largest step. It means hosting users' documents, with storage,
  retention, moderation and takedown duties, and it overlaps with note tools
  and each assistant's own projects feature.
- It needs a write interface open to third-party AIs. The roadmap rule is that
  no AI token approves anything and unapproved items stay marked as data, so
  AI-written documents would need a proposed state that a person approves, or a
  clearly separate area.
- Whether earlier knowledge-base work in another CoJack Labs product carries
  over is not known here and is not assumed.

## Order

1. Finish the 0.3.5 assessment with the open questions in
   `MEMORY_ITEM_SCHEMA_OPEN_QUESTIONS.md`, so the schema does not rule these
   ideas out.
2. Try a working-style section in the local profile.
3. Decide the customer question before any cloud work for proposals 1 to 3.

## Not done

No account, storage, API, privacy or consent design exists for any of this. A
privacy statement is needed before the first paying customer in any case, as the
roadmap already says.
