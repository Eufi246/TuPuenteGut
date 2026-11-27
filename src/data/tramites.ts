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
    area: "Arquitectura Hosting Compartido",
    boceto: "Prototipo inicial en Google AI Studio con servidor Node/Express (server.ts) incompatible con hosting compartido sin Node.",
    solucion: "Frontend React + Vite compilado como archivos estáticos bajo /tupuente/app/ conectado por HTTPS a backend PHP 8.3 plano + PDO en /tupuente/api/.",
  },
  {
    area: "Fuentes Verificadas y Respaldo Web",
    boceto: "Respuestas directas de IA sin catálogo local curado ni distinción clara entre fuentes verificadas y búsqueda abierta.",
    solucion: "Consulta primero fuentes verificadas en MySQL (fuente_verificada) y usa la herramienta Google Search en Gemini REST solo como respaldo marcado con puede_confirmar=false.",
  },
  {
    area: "Voz y Lectura Accesible",
    boceto: "Eventos que fallaban en móvil y dependencia de un endpoint de audio en Node.",
    solucion: "Web Speech API (SpeechRecognition es-MX) con respaldo MediaRecorder hacia voz.php (inlineData a Gemini) y lectura en voz alta mediante speechSynthesis del navegador.",
  },
  {
    area: "Lenguas Indígenas y Transparencia",
    boceto: "Respuestas automáticas en Maya o Náhuatl sin aviso de validación ni equivalente en español.",
    solucion: "Etiqueta explícita 'en validación', nota comunitaria y campo resumen_es en español sencillo cuando se responde en Maya o Náhuatl.",
  },
  {
    area: "Seguridad, Privacidad y Caché",
    boceto: "Claves o configuración en entorno local y caché pública agresiva de WordPress/SpeedyCache.",
    solucion: "GEMINI_API_KEY y credenciales MySQL fuera de public_html (/home2/beceacbf/config/tupuente_config.php), X-App-Token, registro anónimo y reglas .htaccess anti-caché.",
  },
];
