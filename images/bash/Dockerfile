# Bash with the GNU tools scripts are written for. The official image has
# BusyBox's, which leave out many of their options.
FROM bash:5.3.20-alpine3.25
RUN apk add --no-cache bc coreutils diffutils findutils gawk grep jq sed tzdata util-linux-misc \
  && ln -s /usr/local/bin/bash /bin/bash
# So that text is counted in characters, not bytes
ENV LANG=C.UTF-8
