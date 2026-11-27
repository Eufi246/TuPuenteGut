# Tu Puente — Asistente Educativo Comunitario

**Equipo:** Tu Puente (Hackatón Nacional UVM 2026 · ODS 10)  
**Campus:** Hermosillo  
**Integrantes:** Ariel Francisco León Bermudez, José Eufemio Carrillo Muñoz y Benjamín Morales Cordova  
**Repositorio:** https://github.com/Eufi246/TuPuenteGut  
**URL canónica (sin `www`):** https://clubdecienciafronteriza.com/tupuente/app/

---

## 1. Qué es Tu Puente

Asistente de orientación educativa para jóvenes de 15 a 17 años y sus familias de comunidades indígenas en México. Orienta paso a paso y en lenguaje claro sobre CURP, actas de nacimiento, inscripción a media superior y universidad, becas y pagos de fichas, por texto, foto de aviso escolar o voz, con lectura en voz alta en el navegador.

**Privacidad por diseño:** nunca solicita CURP, domicilio, identificaciones ni datos económicos, y no almacena imágenes ni audios en el servidor.

---

## 2. Arquitectura (HostGator · PHP 8 + React estático)

```mermaid
flowchart LR
  U[Navegador] -->|HTTPS| F[/tupuente/app/ React estático/]
  F -->|HTTPS + X-App-Token| A[/tupuente/api/chat.php y voz.php PHP/]
  A -->|1. Fuentes verificadas| M[(MySQL beceacbf_tupuente)]
  A -->|2. Respaldo Google Search / Transcripción| G[Gemini REST API v1beta]
```

- **Frontend estático (`/tupuente/app/`):** React 19, TypeScript, Vite 8 (`base: '/tupuente/app/'`), Tailwind CSS 4. El navegador nunca llama directo a Gemini.
- **Backend PHP (`/tupuente/api/`):** PHP 8.3 plano con PDO sobre MySQL 8 (Percona), sin Composer y sin Node.js. Zona horaria configurada en `America/Hermosillo`.
- **Configuración secreta fuera de `public_html`:** `/home2/beceacbf/config/tupuente_config.php`.
- **Lenguas indígenas (Maya / Náhuatl):** Responde en Maya o Náhuatl solo si el usuario las selecciona o escribe en ellas, marcando `idioma_estado: "en validación"`, incluyendo `resumen_es` en español sencillo y el aviso *"Traducción en validación con hablantes de la comunidad"*.

---

## 3. Instalación y compilación local

### Requisitos previos
- Node.js 20+ y npm

### Pasos
1. Clonar el repositorio:
   ```bash
   git clone https://github.com/Eufi246/TuPuenteGut.git
   cd TuPuenteGut
   ```
2. Instalar dependencias:
   ```bash
   npm install
   ```
3. Crear `.env.local` (NO se sube a GitHub) a partir de `.env.example`:
   ```env
   VITE_APP_TOKEN="TU_APP_TOKEN"
   ```
4. Compilar la aplicación estática (genera la carpeta `dist/` lista para `/tupuente/app/`):
   ```bash
   npm run build
   ```

---

## 4. Qué subir y a dónde en HostGator

- **Carpeta `dist/*`** → `/home2/beceacbf/public_html/tupuente/app/` (incluye `index.html`, `assets/`, `src/assets/` y `.htaccess` con `RewriteBase /tupuente/app/`, redirección canónica sin `www` y bloqueo anti-caché de SpeedyCache).
- **Carpeta `php_backend/api/*`** → `/home2/beceacbf/public_html/tupuente/api/` (`ping.php`, `consulta.php`, `chat.php`, `voz.php`).
- **Carpeta `php_backend/lib/*`** → `/home2/beceacbf/public_html/tupuente/lib/` (`bootstrap.php`, `db.php`, `gemini.php`, `respuesta.php`, `chat_service.php`).
- **Migración SQL (`php_backend/sql/migration_v2.sql`)** → Importar en phpMyAdmin sobre `beceacbf_tupuente` sin borrar datos existentes.
- **Configuración (`/home2/beceacbf/config/tupuente_config.php`)** → Agregar la constante `MAX_AUDIO_BYTES` (recomendado `2097152`, 2 MB) y verificar en Google AI Studio que el `GEMINI_MODEL` elegido soporta entrada de audio y herramienta `google_search`.

