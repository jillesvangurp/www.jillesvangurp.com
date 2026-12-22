ARG NODE_IMAGE=node:26-trixie-slim

FROM ${NODE_IMAGE} AS pandoc-amd64
ADD --checksum=sha256:b1b952cf00581713d9141f571b1855bc40fc766061ea97e51bba6f48efa0ddac \
    https://github.com/jgm/pandoc/releases/download/3.15/pandoc-3.15-linux-amd64.tar.gz /tmp/pandoc.tar.gz

FROM ${NODE_IMAGE} AS pandoc-arm64
ADD --checksum=sha256:715e5137b7594c243c4f5462ebae6d62d9d3f5bfa826f4ae833ade5e40a07052 \
    https://github.com/jgm/pandoc/releases/download/3.15/pandoc-3.15-linux-arm64.tar.gz /tmp/pandoc.tar.gz

FROM pandoc-${TARGETARCH} AS pandoc
RUN tar -xzf /tmp/pandoc.tar.gz -C /tmp --strip-components=2 pandoc-3.15/bin/pandoc

FROM ${NODE_IMAGE}
RUN npm install -g npm@12.2.3 && \
    npm install -g --ignore-scripts @tailwindcss/cli@4.3.5 tailwindcss@4.3.5 \
      @tailwindcss/postcss@4.3.5 postcss@8.5.35 postcss-cli@12.0.0 autoprefixer@10.7.1

ENV NODE_PATH=/usr/local/lib/node_modules
WORKDIR /root
COPY --from=pandoc /tmp/pandoc /usr/local/bin/
COPY --from=tdewolff/minify:v2.25.0 /usr/bin/minify /usr/local/bin/
COPY *.sh /usr/local/bin/
