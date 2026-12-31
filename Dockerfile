# syntax=docker/dockerfile:1
FROM oven/bun:1.4.3 AS build

RUN apt-get update \
    && apt-get install -y --no-install-recommends git ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json bun.lock ./
COPY packages/kyr-lang/package.json ./packages/kyr-lang/package.json
COPY packages/kyr-cartographer/package.json ./packages/kyr-cartographer/package.json
RUN --mount=type=secret,id=proxy_ca \
    if [ -f /run/secrets/proxy_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/proxy_ca \
        GIT_SSL_CAINFO=/run/secrets/proxy_ca; fi \
    && bun install --frozen-lockfile --ignore-scripts
RUN --mount=type=bind,source=.,target=/input \
    cp -a /input/. /app/ && bun --config=/dev/null scripts/build-bundles.ts

FROM oven/bun:1.4.3 AS play
WORKDIR /app
# One runtime layer. The VFS driver copies the whole parent tree for every additional COPY.
RUN --mount=type=bind,from=build,source=/app,target=/build \
    cp -a /build/bunfig.toml /build/package.json /build/bun.lock /build/node_modules /build/bin /build/src /build/scripts \
        /build/packages /build/data /build/web . \
    && chmod -R a+rX /app \
    && mkdir -p /data/sessions /app/.cache \
    && chown bun:bun /data/sessions /app/.cache \
    && command -v setpriv

ENV PORT=3000 \
    HOST=0.0.0.0 \
    KYRIE_PARSE_DIR=/app/.cache/parse \
    KYRIE_DATA_DIR=/data/sessions \
    KYRIE_MAX_SESSIONS=4 \
    KYRIE_MAX_RSS_MB=1536 \
    KYRIE_REQUEST_TIMEOUT_MS=120000
EXPOSE 3000
# Fly mounts an empty root-owned volume over /data. Drop privileges before loading any game code.
ENTRYPOINT ["sh", "-ec", "mkdir -p /data/sessions && chown bun:bun /data/sessions && exec setpriv --reuid=bun --regid=bun --init-groups -- \"$@\"", "kyrie"]
CMD ["bun", "bin/kyrie", "serve", "--http"]

# OpenAI's Secure MCP Tunnel client (Apache-2.0), fetched from its release and checked against its published digest.
FROM oven/bun:1.4.3 AS tunnel-client
ARG TUNNEL_CLIENT_VERSION=v0.0.23
ARG TUNNEL_CLIENT_SHA256=efec9415c4a565f569d93cb535782428bf53d0ec9566afbb80a352e8525c192f
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl ca-certificates unzip \
    && rm -rf /var/lib/apt/lists/* \
    && curl -fsSLo /tmp/tc.zip "https://github.com/openai/tunnel-client/releases/download/${TUNNEL_CLIENT_VERSION}/tunnel-client-${TUNNEL_CLIENT_VERSION}-linux-amd64.zip" \
    && echo "${TUNNEL_CLIENT_SHA256}  /tmp/tc.zip" | sha256sum -c - \
    && mkdir /out && unzip -j /tmp/tc.zip tunnel-client LICENSE NOTICE -d /out

# The hosted table (fly.toml's target): the service, and the tunnel's client beside it where a tunnel is configured
# (scripts/machine/hosted.ts; doc/design/hosted-table.md, "Trying it on Fly").
FROM play AS hosted
COPY --from=tunnel-client /out/ /opt/tunnel-client/
CMD ["bun", "scripts/machine/hosted.ts"]

# The default image stays the service alone.
FROM play
