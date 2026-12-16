FROM node:22-alpine AS builder

WORKDIR /app

COPY services/org-service/package*.json ./
RUN npm ci

COPY services/org-service/. ./
COPY tsconfig.base.json /tsconfig.base.json

RUN npm run build


FROM node:22-alpine

WORKDIR /app

COPY services/org-service/package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/drizzle ./drizzle

EXPOSE 3003

CMD ["npm", "start"]