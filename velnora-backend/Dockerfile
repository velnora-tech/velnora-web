# -----------------------------
# Build Stage
# -----------------------------
# Match the Go version in go.mod (1.25.0)
FROM golang:1.27-alpine AS builder

WORKDIR /app

# Install git for Go modules
RUN apk add --no-cache git

# Cache dependencies
COPY go.mod go.sum ./
RUN go mod download

# Copy source code
COPY . .

# Build binary
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 \
    go build -ldflags="-s -w" -o server ./cmd/api

# -----------------------------
# Runtime Stage
# -----------------------------
FROM alpine:3.24

WORKDIR /app

RUN apk add --no-cache ca-certificates

# Copy binary and migrations folder
COPY --from=builder /app/server .
COPY --from=builder /app/migrations ./migrations

# Ensure empty uploads directory exists without copying local dev files
RUN mkdir -p uploads

ENV PORT=8080

EXPOSE 8080

CMD ["./server"]
