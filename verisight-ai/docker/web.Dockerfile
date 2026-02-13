# -----------------------
# Builder Stage
# -----------------------
FROM node:22-alpine AS builder

WORKDIR /app

# Build-time only: Next.js inlines NEXT_PUBLIC_* into client bundle.
# CLERK_SECRET_KEY is NOT passed here — server-only, provided at runtime via env_file.
ARG NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_docker_build_placeholder
ARG NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
ARG NEXT_PUBLIC_AI_BASE_URL=http://localhost:8001

ENV NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=$NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL
ENV NEXT_PUBLIC_AI_BASE_URL=$NEXT_PUBLIC_AI_BASE_URL

# Copy root package files (for monorepo)
COPY package.json package-lock.json* ./

# Install root dependencies (ignore peer dependency conflicts in container)
RUN npm install --legacy-peer-deps

# Copy apps and packages
COPY apps ./apps
COPY packages ./packages

# Build the web app (Clerk needs NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY set here)
WORKDIR /app/apps/web
RUN npm install --legacy-peer-deps
RUN npm run build

# -----------------------
# Runner Stage
# -----------------------
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

# Copy built app and package manifest from builder
COPY --from=builder /app/apps/web ./ 

# Install production dependencies in the runtime image
RUN npm install --omit=dev --legacy-peer-deps

EXPOSE 3000

CMD ["npm", "start"]
