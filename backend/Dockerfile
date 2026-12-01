FROM node:24-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=10000

COPY package.json package-lock.json ./
COPY frontend/package.json ./frontend/package.json
COPY backend/package.json ./backend/package.json
COPY backend/prisma.config.ts ./backend/prisma.config.ts
COPY backend/prisma/ ./backend/prisma/
RUN npm ci --workspace=backend
RUN cd backend && npx prisma generate
RUN npm prune --omit=dev --workspace=backend

COPY backend/openapi.json ./backend/openapi.json
COPY backend/src/ ./backend/src/

USER node
EXPOSE 10000
CMD ["node", "backend/src/server.js"]
