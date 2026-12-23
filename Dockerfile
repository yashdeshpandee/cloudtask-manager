# API image used by docker-compose. The web app is served by Vite in development.
FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server ./server
ENV PORT=4000
EXPOSE 4000
CMD ["node", "server/local.js"]
