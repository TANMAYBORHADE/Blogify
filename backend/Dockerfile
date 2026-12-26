FROM node:26-alpine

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