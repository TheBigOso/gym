# gymbro service images (draft, not deployed yet). One Dockerfile builds either binary; pick it
# with the BIN build argument. Build from the services folder:
#   docker build -t gymbro-api .                                  (BIN defaults to gymbro-api)
#   docker build --build-arg BIN=gymbro-worker -t gymbro-worker .
# Fly picks it from fly.toml (api) or fly.worker.toml (worker), [build.args] BIN.
# Two stages: compile with the Rust toolchain, then copy the one binary into a small Debian
# image that runs as a non-root user. Tests are not run here (they need Postgres and openssl);
# run them before building. .dockerignore keeps target/ and every .env file out of the context.

FROM rust:1.97-slim-bookworm AS build
ARG BIN=gymbro-api
# cmake and clang build aws-lc (the TLS and signature crypto library).
RUN apt-get update \
 && apt-get install -y --no-install-recommends cmake clang pkg-config \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY Cargo.toml Cargo.lock ./
COPY crates ./crates
RUN case "$BIN" in gymbro-api|gymbro-worker) ;; *) echo "BIN must be gymbro-api or gymbro-worker, not $BIN" >&2; exit 1 ;; esac \
 && cargo build --release --locked --bin "$BIN" \
 && cp "target/release/$BIN" /service

FROM debian:bookworm-slim
ARG BIN=gymbro-api
# ca-certificates: the services check Supabase's (and Claude's, GitHub's, RevenueCat's) TLS
# certificates with the system roots.
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates \
 && rm -rf /var/lib/apt/lists/* \
 && useradd --system --uid 10001 --no-create-home gymbro
COPY --from=build /service /usr/local/bin/service
LABEL org.opencontainers.image.title="$BIN"
USER gymbro
# The api listens on PORT; the worker ignores it.
ENV PORT=8080
EXPOSE 8080
CMD ["/usr/local/bin/service"]
