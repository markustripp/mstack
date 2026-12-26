FROM node:26.13.1-slim AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY web ./
RUN npm run build

FROM node:26.13.1-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN apt-get update && apt-get upgrade -y --no-install-recommends \
  && rm -rf /var/lib/apt/lists/* \
  && npm ci --omit=dev --no-audit --no-fund \
  && rm -rf /root/.npm /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
COPY server.mjs hub-resources.mjs sign-in-email.mjs ./
COPY --from=web /web/dist /app/web
RUN chown -R node:node /app
USER node
ENV PORT=3081 AUTH_WEB_DIR=/app/web
EXPOSE 3081
CMD ["node", "server.mjs"]
