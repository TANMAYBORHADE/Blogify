FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS dependencies
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts

# Match the Alpine release used by the Node build. Keep npm in the build stage.
FROM alpine:3.25@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
RUN apk add --no-cache libstdc++ libatomic ca-certificates \
    && addgroup -g 1000 node && adduser -D -u 1000 -G node node
COPY --from=dependencies /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
ENV NODE_ENV=production
COPY --from=dependencies /app/node_modules ./node_modules
COPY package.json config.js server.js ./
COPY db/ db/
COPY migrations/ migrations/
COPY routes/ routes/
COPY middleware/ middleware/
COPY validation/ validation/
USER node
RUN node --version
EXPOSE 5000
CMD ["node", "server.js"]
