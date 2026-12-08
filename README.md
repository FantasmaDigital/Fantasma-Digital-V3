# Fantasma Digital V3

Sitio inmersivo de Fantasma Digital: un mundo 3D que se recorre con el scroll, descendiendo por una
torre sobre el mar cuyas cuatro capas son un sistema (interfaz, inteligencia, datos e
infraestructura), mientras el atardecer se vuelve noche.

**Stack:** TypeScript · React · Vite · Three.js · GSAP + Lenis · Express · MySQL

## Puesta en marcha

Requiere Node.js 22 o superior.

```bash
npm install
npm run dev        # web en http://localhost:5173 y API en http://localhost:6677
```

Otros comandos: `npm test`, `npm run typecheck`, `npm run build`.

## Arquitectura en capas

Las dependencias apuntan siempre hacia el dominio.

```
client/src/
  domain/          entidades, reglas de validación y contratos
  application/     casos de uso
  infrastructure/  contenido, cliente HTTP, analítica y motor 3D
  presentation/    componentes, páginas, hooks y estilos
  app/             raíz de composición y rutas

server/src/
  domain/          solicitud de proyecto y contratos
  application/     caso de uso: guardar y notificar
  infrastructure/  configuración, MySQL, correo y Discord
  interfaces/http/ Express: validación, CORS y límite de envíos
```

`client/tests/architecture.test.ts` falla si una capa del cliente importa algo que no le corresponde.

## La escena 3D

En `client/src/infrastructure/three/`:

| Archivo | Contiene |
| --- | --- |
| `SceneEngine.ts` | cámara, luces, resplandor y rendimiento adaptativo |
| `layers.ts`, `platform.ts` | las cuatro capas de la torre |
| `stations.ts` | estaciones flotantes y sus cables |
| `showcase.ts` | islas de proyectos con pantalla |
| `shots.ts` | encuadres de la portada y de cada caso |
| `models.ts` | modelos 3D opcionales de las plataformas |
| `landscape.ts` | paisaje (`paisaje.glb`, de `tools/build-landscape.mjs`), farolas, barcos y aves |
| `product.ts` | plataforma de Zenith al final del viaje; el teléfono con chat es HTML (`ProductPhone.tsx`) |
| `sky.ts`, `water.ts` | cielo y mar con reflejos |
| `signal.ts` | la señal que recorre la torre |
| `core.ts` | portal y túnel de la entrada al núcleo |

## Editar el contenido

Todo está en `client/src/infrastructure/content/`:

| Archivo | Contiene |
| --- | --- |
| `StaticContentRepository.ts` | empresa, capas, principios, aliados |
| `services.json` | los 12 servicios |
| `projects.json` | los proyectos |

El SEO sale de `client/src/application/seo.ts`: al compilar se genera un HTML por ruta, la página 404 y el `sitemap.xml`, así que un servicio o proyecto nuevo queda incluido solo.

## Modelos 3D

Las cuatro plataformas y la bola del núcleo (`nucleo.glb`) usan modelos animados que genera `client/tools/build-models.mjs` (`npm run models --workspace client`). Se pueden sustituir por otros hechos en Blender o comprados, sin tocar código.

1. Copia el archivo `.glb` en `client/public/models/`.
2. Decláralo en `client/public/models/manifest.json` y recarga la página (en producción, vuelve a compilar o sube ambos archivos a `models/`).

```json
{
  "layers": {
    "interfaz": { "file": "interfaz.glb" },
    "datos": { "file": "datos.glb", "replaces": "content", "scale": 1.1, "rotation": 90, "lift": 0.2 }
  }
}
```

| Campo | Qué hace | Por defecto |
|---|---|---|
| clave | `interfaz`, `inteligencia`, `datos` o `infraestructura` | |
| `file` | nombre del archivo, sin espacios ni tildes | |
| `replaces` | `all`: toda la plataforma. `content`: solo lo que va sobre la cubierta | `all` |
| `scale` | ajuste sobre el tamaño automático | 1 |
| `rotation` | giro vertical en grados | 0 |
| `lift` | subir (+) o bajar (−) | 0 |

El modelo se centra y se escala solo. Una capa sin modelo, o con un archivo que no carga, muestra la versión generada por código (el error queda en la consola).

**Qué pedir a quien modele**

- Formato glTF binario (`.glb`), eje Y hacia arriba, materiales PBR. Sin cámaras ni luces.
- Orientativo: hasta 100 000 triángulos y 4 MB por plataforma, texturas de 2048 px como máximo.
- Si se comprime, usar Meshopt. Draco y KTX2 no están configurados.
- En `infraestructura`, dejar libre el centro (un hueco de un 40 % del diámetro): por ahí entra la cámara al núcleo.
- Las animaciones del archivo se reproducen en bucle.
- Un grupo llamado `retraible` se oculta mientras la cámara entra al núcleo.
- Si el modelo es comprado, comprobar que la licencia permite publicarlo en una web.

## Publicación

### Vercel

`vercel.json` ya está configurado: `npm run build:vercel` genera el sitio y la función del formulario en `.vercel/output`.

1. Sube el proyecto a un repositorio e impórtalo en Vercel, con la carpeta raíz del repositorio como *Root Directory* (o ejecuta `npx vercel` desde aquí).
2. En *Settings → Environment Variables* define al menos un destino para el formulario:
   - Correo: `SMTP_USER`, `SMTP_PASS` (y `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` si no es Gmail).
   - Discord: `DISCORD_WEBHOOK_URL`.
   - Base de datos (recomendado, para conservar las solicitudes): `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME`. Debe ser un MySQL accesible por internet, con el esquema de `server/db/schema.sql`.
   - Analítica (opcional): `VITE_GA_ID`, `VITE_CLARITY_ID`.
3. Vuelve a desplegar después de cambiar variables.

El límite de envíos del formulario se cuenta por instancia de la función, así que en Vercel es orientativo; para un límite estricto usa las reglas del Firewall del proyecto.

### Servidor propio

1. Copia `client/.env.example` a `client/.env` y `server/.env.example` a `server/.env` y complétalos.
   En producción la API exige base de datos, correo o Discord.
2. `npm run build`
3. Sube `client/dist/` al hosting estático (incluye `.htaccess` para las rutas en Apache).
4. Ejecuta la API con `npm run start -w server`. Si está detrás de un proxy, define `TRUST_PROXY=1`.
