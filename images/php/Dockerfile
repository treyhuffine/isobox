# PHP with the extensions programs use most that the official image leaves out:
# bcmath and gmp for big numbers, and intl for other languages and currencies.
FROM php:8.5.14-cli-trixie
RUN apt-get update \
  && apt-get install -y --no-install-recommends libgmp10 libgmp-dev libicu76 libicu-dev \
  && docker-php-ext-install -j "$(nproc)" bcmath gmp intl \
  && apt-get purge -y --auto-remove libgmp-dev libicu-dev \
  && rm -rf /var/lib/apt/lists/*
# Errors go to stderr, so they don't mix with what the program prints, and the
# runner's memory limit is the only one
RUN printf 'display_errors = stderr\nmemory_limit = -1\n' > /usr/local/etc/php/conf.d/runner.ini \
  && php -r 'exit(extension_loaded("bcmath") && extension_loaded("gmp") && extension_loaded("intl") ? 0 : 1);'
