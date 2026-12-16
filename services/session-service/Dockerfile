FROM node:22-alpine AS builder

WORKDIR /app

COPY services/session-service/package*.json ./
RUN npm ci

COPY services/session-service/. ./
COPY tsconfig.base.json /tsconfig.base.json

# COPY proto ./proto

RUN npm run build


FROM node:22-alpine

WORKDIR /app

COPY services/session-service/package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist
# COPY --from=builder /app/proto ./proto
COPY --from=builder /app/drizzle ./drizzle

EXPOSE 3002
# EXPOSE 50052

CMD ["npm", "start"]