# BarBQ

BarBQ es una red social para estudiantes y profesionales de bioquímica. Permite compartir publicaciones, imágenes, reacciones y comentarios, además de ofrecer herramientas de administración y estadísticas.

**Contexto académico:** Trabajo Práctico 2 de Programación IV, UTN Avellaneda. Este repositorio reúne los sprints 1 al 4 del proyecto.

## Tecnologías

| Capa | Tecnologías |
|---|---|
| Frontend | Angular 22, TypeScript, Signals, componentes standalone, formularios reactivos y SCSS |
| Backend | NestJS 12, TypeScript, Passport/JWT, DTOs y `class-validator` |
| Persistencia | MongoDB Atlas mediante Mongoose 9 |
| Imágenes | Supabase Storage; bucket configurado por entorno (`imagenes` por defecto en el ejemplo) |
| PWA | Angular Service Worker, `manifest.webmanifest` e iconos BarBQ |

## Arquitectura

El frontend consume la API REST del backend mediante `HttpClient`. El interceptor agrega el JWT a las solicitudes protegidas y procesa respuestas `401`; los guards controlan la navegación de sesión y administración. La autorización efectiva no depende del navegador: NestJS valida el JWT y aplica guards de rol en los endpoints protegidos. Los servicios backend ejecutan la lógica de negocio y persisten usuarios, publicaciones y comentarios en MongoDB Atlas.

El JWT dura 15 minutos. La aplicación avisa a los 10 minutos y ofrece solicitar un nuevo token; si no se extiende, cierra la sesión al cumplirse el vencimiento.

### Mapa de carpetas

```text
BarBQ/
├── backend/
│   ├── src/
│   │   ├── comun/                         # Servicios y utilidades compartidas
│   │   │   └── almacenamiento-imagenes/   # Integración con Supabase Storage
│   │   ├── modulos/
│   │   │   ├── autenticacion/             # Login, registro, validación y refresco JWT
│   │   │   ├── usuarios/                  # Usuarios y operaciones administrativas
│   │   │   └── publicaciones/             # Publicaciones, comentarios y estadísticas
│   │   ├── app.module.ts                  # Configuración, MongoDB y módulos
│   │   └── main.ts                        # CORS, ValidationPipe y archivos locales heredados
│   ├── scripts/
│   │   └── migrar-imagenes-supabase.mjs   # Migración de imágenes locales existentes
│   ├── uploads/                           # Compatibilidad con imágenes locales anteriores
│   ├── .env.example                       # Plantilla sin secretos
│   └── package.json
├── frontend/
│   ├── public/
│   │   ├── icons/                         # Iconos PWA
│   │   ├── manifest.webmanifest
│   │   └── barbq.svg                      # Marca/favicon
│   ├── src/
│   │   ├── app/
│   │   │   ├── caracteristicas/           # Páginas de autenticación, publicaciones,
│   │   │   │                               # perfil y administración
│   │   │   ├── compartido/                 # UI atómica, pipes y directivas
│   │   │   ├── nucleo/                     # Configuración, modelos, servicios,
│   │   │   │                               # interceptor y guards
│   │   │   └── app.routes.ts
│   │   ├── main.ts
│   │   └── styles.scss
│   ├── ngsw-config.json
│   ├── angular.json                        # Service Worker en configuración production
│   └── package.json
└── README.md
```

### Organización de Angular

- `caracteristicas/` agrupa páginas y componentes propios de cada dominio.
- `compartido/ui/` contiene componentes reutilizables organizados en átomos, moléculas y organismos.
- `nucleo/` concentra modelos, servicios HTTP, guards, interceptor, validadores y configuración.
- Los componentes, pipes y directivas son standalone; las plantillas usan Signals y el control de flujo moderno de Angular.

### Organización de NestJS

- `autenticacion/` gestiona registro, login, estrategia JWT, autorización y refresco.
- `usuarios/` gestiona los perfiles y las operaciones reservadas a administradores.
- `publicaciones/` incluye controladores, servicios, DTOs y esquemas de publicaciones, comentarios y estadísticas.
- `comun/almacenamiento-imagenes/` encapsula la carga de archivos a Supabase Storage.
- `main.ts` habilita CORS, validación global y sirve `/uploads` para archivos locales heredados.

## Configuración del entorno

### Backend

Desde `backend/`, copia la plantilla y completa los valores localmente:

```bash
cp .env.example .env
```

Variables requeridas:

