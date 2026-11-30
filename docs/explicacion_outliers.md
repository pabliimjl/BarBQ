# Explicación de decisiones fuera de `referencia-catedra`

La referencia de la cátedra (`referencia-catedra/`) reúne ejercicios de distintas
clases, no una aplicación integral. BarBQ conserva sus patrones reutilizables,
pero necesita completar flujos de una red social, seguridad de producción,
persistencia y métricas de los Sprints 1 al 5. Este documento registra las
decisiones que no tienen un ejemplo directo en esos ejercicios y dónde están
implementadas.

## Patrones de la cátedra que sí se conservaron

- **NestJS por módulos, controladores y servicios:** se tomó como base
  `referencia-catedra/clase-nest/src/alumnos/` y
  `referencia-catedra/jwt/src/auth/`. BarBQ conserva esa separación, con
  nombres en español y carpetas por responsabilidad (`controllers/`,
  `services/`, `dtos/`, `schemas/`) para los dominios reales.
- **Inyección de dependencias en NestJS:** se conserva la inyección por
  constructor mostrada en los controladores y servicios de `clase-nest`.
- **DTOs, formularios y validadores:** se reutilizan conceptualmente los DTOs
  del ejemplo NestJS y los formularios reactivos y validadores personalizados
  de `referencia-catedra/clase-formularios/src/app/`.
- **Rutas, guards y componentes de Angular:** se usa como referencia
  `referencia-catedra/guards/src/app/app.routes.ts` y sus guards. Las páginas
  de BarBQ se cargan de forma diferida con `loadComponent`, igual que en ese
  ejemplo, manteniendo las páginas standalone exigidas para el proyecto.
- **Esquemas Mongoose y carga de imágenes:** `mongo-test/src/` aporta el
  ejemplo de esquemas y referencias; `cloudinary/src/file/` muestra la
  separación de la subida de archivos en un servicio. BarBQ aplica esos
  conceptos con sus propios modelos y proveedor de almacenamiento.

## Diferencias y extensiones necesarias

### 1. Estructura por dominio y nombres en español

Los ejemplos NestJS de la cátedra son ejercicios pequeños: algunos usan
carpetas planas por recurso y otros nombres de clases o métodos en inglés.
BarBQ mantiene el patrón de módulo/controlador/servicio, pero separa cada
responsabilidad dentro de `backend/src/modulos/` para que autenticación,
usuarios y publicaciones puedan crecer sin mezclar DTOs, esquemas y rutas.
Los nombres funcionales y los identificadores propios del proyecto están en
español, como requiere BarBQ.

**Archivos:** `backend/src/app.module.ts`,
`backend/src/modulos/autenticacion/autenticacion.module.ts`,
`backend/src/modulos/usuarios/usuarios.module.ts` y
`backend/src/modulos/publicaciones/publicaciones.module.ts`.

### 2. Autenticación y controles de acceso completos

`referencia-catedra/jwt/` presenta JWT, guard y cookies, pero no el conjunto de
reglas de BarBQ: duración de 15 minutos, claims requeridos, estado lógico de
cuenta y autorización por dueño o administrador. Se conserva la separación
entre autenticación y guard que enseña el ejemplo, y se completa con
`PassportStrategy`, validación de usuario activo, excepciones HTTP específicas
y un interceptor Angular que adjunta el token Bearer. La configuración de
validación global amplía el `ValidationPipe` básico de `clase-nest`.

**Backend:** `backend/src/modulos/autenticacion/services/autenticacion.service.ts`,
`backend/src/modulos/autenticacion/estrategias/jwt.strategy.ts`,
`backend/src/comun/guardias/jwt-auth.guard.ts`,
`backend/src/comun/guardias/guardia-administrador.guard.ts`,
`backend/src/crear-aplicacion.ts`,
`backend/src/modulos/autenticacion/controllers/autenticacion.controller.ts`,
`backend/src/modulos/usuarios/controllers/usuarios.controller.ts`,
`backend/src/modulos/publicaciones/controllers/publicaciones.controller.ts`,
`backend/src/modulos/publicaciones/controllers/comentarios.controller.ts` y
`backend/src/modulos/publicaciones/controllers/estadisticas.controller.ts`.

**Frontend:** `frontend/src/app/nucleo/interceptores/interceptor-token.interceptor.ts`,
`frontend/src/app/nucleo/interceptores/interceptor-error-http.interceptor.ts`,
`frontend/src/app/nucleo/guardias/autenticacion.guard.ts`,
`frontend/src/app/nucleo/guardias/administrador.guard.ts` y
`frontend/src/app/nucleo/servicios/autenticacion.service.ts`.

