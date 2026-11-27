FROM node:26-slim
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY server.mjs ui.mjs ./
RUN mkdir -p /data && chown -R node:node /app /data
USER node
ENV PORT=3081 AUTH_DB_PATH=/data/auth.db
EXPOSE 3081
CMD ["node", "server.mjs"]