```dotenv
MONGODB_URI=mongodb+srv://USUARIO:CONTRASENA@CLUSTER/BASE
JWT_SECRET=REEMPLAZAR_POR_UN_SECRETO_ALEATORIO_LARGO
FRONTEND_URL=http://localhost:4200
PORT=3000
SUPABASE_URL=https://PROJECT_REF.supabase.co
SUPABASE_SERVICE_ROLE_KEY=CONFIGURAR_LOCALMENTE_Y_NO_COMPARTIR
SUPABASE_BUCKET_IMAGENES=imagenes
```

`SUPABASE_SERVICE_ROLE_KEY` es una credencial privada: debe permanecer en `backend/.env`, fuera del repositorio y nunca en el frontend. Configura el acceso de red de MongoDB Atlas para el entorno desde el que ejecutes el backend. El bucket usado para servir las imágenes debe permitir acceso público de lectura si se guardan URLs públicas.

El script `npm run migrar:imagenes` migra archivos locales existentes a Supabase. Ejecutarlo es opcional y solo corresponde si hay archivos locales que deban migrarse; conserva los originales.

### Frontend

La URL base de la API está definida en [api.config.ts](frontend/src/app/nucleo/configuracion/api.config.ts): en desarrollo usa `http://localhost:3000` y en producción debe reemplazarse `https://TU-BACKEND.vercel.app` por el dominio real del proyecto backend en Vercel.

Angular no necesita las credenciales de MongoDB ni la clave de servicio de Supabase. Las imágenes se cargan a través del backend.

### Despliegue en Vercel

Despliega el monorepo como **dos proyectos Vercel**, ambos vinculados al mismo repositorio:

1. Crea el proyecto del backend y configura **Root Directory** como `backend`. `backend/vercel.json` adapta NestJS a una función serverless.
2. En **Settings → Environment Variables** del backend, configura `MONGODB_URI`, `JWT_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` y, opcionalmente, `SUPABASE_BUCKET_IMAGENES`. Define también `FRONTEND_URL` con el origen exacto del frontend, por ejemplo `https://barbq.vercel.app`.
3. Despliega el backend y copia su dominio HTTPS asignado por Vercel.
4. En [api.config.ts](frontend/src/app/nucleo/configuracion/api.config.ts), reemplaza `https://TU-BACKEND.vercel.app` por el dominio HTTPS real del backend.
5. Crea el proyecto del frontend con **Root Directory** `frontend`.
6. Despliega el frontend. `frontend/vercel.json` compila Angular y configura el fallback de rutas para la aplicación.

No configures `PORT` para el backend en Vercel: la plataforma administra el puerto de las funciones. Si cambias el dominio del frontend o del backend, actualiza respectivamente `FRONTEND_URL` y la URL de producción en `api.config.ts`, y vuelve a desplegar para que tome efecto. Mantén las claves privadas únicamente en las variables de entorno del backend.

## Instalación y ejecución local

Requiere Node.js compatible con las versiones declaradas en cada proyecto y acceso configurado a MongoDB Atlas y Supabase.

1. Instala y configura el backend:

   ```bash
   cd backend
   npm install
   cp .env.example .env
   # Completar backend/.env con los valores propios
   npm run start:dev
   ```

   La API queda disponible en `http://localhost:3000`.

2. En otra terminal, instala y ejecuta el frontend:

   ```bash
   cd frontend
   npm install
   npm start
   ```

   También se puede iniciar con `npx ng serve`. La aplicación queda disponible en `http://localhost:4200`.

3. Para comprobar las compilaciones:

   ```bash
   # En backend/
   npm run build

   # En frontend/
   npm run build
   ```

No agregues `backend/.env` a Git ni compartas sus valores. El archivo `.env.example` contiene únicamente valores de muestra.

## API REST

Las rutas de publicaciones, comentarios y administración requieren JWT salvo que se indique lo contrario. Envíalo como `Authorization: Bearer <token>`. Los endpoints de administración requieren además el perfil `administrador`. Las cargas de imágenes usan `multipart/form-data`.

