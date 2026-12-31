FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33

WORKDIR /app

# Install only production dependencies for a smaller runtime image.
COPY package*.json ./
RUN npm ci --omit=dev \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx

COPY . .

ENV NODE_ENV=production

# Drop root privileges in runtime container.
USER node

EXPOSE 5000

CMD ["node", "server.js"]