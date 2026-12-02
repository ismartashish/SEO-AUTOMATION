# Build stage
FROM node:22-bullseye-slim AS builder

WORKDIR /app

COPY package.json tsconfig.json vite.config.ts tailwind.config.ts postcss.config.js index.html ./
RUN npm install

COPY src/ ./src/
RUN npm run build

# Production runtime stage with Nginx
FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY ../infrastructure/nginx/frontend.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
