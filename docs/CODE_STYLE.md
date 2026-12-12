# Code style: plain, explainable code

Every member must be able to explain every line of their own code without AI, in a viva or a teach-back. So all code in this repo, whether written by a person or by Claude, is written plainly, step by step, so that someone who has not studied Python (or TypeScript) can follow it.

This applies to all new code and every change. Claude Code reads this file through `CLAUDE.md` and must follow it.

## Python: how to write it

- **One action per line.** Give in-between values a name instead of nesting calls.
- **Loops, not filtered comprehensions.** Use a plain `for` loop with an `if` inside instead of a comprehension with a filter, two loops, or a comprehension inside another.
- **Named functions, not lambdas.** Write a named function with a one-line docstring.
- **if/elif/else, not chained conditionals.** Never write `a if x else b if y else c`.
- **Count explicitly.** Write `if ...: count += 1`. Never add up `True` and `False` as numbers, as in `sum(x > 0 for x in xs)`.
- **Build dictionaries key by key.** Don't merge them with `|` or `{**a, ...}`.
- **No walrus operator** (`:=`).
- **No `next(...)` over a generator.** Use a `for` loop that returns or breaks, and end it with the same error `next` would raise.
- **Avoid `*` and `**` unpacking** in calls, lists and dicts where a plain list or explicit arguments would do.
- **One assignment per line**, not `a, b = x, y`. Unpacking a function's returned tuple, as in `name, size = split(x)`, is fine.
- **Comment the non-obvious.** Add a short plain-English comment wherever a line isn't obvious.

**These are fine and don't need rewriting:** one-line sort keys such as `key=lambda r: r["id"]`, `defaultdict(lambda: ...)`, callbacks a framework requires, and simple one-step comprehensions such as `[f(x) for x in xs]` with no filter.

## TypeScript and React

- One action per line, with named in-between values.
- No nested ternaries. Use `if`/`else`, or a small function that returns early.
- Don't chain more than two of `.map`, `.filter` and `.reduce`. Use a plain loop when filtering and transforming together.
- Name event handlers and effects (`function handleApplyChanges()`) unless they're a single call, as in `onClick={() => setOpen(true)}`.
- Keep components small. If one does several jobs, split it.
- Comment anything a newcomer would stop at.

## Rewriting existing code

A team pass is converting the existing code to this style, one person's code at a time. **Don't restyle someone else's file on your own:** you'll cause merge conflicts with that pass. Write your new code in this style, and leave the rest until the pass reaches it.

When code is rewritten for style, what it computes must not change:

- Keep variable names, the order of items, the key order in dictionaries, and the order of conditions joined by `and` or `or` (later ones may be skipped).
- Keep sort stability: use `reverse=True` rather than flipping the sort key.
- Keep the errors raised. If a loop replaces `next(...)`, end it with a `raise`.
- **Ask first** before touching code that every reported result depends on (evaluation and scoring code, the benchmark, any data split) or any security check (sandbox, permissions, file guards, auth, publishing).
- **Prove nothing changed:** run the old version (from git) and the new one on the same inputs, including random inputs and edge cases (empty, `None`, duplicates, out-of-range values), and compare real outputs. Re-run anything that writes saved results and confirm git shows no change. Run the full test suite.
- Make one commit per file or per person's code, and only after its checks pass.

## How AI is used

- Claude explains each change in plain words after making it.
- The person whose code it is reviews it and must be able to explain it themselves.
- Claude never writes a person's own account of how they checked or understood their code. That answer has to come from them.
