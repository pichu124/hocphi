FROM node:22-slim
WORKDIR /app
COPY package.json ./
COPY server ./server
COPY web ./web
RUN mkdir /du-lieu && chown node:node /du-lieu
ENV NODE_ENV=production HOST=0.0.0.0 DU_LIEU=/du-lieu NODE_OPTIONS=--disable-warning=ExperimentalWarning
VOLUME /du-lieu
USER node
CMD ["node", "server/index.js"]
