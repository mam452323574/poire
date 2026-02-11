# --- Stage 1: Build ---
FROM node:20-slim AS builder

WORKDIR /usr/src/app

# Build tools pour compiler les addons natifs (tfjs-node)
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 make g++ \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./

RUN npm ci --omit=dev

# --- Stage 2: Runtime ---
FROM node:20-slim

ENV NODE_ENV=production

WORKDIR /usr/src/app

# Copier les node_modules depuis le stage builder
COPY --from=builder /usr/src/app/node_modules ./node_modules

# Copier le reste du code source
COPY . .

# Changer la propriété des fichiers vers l'utilisateur 'node'
RUN chown -R node:node /usr/src/app

# Basculer sur l'utilisateur non-root
USER node

# Exposer le port de l'application
EXPOSE 3000

# Commande de démarrage
CMD ["node", "src/app.js"]
