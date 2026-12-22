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
	# link so we can develop
	cp .htaccess public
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
	$(SITEGEN) postcss tailwind.css -o style.css

	rm -rf node_modules
	echo '```html' > sample.md
	echo "OHAI" >> sample.md
	echo '```' >> sample.md
	$(SITEGEN) pandoc -t html --template=highlighting-css.template sample.md -o highlighting.css
	rm sample.md
	cat highlighting.css >> style.css
	$(SITEGEN) minify style.css -o public/style.css

# Generate sitemap.xml and robots.txt
.PHONY: sitemap
sitemap:
	$(SITEGEN) sitemap.sh

# Create the Atom feed
.PHONY: atom
atom:
	$(SITEGEN) atom.sh

# Upload the generated site to the server
.PHONY: deploy-old
deploy-old:
	rsync -azpv --exclude maven* --exclude bmath --delete-after  public/* jillesvangurpcom@ftp.jillesvangurp.com:/srv/home/jillesvangurpcom/domains/jillesvangurp.com/htdocs/www
	rsync -azpv --delete-after  public/.htaccess jillesvangurpcom@ftp.jillesvangurp.com:/srv/home/jillesvangurpcom/domains/jillesvangurp.com/htdocs

# Deploy to Cloudflare Pages
.PHONY: deploy
deploy:
	docker run --rm -it \
		-v "$(shell pwd)":/workspace \
		-w /workspace \
		-e CLOUDFLARE_ACCOUNT_ID \
		-e CLOUDFLARE_API_TOKEN \
		$(NODE_IMAGE) \
		npx --yes wrangler@$(WRANGLER_VERSION) pages deploy public --project-name=www-jillesvangurp --branch=master

# Build everything
.PHONY: all
all: docker clean pages blog sitemap atom minify




