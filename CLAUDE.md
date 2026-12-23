# Mrs. Pink Agency · web

Web estática (HTML + CSS + un poco de JS, sin frameworks ni build) de Mrs. Pink Agency, agencia de marketing digital de Alba.

## Antes de tocar nada

Lee `docs/guia-de-marca.md`. Resumen de lo que no se negocia:

- **Colores:** fondos solo crema `#F6F5EC` o granate `#530F0E`. Rosa `#EEABC5` solo como acento (botones, palabra manuscrita sobre granate, sello, cifras). Texto en cacao `#30150E`. Nunca negro ni blanco puros.
- **Tipografía:** Plus Jakarta Sans para todo. Cedarville Cursive solo para una palabra por titular (clase `.mano`) y para los nombres de los servicios.
- **Sin cara:** no se usan fotos de Alba, salvo en Sobre Mrs. Pink, rediseñada el 25 nov 2026 (retrato en blanco y negro con grano elegido por Alba, `img/sobre/retrato.webp`; estilos en `css/sobre.css`). La confianza la dan la voz, la firma, las cifras y El Desayuno.
- **Fotos (23 dic 2026):** Alba cambia la imagen a cine de crímenes de los 90, «no tan rosa cursi»: fotos de Midjourney con luz dura, grano y tonos granate y ámbar, con mujeres de traje oscuro trabajando (no son el equipo real ni Alba). Están en la portada (`img/home/banner-cine*.webp`), en Servicios (`img/servicios/<servicio>.webp` + `-movil.webp`, clase `.foto-servicio`) , en la home, El Desayuno, Software a medida y Contacto (`img/fotos/`, ES y EN) y en Sobre (`img/sobre/plan-mural`, `maletero-portatil`, `cabina`). Sin libres aún: `img/sobre/oficina-ventas`, `equipo-mesa` y `maletero-atardecer`.
- **Tono:** de tú, frases cortas, sin jerga. Guiños a *Reservoir Dogs* (Señor Rosa, propina, golpe, botín), como mucho uno por pieza, y nunca imágenes de películas reales.
- **Sin «CRM»:** en los textos se dice «software de gestión de clientes» (EN: «customer management software»), decidido por Alba el 25 nov 2026. Los nombres de archivo `img/crm/` se quedan.
- **Nombre:** siempre "Mrs. Pink Agency" (en diálogos y la ficha, "Mrs. Pink" es el personaje). No se menciona ninguna ciudad.

## Estructura

