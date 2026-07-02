FROM node:20-alpine
RUN npm install -g pnpm
WORKDIR /app
COPY package.json pnpm-workspace.yaml ./
COPY apps/backend/package.json ./apps/backend/
COPY packages/shared/package.json ./packages/shared/
RUN pnpm install
COPY . .
RUN pnpm --filter backend run db:generate
WORKDIR /app/apps/backend
EXPOSE 3001
CMD ["pnpm", "run", "dev"]