### 3. Perfiles públicos y registro de visitas

La referencia enseña rutas parametrizadas y consultas por identificador, pero
no perfiles sociales ni medición de visitas. Se sigue el patrón de rutas,
controladores y servicios de la cátedra; se añade una consulta de perfil que
proyecta solo datos públicos y registra visitas de otros usuarios, sin contar
la visita del propio titular. La página muestra la actividad del perfil
mediante el servicio de publicaciones existente.

**Backend:** `backend/src/modulos/usuarios/controllers/perfil-publico.controller.ts`,
`backend/src/modulos/usuarios/services/usuarios.service.ts` y
`backend/src/modulos/usuarios/schemas/visita-perfil.schema.ts`.

**Frontend:** `frontend/src/app/caracteristicas/perfil/paginas/perfil-publico/perfil-publico.pagina.ts`,
`frontend/src/app/caracteristicas/perfil/paginas/perfil-publico/perfil-publico.pagina.html`,
`frontend/src/app/caracteristicas/perfil/paginas/perfil-publico/perfil-publico.pagina.scss`,
`frontend/src/app/nucleo/servicios/usuarios.service.ts`,
`frontend/src/app/nucleo/modelos/usuario.model.ts` y
`frontend/src/app/app.routes.ts`.

### 4. Scroll infinito

No hay un ejemplo de paginación progresiva en la referencia Angular. Se
mantiene la petición HTTP como responsabilidad del servicio y la presentación
como responsabilidad de la página, y se usa la API nativa `IntersectionObserver`
para pedir la siguiente página al acercarse al final de la lista. Esto evita
agregar una dependencia para una interacción que el navegador ya proporciona.
El estado de carga, los errores recuperables y la deduplicación de resultados
se manejan en la página.

**Backend:** `backend/src/modulos/publicaciones/dtos/filtrar-publicaciones.dto.ts`
y `backend/src/modulos/publicaciones/services/publicaciones.service.ts`.

**Frontend:** `frontend/src/app/caracteristicas/publicaciones/paginas/publicaciones/publicaciones.pagina.ts`,
`frontend/src/app/caracteristicas/publicaciones/paginas/publicaciones/publicaciones.pagina.html`
y `frontend/src/app/nucleo/servicios/publicaciones.service.ts`.

### 5. Métricas de ingresos, visitas y Me gusta

Los ejemplos Mongoose de la cátedra no incluyen un sistema de eventos ni
consultas agregadas para un tablero. Se reutilizan sus esquemas y servicios
como base, guardando los eventos con fecha en MongoDB y calculando resultados
en el servicio de estadísticas mediante agregaciones. El registro de ingresos
se realiza al autenticarse; las visitas se relacionan con visitante y perfil
visitado; cada Me gusta conserva su fecha para poder filtrar por período.

**Backend:** `backend/src/modulos/autenticacion/schemas/ingreso.schema.ts`,
`backend/src/modulos/autenticacion/services/autenticacion.service.ts`,
`backend/src/modulos/usuarios/schemas/visita-perfil.schema.ts`,
`backend/src/modulos/usuarios/controllers/perfil-publico.controller.ts`,
`backend/src/modulos/usuarios/services/usuarios.service.ts`,
`backend/src/modulos/publicaciones/schemas/publicacion.schema.ts`,
`backend/src/modulos/publicaciones/services/publicaciones.service.ts`,
`backend/src/modulos/publicaciones/dtos/filtrar-estadisticas.dto.ts`,
`backend/src/modulos/publicaciones/controllers/estadisticas.controller.ts`,
`backend/src/modulos/publicaciones/services/estadisticas.service.ts` y
`backend/src/modulos/publicaciones/publicaciones.module.ts`.

**Frontend:** `frontend/src/app/caracteristicas/administracion/paginas/dashboard-estadisticas/dashboard-estadisticas.pagina.ts`,
`frontend/src/app/caracteristicas/administracion/paginas/dashboard-estadisticas/dashboard-estadisticas.pagina.html`,
`frontend/src/app/caracteristicas/administracion/paginas/dashboard-estadisticas/dashboard-estadisticas.pagina.scss`,
`frontend/src/app/nucleo/modelos/administracion.model.ts` y
`frontend/src/app/nucleo/servicios/administracion.service.ts`.

### 6. Gráficos sin biblioteca externa

