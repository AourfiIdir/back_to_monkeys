# Musée 2046: the game server and the built client in one image.
# Runs on any long-running Docker host (Render, Railway, Fly.io, a VPS…), always on.
#   docker build -t musee2046 .
#   docker run -p 3000:3000 -v musee-data:/data --env-file .env musee2046
FROM node:22-slim

WORKDIR /app
COPY package.json package-lock.json ./
COPY client/package.json client/
COPY server/package.json server/
COPY shared/package.json shared/
RUN npm ci --include=dev

COPY . .
RUN npm run content:check && npm run build && npm prune --omit=dev && npm cache clean --force \
  && mkdir -p /data && chown node:node /data

# visitor tokens, photo log: mount a volume here to keep them across deploys
ENV NODE_ENV=production PORT=3000 DATA_DIR=/data
VOLUME /data
EXPOSE 3000
USER node
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["npm", "start"]
