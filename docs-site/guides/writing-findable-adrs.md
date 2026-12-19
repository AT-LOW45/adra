---
title: Writing ADRs an agent can find
description: Why a coding agent misses the convention you wrote down, and what to change.
date: 2026-11-22
---

# Writing ADRs an agent can find

Coding agents help developers work faster and more efficiently. However, we also need to account for the fact that everyone prompts differently and the agent will end up receiving different context based on the problem at hand. Setting a convention helps mitigate this, and I've built Adra specifically for this reason. By setting standards, the codebase will remain clean and ease the process of maintenance in the future, but what happens when the agent fails to retrieve the appropriate context for a certain task?

Adra works by retrieving a set of architecture decision records (ADRs) and scoring them based on relevancy. Documents scoring at or above the threshold (which can be adjusted) will be selected for the agent to process. Throughout testing, it was assumed that the agent might have ignored relevant ADRs, when the reality is that those related documents were not retrieved at all. The question now changes to the findability of an ADR. How do we ensure that the agent gets what is needed to produce quality code?

Before further discussion can be made, some disclaimer should be made clear:

1. The embedding model used for this testing is BAAI/bge-base-en-v1.5
2. Scoring is deterministic — the same query against the same documents always gives the same score. What varies enormously is the wording of the query, which is what this post is about
3. The scoring is done in the range of 0 - 1, and the threshold set is 0.58

Anything scoring 0.58 or above is deemed relevant for the query. Again, results will vary depending on other factors. Different queries can bring back the same ADR, but you would expect the right keywords to be enough. For example, given an ADR to implement a loading state on the UI, a query with the word "spinner" in it should find it. It doesn't: "add a spinner to this button" scored 0.500, well short of the threshold, even though the ADR mentions spinners. It may be easy to assume that user queries play the biggest factor in the results here, but it may also be a sign that an ADR warrants some correction.

| Query | Before | After |
|---|---|---|
| show a loading spinner while saving a form | 0.550 | **0.583** |
| show a loading spinner during an async api call | 0.636 | 0.636 |
| disable a button while an async call is running | 0.627 | 0.627 |
| submit a form and show an error toast on failure | 0.601 | 0.606 |
| fetch a list of items and show a loading state | 0.599 | 0.599 |
| delete a record and show a confirmation error | 0.542 | **0.554** |

According to the findings, the scoring turned out better after the scope and context of the ADR has been adjusted. That rewrite is itself a measured result: the weak query moved 0.550 → 0.583 and the floor rose 0.542 → 0.554, while the already-strong phrasings didn't move.

Here is what actually changed. Before:

```markdown
## Scope
Frontend (Vue 3) — components invoking async / API calls and stuff

## Context
Components kept re-implementing the same async plumbing: a `loading` ref, a
`try/catch`, an error flag that needed manual resetting. The result was
duplicated boilerplate and inconsistent loading/error UX across the app.
```

After:

```markdown
## Scope
Frontend (Vue 3) — any component that calls an API and shows the user what is
happening: submitting or saving a form, loading a list, deleting a record, or
any button that triggers a request.

## Context
Components kept re-implementing the same async plumbing: a `loading` ref, a
`try/catch`, an error flag that needed manual resetting. Every screen that
saved a form, submitted data, fetched a list or deleted a record did it
slightly differently, so spinners, disabled buttons and error toasts behaved
inconsistently across the app.
```

Nothing about the decision changed. The rules are the same rules. All that was added were the words someone would actually type — *saving a form*, *loading a list*, *deleting a record*, *button*, *spinners*, *error toasts* — none of which the original contained. The original described the problem in terms of the code that caused it: plumbing, boilerplate, refs. Accurate, and invisible to anyone searching for the situation they are in.

One noticeable problem with ADR findability is that developers will often ask in the words of the *problem*, such as "gray out the button" or "stop repeated submits", but ADRs are usually written in the words of the solution, such as "async" or "loading state", so the question and the ADR never meet. To mitigate this issue, try the following when writing ADRs:

1. Open each section with a sentence that describes the problem in a developer's words.
2. Describe one specific situation, not a list of five.
3. Check that every `##` heading starts its own line.

I found all of this while building [Adra](https://github.com/AT-LOW45/adra), an open-source tool that gives coding agents a team's ADRs over MCP. The full guide goes further, with worked rewrites of real ADRs, how to measure findability yourself, and a checklist.

[Get the full guide](#) <!-- TODO: store link -->

<!--
DRAFT — not written yet.

Measured findings from tuning this knowledge base, to draw on. All numbers are the
relevance score for the query against the ADR, as the Search Tuning page reports them.

1. ADRs get written in the vocabulary of their SOLUTION; agents search in the
   vocabulary of their PROBLEM.

   ADR-005 "Async Operations with UI Feedback", same task, four phrasings:

     0.550  show a loading spinner while saving a form
     0.636  show a loading spinner during an async api call
     0.627  disable a button while an async call is running
     0.601  submit a form and show an error toast on failure

   It named its own hook and said "async", but never "form" or "saving".

   Adding one sentence to the front of its Context:

     "When a user saves a form, we need to show a loading spinner, disable the save
      button while the request is in flight, and show an error if it fails."

   took the first query from 0.550 to 0.744. Across six phrasings, five improved and
   the floor rose from 0.542 to 0.578 — the floor being what matters, since the weakest
   query is what sets the threshold.

2. SPECIFIC BEATS COMPREHENSIVE — the counterintuitive one.

   ADR-005's Scope listed five situations (form, list, delete, button) and scored
   0.501, second-worst of its six chunks. Listing many topics gives a vector strongly
   about nothing. One vivid scenario scored higher even for the OTHER five queries.

   So stuffing in keywords makes it worse, not better.

3. ONLY THE BEST-MATCHING CHUNK COUNTS.

   An ADR is scored by its single strongest section, so concentrating the task
   language in one place beats sprinkling it everywhere. Per-chunk scores for
   "show a loading spinner while saving a form":

     0.526  # ADR-005: Async Operations with UI Feedback   (title)
     0.501  ## Scope
     0.583  ## Context          <- the deciding chunk
     0.550  ## Decision
     0.499  ## Implementation
     0.519  ## Consequences

4. THE TITLE IS ITS OWN CHUNK, and appears nowhere else. Chunks carry only their own
   heading, so the H1 contributes to exactly one chunk:

     0.523  "Async Operations with UI Feedback"
     0.658  "Loading Spinners, Disabled Buttons and Errors for Async Actions"

5. A HEADING GLUED TO THE END OF A SENTENCE SILENTLY DESTROYS THE SECTION.

   ADR-005 had "...inconsistently across the app.## Decision" on one line. Markdown
   only treats ## as a heading at the start of a line, so the chunker never split
   there and both Context and Decision were buried inside Scope's chunk. Nothing in
   the UI showed this — the sections simply weren't there. Fixing it alone moved the
   weak query from 0.550 to 0.583.

6. SCORES ARE NOT PERCENTAGES. They bunch into a narrow band, so read the gap, not the
   absolute. Every ADR scored 0.44–0.59 for a query none of them covered:

     0.593  ADR-006      <- "sort a list of dicts by a key" matched an endpoint-layering
     0.501  ADR-002         ADR, because its code example contains list[dict]
     0.480  ADR-001
     0.472  ADR-004
     0.457  ADR-005
     0.438  ADR-003

Note for sharing: this should be useful to someone who never installs Adra. "Check
whether the first sentence of each section describes the problem or the solution"
works in any text editor.
-->