La referencia no incluye gráficos y el tablero del Sprint 4 necesita barras,
líneas y distribución tipo dona. Se eligió SVG nativo en la plantilla, con
etiquetas accesibles y representación basada en los datos recibidos. No se
añadió Chart.js, `ng2-charts` ni `ngx-charts`: para los seis gráficos actuales,
SVG evita sumar dependencias y permite mantener el estilo visual de BarBQ. El
cálculo de geometría permanece en la página y el filtrado de fechas en el
formulario reactivo.

**Archivos:** `frontend/src/app/caracteristicas/administracion/paginas/dashboard-estadisticas/dashboard-estadisticas.pagina.ts`,
`frontend/src/app/caracteristicas/administracion/paginas/dashboard-estadisticas/dashboard-estadisticas.pagina.html`
y `frontend/src/app/caracteristicas/administracion/paginas/dashboard-estadisticas/dashboard-estadisticas.pagina.scss`.

### 7. PWA y service worker

Los ejemplos de Angular de la cátedra no configuran instalación, manifiesto,
caché ni actualización de una PWA. Se incorporó el service worker oficial de
Angular y su configuración de recursos, junto con el manifiesto y los iconos
de BarBQ; así no se introduce una biblioteca de terceros.

**Archivos:** `frontend/angular.json`, `frontend/ngsw-config.json`,
`frontend/src/app/app.config.ts`, `frontend/src/index.html`,
`frontend/public/manifest.webmanifest`,
`frontend/public/icons/barbq.svg`, `frontend/public/icons/icon-72x72.png`,
`frontend/public/icons/icon-96x96.png`, `frontend/public/icons/icon-128x128.png`,
`frontend/public/icons/icon-144x144.png`, `frontend/public/icons/icon-152x152.png`,
`frontend/public/icons/icon-192x192.png`, `frontend/public/icons/icon-384x384.png`
y `frontend/public/icons/icon-512x512.png`.

### 8. Almacenamiento externo de imágenes

`referencia-catedra/cloudinary/src/file/file.service.ts` ejemplifica la carga
de imágenes a Cloudinary. BarBQ necesita persistir imágenes fuera del
filesystem efímero de despliegue, por lo que encapsula Supabase Storage detrás
de un servicio NestJS. El servicio valida el MIME, genera nombres no
predecibles, informa errores de almacenamiento y solo elimina objetos que
pertenecen al bucket configurado.

**Archivos:** `backend/src/comun/almacenamiento-imagenes/almacenamiento-imagenes.module.ts`,
`backend/src/comun/almacenamiento-imagenes/almacenamiento-imagenes.service.ts`,
`backend/src/modulos/autenticacion/controllers/autenticacion.controller.ts`,
`backend/src/modulos/publicaciones/controllers/publicaciones.controller.ts` y
`backend/src/modulos/usuarios/controllers/usuarios.controller.ts`.

### 9. Angular moderno del proyecto

La carpeta `referencia-catedra/` contiene ejemplos de distintas generaciones:
aparecen `NgModule`, directivas estructurales tradicionales, `NgFor` y
componentes con inyección por constructor, junto a ejemplos standalone más
nuevos. BarBQ no copia esas variantes antiguas porque sus requisitos fijan
componentes standalone, Signals, `inject()`, control de flujo `@if`/`@for` y
`input()`/`output()`. Las rutas sí usan carga diferida siguiendo el ejemplo de
`guards/src/app/app.routes.ts`; formularios reactivos y validadores siguen el
ejemplo de `clase-formularios`.

**Archivos:** `frontend/src/app/app.routes.ts`,
`frontend/src/app/app.config.ts`,
`frontend/src/app/caracteristicas/autenticacion/paginas/login/login.pagina.ts`,
`frontend/src/app/caracteristicas/publicaciones/paginas/publicaciones/publicaciones.pagina.ts`,
`frontend/src/app/compartido/ui/organismos/tarjeta-publicacion/tarjeta-publicacion.component.ts`,
`frontend/src/app/nucleo/guardias/autenticacion.guard.ts`,
`frontend/src/app/nucleo/interceptores/interceptor-token.interceptor.ts` y
`frontend/src/app/nucleo/validadores/validadores-autenticacion.ts`.

## Verificación

La alineación no reemplaza código funcional de BarBQ por respuestas de ejemplo
o stubs didácticos. Los builds de producción se ejecutan desde cada proyecto:
`cd backend && npm run build` y `cd frontend && ng build`.
