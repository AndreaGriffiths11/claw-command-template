# Contributing

This is a template project. If you're using it for your own agents, fork it and go wild. If you want to improve the template itself, here's how.

## Setup

1. Fork and clone
2. Run the setup script:
   ```bash
   npm install
   node scripts/setup.js
   npm run dev
   ```
3. Branch off main: `git checkout -b my-feature`

## What's useful

- **New agent parsers.** The more frameworks this works with out of the box, the better. Add yours in `src/lib/agents.ts`.
- **UI components.** New dashboard cards, better visualizations, mobile improvements.
- **Bug fixes.** If something's broken, a fix is always welcome.
- **Docs.** Better examples, clearer setup steps, screenshots.

## Keep in mind

- The aesthetic is warm and cozy. Animal Crossing, not cyberpunk. If your PR adds neon gradients, it's going to get pushback.
- Tailwind CSS 4 for styling. Framer Motion for animations. Follow what's already there.
- Run `npm run build` before opening a PR. If it doesn't build, it doesn't ship.

## Pull requests

One feature or fix per PR. Write a clear description of what changed and why. If you're adding a parser, include a usage example.

## Issues

When reporting a bug, include:
- What you expected
- What happened instead
- Steps to reproduce
- Your environment (OS, Node version, which agent frameworks you're running)

## License

By contributing, you agree that your work falls under the MIT License.
