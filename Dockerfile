FROM golang:1.20-alpine AS builder
WORKDIR /app
COPY . .
WORKDIR /app/velnora-backend
RUN go build -o /api ./cmd/api

FROM alpine:latest
RUN apk add --no-cache postgresql-client
WORKDIR /app
# Copy the built binary
COPY --from=builder /api /api
# Copy the entire app for static files and migrations
COPY --from=builder /app /app
# Copy and set up the startup script
COPY start.sh /start.sh
RUN chmod +x /start.sh

# Run from the backend directory so that "../velnora-frontend" path resolves correctly for static files
WORKDIR /app/velnora-backend
ENV PORT=8080
CMD ["/start.sh"]
