# AGENTS

## Build workflow (docker only)
- Prereq: Docker running. No local Node/Pandoc installs are needed; all tooling runs inside containers.
- Build tool image once (or after edits in `docker/`): `make docker`.
- Full site rebuild: `make all` (invokes dockerized pandoc/postcss/tailwind) and writes output to `public/`.
- Preview locally: `make run` then open http://localhost:8080 ; stop with `make stop`.
- Clean generated output: `make clean`. Avoid running toolchain directly outside docker.

## Generated files (do not commit)
- `public/`, `style.css`, `highlighting.css` are build artifacts and must stay untracked.
- `node_modules/` may appear during `make minify`; it is removed in the target and should never be committed.

## Content rules
- Blog posts live in `articles/` and must be named `YYYY-MM-DD-title.md` for correct sorting.
- Markdown pages live in `pages/`.
- Use GitHub-flavored Markdown, two-space indentation, and end each file with a newline.

## Styling
- Tailwind 4.x with PostCSS/autoprefixer; do not reintroduce Tailwind 3.x conventions or config.
- CSS source is `tailwind.css`; final bundle emitted during `make all`.

## Deployment
- Default deploy target uses Cloudflare Pages: `make deploy` (requires `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in env or `~/.cloudflare`).

## Pull requests
- Always run `make all` before opening a PR to ensure the dockerized build succeeds.
- Keep working tree clean: check with `git status` and ensure no generated artifacts are staged.
