# Inscripulso

Sistema web de inscripciones para un centro educativo: formulario por secciones con validación en tiempo real, panel administrativo, métricas, configuración con historial de cambios y un sorteo de ingresos con balance de género, grupos de hermanos y suplentes.

**Demo en vivo:** https://benjamin-chain.github.io/inscripulso-demo/

Usuarios de la demo: `admin` (administración) y `voluntario`, con contraseña `demo1234`. También se puede entrar como visitante (solo lectura).

> Versión pública de un sistema que desarrollé para un cliente real y que está en producción. El nombre del centro, la marca, los usuarios y todas las inscripciones de esta versión son ficticios.

## Qué hace

| Área | Funcionalidad |
|---|---|
| Formulario | 11 secciones (datos del estudiante, domicilio con mapa y zona, trayectoria educativa, composición del hogar, ingresos y beneficios, vivienda y trabajo, hermanos, etc.) con guardado por sección y progreso |
| Reglas | Estrato socioeconómico y condicionalidad calculados en el servidor según ingresos, integrantes del hogar, beneficios y zona de tolerancia |
| Roles | Administración, voluntarios (editan lo que cargaron) y visitantes (solo lectura), con JWT |
| Listado | Búsqueda, filtros, paginación, años archivados, marca "fuera de sorteo" con motivo |
| Métricas | Inscripciones por día, rendimiento por voluntario, hermanos inscriptos y hermanos en el centro |
| Configuración | Límites de ingresos por integrantes, cupos del sorteo, edades, año activo y fecha del sorteo, con historial de cambios y recálculo automático |
| Sorteo | Etapas (grupos de hermanos, hermanos en el centro, individuales), balance de género, suplentes e historial |
| Exportes | PDF por inscripción, PDF masivo, ZIP, Excel y SQL; importación desde Excel |
| Datos | MongoDB con una colección por año y un framework propio de migraciones con backup previo |

## Stack

| Capa | Tecnologías |
|---|---|
| Frontend | React 18, React Router, MUI, Bootstrap, Leaflet |
| Backend | Node.js, Express 5, Mongoose, JWT, bcrypt, pdf-lib, SheetJS |
| Base de datos | MongoDB |
| Infra | Docker Compose para correrlo completo, GitHub Actions (tests + demo en GitHub Pages) |

## Dos formas de probarlo

### 1. Demo en el navegador (sin instalar nada)

La demo publicada corre el frontend real con un **backend simulado en el navegador** (`frontend/src/demo/`): intercepta las llamadas a `/api` y responde con la misma lógica que el servidor. El cálculo de estrato y el sorteo usan el mismo código que el backend. Los datos se guardan en tu navegador y se pueden restablecer.

Lo que genera archivos en el servidor (exportes PDF, Excel, ZIP y SQL, importación de Excel) y la búsqueda de direcciones no están disponibles en la demo.

Para correr la demo en local:

```bash
cd frontend
npm install
REACT_APP_DEMO_MODE=true npm start
```

### 2. Proyecto completo con base de datos

Con Docker (MongoDB + API + frontend compilado):

```bash
docker compose up --build
```

Abrí http://localhost:3001. Al arrancar se crean los usuarios de prueba (`admin`, `voluntario` y `visitante`, contraseña `demo1234`) y cinco inscripciones de ejemplo que cubren los casos del formulario.

Sin Docker, con un MongoDB propio:

```bash
cd server
cp .env.example .env              # completá MONGODB_URI y JWT_SECRET
npm install
node scripts/crear-usuarios-demo.js
node scripts/crear-inscripcion-demo.js
npm start                         # API en http://localhost:3001

cd ../frontend
npm install
npm start                         # http://localhost:3000 (usa el proxy hacia :3001)
```

## Estructura

```
frontend/
  src/components/          pantallas: formulario por secciones, listado, métricas, sorteo, admin
  src/hooks/, src/utils/   lógica de validación, zona, filtros y paginación (con tests)
  src/demo/                backend simulado para la demo pública
server/
  routes/                  auth, usuarios, inscripciones, sorteo, configuración, métricas, direcciones
  models/                  Mongoose: inscripción, usuario, configuración, sorteo, contadores
  utils/                   reglas de estrato, ingresos, hermanos, exportes PDF/Excel/SQL (con tests)
  migrations/              migraciones de esquema con plantilla y guía de backup
  scripts/                 usuarios e inscripciones de ejemplo
docker-compose.yml, Dockerfile
```

## Tests

```bash
cd server && npm test                                          # 53 tests (node:test)
cd frontend && CI=true npx react-scripts test --watchAll=false  # 66 tests (Jest)
```

Cada push corre los tests y publica la demo con GitHub Actions.

## Cómo lo trabajé

El sistema se usó en producción durante el período de inscripciones y fue creciendo con cada pedido del cliente: guardado por secciones, cálculo de estrato en el servidor, colecciones por año, sorteo con cupos configurables. Usé un asistente de IA como pair programmer y documenté cada cambio grande con un plan antes de implementarlo.

Autor: [Benjamín Chaín](https://benjamin-chain.github.io/)
