FROM node:26.15.1-slim AS builder
RUN npm install -g pnpm@12.18.0

FROM builder AS web
WORKDIR /web
COPY web/package.json web/pnpm-lock.yaml web/pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY web ./
RUN pnpm build

FROM builder AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --prod --frozen-lockfile

FROM node:26.15.1-slim
WORKDIR /app
RUN apt-get update && apt-get upgrade -y --no-install-recommends \
  && rm -rf /var/lib/apt/lists/* /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
COPY --from=deps /app/node_modules ./node_modules
COPY package.json server.mjs hub-resources.mjs rate-limit.mjs sign-in-email.mjs ./
COPY --from=web /web/dist /app/web
USER node
ENV NODE_ENV=production PORT=3081 AUTH_WEB_DIR=/app/web
EXPOSE 3081
CMD ["node", "server.mjs"]
