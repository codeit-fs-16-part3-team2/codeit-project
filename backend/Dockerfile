FROM node:24-bookworm-slim

WORKDIR /app/backend

ENV NODE_ENV=production
ENV PORT=10000

COPY backend/package.json ./
COPY backend/prisma.config.ts ./
COPY backend/prisma/ ./prisma/
RUN npm install --include=dev \
    && DATABASE_URL=postgresql://build:build@localhost:5432/build npm run db:generate

COPY backend/openapi.json ./openapi.json
COPY backend/src/ ./src/

USER node
EXPOSE 10000

CMD ["node", "src/server.js"]
