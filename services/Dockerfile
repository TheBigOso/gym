# gymbro api image (draft, not deployed yet). Build from the services folder:
#   docker build -t gymbro-api .
# Two stages: compile with the Rust toolchain, then copy the one binary into a small Debian
# image that runs as a non-root user. Tests are not run here (they need Postgres and openssl);
# run them before building.

FROM rust:1.97-slim-bookworm AS build
# cmake and clang build aws-lc (the TLS and signature crypto library).
RUN apt-get update \
 && apt-get install -y --no-install-recommends cmake clang pkg-config \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY Cargo.toml Cargo.lock ./
COPY crates ./crates
RUN cargo build --release --locked -p gymbro-api \
 && cp target/release/gymbro-api /gymbro-api

FROM debian:bookworm-slim
# ca-certificates: the service checks Supabase's TLS certificate with the system roots.
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates \
 && rm -rf /var/lib/apt/lists/* \
 && useradd --system --uid 10001 --no-create-home gymbro
COPY --from=build /gymbro-api /usr/local/bin/gymbro-api
USER gymbro
ENV PORT=8080
EXPOSE 8080
CMD ["/usr/local/bin/gymbro-api"]
