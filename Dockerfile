# Этап сборки
FROM node:22-alpine AS build
RUN corepack enable

# Define build arguments for environment variables
ARG VITE_API_URL
ARG VITE_DEMO_MODE=false
ARG VITE_BASE_PATH=/
ARG VITE_SECURITY_MODE

# Set environment variables during the build process
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_DEMO_MODE=$VITE_DEMO_MODE
ENV VITE_BASE_PATH=$VITE_BASE_PATH
ENV VITE_SECURITY_MODE=$VITE_SECURITY_MODE

WORKDIR /app

# Копируем файлы зависимостей
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Устанавливаем зависимости
RUN corepack install && HUSKY=0 pnpm install --frozen-lockfile

# Копируем исходный код
COPY . .

# Собираем приложение
RUN pnpm run build

# Этап production
FROM nginx:alpine

# Копируем собранные файлы из этапа сборки
COPY --from=build /app/dist /usr/share/nginx/html

# Копируем конфигурацию nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 9001

CMD ["nginx", "-g", "daemon off;"] 
