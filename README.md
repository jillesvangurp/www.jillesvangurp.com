# www.jillesvangurp.com

Source code and markdown for generating my [website](https://www.jillesvangurp.com).

Everything is built with shell scripts, make, and [Pandoc](https://pandoc.org).

Feel free to copy and adapt as you need; this setup is deliberately minimal.

## Key features

- Markdown articles and pages rendered with Pandoc templates
- Syntax highlighting for fenced code blocks
- Automatic sitemap, blog index, recent posts list and Atom feed
- Tailwind CSS styling with minified output
- Shell scripts launch sub processes to speed things up.
- Uses docker to remove the need to install a lot of tools.

## Tool chain

The build requires Make and Docker with BuildKit on ARM64 or AMD64.
The Makefile selects the Node.js image for both the build and Cloudflare
deployment and sets the Wrangler version. The Dockerfile pins the CSS tools,
minify and Pandoc, including the checksum for each Pandoc archive.

- **Pandoc** for converting Markdown to HTML
- **Node.js** tooling for PostCSS and Tailwind CSS
- **Tailwind CLI** and **PostCSS** with `autoprefixer` to build CSS
- **minify** for shrinking the final CSS bundle
- Small bash scripts and a Makefile orchestrate the build

## Shell scripts

The Makefile calls several helper scripts in `docker/`:

- `docker/pd-pages.sh`  generate static pages and sidebar
- `docker/pd-articles.sh`  convert blog articles to HTML
- `docker/indexgenerator.sh`  build the blog index page
- `docker/sitemap.mjs`  generate `sitemap.xml` and `robots.txt` using the final Cloudflare Pages URLs
- `docker/atom.sh`  generate the Atom feed
- `docker/check.py`  check the sitemap, Atom feed and generated files

## Usage

Build the container and generate the site:

```bash
make docker    # build the container with the tool chain
make all       # generate the site into public/
make check     # validate the generated site
```

## Deployment

The [Cloudflare Pages workflow](.github/workflows/pages.yml) runs the Docker
build and checks on pull requests and pushes to `master`. A successful push
to `master` publishes `public/` to the `www-jillesvangurp` Pages project.
You can also run the workflow manually on `master` to redeploy.

Set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` as GitHub Actions
repository secrets. Only the deployment step receives them.

For a manual deployment from a clean checkout, set the same variables in
the environment or in `~/.cloudflare`, then run the following commands.

```bash
make all
make check
make deploy
```

## Directory structure

- `Makefile`     build and deployment targets
- `articles/`    blog articles named `YYYY-MM-DD-title.md`
- `docker/`      Dockerfile and build scripts
- `pages/`       standalone markdown pages
- `static/`      static files copied as-is
- `templates/`   Pandoc templates and partials
- `wp-content/`  legacy uploads referenced from articles
- `public/`      generated output (ignored in git)
- `navigation.html` and `footer.html` snippets injected in pages
- `tailwind.css`, `postcss.config.js`, `tailwind.config.js` styling sources

## License

The scripts and CSS are MIT licensed.

Website content and markdown are copyrighted and may not be republished without permission.

