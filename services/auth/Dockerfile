FROM node:26-slim AS web
WORKDIR /web
COPY web/package.json web/package-lock.json* ./
RUN npm install --no-audit --no-fund
COPY web ./
RUN npm run build

FROM node:26-slim
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install --omit=dev --no-audit --no-fund
COPY server.mjs hub-resources.mjs ./
COPY --from=web /web/dist /app/web
RUN mkdir -p /data && chown -R node:node /app /data
USER node
ENV PORT=3081 AUTH_DB_PATH=/data/auth.db AUTH_WEB_DIR=/app/web
EXPOSE 3081
CMD ["node", "server.mjs"]
