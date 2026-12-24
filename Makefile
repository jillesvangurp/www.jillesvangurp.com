# Build the entire site by default
.DEFAULT_GOAL := all

NODE_IMAGE := node:26.15.1-trixie-slim
WRANGLER_VERSION := 4.176.2

# Run commands inside the sitegen container
export SITEGEN=docker run --rm -v $(shell pwd):/root sitegen

# Load Cloudflare credentials
-include $(HOME)/.cloudflare
export CLOUDFLARE_ACCOUNT_ID
export CLOUDFLARE_API_TOKEN

# Build the Docker image with the tool chain
.PHONY: docker
docker:
	docker build --build-arg NODE_IMAGE=$(NODE_IMAGE) -t sitegen docker

# Remove generated output
.PHONY: clean
clean:
	rm -rf public

# Render markdown pages and copy static assets
.PHONY: pages
pages:
	mkdir -p public/blog
	cp -R static public
	cp -R wp-content public
	$(SITEGEN) pd-pages.sh

# Generate the blog index page
.PHONY: blogindex
blogindex:
	$(SITEGEN) indexgenerator.sh

# Convert markdown articles to HTML
.PHONY: blog
blog: blogindex
	$(SITEGEN) pd-articles.sh

# Serve the site locally on port 8080
.PHONY: run
run:
	docker run -dit --rm --name jilles-httpd -p 8080:80 -v "$(shell pwd)/public":/usr/local/apache2/htdocs/ httpd

# Stop the local preview server
.PHONY: stop
stop:
	docker kill jilles-httpd

# Build and minify the CSS bundle
.PHONY: minify
minify:
	# Keep CSS writes and reads together so bind mount caching can't leave an empty bundle.
	$(SITEGEN) sh -ec 'postcss tailwind.css > style.css; \
		printf "~~~html\nOHAI\n~~~\n" | pandoc -f markdown -t html --template=highlighting-css.template -o highlighting.css; \
		cat highlighting.css >> style.css; \
		minify style.css -o public/style.css; \
		test -s public/style.css'
	rm -rf node_modules

# Generate sitemap.xml and robots.txt
.PHONY: sitemap
sitemap:
	$(SITEGEN) node docker/sitemap.mjs

# Bundle the search UI and index the rendered site
.PHONY: search
search:
	$(SITEGEN) npm --prefix /opt/search run build

# Create the Atom feed
.PHONY: atom
atom:
	$(SITEGEN) atom.sh

# Check generated output without installing an XML parser on the host
.PHONY: check
check:
	$(SITEGEN) npm --prefix /opt/search test
	docker run --rm -v "$(CURDIR)":/site:ro -w /site python:3.14-alpine python docker/check.py

# Deploy to Cloudflare Pages
.PHONY: deploy
deploy:
	docker run --rm \
		-v "$(CURDIR)/public":/workspace/public:ro \
		-w /workspace \
		-e CLOUDFLARE_ACCOUNT_ID \
		-e CLOUDFLARE_API_TOKEN \
		$(NODE_IMAGE) \
		sh -ec 'npx --yes wrangler@$(WRANGLER_VERSION) whoami >/dev/null && \
		  npx --yes wrangler@$(WRANGLER_VERSION) pages deploy public \
		    --project-name=www-jillesvangurp --branch=master --commit-hash=$(shell git rev-parse HEAD)'

# Build everything
.PHONY: all
all: docker clean pages blog sitemap atom minify search
