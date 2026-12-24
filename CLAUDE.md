# I Wouldn't Change a Thing: rules for Claude

## This project
- What it is: a small dream memory game about slowing down and spending quiet time with Ru
- Stack: Phaser, plain JavaScript, a tiny Express server
- Run it: `npm install`, then `npm start`
- Check it: `npm run lint` (syntax check only)
- Test it: no tests yet, so play it through

## Know before you touch it
- This one is personal. Keep the tone soft, and ask me before changing any story text or pictures.
- Scenes run in this order: `TitleScene`, `DreamScene`, `ChoiceScene`, `TrueEndingScene`. A new scene goes in the list in `main.js` too.
- The game is 640x360 and scales to fit.

## How to talk to me
- Casual and short. Plain words, no jargon unless I use it first.
- If I'm wrong, say so straight.
- Give me full files, ready to paste. If a file is huge, tell me and we'll split it up.

## Code
- Never use `var`. Use `const`, or `let` when it has to change.
- Full words in every name: `item`, `response`, `index`, `connection`. No single-letter lambdas unless there's no other way.
- Logic that can be reused gets its own file (a controller, service, component or modal). Call it, don't copy-paste it.

## Comments
- Section headers look like CSS blocks: a divider line and a label.
- Inline comments say WHY it's there and WHAT it does, in my voice.
- 1-2 lines each, 3 at the very most.

## Look and feel
- Match the look the game already has. Don't use my BluOS theme here.

## Docs
- There's no README yet. If you change how the game runs, write it down in one.

## Git
- Stage changes only. Don't commit, branch, or push unless I ask.
- After each chunk, give me a commit message I can paste, written like I wrote it. When a ticket is done, give me a PR summary too.
- When I do ask for a branch, name it `mavscript/rest-of-name`.
- Commits, PRs, and comments are in my name and voice. No co-author lines, no Claude credit, no session links.

## Secrets
- Never read, print, or commit `.env` files or keys. If you need a new variable, add its name with a fake value to `.env.example`.
