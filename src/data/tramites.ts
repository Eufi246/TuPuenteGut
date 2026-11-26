import { TramiteItem } from "../types";

export const MEXICAN_STATES = [
  "Cualquier estado",
  "Oaxaca",
  "Chiapas",
  "Guerrero",
  "Puebla",
  "Veracruz",
  "Yucatán",
  "Michoacán",
  "Hidalgo",
  "San Luis Potosí",
  "Estado de México",
  "Ciudad de México",
  "Jalisco",
  "Sonora",
  "Chihuahua",
];

export const EDUCATION_LEVELS = [
  "General",
  "Secundaria / Media Superior",
  "Universidad / Tecnológico",
  "Trámite de Identidad (Registro Civil)",
];

export const TRAMITES_DATA: TramiteItem[] = [
  {
    id: "curp",
    category: "identidad",
    categoryLabel: "Identidad",
    title: "Obtener o corregir tu CURP",
    shortLabel: "Obtener CURP",
    summary:
      "Descarga gratuita en línea o trámite por primera vez y corrección de datos en módulos de RENAPO.",
    prompt:
      "¿Cómo puedo tramitar mi CURP por primera vez o descargarla gratis si soy de comunidad indígena?",
    costEstimate: "Gratuito",
    officialPortal: "gob.mx/curp",
    officialUrl: "https://www.gob.mx/curp/",
    requirements: [
      "Copia certificada de tu Acta de Nacimiento",
      "Identificación oficial vigente (si eres mayor de edad) o credencial escolar",
      "Correo electrónico o número de contacto si acudes a módulo",
    ],
    practicalTip:
      "Si tu acta tiene algún acento o letra distinta en el apellido, solicita primero la corrección en el Registro Civil para evitar rechazos en becas.",
  },
  {
    id: "acta",
    category: "identidad",
    categoryLabel: "Identidad",
    title: "Acta de Nacimiento certificada",
    shortLabel: "Acta de Nacimiento",
    summary:
      "Consulta y descarga en línea de tu acta certificada o solicitud de registro extemporáneo en Registro Civil.",
    prompt:
      "¿Cuáles son los requisitos para sacar mi Acta de Nacimiento certificada o corregir un error en mis apellidos?",
    costEstimate: "Variable según estado ($50 – $220 MXN aprox.)",
    officialPortal: "gob.mx/ActaNacimiento",
    officialUrl: "https://www.gob.mx/ActaNacimiento/",
    requirements: [
      "CURP o nombre completo, fecha y estado de nacimiento",
      "Tarjeta bancaria o formato de pago referenciado en ventanilla / tienda autorizada",
      "Para registro por primera vez: constancia de alumbramiento o fe de hechos local",
    ],
    practicalTip:
      "Guarda el PDF original en tu teléfono y en tu correo; las escuelas aceptan la impresión en papel bond blanco de la descarga oficial.",
  },
  {
    id: "inscripcion",
    category: "escuela",
    categoryLabel: "Escuela",
    title: "Inscripción escolar y fichas de ingreso",
    shortLabel: "Inscripción Escolar",
    summary:
      "Pasos para sacar ficha de admisión a preparatoria, universidad intercultural, tecnológica o pública.",
    prompt:
      "¿Cómo me inscribo a la preparatoria o universidad pública y qué documentos piden normalmente?",
    costEstimate: "Depende del plantel (algunas universidades interculturales son exentas)",
    officialPortal: "sep.gob.mx",
    officialUrl: "https://www.gob.mx/sep",
    requirements: [
      "CURP actualizada y Acta de Nacimiento reciente",
      "Certificado de estudios anterior (o constancia con calificaciones en trámite)",
      "Comprobante de domicilio o carta de vecindad emitida por autoridad comunitaria",
      "Fotografías tamaño infantil recientes",
    ],
    practicalTip:
      "Pregunta en tu plantel si cuentan con pase directo, condonación de ficha para comunidades indígenas o Universidades Interculturales cercanas.",
  },
  {
    id: "becas",
    category: "apoyos",
    categoryLabel: "Becas",
    title: "Becas Benito Juárez y apoyos estudiantiles",
    shortLabel: "Becas y Apoyos",
    summary:
      "Orientación sobre registro, buscador de escuelas prioritarias, validación de CURP y entrega de tarjeta.",
    prompt:
      "¿Qué becas hay disponibles para estudiantes de comunidades indígenas y cómo me registro?",
    costEstimate: "Gratuito (sin intermediarios)",
    officialPortal: "gob.mx/becasbenitojuarez",
    officialUrl: "https://www.gob.mx/becasbenitojuarez",
    requirements: [
      "Estar inscrito en una escuela pública de modalidad escolarizada",
      "CURP vigente y comprobante de inscripción escolar",
      "Para menores de edad: identificación y acompañamiento de madre, padre o tutor",
    ],
    practicalTip:
      "Las escuelas ubicadas en localidades indígenas suelen tener nivel de atención Prioritario. Nadie debe cobrarte por registrarte en una beca.",
  },
  {
    id: "pagos",
    category: "escuela",
    categoryLabel: "Escuela",
    title: "Pagos de fichas, líneas de captura y bancos",
    shortLabel: "Pagos y Fichas",
    summary:
      "Cómo leer una línea de captura, dónde pagar en efectivo si no tienes tarjeta y cómo subir tu recibo.",
    prompt:
      "¿Cómo y dónde se hacen los pagos de las fichas o colegiaturas si no tengo tarjeta bancaria?",
    costEstimate: "Según arancel escolar",
    officialPortal: "Ventanilla bancaria / portal escolar",
    officialUrl: "https://www.gob.mx/sep",
    requirements: [
      "Formato de pago o línea de captura descargada del portal de tu escuela",
      "Verificar fecha límite de vigencia antes de acudir a pagar",
      "Conservar el ticket original sellado y tomarle foto legible de inmediato",
    ],
    practicalTip:
      "Revisa si la línea de captura acepta pago en corresponsales (Telecomm/Finabien, OXXO o farmacias) si no hay sucursal bancaria en tu municipio.",
  },
  {
    id: "constancia",
    category: "escuela",
    categoryLabel: "Escuela",
    title: "Constancia de estudios y carta de vecindad",
    shortLabel: "Constancia de Estudios",
    summary:
      "Cómo solicitar tu constancia con sello escolar para becas, transporte o comprobación ante instituciones.",
    prompt:
      "¿Cómo solicito una constancia de estudios con calificaciones y para qué trámites me sirve?",
    costEstimate: "Gratuito o cuota mínima de plantel",
    officialPortal: "Control Escolar de tu plantel",
    officialUrl: "https://www.gob.mx/sep",
    requirements: [
      "Número de matrícula o boleta de inscripción",
      "Credencial de estudiante o identificación",
      "Solicitud en ventanilla de Servicios Escolares indicando a quién va dirigida",
    ],
    practicalTip:
      "Si en tu comunidad no cuentan con recibo de luz o agua a tu nombre, la carta de identidad o vecindad del comisariado o municipio suele ser aceptada.",
  },
];

