FROM node:24-bookworm-slim

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=10000

COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
RUN npm ci --workspace=backend --include-workspace-root=false --include=dev

COPY backend/prisma.config.ts ./backend/prisma.config.ts
COPY backend/prisma/ ./backend/prisma/
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build npm run db:generate --workspace=backend

COPY backend/openapi.json ./backend/openapi.json
COPY backend/src/ ./backend/src/

WORKDIR /app/backend
USER node
EXPOSE 10000

CMD ["node", "src/server.js"]
