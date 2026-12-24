---
name: lit-review
description: Reviews the current branch with three read-only agents, for architecture and the merchant contract, CSS and the contract tests, and accessibility, then merges their findings and reports them to the developer in the conversation. It checks the changes against the ARCH, LAYER, NAME, STYLE and A11Y rules and the code at the merge base, not generic bugs. Use it whenever someone asks to review a branch, a diff or a PR of this repo before it merges, such as "review my changes", "run the review agents" or "is this ready to merge".
---

# Review a branch of the Lit widgets

Lint and the tests can't see a timer that never stops, a lost ARIA state, CSS that leaks out of a
shadow root, a business rule written in a template or a helper in the wrong folder. Three agents of
`.claude/agents/` look for these, each with its own rules, and compare the changes with the code at
the merge base:

| Agent | Rules |
| --- | --- |
| `lit-architecture-reviewer` | ARCH, LAYER and NAME |
| `css-contract-reviewer` | STYLE, and the contract tests |
| `a11y-reviewer` | A11Y |

The agents edit nothing, and neither does this skill: it changes no file and writes nothing to the
PR. Fixing a finding is a separate request.

Write each SHA, branch and path in full in each command, with no `$`, variable or loop, because
Claude Code asks before it runs a command that holds `$`.

## 1. Find the base and the changes

1. Look for the PR of the branch: `gh pr view --json number,url,title,body,baseRefName`. When it
   fails, there is no PR, or `gh` isn't logged in: go on without a PR, and say so in step 4.
2. The base is the PR's `baseRefName`. With no PR, ask the developer which branch this one will
   merge into, and stop until they answer.
3. Check that `origin/<base>` is current: compare `git rev-parse origin/<base>` with the SHA that
   `git ls-remote --exit-code --heads origin <base>` prints. A stale `origin/<base>` widens the
   diff with commits that aren't the branch's, so when `git rev-parse` fails or the two differ,
   ask the developer to run `git fetch origin <base>` and stop.
4. The merge base: `git merge-base HEAD origin/<base>`.
5. The changes, uncommitted ones included: `git diff --name-status <merge base>` for the tracked
   files, and `git ls-files --others --exclude-standard` for the new files that aren't staged yet.

When nothing changed, say so and stop.

## 2. Run the three agents in one message

Send the three Agent calls in a single message, so they run in parallel. Give each the same
prompt:

```text
Review the changes of this branch against your rules.

- Base branch: <base>
- Merge base: <merge base SHA>
- Changed files, uncommitted changes included:
  <one line per file: status and path, a rename as "R <old> -> <new>", untracked files as "??">
- PR: <number, title and body, or "none">

Return your findings in your output format, or "No findings.", with any closing line that your
output format asks for.
```

An agent reviews only the files that its rules cover, so pass every changed file to all three.
Wait until all three have returned before you merge.
Run an agent once more when it fails, returns lines that don't follow its format, or, for
`lit-architecture-reviewer`, has no `Searched:` line, which means it skipped its searches. When it
returns `Missing input: <input>`, add that input to the prompt first. If it fails again, go on
with the other two and say which review is missing.

## 3. Merge the findings

Each finding is one line: `SEVERITY | RULE-ID | path:line | problem | fix`. Ignore the other
lines, such as the `Searched:` line.

1. Drop duplicates. Two findings on the same file, within a few lines, that describe the same
   problem are one finding: keep the higher severity, list both rule IDs, and keep the clearer fix.
2. Sort by severity, CRITICAL, then HIGH, then MEDIUM, then by path and line.
3. Number them from 1.

## 4. Report the findings

Report in the conversation only:

1. The range: `<merge base, first 7 characters>`..`<HEAD, first 7 characters>` and uncommitted
   changes, against the merge base with `<base>`. When step 1 found no PR, say so.
2. `Missing review: <agent>` for each agent that failed twice in step 2, so the report never reads
   as clean when a review didn't run.
3. The count for each agent, "no findings" included.
4. The findings, or `No findings.` instead of the table:

   | # | Severity | Rule | Location | Problem | Fix |
   | --- | --- | --- | --- | --- | --- |
   | 1 | HIGH | ARCH-12 | `src/...:41` | ... | ... |
