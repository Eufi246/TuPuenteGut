# Tu Puente — Asistente Educativo Comunitario

**Equipo:** Tu Puente  
**Campus:** Hermosillo  
**Integrantes:** Ariel Francisco León Bermudez, José Eufemio Carrillo Muñoz y Benjamín Morales Cordova  
**Repositorio:** https://github.com/Eufi246/TuPuenteGut

---

## 1. Resumen ejecutivo

**Tu Puente** es una aplicación web de orientación educativa diseñada para acompañar a jóvenes de comunidades indígenas en México durante trámites escolares y de identidad, como CURP, actas de nacimiento, inscripciones, becas y pagos. Su propuesta innovadora combina comunicación accesible por texto y notas de voz (*Push-to-Talk*) con respuestas paso a paso en lenguaje claro, lectura en voz alta y verificación en portales oficiales mediante Gemini y búsqueda en Google. Con ello reduce barreras tecnológicas y burocráticas, acercando información confiable desde cualquier teléfono o computadora.

---

## 2. Boceto y concepto

### Problema que atiende
Muchos jóvenes provenientes de comunidades indígenas en México enfrentan dificultades para iniciar o continuar su trayectoria educativa debido a información dispersa, lenguaje burocrático técnico en portales gubernamentales y dudas sobre requisitos, pagos o convocatorias vigentes (como CURP, actas de nacimiento, fichas escolares y becas).

### Propuesta de solución
**Tu Puente** funciona como un guía cercano disponible por chat escrito o por notas de voz desde el navegador. Traduce procesos administrativos complejos en pasos cortos y concretos, permite contextualizar la consulta por estado y nivel educativo, ofrece accesos rápidos a los trámites más frecuentes y muestra enlaces a portales oficiales para verificar cada dato.

### Alineación con los Objetivos de Desarrollo Sostenible (ODS)
- **ODS 10 — Reducción de las desigualdades:** Disminuye la brecha informativa y digital que afecta a estudiantes de comunidades indígenas al facilitar el acceso a trámites de identidad, educación media superior, educación superior y programas de becas sin intermediarios.
- **ODS 11 — Ciudades y comunidades sostenibles:** Fortalece la inclusión social y el vínculo entre comunidades rurales o indígenas y los servicios públicos y educativos, reduciendo traslados innecesarios por falta de documentación completa.

---

## 3. Documentación funcional

1. **Selector dual de comunicación (Escribir duda / Hablar):** Permite enviar preguntas por chat de texto o grabar una nota de voz manteniendo presionado el botón de micrófono (*Push-to-Talk*, compatible con pantalla táctil y ratón, además de modo clic).
2. **Contexto regional y educativo:** Selectores de **Estado** de la República Mexicana y **Nivel** (*General*, *Secundaria / Media Superior*, *Universidad / Tecnológico* y *Trámite de Identidad*) para adaptar la orientación.
3. **Transcripción automática y lectura en voz alta:** Las notas de voz se transcriben al historial y cada respuesta incluye un botón **Escuchar** (y lectura automática opcional) para reproducir la explicación en audio.
4. **Trámites comunes y directorio de guías:** Accesos rápidos y sección dedicada (**Trámites y guías**) con filtros, buscador, requisitos habituales, costo estimado, consejos prácticos y consulta directa para CURP, Acta de Nacimiento, Inscripción Escolar, Becas Benito Juárez, Pagos/Fichas y Constancia de Estudios.
5. **Fuentes oficiales verificables:** Debajo de cada respuesta se enlistan los enlaces consultados mediante búsqueda en Google.
6. **Vista de demostración móvil y ficha técnica integrada:** Alternancia entre **Vista completa** y **Boceto móvil** (`390 px`) más documentación exportable.

---

## 4. Documentación técnica

### Arquitectura general y stack tecnológico
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Lucide React.
- **Backend:** Node.js, Express 4, Multer 2.5, `dotenv`, `tsx` en un único servicio en el puerto `3000`.
- **Inteligencia Artificial:** SDK `@google/genai` (`^3.6.1`) ejecutado exclusivamente en el servidor (`server.ts`).

### Integración de Gemini en el flujo de la aplicación
- `POST /api/chat/text` → `gemini-4-hydrogen` + `googleSearch`: responde dudas escritas en pasos claros con fuentes oficiales.
- `POST /api/chat/audio` → `gemini-3.5-transcribe` + `gemini-4-hydrogen`: transcribe la nota de voz en español y genera la respuesta educativa fundamentada.
- `POST /api/tts` → `gemini-3.8-flash-lite-tts`: sintetiza la respuesta en audio WAV (`audio/wav`, voz `Kore`).
- `GET /api/health` → Verifica el estado del servidor, los modelos y la disponibilidad de `GEMINI_API_KEY`.

---

## 5. Manual de usuario

### A. Acceso y ejecución local
1. Clonar el repositorio:
   ```bash
   git clone https://github.com/Eufi246/TuPuenteGut.git
   cd TuPuenteGut
   ```
2. Instalar dependencias:
   ```bash
   npm install
   ```
3. Configurar `GEMINI_API_KEY` en tu entorno o en un archivo `.env` local (nunca subir claves privadas al repositorio):
   ```env
   GEMINI_API_KEY="TU_CLAVE_DE_GEMINI"
   ```
4. Iniciar la aplicación:
   ```bash
   npm run dev
   ```
   *(Para producción: `npm run build` y luego `npm start`).*
5. Abrir `http://localhost:3000` en el navegador.

### B. Uso paso a paso
1. Elige **Escribir duda** o **Hablar** en **Prototipo en vivo**.
2. Selecciona opcionalmente tu **Estado** y **Nivel**.
3. Escribe tu pregunta o presiona un botón de **Trámites comunes**.
4. Si usas voz, permite el micrófono, mantén presionado el botón para hablar y suéltalo para enviar.
5. Escucha, copia o revisa los enlaces oficiales, o explora la pestaña **Trámites y guías**.

---

## 6. Accesibilidad e impacto

- **Interacción por voz y lectura asistida** para facilitar el uso desde teléfonos celulares.
- **Lenguaje claro y sin tecnicismos** con pasos numerados y consejos prácticos.
- **Botones amplios y diseño responsivo** aptos para uso táctil con una mano.
- **Orientación libre de intermediarios** con enlaces oficiales gratuitos (`gob.mx`).
