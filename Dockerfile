FROM node:22.12.0-alpine AS dependencies

RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY . .
RUN npm install --global pnpm@9.12.3 && pnpm install --frozen-lockfile

FROM dependencies AS builder

# Dummy build-time env so `next build` succeeds in Cloud Build without real
# secrets (.env is excluded from the build context via .dockerignore).
# Real values are injected at runtime via Cloud Run Variables & Secrets.
# Per Google docs (run/docs/configuring/services/environment-variables):
# - Dockerfile ENV sets defaults; service-level vars override them at runtime.
# - Service env vars are NOT visible during `docker build`.
# - Next.js inlines NEXT_PUBLIC_* at build time, so a change to any
#   NEXT_PUBLIC_* value requires a rebuild to reach the browser bundle.
#   Keep dummy defaults here; pass real public values via --build-arg in a
#   Cloud Build trigger (see docs/cloud-run-cms-deployment.md) or update the
#   defaults when rotating public endpoints. Never bake real secrets here.
# - CLOUDINARY_CLOUD_NAME is NOT NEXT_PUBLIC_ and is read at runtime (see
#   apps/cms/src/payload.config.ts), so it must exist in the runner stage
#   env. It is a public identifier (visible in every res.cloudinary.com URL),
#   so it is safe to default here; Cloud Run can override it at runtime.
ARG CALSITER_DATABASE_URI
ARG CALSITER_PAYLOAD_SECRET=build-placeholder-secret-min-32-chars-long-0000
ARG CALSITER_CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud
ARG CALSITER_SUPABASE_URL=https://your-project.supabase.co
ARG CALSITER_SUPABASE_ANON_KEY=build-placeholder-anon-key
ARG CALSITER_CLOUDINARY_API_KEY=build-placeholder
ARG CALSITER_CLOUDINARY_API_SECRET=build-placeholder
ARG CALSITER_ADMIN_PROD_URL=https://admin.yourdomain.com
ARG CALSITER_WEB_PROD_URL=https://app.yourdomain.com
ARG CALSITER_CMS_PROD_URL=https://cms.yourdomain.com
ARG CALSITER_COOKIE_DOMAIN=.yourdomain.com
ENV CALSITER_DATABASE_URI=$CALSITER_DATABASE_URI \
  CALSITER_PAYLOAD_SECRET=$CALSITER_PAYLOAD_SECRET \
  CALSITER_CLOUDINARY_CLOUD_NAME=$CALSITER_CLOUDINARY_CLOUD_NAME \
  CALSITER_SUPABASE_URL=$CALSITER_SUPABASE_URL \
  CALSITER_SUPABASE_ANON_KEY=$CALSITER_SUPABASE_ANON_KEY \
  CALSITER_CLOUDINARY_API_KEY=$CALSITER_CLOUDINARY_API_KEY \
  CALSITER_CLOUDINARY_API_SECRET=$CALSITER_CLOUDINARY_API_SECRET \
  CALSITER_ADMIN_PROD_URL=$CALSITER_ADMIN_PROD_URL \
  CALSITER_WEB_PROD_URL=$CALSITER_WEB_PROD_URL \
  CALSITER_CMS_PROD_URL=$CALSITER_CMS_PROD_URL \
  CALSITER_COOKIE_DOMAIN=$CALSITER_COOKIE_DOMAIN \
  NEXT_TELEMETRY_DISABLED=1 \
  NODE_ENV=production

RUN pnpm --filter @calsiter/cms build

FROM node:22.12.0-alpine AS runner

RUN apk add --no-cache libc6-compat libgcc libstdc++ vips-dev
WORKDIR /app

ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=8080
# Public Cloudinary identifier; read at runtime by the Cloudinary storage
# adapter (apps/cms/src/payload.config.ts -> cloudinary-adapter.ts). Unlike
# NEXT_PUBLIC_* this is not inlined at build time, so a Cloud Run runtime
# var/secret overrides it without a rebuild. Declared here so the runner
# image has a sane default even before Cloud Run vars are set.
ENV CALSITER_CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud
ENV NEXT_TELEMETRY_DISABLED=1
# Keep the V8 heap inside the Cloud Run memory limit (see
# cloudrun-service.yaml.example: 2Gi). Without this Node sizes the heap from
# the build/host machine and gets OOM-killed during Payload cold start,
# which Cloud Run reports as "failed to listen on PORT=8080".
ENV NODE_OPTIONS=--no-deprecation --max-old-space-size=1536

RUN addgroup --system --gid 1001 nodejs \
	&& adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/apps/cms/.next/standalone ./

USER nextjs

EXPOSE 8080

CMD ["sh", "-c", "HOSTNAME=0.0.0.0 PORT=${PORT:-8080} exec node apps/cms/server.js"]
