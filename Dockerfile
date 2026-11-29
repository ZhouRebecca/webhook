FROM node:22-alpine AS builder

# 创建工作目录
WORKDIR /app

# 复制项目文件
COPY . .

# 安装依赖并构建
RUN npm install && npm run build

# 创建生产镜像
FROM node:22-alpine

# 创建工作目录
WORKDIR /app

# 复制构建产物和依赖
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules

# 设置入口点
ENTRYPOINT ["node", "/app/dist/index.js"]