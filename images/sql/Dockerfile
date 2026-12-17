# SQL: the sqlite3 shell, which no official image has. Built from SQLite's own
# release, with the extras its downloads turn on, and full-text and R-Tree
# search.
FROM alpine:3.25.1 AS build
ADD --checksum=sha256:c3408626159420e3096ff78825648787eb92e3e1250ecbae1ea096cfeb1fd782 https://www.sqlite.org/2026/sqlite-amalgamation-3550000.zip /tmp/sqlite.zip
RUN apk add --no-cache gcc musl-dev \
  && unzip -q -j /tmp/sqlite.zip -d /src \
  && cd /src \
  && gcc -O2 -static -DSQLITE_THREADSAFE=0 -DSQLITE_OMIT_LOAD_EXTENSION -DSQLITE_ENABLE_MATH_FUNCTIONS \
       -DSQLITE_ENABLE_PERCENTILE -DSQLITE_ENABLE_FTS5 -DSQLITE_ENABLE_RTREE \
       -o /sqlite3 shell.c sqlite3.c -lm

FROM alpine:3.25.1
COPY --from=build /sqlite3 /usr/local/bin/sqlite3
