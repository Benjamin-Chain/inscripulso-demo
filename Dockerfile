# Imagen única: compila el frontend y lo sirve desde el servidor Express.
FROM node:22-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:22-slim
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/ ./
COPY --from=frontend /app/frontend/build /app/frontend/build
ENV PORT=3001
EXPOSE 3001
# Crea usuarios e inscripciones de ejemplo (si faltan) y arranca la API.
CMD ["sh", "-c", "node scripts/crear-usuarios-demo.js && node scripts/crear-inscripcion-demo.js && node server.js"]
