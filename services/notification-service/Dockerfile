FROM node:22-alpine AS builder

WORKDIR /app

COPY services/notification-service/package*.json ./
RUN npm ci

COPY services/notification-service/tsconfig.json ./
COPY services/notification-service/src ./src
COPY tsconfig.base.json /tsconfig.base.json

RUN npm run build

FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production

COPY services/notification-service/package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist

USER node
CMD ["node", "dist/server.js"]
