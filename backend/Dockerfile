FROM node:20-alpine

WORKDIR /app

# Install only production dependencies for a smaller runtime image.
COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

ENV NODE_ENV=production

# Drop root privileges in runtime container.
USER node

EXPOSE 5000

CMD ["node", "server.js"]