---

## 5. Pruebas rápidas con `curl`

Sustituye `TU_APP_TOKEN` por tu token real (nunca subas el token real al repositorio).

```bash
# 1. Ping del servidor
curl -i https://clubdecienciafronteriza.com/tupuente/api/ping.php

# 2. Chat sin token (debe devolver 401)
curl -i -X POST https://clubdecienciafronteriza.com/tupuente/api/chat.php \
  -H "Content-Type: application/json" \
  -d '{"pregunta":"¿Cómo saco mi CURP?","idioma":"espanol"}'

# 3. Chat con token
curl -i -X POST https://clubdecienciafronteriza.com/tupuente/api/chat.php \
  -H "Content-Type: application/json" \
  -H "X-App-Token: TU_APP_TOKEN" \
  -d '{"pregunta":"¿Cómo saco mi CURP?","estado":"Sonora","nivel":"General","idioma":"auto","historial":[]}'

# 4. Chat en Maya (debe incluir idioma_estado="en validación" y resumen_es)
curl -i -X POST https://clubdecienciafronteriza.com/tupuente/api/chat.php \
  -H "Content-Type: application/json" \
  -H "X-App-Token: TU_APP_TOKEN" \
  -d '{"pregunta":"Bix je el in jooksik in CURP","estado":"Yucatán","nivel":"General","idioma":"maya","historial":[]}'
```

---

## 6. Limitaciones conocidas

- **Token en cliente web (`VITE_APP_TOKEN`):** Al ser un frontend estático ejecutado en el navegador, la cabecera `X-App-Token` es visible en el código compilado y en el inspector de red; actúa como filtro básico anti-abuso y es una limitación conocida del prototipo web.
- **Traducción automática a lenguas indígenas:** Las respuestas en Maya y Náhuatl no se presentan como definitivas (`idioma_estado: "en validación"`) y siempre incluyen `resumen_es` en español sencillo.
- **Voz en navegador:** La captura de micrófono (`SpeechRecognition` y `MediaRecorder`) requiere HTTPS. La lectura en voz alta (`speechSynthesis`) se reproduce en español (`es-MX`, velocidad `0.9`), incluso cuando la respuesta escrita está en Maya o Náhuatl.

---

## 7. Futuro alcance (siguiente versión funcional)

1. **Interfaz web adaptativa por idioma (Maya y Náhuatl simplificados):** Adaptar también encabezados, botones clave y etiquetas de la página al cambiar el selector de idioma.
2. **Base de datos de respuestas predeterminadas ante fallos de API:** Servir respuestas validadas almacenadas en MySQL si falla la conexión con Gemini o se alcanza la cuota.
3. **Soporte para más lenguas indígenas, iniciando con Seri (*Comcaac*) de Sonora:** Incorporar gradualmente nuevas lenguas originarias con validación comunitaria.

---

## 8. Declaración de uso de IA

Aplicación prototipada inicialmente en **Google AI Studio (Build)**. La migración a frontend estático React + Vite y backend PHP 8 + MySQL 8 fue generada con asistencia de **Google Gemini** a partir del prompt técnico proporcionado por el mentor (redactado con apoyo de **Claude**, de Anthropic), y posteriormente revisada y ajustada por el equipo sobre el hosting personal del asesor (`clubdecienciafronteriza.com`). La declaración detallada se encuentra en `public/assets/aistudio/Bitacora_de_Uso_Responsable_de_IA_-_Tu_Puente__1__d5832421.pdf`.
