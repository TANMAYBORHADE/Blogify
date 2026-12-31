# ── STAGE 1: Build the React app ──────────────────────
# This stage compiles React into static HTML/CSS/JS files
FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS builder

WORKDIR /app

COPY package*.json ./
# npm ci installs exactly what package-lock.json says (reproducible builds)
RUN npm ci

COPY . .

ARG VITE_API_URL=/
ENV VITE_API_URL=$VITE_API_URL

# Vite builds the app into /app/dist folder
RUN npm run build


# ── STAGE 2: Serve with Nginx ─────────────────────────
# We throw away Node entirely and use a tiny web server
FROM nginx:alpine@sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8

# Copy the built React files from Stage 1
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy our custom nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY nginx-main.conf /etc/nginx/nginx.conf
USER nginx
EXPOSE 8080
ENTRYPOINT []

CMD ["nginx", "-g", "daemon off;"]