| Archivo | Página |
| --- | --- |
| `index.html` | Inicio |
| `servicios.html` | Servicios (El Plan, El Golpe, Los Diamantes, Software a medida y Webs y SEO `#web`, añadida el 10 dic 2026 en ES y EN) |
| `sobre-mi.html` | Sobre mí (ficha del personaje) |
| `contacto.html` | Contacto (formulario) |
| `el-desayuno.html` | Landing de El Desayuno (llamada gratuita de **30 min**): hero con la promesa de la agencia y formulario de cualificación por pasos en crudo (negocio o marca personal → presupuesto, que es el filtro → preocupación → datos → calendario real de 30 min). `js/cualificacion.js` + `js/reservar.js` (`data-duracion="30"`), `css/desayuno-prueba.css`. Todos los botones de la web llevan aquí. `/el-desayuno-prueba` redirige aquí (`vercel.json`). ⚠️ La versión en inglés (`en/breakfast.html`) sigue siendo la antigua de 15 min. |
| `css/web.css` | Estilos compartidos de las 4 páginas de la web |
| `css/tokens.css` + `css/landing.css` | Estilos de la landing (base) |
| `js/main.js` | Formularios (envían a `/api/lead`), carrusel y menú móvil |
| `js/reservar.js` | Reserva de El Desayuno (`/api/slots` y `/api/book`) |
| `api/_crm.js` | **(21 dic 2026)** Manda cada lead de `/api/book` y `/api/lead` al software de gestión (webhook `CRM_WEBHOOK_URL` con `CRM_WEBHOOK_TOKEN`, subcuenta `s-mrspink-agency`, la de la agencia en el CRM), con landing, respuestas y cita en hora de Madrid. Así entran en el CRM y en la Oficina (Leads). Si el CRM falla, el formulario sigue funcionando. |
| `el-desayuno-optin.html` | **Prueba** de El Desayuno para leads más cualificados: mismo diseño que `el-desayuno.html` con el copy del lienzo de Alba (para quién es / no es, precio desde 1.200 €/mes, voz de Alba en primera persona). Formulario de 12 preguntas con tres salidas (encaja / lo reviso / no encaja) en `js/optin.js` + `css/optin.css`. Si encaja, calendario real de Google Calendar (`/api/slots?dur=30` + `/api/book`: crea el evento con Meet y manda la invitación); «lo reviso» manda los datos por email (`/api/lead`). `noindex` y sin enlazar. |
| `blog/` | **Generado, no editar a mano.** Blog en español (`/blog` y `/blog/<slug>`), más `blog/feed.xml` y `sitemap.xml`. Se genera con `node scripts/blog.mjs` desde `contenido/blog/*.md` (cabecera `titulo`, `descripcion`, `fecha`, `categoria`, `mano`, `borrador` y, opcional, `imagen` + `imagen_alt`). Cada artículo lleva portada: si hay `imagen` (p. ej. `/img/blog/<slug>.webp` generada con Midjourney) se usa; si no, el script dibuja una portada de marca en SVG (sello, cuenta o gráfico, con la palabra `mano`). **Banco de imágenes (30 nov 2026):** `contenido/banco-imagenes/` guarda las fotos de Midjourney ya generadas con su índice `BANCO.md` (qué sale, temas, estado libre/usada). Antes de generar una foto nueva, coge una libre del banco que encaje y márcala como usada; solo se genera en Midjourney si ninguna encaja (y las variantes nuevas se añaden al banco). Fotos de Midjourney: cuenta `mrs.pinkagency`, con sesión abierta en el Chrome de Alba con deviceId `abeaeaf1-a83e-43bf-a647-8e2578cdadd6` (Claude in Chrome; el nombre que muestra cambia entre «Browser 1» y «Browser 2», fíate del deviceId). El CDN de Midjourney está bloqueado desde el contenedor, así que la imagen se abre a pantalla completa en Chrome, se captura con zoom `save_to_disk` y se guarda en `img/blog/<slug>.webp` + `.jpg` (1200 px; el `.jpg` sirve de `og:image`). Estilo (desde el 23 dic 2026): fotograma de cine de crímenes de los 90, luz dura, grano de 35 mm, tonos granate y ámbar, sin texto legible; prompts en inglés que empiezan por «1990s indie crime film still». Las 17 portadas se cambiaron a este estilo ese día; el banco antiguo (terciopelo) ya no encaja. Un artículo con fecha futura no sale hasta ese día (hay que volver a generar). Estilos en `css/blog.css`. `contenido/` y `scripts/` no se publican (`.vercelignore`). |
| `agencia-marketing-<sector>.html` | **Páginas por sector (30 nov 2026), solo en español:** infoproductores, hoteles, ecommerce, clinicas, restaurantes, despachos, academias y asesorias-fiscales (11 dic 2026). Problemas del sector, El Plan / El Golpe / Los Diamantes aplicados, «En resumen» citable para IA, preguntas frecuentes (`.faq` en `css/web.css`) y JSON-LD `Service` + `FAQPage` + `BreadcrumbList`. Enlazadas desde `servicios.html#sectores`, el sitemap (array `paginas` de `scripts/blog.mjs`) y `llms.txt`. Se generaron con un script, pero ya se editan a mano como cualquier página. |
| Páginas por servicio (3 dic 2026), solo en español | `agencia-meta-ads`, `agencia-google-ads`, `agencia-seo`, `agencia-linkedin-ads`, `diseno-de-landing-pages`, `chatbot-whatsapp-ia`, `automatizacion-de-marketing`, `funnel-de-ventas`, `estrategia-marketing-digital`, `software-gestion-clientes` y `diseno-desarrollo-web` (10 dic 2026) (`.html`). Mismo diseño que las de sector: para ti si…, qué incluye, cuatro pasos, «En resumen», preguntas frecuentes y JSON-LD `Service` + `FAQPage` + `BreadcrumbList`. Enlazadas desde `servicios.html#detalle`, las páginas de sector, el sitemap y `llms.txt`. Se editan a mano. |
| `llms.txt` | Resumen de la agencia y sus páginas para ChatGPT, Gemini y otras IA (GEO). Si se crea una página importante, añádela aquí. |
| `rrss/` | Medios de Instagram (JPG y MP4) servidos por URL pública para que Metricool los programe; los prepara el hilo de redes en `/mnt/project-files/rrss/<mes>/` y se copian tal cual. Cabecera `X-Robots-Tag: noindex, nofollow` en `vercel.json`, fuera del sitemap. Se pueden borrar cuando pase el mes. Diciembre 2026 aprobado por Alba el 3 dic. |
| `contenido/CALENDARIO-BLOG.md` | Lista de temas del blog. La tarea programada (lunes, miércoles y viernes, 8:47 hora de Madrid, en el hilo «Publicar el blog de la web») coge el primero sin marcar, escribe el artículo, lo publica directamente (decidido por Alba) y lo marca. |
| `en/` | Versión en inglés: `index`, `services`, `about`, `contact`, `breakfast`, `privacy` |

