# AstralSight

## Descripción

AstralSight es un atlas astronómico interactivo. La vista **Recorrido** atraviesa el sistema solar desde el Sol hasta Eris y continúa hacia las constelaciones y el cielo profundo. El catálogo reúne **328 objetos** con fichas, imágenes y créditos. El panorama incluye 39 de estos objetos. Las doce constelaciones del zodíaco se recorren de Aries a Piscis. Ofiuco también cruza la eclíptica y se muestra entre Escorpio y Sagitario, fuera de la numeración tradicional. El último tramo pasa por Andrómeda, Centaurus A, la galaxia del Sombrero y M87, antes de llegar a «Por descubrir».

**[Abrir AstralSight en Vercel](https://astralsight.vercel.app/)**

## Características principales

- **Recorrido**. La rueda, el arrastre, las flechas y la barra inferior recorren el mismo panorama. Un cohete marca el avance en la barra. El botón **Objetos** permite buscar por nombre, constelación, código Messier, Caldwell o NGC. El Mapa ofrece los mismos catálogos desde sus paneles. Cada ficha incluye una descripción, una curiosidad con su fuente y una galería con visor a pantalla completa y zoom de hasta 400 %.
- **Contemplación**. Pulsa «Contemplar» para ocultar los controles del Recorrido o del Mapa. Mueve el puntero o toca la pantalla para recuperarlos. Puedes alternar las etiquetas, iniciar el recorrido automático y salir con Esc. El ajuste de movimiento reducido del sistema desactiva el avance automático y los efectos ambientales.
- **Mapa orbital**. En **Real**, el Sol, los ocho planetas y la Luna comparten una sola escala de tamaños y distancias. Sus posiciones se actualizan cada segundo según el reloj del dispositivo. En **Virtual**, elige pasado o futuro, un intervalo de un día a cien años y una velocidad de 1× o 2×. El control temporal permite pausar, repetir o saltar al destino.
- **Vista de detalle**. En Real, el selector permite enfocar el Sol, los planetas y la Luna. El zoom activa las superficies 3D, la rotación y la iluminación solar. El botón **EEI y Luna** de la Tierra muestra la posición estimada de la estación. En Marte, Júpiter, Saturno, Urano y Neptuno, **Lunas** permite seleccionar un satélite o encuadrar el sistema.
- **Eventos**. El calendario reúne eclipses, oposiciones, equinoccios, solsticios y agrupaciones planetarias. Selecciona una ciudad de Colombia para consultar las condiciones locales y pulsa **Ver en el mapa** para reproducir el viaje hasta el evento.
- **Comparador de tamaños**. Desde una ficha del sistema solar, permite seleccionar hasta tres objetos y visualizar sus diámetros aproximados en una escala común.
- **Qué observar esta noche**. Disponible desde la barra de navegación. Permite elegir país, ciudad y fecha. La guía cubre 32 ciudades de Colombia y muestra ventanas de observación, mejor hora, dirección, altura y equipo recomendado para la Luna, los planetas observables desde la Tierra, la nebulosa de Orión y la galaxia de Andrómeda.
- **Acceso**. Cada entrada al inicio de sesión muestra un planeta distinto y conserva el mismo modelo mientras el formulario está abierto. El navegador guarda únicamente el identificador del último planeta para esta selección. El formulario permite mostrar u ocultar la contraseña. El registro comprueba que las dos entradas coincidan antes de crear la cuenta.
- **Mis fotos**. Permite seleccionar una imagen, revisar la vista previa, aportar datos de la observación y consultar su estado.
- **Moderación**. Permite revisar, aprobar o rechazar aportes. Las fotografías aprobadas aparecen en la galería pública del objeto.
- **Acceso**. Incluye inicio de sesión, registro y paneles por rol. La recuperación por correo requiere un servicio de envío.

## Interfaz gráfica

Las fichas permiten arrastrar los modelos o usar las flechas del teclado para cambiar de perspectiva. En el visor fotográfico las flechas cambian de imagen con el zoom al 100 %. Cuando el objeto está incluido en el Mapa o en la guía de observación, su ficha ofrece acceso directo.

La interfaz usa Material UI y un tema oscuro que destaca las imágenes astronómicas. La barra superior conecta el Recorrido, el Mapa, la guía nocturna y el acceso a la cuenta. El panorama se puede recorrer con el ratón, el teclado o la barra inferior. Las fichas muestran la galería en un cuadro de diálogo y permiten ampliar cada fotografía.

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

### Controles del Mapa

Abre la fecha inferior con el cursor o con un toque para acceder a **Tiempo**, **Objetos** y **Eventos**. La chincheta fija el panel y la tecla Esc lo cierra. Los accesos superiores despliegan las constelaciones y el cielo profundo. Usa la rueda o los botones de zoom para acercarte, arrastra para desplazar la vista y pulsa el botón central para restablecerla. En **Real**, el selector permite alternar entre el sistema interior, el sistema completo, la Tierra con la Luna y el seguimiento de un cuerpo. Los aros identifican posiciones cuando los discos son demasiado pequeños. En **Virtual**, la Luna aparece al ampliar la vista a partir de 1,6× y al seleccionar eclipses.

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
| Integración continua | `.github/workflows/ci.yml` | Revisa el código del frontend, prueba los cálculos orbitales, valida la sintaxis del backend y verifica la compilación. |

### Tecnologías

- **React y React Router** mantienen el recorrido, los formularios y ambos paneles dentro de una aplicación de una sola página.
- **Material UI** define toda la interfaz con sus componentes, el tema, `sx` y `CssBaseline`. El proyecto prescinde de archivos CSS propios.
- **Vite y Workbox** generan una aplicación web instalable. El panorama y la galería inicial se almacenan durante la instalación. Las texturas y los campos infrarrojos se guardan al consultarlos, con un límite de 18 texturas y 48 campos.
- **Three.js y WebGL 2** dibujan los cuerpos del sistema solar con un contexto compartido. Canvas 2D proporciona una alternativa cuando WebGL no está disponible.
- **WebP y carga diferida** reducen el peso inicial del panorama, las imágenes del recorrido y las vistas que se abren al interactuar.

## Ejecución local

Se requiere Node.js 24, npm y acceso a una base PostgreSQL de Neon. Ejecuta estos comandos desde la raíz del repositorio:

```sh
npm ci
npm --prefix backend ci
npm --prefix frontend ci --install-links
npm --prefix frontend test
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

El modo **Real** calcula vectores heliocéntricos con [Astronomy Engine](https://github.com/cosinekitty/astronomy/blob/master/source/js/README.md) y los proyecta sobre el plano de la eclíptica. Una [unidad astronómica](https://ssd.jpl.nasa.gov/astro_par.html) equivale a 149 597 870,7 km. La regla y los diámetros del catálogo usan la misma escala en ambos ejes. Las cifras de separación incluyen la componente perpendicular al plano, por lo que la distancia proyectada puede ser algo menor. Las curvas se trazan con muestras de las trayectorias. Las fotografías son de referencia y los aros y nombres se agrupan al alejar la vista.

La vista 3D de **Real** se observa desde el norte de la eclíptica. Los polos y la rotación proceden de `RotationAxis`, con el meridiano de Greenwich calculado mediante `ObserverVector`. La luz apunta hacia el Sol en el espacio tridimensional. Las nubes, la exposición y la alineación de los detalles de cada textura son ilustrativas. Los mapas de [Solar System Scope](https://www.solarsystemscope.com/textures/) se cargan según el acercamiento. La Tierra, la Luna, Mercurio y Marte cuentan con texturas de 8192 × 4096, el Sol, Júpiter y Saturno con 4096 × 2048, y Venus, Urano y Neptuno con 2048 × 1024. El navegador conserva hasta tres texturas adicionales de alta resolución.

La posición de la **EEI** se estima con los [vectores orbitales de la NASA](https://nasa-public-data.s3.amazonaws.com/iss-coords/current/ISS_OEM/ISS.OEM_J2K_EPH.txt) en EME2000, en km y km/s. La API consulta la fuente como máximo una vez por hora por instancia y devuelve un intervalo alrededor de la hora actual. La interfaz interpola posición y velocidad mediante interpolación cúbica de Hermite y calcula las coordenadas geográficas cada segundo. Se indica la fecha de emisión. Fuera del intervalo válido se oculta el marcador. Las maniobras posteriores a la publicación pueden modificar la trayectoria.

La capa de satélites incorpora **19 lunas** además de la terrestre. Las cuatro galileanas se calculan con Astronomy Engine. Para las demás se usan [coeficientes de Luca Janken ajustados a JPL Horizons](https://github.com/LucaJanken/your-solar-system/blob/HEAD/js/astro/satellites.js) bajo [licencia MIT](frontend/public/atlas/moon-fits-LICENSE.txt). Las distancias se calculan al centro del planeta y los diámetros derivan de los [radios medios de JPL](https://ssd.jpl.nasa.gov/sats/phys_par/). Los anillos punteados representan el plano y radio instantáneos como referencia. El planeta oculta los tramos de órbita y los satélites que pasan por detrás de su disco. El panel de satélites permite consultar sus datos incluso durante la ocultación. Los puntos pequeños y el icono de la estación se amplían para que sean seleccionables. Estos satélites son una capa del mapa y no forman parte del catálogo de fotografías.

En **Real**, la posición del cursor se obtiene invirtiendo la proyección de la cámara. X e Y son coordenadas heliocéntricas en el plano eclíptico, en UA o kilómetros según el nivel de zoom. El modo Virtual muestra el ángulo sobre los anillos elípticos. Los cometas, meteoros y discos de acreción del fondo de Virtual y de la contemplación del Recorrido son decorativos y no forman parte de las efemérides.

En **Virtual**, la longitud eclíptica determina la posición sobre anillos de radio ilustrativo. Los tamaños, las separaciones y el cinturón de asteroides son esquemáticos. La hora se expresa en Colombia (COT, UTC−5). Cada intervalo parte del presente y se ajusta al último día válido del mes de destino.

En **Tiempo → Rotación axial**, el contador mide las vueltas siderales desde la fecha inicial. La opción **Física** aplica la variación del ángulo de rotación de `RotationAxis` de Astronomy Engine. **Suavizada** reduce la velocidad visible en viajes largos con el mismo factor para el Sol y los ocho planetas. La Luna mantiene el giro ligado a su periodo orbital. La textura inicial es ilustrativa, sin calibración del meridiano central. El avance, la pausa y el retroceso dependen del mismo reloj.

Un Web Worker calcula los próximos 548 días. Las [efemérides solares](https://eclipse.gsfc.nasa.gov/SEdecade/SEdecade2021.html) y [lunares](https://eclipse.gsfc.nasa.gov/LEdecade/LEdecade2021.html) de NASA permiten contrastar las fechas de los eclipses. La simulación destaca los cuerpos en el instante global. La ficha solar indica las circunstancias locales y la lunar muestra la altura en el máximo global.

Las [alineaciones aparentes](https://science.nasa.gov/solar-system/skywatching/planetary-alignments-and-planet-parades/) se identifican mediante una muestra diaria a las 05:00 COT. El criterio del atlas selecciona cuatro planetas del mismo lado del Sol en un arco de longitud eclíptica geocéntrica de hasta 45°, separados del Sol al menos 8° en longitud. Se conserva la muestra más compacta de cada intervalo consecutivo. La visibilidad depende también del horizonte, la luz solar y el brillo de cada planeta.

El comparador usa diámetros de NASA Science para [planetas y planetas enanos](https://science.nasa.gov/solar-system/planet-sizes-and-locations-in-our-solar-system/) y la [Luna](https://science.nasa.gov/resource/illustration-comparing-apparent-sizes-of-moons/), y el diámetro derivado del radio medio del [Sol](https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html).

La guía nocturna calcula posiciones en el navegador con [Astronomy Engine](https://github.com/cosinekitty/astronomy), coordenadas urbanas de [GeoNames](https://www.geonames.org/export/) y posiciones de cielo profundo de SIMBAD para [M31](https://simbad.cds.unistra.fr/simbad/sim-basic?Ident=Messier+31) y [M42](https://simbad.cfa.harvard.edu/simbad/sim-id?Ident=Messier+42). Estima ventanas con muestreo cada cinco minutos, altura de al menos 15° y criterios de [crepúsculo](https://www.weather.gov/fsd/twilight) según el objeto.

Los planetas se ordenan por el semieje mayor de sus órbitas según [NASA/JPL](https://ssd.jpl.nasa.gov/planets/approx_pos.html). Las distancias de los planetas enanos son aproximaciones de [NASA Science](https://science.nasa.gov/solar-system/planets/planet-sizes-and-locations-in-our-solar-system/). Una unidad astronómica (UA) equivale a unos 150 millones de kilómetros. Las constelaciones son regiones del cielo con estrellas a distintas distancias, según la [Unión Astronómica Internacional](https://www.iau.org/IAU/Astronomy-FAQs/Constellations.aspx). El recorrido usa una distribución ilustrada y una escala visual comprimida. Las imágenes se redimensionan y comprimen para la web. Sus fichas indican la fuente, la autoría y la licencia cuando corresponde.

Los modelos del sistema solar usan texturas de [Solar System Scope](https://www.solarsystemscope.com/textures/) bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), proyectadas e iluminadas en la aplicación. La Tierra combina la superficie diurna, las nubes y las luces nocturnas. Los anillos de Saturno emplean un perfil de transparencia y sombras proyectadas. La [cobertura de New Horizons](https://science.nasa.gov/photojournal/pluto-a-global-perspective/) determina la resolución disponible en cada región de Plutón. Las superficies de Haumea, Makemake y Eris son artísticas. Las texturas de [Ceres](https://science.nasa.gov/resource/ceres-3d-model/) y [Plutón](https://science.nasa.gov/resource/pluto-3d-model/) proceden de los modelos de NASA/VTAD, convertidas a JPEG. El giro libre de las fichas y el Recorrido, la iluminación y la orientación de los ejes son ilustrativos. El cielo profundo emplea nubes de puntos basadas en imágenes del catálogo con profundidad artística.

El gráfico de la barra muestra la irradiancia solar relativa a la Tierra en escala logarítmica, desde la superficie del Sol hasta la órbita media de Eris. La irradiancia disminuye con el cuadrado de la distancia al Sol. [Referencia de la NASA](https://ntrs.nasa.gov/citations/20230001953).

Los 225 objetos de cielo profundo incluyen 110 entradas de Messier, 109 de Caldwell, la Vía Láctea, Sagitario A*, 3C 273, TRAPPIST-1 e, Betelgeuse y el púlsar del Cangrejo. El [catálogo adaptado](frontend/src/features/explorer/data/deepCatalog.json) usa [OpenNGC de Mattia Verga](https://github.com/mattiaverga/OpenNGC) bajo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Para [M102](https://science.nasa.gov/image-detail/ngc5866/) se sigue la identificación con NGC 5866. Las fuentes complementarias son [SIMBAD](https://simbad.cds.unistra.fr/), HYG y el [Archivo de Exoplanetas de la NASA](https://exoplanetarchive.ipac.caltech.edu/overview/TRAPPIST-1).

Los 311 campos infrarrojos son recortes de [AllWISE](https://alasky.cds.unistra.fr/AllWISE/RGB-W4-W2-W1/properties) en las bandas W4, W2 y W1. Se generaron con [HiPS2FITS](https://alasky.cds.unistra.fr/hips-image-services/hips2fits), CDS, Université de Strasbourg/CNRS, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Muestran el entorno del objeto, que puede quedar sin resolver. [AllWISE](https://irsa.ipac.caltech.edu/data/WISE/docs/release/AllWISE/expsup/sec1_6b.html) combina observaciones de WISE y NEOWISE, proyectos de UCLA y JPL/Caltech financiados por la NASA.

Las 88 constelaciones combinan los trazados de [d3-celestial](https://github.com/ofrohn/d3-celestial) de Olaf Frohn con posiciones, magnitudes y distancias de [HYG 4.1](https://github.com/astronexus/HYG-Database/tree/main/hyg) de David Nash / Astronexus. El [subconjunto adaptado](frontend/src/features/explorer/data/asterisms.json) se distribuye bajo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). El desplazamiento de la cámara ilustra el paralaje. Las estrellas sin distancia conocida conservan su dirección angular y quedan fuera del cálculo de paralaje y del intervalo de distancias. El mes de culminación a medianoche solar se estima a partir de la ascensión recta del centro del trazado. La historia de cada figura se puede consultar en [All Skies Encyclopaedia](https://ase.exopla.net/index.php/Category:Constellation). [Licencia BSD de las figuras](frontend/public/atlas/markers/constellations-LICENSE.txt).

El [panorama de la Vía Láctea](https://www.eso.org/public/images/eso0932a/) es de ESO/S. Brunier y se presenta como un recorte monocromático con contraste ajustado bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Datos importantes del autor

| Dato | Información |
| --- | --- |
| Nombre | Juan Esteban Maya |
| Perfil | [@Yojemr en GitHub](https://github.com/Yojemr) |
| Rol en el proyecto | Autor y desarrollador de AstralSight. |
| Áreas de trabajo | Diseño de la interfaz, desarrollo del atlas y la API, integración con PostgreSQL y despliegue. |
