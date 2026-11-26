# Tu Puente — Guía del Servidor PHP (HostGator cPanel)

## 1. Estructura de archivos en el servidor

- Carpeta pública del backend (subida por FTP): `/home2/beceacbf/public_html/tupuente/`
- Archivo de configuración secreto (fuera de `public_html`): `/home2/beceacbf/config/tupuente_config.php`
- URL pública: `https://clubdecienciafronteriza.com/tupuente/`
- URL base de la API: `https://clubdecienciafronteriza.com/tupuente/api/`

> Importante: usar siempre el host canónico **sin `www`**. La versión con `www` realiza redirección `301` y rompe peticiones `POST`.

---

## 2. Pasos de instalación en cPanel / FTP

1. **Subir archivos por FTP** (puerto `21`, FTP explícito sobre TLS):
   - Sube todo el contenido de `php_backend/` dentro de `/home2/beceacbf/public_html/tupuente/`.
   - Asegúrate de incluir `.htaccess`, `api/`, `lib/`, `sql/`, `config.example.php` y `README_SERVIDOR.md`.
   - **Nunca** subas un archivo `tupuente_config.php` real dentro de `public_html`.

2. **Crear la configuración secreta en cPanel File Manager**:
   - Crea `/home2/beceacbf/config/tupuente_config.php` tomando como base `config.example.php`.
   - El capitán ingresa su `GEMINI_API_KEY` (obtenida en Google AI Studio), el nombre exacto de `GEMINI_MODEL` y su `APP_TOKEN` (cadena aleatoria de 40+ caracteres que también va en la app Flutter).
   - El asesor ingresa la contraseña de MySQL (`DB_PASS`) para el usuario `beceacbf_tupuenteadmin` y base `beceacbf_tupuente` (`DB_HOST = 'localhost'`).

3. **Importar base de datos en phpMyAdmin**:
   - Selecciona la base existente `beceacbf_tupuente`.
   - Importa primero `sql/schema.sql` y después `sql/seed_fuentes.sql`.
   - Antes de usar en producción, reemplaza los campos `[PENDIENTE: llenar con fuente oficial verificada]` únicamente con datos verificados en portales `.gob.mx`.

---

## 3. Pruebas rápidas con `curl`

### Prueba 1: `ping.php` (sin token)
```bash
curl -i https://clubdecienciafronteriza.com/tupuente/api/ping.php
```
Respuesta esperada (`200 OK`): JSON con `"ok":true`, versión de PHP, `"db":true`, `"curl":true`, `"config":true` y `"hora_servidor"`.

### Prueba 2: `consulta.php` sin token (`401`)
```bash
curl -i -X POST https://clubdecienciafronteriza.com/tupuente/api/consulta.php \
  -H "Content-Type: application/json" \
  -d '{"pregunta":"¿Cómo saco mi CURP?","tema":"identidad","idioma":"espanol"}'
```
Respuesta esperada: `401 Unauthorized` con `{"ok":false,"error":"unauthorized",...}`.

### Prueba 3: `consulta.php` válida (texto)
```bash
curl -i -X POST https://clubdecienciafronteriza.com/tupuente/api/consulta.php \
  -H "Content-Type: application/json" \
  -H "X-App-Token: TU_APP_TOKEN" \
  -d '{"pregunta":"¿Cómo saco mi CURP?","tema":"identidad","idioma":"espanol"}'
```
Respuesta esperada: `200 OK` con `{"ok":true,"data":{...},"ms":...}`.

### Prueba 4: `consulta.php` válida con imagen (`multipart/form-data`)
```bash
curl -i -X POST https://clubdecienciafronteriza.com/tupuente/api/consulta.php \
  -H "X-App-Token: TU_APP_TOKEN" \
  -F "pregunta=¿Qué dice este aviso escolar?" \
  -F "tema=inscripcion" \
  -F "idioma=espanol" \
  -F "imagen=@documento.jpg"
```

### Prueba 5: Bloqueo de carpetas internas (`403`)
```bash
curl -i https://clubdecienciafronteriza.com/tupuente/sql/schema.sql
```
Respuesta esperada: `403 Forbidden`.

---

## 4. Checklist de seguridad

- [ ] `tupuente_config.php` vive exclusivamente en `/home2/beceacbf/config/tupuente_config.php` (fuera de `public_html`).
- [ ] `config.example.php` conserva valores `'CAMBIAR'` y no tiene secretos.
- [ ] La búsqueda de prefijos de claves de Google en `git log -p` devuelve `0` en el repositorio.
- [ ] La app no solicita ni almacena CURP, domicilio, identificaciones ni datos económicos, ni guarda imágenes enviadas.
- [ ] `.htaccess` fuerza HTTPS sin `www`, bloquea `lib/` y `sql/` (`403`) e incluye el bloque anti-caché de SpeedyCache.

---

## 5. Declaración de uso de IA

- **Google Gemini y Google AI Studio**: Utilizados para la generación/revisión del servidor PHP a partir del prompt de servidor, selección de modelo y pruebas de prompts de orientación educativa sencilla y lectura de avisos por fotografía.
- **Prompt de servidor**: Proporcionado por el asesor/mentor del proyecto y redactado con apoyo de **Claude (Anthropic)**.
- **Revisión humana**: Todo el código generado fue revisado, entendido y ajustado por el equipo **Tu Puente** antes de su despliegue.
- **Alojamiento**: El backend está alojado en un hosting personal del asesor (`clubdecienciafronteriza.com`), ajeno a la infraestructura de UVM.