## Idiomas (ES / EN)

- El español es el idioma principal y vive en la raíz. El inglés está en `en/`, con nombres de archivo en inglés (servicios → services, sobre-mi → about, contacto → contact, el-desayuno → breakfast, privacidad → privacy).
- **Cualquier cambio de texto o diseño se hace en las dos versiones.** Las páginas en inglés usan rutas absolutas (`/en/…`, `/css/…`) porque la portada se sirve en `/en` sin barra final.
- Selector `ES / EN` en la cabecera (`.idioma`, dentro de `.nav-acciones`) que lleva a la misma página en el otro idioma, más `<link rel="alternate" hreflang>` en cada `<head>`.
- Los scripts leen `<html lang>` para sus mensajes y mandan `idioma` a la API: `/api/slots?lang=en` y `/api/book` devuelven fechas y errores en inglés, y `/api/lead` marca el aviso con «(EN)».
- En inglés, los servicios son The Plan, The Heist y The Diamonds, y El Desayuno es The Breakfast. Lema: «Cool heads. Brands on fire.» Mismo tono: de tú (you), frases cortas, sin jerga, inglés británico.

Los estilos van en parte en línea (`style="…"`) porque vienen de un diseño hecho en un lienzo. Si refactorizas a clases, mantén exactamente el mismo aspecto.

## Hecho (oct 2026)

