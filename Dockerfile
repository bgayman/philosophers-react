# syntax = docker/dockerfile:1

# Stage 1: Build React app
FROM node:22.9.0-slim as build

# Set working directory
WORKDIR /app

# Install dependencies
COPY package.json package-lock.json ./
RUN npm ci

# Copy the source code into the container
COPY . .

# Build the app (this will output to the `build` folder)
RUN npm run build

# Stage 2: Serve the built site with the small Node server in server/, which also writes each page's
# link-preview tags into index.html (see server/meta.js). MAPKIT_JS_TOKEN and MAPKIT_JS_TOKEN_APP are read
# from the environment (Fly secrets) at run time.
FROM node:22.9.0-slim

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=80

COPY server ./server
COPY src/gallery/catalog.json ./server/gallery-catalog.json
COPY src/compare/comparisons.json ./server/comparisons.json
COPY --from=build /app/build ./build

# Expose port 80 for HTTP traffic
EXPOSE 80

CMD ["node", "server/server.js"]