export const AUDIT_COMPARISONS = [
  {
    area: "Arquitectura Servidor y Puerto",
    boceto: "Archivo server.js independiente en localhost:3000 + index.html suelto con script CDN y CORS abierto.",
    solucion: "Servidor unificado Express + Vite middlewares en server.ts (puerto 3000) con rutas /api/* integradas y compilación SPA limpia.",
  },
  {
    area: "Modelo de Gemini y SDK",
    boceto: "Uso de gemini-3.5-flash-lite (alias no vigente) y SDK sin configuración de thinkingLevel ni extracción de fuentes.",
    solucion: "Actualizado a @google/genai v3.6.1 con gemini-4-hydrogen (búsqueda en Google), gemini-3.5-transcribe (voz a texto) y gemini-3.8-flash-lite-tts (lectura natural).",
  },
  {
    area: "Grabación de Voz y Móvil",
    boceto: "Eventos onmousedown / onmouseup que fallan en pantallas táctiles y uso de window.alert() bloqueante.",
    solucion: "Control Push-to-Talk unificado con Pointer Events (táctil + ratón), temporizador en vivo, transcripción visible y errores en interfaz sin alert().",
  },
  {
    area: "Fuentes y Transparencia",
    boceto: "Activaba googleSearch pero descartaba groundingMetadata sin mostrar enlaces oficiales al estudiante.",
    solucion: "Extracción de groundingChunks para mostrar enlaces verificables de gob.mx y portales educativos debajo de cada respuesta.",
  },
  {
    area: "Seguridad de Credenciales",
    boceto: "Archivo .env adjunto con clave expuesta en texto plano.",
    solucion: "Lectura exclusiva de process.env.GEMINI_API_KEY en el servidor (Settings > Secrets), sin exposición al navegador ni claves hardcodeadas.",
  },
];
