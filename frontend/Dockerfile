# ── STAGE 1: Build the React app ──────────────────────
# This stage compiles React into static HTML/CSS/JS files
FROM node:24-alpine AS builder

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
# Final image = only Nginx + the built files (~25MB total)
FROM nginx:alpine

# Copy the built React files from Stage 1
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy our custom nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]