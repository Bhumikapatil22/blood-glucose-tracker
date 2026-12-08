# One image for the whole app: the API also serves the built React frontend.
#   docker build -t sweety .
#   docker run -p 5000:5000 -e DATABASE_URL=... -e JWT_SECRET=... sweety

# ---- build the frontend
FROM node:22-alpine AS client
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend ./
RUN npm run build

# ---- run the API
FROM node:22-alpine
ENV NODE_ENV=production \
    PORT=5000 \
    CLIENT_DIST_DIR=/app/public \
    SCARF_ANALYTICS=false
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend ./
COPY --from=client /app/frontend/dist /app/public
USER node
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- http://localhost:5000/api/health || exit 1
# Create/update the tables, then start the server.
CMD ["sh", "-c", "node scripts/migrate.js && node src/server.js"]
