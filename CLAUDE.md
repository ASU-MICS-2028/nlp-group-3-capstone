# Mesora Blocks v2 (ICS554 capstone, NLP Group 3)

Read these before starting any work:

- `docs/WORK_ORDER.md`: the v2 plan, team roles, shared contracts and work packages. Ask which work package you are on if the person hasn't said.
- `docs/design/unvibe.md`: the design rules for the workspace and every generated app. Use it for any UI work.
- `docs/CODE_STYLE.md`: how all code here is written, in Python and TypeScript. Follow it for every line you write or change: plain, step-by-step code that the person can explain without AI. After each change, explain it in plain words.

Rules for this repo:

- Never commit to `main`. Work on a branch named after the work package, such as `feat/wp1-preview` or `feat/wp2-voice`, and open a pull request.
- Before the first code change, check that `docs/SURVEY.md` exists. If it doesn't, do the "Starting point" survey from the work order first and stop for review.
- Don't change anything in `shared/contracts` without telling the person first, because every work package depends on those files.
- Don't restyle other people's existing files on your own. A team pass is converting them one person at a time (see `docs/CODE_STYLE.md`).
- Keep API keys in environment variables (see `.env.example`), never in code.
- Commits up to the `prosit-2-final` tag are Prosit 2 work. Don't rewrite that history.