| Método | Ruta | Autenticación | Descripción |
|---|---|---|---|
| `POST` | `/autenticacion/registro` | No | Registra un usuario con imagen de perfil y devuelve usuario y JWT. |
| `POST` | `/autenticacion/login` | No | Inicia sesión con correo o nombre de usuario y contraseña. |
| `POST` | `/autenticacion/autorizar` | JWT actual | Valida el token y devuelve los datos vigentes del usuario. Acepta token en Bearer o en el body. |
| `POST` | `/autenticacion/refrescar` | JWT actual | Emite un JWT nuevo de 15 minutos si el actual sigue siendo válido. |
| `GET` | `/usuarios` | Administrador | Lista usuarios sin exponer contraseñas. |
| `POST` | `/usuarios` | Administrador | Crea un usuario; admite perfil `usuario` o `administrador` e imagen. |
| `DELETE` | `/usuarios/:id` | Administrador | Deshabilita un usuario mediante baja lógica. |
| `POST` | `/usuarios/:id/habilitar` | Administrador | Habilita nuevamente un usuario. |
| `POST` | `/publicaciones` | JWT | Crea una publicación con título, descripción e imagen opcional. |
| `GET` | `/publicaciones` | JWT | Lista publicaciones activas. Query params: `ordenarPor` (`fecha` o `meGusta`), `usuarioId`, `offset`, `limit`; puede incluir comentarios recientes con `incluirComentarios` y `limiteComentarios`. |
| `GET` | `/publicaciones/:id` | JWT | Obtiene el detalle de una publicación activa. |
| `DELETE` | `/publicaciones/:id` | JWT; autor o administrador | Da de baja la publicación y sus comentarios asociados. |
| `POST` | `/publicaciones/:id/me-gusta` | JWT | Agrega el like del usuario autenticado; no permite duplicados. |
| `DELETE` | `/publicaciones/:id/me-gusta` | JWT | Quita el like del usuario autenticado. |
| `POST` | `/publicaciones/:id/comentarios` | JWT | Crea un comentario asociado a la publicación y al usuario. |
| `GET` | `/publicaciones/:id/comentarios` | JWT | Lista comentarios activos, ordenados por fecha descendente; acepta `offset` y `limit` y devuelve el total. |
| `PUT` | `/publicaciones/:id/comentarios/:comentarioId` | JWT; autor del comentario | Edita el mensaje y marca el comentario como modificado. |
| `GET` | `/publicaciones/estadisticas/publicaciones-por-usuario` | Administrador | Cuenta publicaciones por usuario entre `fechaDesde` y `fechaHasta`. |
| `GET` | `/publicaciones/estadisticas/comentarios-en-tiempo` | Administrador | Agrupa comentarios por fecha entre `fechaDesde` y `fechaHasta`. |
| `GET` | `/publicaciones/estadisticas/comentarios-por-publicacion` | Administrador | Cuenta comentarios por publicación entre `fechaDesde` y `fechaHasta`. |

## Roles y funcionalidades de interfaz

- **`usuario`**: puede publicar, comentar y reaccionar; puede dar de baja sus propias publicaciones.
- **`administrador`**: además de las acciones de usuario, puede administrar cuentas, dar de baja publicaciones de terceros y consultar estadísticas.
- Las cuentas nuevas se registran como `usuario`. El dashboard administrativo permite crear usuarios con cualquiera de los dos perfiles; no hay una ruta de API para cambiar el perfil de una cuenta ya existente.

Pipes propios:

| Pipe | Función | Uso |
|---|---|---|
| `tiempoRelativo` | Presenta fechas como “hace 5 min” o una fecha localizada. | Tarjetas de publicación. |
| `rolUsuario` | Convierte el perfil en una etiqueta legible. | Dashboard de usuarios. |
| `truncarTexto` | Limita textos extensos para la vista de tarjetas. | Tarjetas de publicación. |

Directivas propias:

| Directiva | Función | Uso |
|---|---|---|
| `appResaltarAdmin` | Aplica una clase visual para destacar perfiles administradores. | Dashboard de usuarios. |
| `appImagenRespaldo` | Usa una imagen alternativa si falla la carga de una imagen. | Tarjetas y vistas con imágenes. |
| `appAutoFoco` | Enfoca el campo indicado al presentarse el formulario. | Formulario de alta de usuarios. |

## PWA

La aplicación declara nombre, colores, idioma, orientación, iconos y ruta inicial en `frontend/public/manifest.webmanifest`. Angular configura el Service Worker mediante `frontend/ngsw-config.json` y lo habilita en el build de producción (`ng build`). Para instalarla como PWA, servirla desde HTTPS; `localhost` también es válido durante el desarrollo.

## Pruebas y estado de validación

Los comandos disponibles son `npm test` en frontend y `npm test` / `npm run test:e2e` en backend. La suite e2e del backend contiene actualmente una comprobación básica de `/`; no sustituye pruebas de integración de todos los endpoints.

