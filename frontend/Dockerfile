# StackNote 前端（Next.js 15 standalone）多阶段构建
# 构建示例：
#   docker build -t stacknote-frontend \
#     --build-arg NPM_REGISTRY=https://registry.npmmirror.com \
#     --build-arg API_PROXY_TARGET=http://backend:8080 \
#     --build-arg NEXT_PUBLIC_SITE_URL=http://192.168.79.131:3000 \
#     ./frontend

# ---------- 1. 安装依赖 ----------
FROM node:22-alpine AS deps
# Alpine 上 Next.js 运行需要的兼容库
RUN apk add --no-cache libc6-compat
WORKDIR /app
ARG NPM_REGISTRY=https://registry.npmjs.org
RUN npm config set registry "$NPM_REGISTRY"
COPY package.json package-lock.json ./
RUN npm ci

# ---------- 2. 构建 ----------
FROM node:22-alpine AS builder
RUN apk add --no-cache libc6-compat
WORKDIR /app
ARG NPM_REGISTRY=https://registry.npmjs.org
RUN npm config set registry "$NPM_REGISTRY"

# /api/* 的 rewrites 目标在构建期写入路由清单，Docker 网络内后端服务名为 backend
ARG API_PROXY_TARGET=http://backend:8080
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
# NEXT_PUBLIC_* 在构建期内联到客户端产物
ENV API_PROXY_TARGET=$API_PROXY_TARGET \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_API_MODE=real \
    NEXT_OUTPUT=standalone \
    NEXT_TELEMETRY_DISABLED=1

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---------- 3. 运行 ----------
FROM node:22-alpine AS runner
RUN apk add --no-cache libc6-compat
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 --ingroup nodejs nextjs

# standalone 产物已包含 server.js 与精简后的 node_modules（单项目位于 .next/standalone 根目录）
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
# 静态资源与 public 目录不在 standalone 内，需单独复制
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
