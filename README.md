# AstralSight

## Descripción

AstralSight es un atlas astronómico interactivo. La vista **Recorrido** atraviesa el sistema solar desde el Sol hasta Eris y continúa hacia las constelaciones y el cielo profundo. El catálogo reúne **26 objetos** con fichas, imágenes y créditos. El último tramo pasa por Andrómeda, Centaurus A, la galaxia del Sombrero y M87, antes de llegar a «Por descubrir».

**[Abrir AstralSight en Vercel](https://astralsight.vercel.app/)**

## Características principales

- **Recorrido**. La rueda, el arrastre, las flechas y la barra inferior recorren el mismo panorama. Un cohete indica el avance en la barra y el menú agrupa los objetos por tramo. Cada ficha incluye una descripción, una curiosidad con su fuente y una galería con visor a pantalla completa y zoom de hasta 400 %.
- **Comparador de tamaños**. Desde una ficha del sistema solar, permite seleccionar hasta tres objetos y visualizar sus diámetros aproximados en una escala común.
- **Qué observar esta noche**. Disponible desde la barra de navegación. Permite elegir país, ciudad y fecha. La guía cubre 32 ciudades de Colombia y muestra ventanas de observación, mejor hora, dirección, altura y equipo recomendado para la Luna, los planetas observables desde la Tierra, la nebulosa de Orión y la galaxia de Andrómeda.
- **Mis fotos**. Permite seleccionar una imagen, revisar la vista previa, aportar datos de la observación y consultar su estado.
- **Moderación**. Permite revisar, aprobar o rechazar aportes. Las fotografías aprobadas aparecen en la galería pública del objeto.
- **Acceso**. Incluye inicio de sesión, registro y paneles por rol. La recuperación por correo requiere un servicio de envío.

## Interfaz gráfica

La interfaz usa Material UI y un tema oscuro que destaca las imágenes astronómicas. La barra superior conecta el Recorrido, la guía nocturna y el acceso a la cuenta. El panorama se puede recorrer con el ratón, el teclado o la barra inferior. Las fichas muestran la galería en un cuadro de diálogo y permiten ampliar cada fotografía.

![Recorrido de AstralSight con el Sol, Mercurio y la barra de navegación con un cohete](frontend/docs/capturas/mapa.jpg)

<details>
<summary>Ver el final del recorrido, las herramientas de observación y otras vistas</summary>

### Por descubrir

![Final del recorrido con el botón para regresar al Sol](frontend/docs/capturas/por-descubrir.jpg)

### Comparador de tamaños

![Comparación a escala entre la Tierra, la Luna y Marte](frontend/docs/capturas/comparador.jpg)

### Qué observar esta noche

![Guía nocturna para Bogotá con selectores de país, ciudad y fecha, y resultados de observación](frontend/docs/capturas/esta-noche.jpg)

### Constelaciones

![Orión y Osa Mayor dibujadas con sus estrellas principales sobre el recorrido](frontend/docs/capturas/constelaciones.jpg)

### Ficha de Sagitario A*

![Galería de Sagitario A* con imágenes del Event Horizon Telescope](frontend/docs/capturas/ficha-sagitario.jpg)

### Inicio de sesión

![Formulario de inicio de sesión con campos de correo y contraseña](frontend/docs/capturas/acceso.jpg)

### Moderación de aportes

![Administrador revisando un aporte de ejemplo antes de aprobarlo o rechazarlo](frontend/docs/capturas/moderacion.jpg)

</details>

## Arquitectura del proyecto

AstralSight separa la interfaz web, la API y la base de datos. El navegador ejecuta la exploración del atlas y los cálculos de la guía nocturna. El registro, las sesiones, los aportes y la moderación se gestionan mediante solicitudes a `/api` en el mismo dominio.

```mermaid
flowchart LR
    Web["Navegador · React y Material UI"] -->|Solicitudes a /api| Function["Vercel Functions · atlas.js"]
    Function --> API["Express · cuentas, sesiones y aportes"]
    API --> DB[("PostgreSQL en Neon")]
```

| Capa | Ubicación | Responsabilidad |
| --- | --- | --- |
| Interfaz | `frontend/src/` | Vistas y componentes de React organizados por función en `features/`, con el tema y utilidades comunes en `shared/`. |
| Entrada de producción | `frontend/api/atlas.js` y `frontend/vercel.json` | Dirigen las solicitudes del sitio a la API de Express en Vercel. |
| API | `backend/src/` | Valida sesiones y roles, registra fotografías y aplica las decisiones de moderación. |
| Base de datos | `backend/db/` | Define el esquema `astralsight` en Neon, con tablas para usuarios, sesiones, objetos celestes y observaciones. |
| Integración continua | `.github/workflows/ci.yml` | Revisa el código del frontend, valida la sintaxis del backend y verifica la compilación. |

### Tecnologías

- **React y React Router** mantienen el recorrido, los formularios y ambos paneles dentro de una aplicación de una sola página.
- **Material UI** define toda la interfaz con sus componentes, el tema, `sx` y `CssBaseline`. El proyecto prescinde de archivos CSS propios.
- **Vite y Workbox** generan una aplicación web instalable. El recorrido y sus imágenes quedan disponibles sin conexión después de la primera visita y de que se complete la descarga de recursos.
- **WebP y carga diferida** reducen el peso inicial del panorama, las imágenes del recorrido y las vistas que se abren al interactuar.

## Ejecución local

Se requiere Node.js 24, npm y acceso a una base PostgreSQL de Neon. Ejecuta estos comandos desde la raíz del repositorio:

```sh
npm ci
npm --prefix backend ci
npm --prefix frontend ci --install-links
npm run db:migrate
npm run build
```

La API lee `DATABASE_URL` del entorno o de `.env.local` en la raíz, generado por `neon deploy` tras vincular la rama. El archivo queda fuera de Git. La migración crea el esquema `astralsight` y registra los identificadores del catálogo.

Abre dos terminales en la raíz del repositorio. En una ejecuta `npm run dev:backend` y en la otra `npm run dev:frontend`. La web se abre en [127.0.0.1:4199](http://127.0.0.1:4199/) y envía las solicitudes de `/api` al backend local en el puerto 4200.

## Despliegue

Vercel compila el proyecto desde `frontend/` y publica Vite y la API de Express bajo el mismo dominio. Las variables de producción `DATABASE_URL` y `APP_ORIGIN` se establecen en Vercel para la función. La conexión de ejecución usa el rol PostgreSQL de la aplicación. Las fotografías admiten hasta 4 MB.

## Cuentas y permisos

El registro crea una cuenta de observador. Para convertir una cuenta existente en administradora, ejecuta `npm run admin:promote -- correo@ejemplo.com` desde la raíz. El backend valida los roles en cada operación y guarda las sesiones, las fotografías y sus revisiones en Neon. Las fotos pendientes o rechazadas se reservan para su autor y los administradores. Las aprobadas aparecen en la ficha pública.

## Datos y fotografías

El comparador usa diámetros de NASA Science para [planetas y planetas enanos](https://science.nasa.gov/solar-system/planet-sizes-and-locations-in-our-solar-system/) y la [Luna](https://science.nasa.gov/resource/illustration-comparing-apparent-sizes-of-moons/), y el diámetro derivado del radio medio del [Sol](https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html).

La guía nocturna calcula posiciones en el navegador con [Astronomy Engine](https://github.com/cosinekitty/astronomy), coordenadas urbanas de [GeoNames](https://www.geonames.org/export/) y posiciones de cielo profundo de SIMBAD para [M31](https://simbad.cds.unistra.fr/simbad/sim-basic?Ident=Messier+31) y [M42](https://simbad.cfa.harvard.edu/simbad/sim-id?Ident=Messier+42). Estima ventanas con muestreo cada cinco minutos, altura de al menos 15° y criterios de [crepúsculo](https://www.weather.gov/fsd/twilight) según el objeto.

Los planetas se ordenan por el semieje mayor de sus órbitas según [NASA/JPL](https://ssd.jpl.nasa.gov/planets/approx_pos.html). Las distancias de los planetas enanos son aproximaciones de [NASA Science](https://science.nasa.gov/solar-system/planets/planet-sizes-and-locations-in-our-solar-system/). Una unidad astronómica (UA) equivale a unos 150 millones de kilómetros. Las constelaciones son regiones del cielo con estrellas a distintas distancias, según la [Unión Astronómica Internacional](https://www.iau.org/IAU/Astronomy-FAQs/Constellations.aspx). El recorrido usa una distribución ilustrada y una escala visual comprimida. Las imágenes se redimensionan y comprimen para la web. Sus fichas indican la fuente, la autoría y la licencia cuando corresponde.

Haumea, Makemake y Eris se representan en el recorrido con vistas renderizadas de los modelos 3D de NASA VTAD. Sus fichas incluyen los renders, enlaces a los modelos originales y las observaciones de Hubble.

El gráfico de la barra muestra la irradiancia solar relativa a la Tierra en escala logarítmica, desde la superficie del Sol hasta la órbita media de Eris. La irradiancia disminuye con el cuadrado de la distancia al Sol. [Referencia de la NASA](https://ntrs.nasa.gov/citations/20230001953).

Las figuras estelares del recorrido usan las líneas y magnitudes de [d3-celestial](https://github.com/ofrohn/d3-celestial) de Olaf Frohn, proyectadas en el plano del cielo. [Licencia BSD de las figuras](frontend/public/atlas/markers/constellations-LICENSE.txt).

El [panorama de la Vía Láctea](https://www.eso.org/public/images/eso0932a/) es de ESO/S. Brunier y se presenta como un recorte monocromático con contraste ajustado bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Datos importantes del autor

| Dato | Información |
| --- | --- |
| Nombre | Juan Esteban Maya |
| Perfil | [@Yojemr en GitHub](https://github.com/Yojemr) |
| Rol en el proyecto | Autor y desarrollador de AstralSight. |
| Áreas de trabajo | Diseño de la interfaz, desarrollo del atlas y la API, integración con PostgreSQL y despliegue. |
