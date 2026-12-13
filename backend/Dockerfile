# Build context is the repository root (see compose.yml), so the image can
# contain both the backend and the website.

FROM node:26-slim AS build
WORKDIR /app
COPY backend/package.json backend/package-lock.json ./
RUN npm ci
COPY backend/tsconfig.json ./
COPY backend/src ./src
RUN npm run build && npm prune --omit=dev

FROM node:26-slim
ENV NODE_ENV=production \
    PORT=80 \
    STATIC_DIR=/app/website \
    DATABASE_PATH=/app/data/sunday-runday.db
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY website ./website
# The SQLite database lives in a volume mounted here; it must belong to the node user.
RUN mkdir -p /app/data && chown node:node /app/data
USER node
EXPOSE 80
CMD ["node", "dist/server.js"]
