# ═══════════════════════════════════════════════════════════════════
#  BLOGIFY — UNIT 5: Docker Swarm Orchestration
#  Run these commands step by step from inside the blogify/ folder
# ═══════════════════════════════════════════════════════════════════

# ───────────────────────────────────────────────────────────────────
#  5.1 — Introduction to Docker Swarm / Initialize Swarm
# ───────────────────────────────────────────────────────────────────

# Initialize a single-node Swarm (run once on your machine)
docker swarm init

# Verify Swarm is active
docker info | grep Swarm
# Expected output:  Swarm: active

# See the manager node
docker node ls
# Expected: one node listed with role = Leader


# ───────────────────────────────────────────────────────────────────
#  BEFORE DEPLOYING: Build & push images to Docker Hub
#  (Required because Swarm pulls images, it doesn't build locally)
# ───────────────────────────────────────────────────────────────────

# Login to Docker Hub
docker login

# Build images (replace "youruser" with your Docker Hub username)
docker build -t youruser/blogify-backend:latest ./backend
docker build -t youruser/blogify-frontend:latest --build-arg VITE_API_URL=/ ./frontend

# Push them
docker push youruser/blogify-backend:latest
docker push youruser/blogify-frontend:latest

# Tell the stack file which Docker Hub user / image tag to use
# (docker-stack.yml defaults to tborhade005 and :latest)
export DOCKERHUB_USER=youruser
export IMAGE_TAG=latest

# Load secrets from your PRIVATE env file into this shell (never commit it):
#   POSTGRES_PASSWORD, JWT_SECRET and CORS_ORIGIN are required by docker-stack.yml
set -a; source backend/.env.docker; set +a
# Then proceed:


# ───────────────────────────────────────────────────────────────────
#  5.2 — Deploy the Stack / Docker Service Management
# ───────────────────────────────────────────────────────────────────

# Deploy the stack (run from blogify/ folder)
docker stack deploy -c docker-stack.yml blogify

# List all services in the stack
docker service ls
# Shows: blogify_db, blogify_backend, blogify_frontend with replica counts

# See detailed info for a service
docker service ps blogify_backend
docker service ps blogify_frontend

# Inspect a service (full config)
docker service inspect blogify_backend --pretty


# ───────────────────────────────────────────────────────────────────
#  5.3 — Scaling Services (High Availability)
# ───────────────────────────────────────────────────────────────────

# Scale backend to 3 replicas
docker service scale blogify_backend=3

# Scale frontend to 3 replicas
docker service scale blogify_frontend=3

# Verify scaling happened
docker service ls
docker service ps blogify_backend

# Scale back down to 2
docker service scale blogify_backend=2
docker service scale blogify_frontend=2


# ───────────────────────────────────────────────────────────────────
#  5.4 — Rolling Updates & Rollback
# ───────────────────────────────────────────────────────────────────

# Tag a new version of backend (simulate a new release)
docker build -t youruser/blogify-backend:v2 ./backend
docker push youruser/blogify-backend:v2

# Perform a rolling update (updates 1 replica at a time with 10s delay)
docker service update \
  --image youruser/blogify-backend:v2 \
  blogify_backend

# Watch the update happening live
docker service ps blogify_backend
# You'll see old tasks shutting down and new ones starting one by one

# If something goes wrong — rollback to previous version instantly
docker service rollback blogify_backend

# Verify rollback succeeded
docker service ps blogify_backend


# ───────────────────────────────────────────────────────────────────
#  5.5 — Network Configuration (Overlay Network)
# ───────────────────────────────────────────────────────────────────

# List all Swarm networks
docker network ls
# Look for: blogify_blogify-overlay with driver = overlay

# Inspect the overlay network
docker network inspect blogify_blogify-overlay

# Key difference vs bridge network:
#   bridge  → works only on a single host
#   overlay → spans multiple Swarm nodes (enables multi-host communication)


# ───────────────────────────────────────────────────────────────────
#  5.6 — Docker Swarm Monitoring
# ───────────────────────────────────────────────────────────────────

# Check all nodes in the Swarm
docker node ls

# Check all running services
docker service ls

# Check tasks (containers) for each service
docker service ps blogify_backend
docker service ps blogify_frontend
docker service ps blogify_db

# Live resource usage (CPU, memory) for all containers
docker stats

# View logs for a service (all replicas combined)
docker service logs blogify_backend
docker service logs blogify_frontend -f        # -f to stream live logs

# View logs for the DB
docker service logs blogify_db

# Inspect a specific node
docker node inspect self --pretty

# Check overall stack status
docker stack ps blogify


# ───────────────────────────────────────────────────────────────────
#  TEAR DOWN (when done with demo)
# ───────────────────────────────────────────────────────────────────

# Remove the entire stack
docker stack rm blogify

# Leave Swarm mode (only if you want to go back to normal Docker)
docker swarm leave --force