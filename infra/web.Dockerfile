FROM node:22-bookworm-slim AS builder
WORKDIR /studio
ENV NEXT_TELEMETRY_DISABLED=1
ARG NEXT_PUBLIC_BRAND_NAME=PracticX
ENV NEXT_PUBLIC_BRAND_NAME=$NEXT_PUBLIC_BRAND_NAME
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/package.json
COPY packages/simulation/package.json packages/simulation/package.json
RUN npm ci
COPY apps/web apps/web
COPY packages packages
RUN npm run build

FROM node:22-bookworm-slim
WORKDIR /studio
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
COPY --from=builder --chown=node:node /studio /studio
USER node
EXPOSE 3000
CMD ["npm", "run", "start", "-w", "@practicx/web", "--", "--hostname", "0.0.0.0"]