- **Landing:** sustituidos los marcadores `[Foto de Alba]` (hero) y `[Retrato de Alba]` por la cuenta de El Desayuno y el póster de marca. Componentes `.cuenta` y `.poster` portados a `css/landing.css`. Carga de fuentes recortada a Plus Jakarta Sans + Cedarville Cursive.
- **Testimonios:** rellenados con 3 testimonios **ficticios** (Laura Méndez · Flora & Co., Diego Narváez · Casa Oliva, Patricia Alonso · Estudio Brota). ⚠️ Sustituir por reales cuando los haya.
- **Redes:** enlaces apuntados a `instagram.com/mrs.pinkagency` (confirmado por Alba) y `linkedin.com/company/mrs-pink-agency`. La página de LinkedIn existe (Alba es administradora; resumen escrito el 30 nov 2026) y está en el `sameAs` de la home.
- **Legal:** creada `privacidad.html` (base) y enlazada desde pies y casillas de los formularios. ⚠️ Faltan datos legales entre corchetes (nombre/NIF/dirección).
- **SEO:** añadidos `favicon.svg` y `robots.txt`.
- **Software a medida:** sección con los mockups del CRM (`img/crm/*.webp`) en la home (antes de «Alba») y en servicios (`#software`, con su píldora en el menú de servicios), en ES y EN. Los datos de los mockups son inventados (confirmado por Alba).
- **Publicación:** desplegada en Vercel como deployment temporal (preview).
- **Fuentes propias (nov 2026):** Plus Jakarta Sans y Cedarville Cursive se sirven desde `fonts/` con `css/fuentes.css` (enlazado con ruta absoluta y `preload` en todas las páginas), no desde Google Fonts. Antes, si un navegador bloqueaba Google, la manuscrita caía en la `cursive` del sistema y se veía distinta en cada navegador. No volver a enlazar Google Fonts.
- **Blog y Search Console (nov 2026):** sección `/blog` solo en español, enlazada en el menú y el pie de las páginas ES de la web (no en las landings). `sitemap.xml` + `robots.txt` apuntando a él. Alba tiene la propiedad de dominio `mrspinkagency.com` en Search Console (cuenta info@mrspinkagency.com, abierta en el Chrome **Browser 2**; no hace falta etiqueta de verificación). Sitemap enviado el 18 nov 2026. **Bing Webmaster Tools** (30 nov 2026): web importada desde Search Console con la misma cuenta, sitemap y 25 URL enviados (ChatGPT busca con Bing). El perfil de empresa de Google existe pero está sin verificar: falta que Alba ponga su dirección postal (no se publica).
- **SEO (18 nov 2026):** cada página indexable lleva título con palabra clave (≤60 caracteres), descripción de 130-155, `canonical` a la URL limpia, Open Graph + Twitter con `img/og-es.jpg` / `img/og-en.jpg` (1200×630, de marca) y datos estructurados JSON-LD (`data-seo`): `ProfessionalService` + `WebSite` en la home, `ItemList` de `Service` en servicios, `AboutPage`, `ContactPage`, `FAQPage` en El Desayuno (sacado de los `<details>`) y `BreadcrumbList` en las interiores. Los enlaces internos van sin `.html` (`/servicios`, `/en/services`) para evitar la redirección de `cleanUrls`. Si creas una página nueva, ponle lo mismo. El blog (`scripts/blog.mjs`) genera lo suyo (`Blog`, `BlogPosting`, og:image con la foto o `og-es.jpg`).
- **WhatsApp (nov 2026):** botón flotante abajo a la derecha en todas las páginas (ES y EN) con popup que lleva a WhatsApp +34 641 20 70 50 con mensaje ya escrito. Se abre solo una vez por visita a los 12 s. Halo rosa y ondas que laten hasta que se pulsa (se apagan con «reducir movimiento»). Todo en la sección 4 de `js/main.js` (estilos incluidos).

## Pendiente

1. **Formularios:** conectar `js/main.js` a un servicio real (Formspree, Netlify Forms, Brevo, HubSpot…). Los campos ya tienen `name` y validación. (Se dejó como marcador a propósito.)
2. **Privacidad:** completar los datos legales de `privacidad.html` y crear aviso legal y cookies (+ banner si se añade analítica).
3. **Datos de ejemplo:** la sección "Lo que vas a ver cada mes" de la home usa datos ficticios y lo dice. Si se usan datos reales de un cliente, pedir permiso y cambiar la nota.
4. **Proyectos del carrusel** (Umbro, Pablo Gil, Distrito Legal; Fixcora quitado a petición de Alba, nov 2026): confirmar que Alba puede mencionarlos.
5. **Google Calendar (25 nov 2026):** reservas conectadas con el proyecto de Google Cloud «Calendario-Desayuno» (cuenta info@mrspinkagency.com, app interna, cliente OAuth «Web mrspinkagency.com»). Claves `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` y `GOOGLE_REFRESH_TOKEN` en Vercel (Production), puestas por Alba. Sin ellas `/api/slots` da 503 y los formularios caen al email.
6. **Publicación:** dominio mrspinkagency.com. El código vive en GitHub (`alragar21-sudo/mrs.pinkagency`). Cada push a `main` publica en producción con GitHub Actions (`.github/workflows/publicar-en-vercel.yml`), que necesita el secreto `VERCEL_TOKEN`. El proyecto de Vercel tiene el Git gestionado por v0, por eso no está enlazado desde Settings → Git. No se suben `.env*` ni `.vercel` (las claves están en las variables de entorno de Vercel).
