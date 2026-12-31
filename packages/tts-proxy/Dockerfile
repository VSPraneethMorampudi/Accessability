# Build: docker build -t a11yw-tts-proxy -f packages/tts-proxy/Dockerfile packages/tts-proxy
# Run:   docker run --env-file .env -p 8787:8787 --read-only --cap-drop ALL a11yw-tts-proxy
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json ./
RUN npm install --no-audit --no-fund esbuild@0.28.2
COPY src ./src
RUN npx esbuild src/node.ts --bundle --platform=node --target=node20 --format=esm --outfile=dist/server.mjs

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/dist/server.mjs ./server.mjs
# No runtime dependencies at all; run as the unprivileged "node" user.
USER node
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8787/healthz || exit 1
CMD ["node", "server.mjs"]
