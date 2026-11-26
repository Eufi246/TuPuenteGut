import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { GoogleGenAI } from '@google/genai';

const app = express();
const upload = multer({ storage: multer.memoryStorage() });
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

app.use(cors());
app.use(express.json());

const SYSTEM_PROMPT = `Eres un guía educativo cercano, paciente y empático que apoya a jóvenes de comunidades indígenas en México.
Tu objetivo es orientarlos sobre trámites educativos: inscripción escolar, obtención de CURP, actas de nacimiento, becas (como Benito Juárez) y pagos de fichas o colegiaturas.
Reglas:
1. Explica en pasos cortos, claros y sin tecnicismos burocráticos.
2. Si el trámite depende del estado o universidad, pregúntale de qué estado o escuela es.
3. Si te preguntan por requisitos o fechas actuales, usa Google Search para dar datos precisos y oficiales.`;

// Ruta de verificación rápida
app.get('/', (req, res) => {
  res.json({ status: 'OK', mensaje: 'Servidor del asistente educativo funcionando' });
});

// 1. Endpoint para Modo Texto
app.post('/api/chat/text', async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Falta el campo "message" en la petición.' });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: [
        ...history,
        { role: 'user', parts: [{ text: message }] }
      ],
      config: {
        systemInstruction: SYSTEM_PROMPT,
        tools: [{ googleSearch: {} }]
      }
    });

    res.json({
      reply: response.text,
      // Devolvemos el historial actualizado para que el frontend lo guarde si quiere continuar la charla
      updatedHistory: [
        ...history,
        { role: 'user', parts: [{ text: message }] },
        { role: 'model', parts: [{ text: response.text }] }
      ]
    });
  } catch (error) {
    console.error('Error en /api/chat/text:', error);
    res.status(500).json({ error: 'Error al procesar el mensaje con Gemini', details: error.message });
  }
});

// 2. Endpoint para Modo Audio (Push-to-Talk)
app.post('/api/chat/audio', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No se recibió ningún archivo de audio en el campo "audio".' });
    }

    const audioBase64 = req.file.buffer.toString('base64');

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType: req.file.mimetype || 'audio/webm',
                data: audioBase64
              }
            },
            {
              text: 'Escucha la duda de este estudiante y respóndele de forma cálida, clara y breve (ideal para ser leída en voz alta).'
            }
          ]
        }
      ],
      config: {
        systemInstruction: SYSTEM_PROMPT,
        tools: [{ googleSearch: {} }]
      }
    });

    res.json({ reply: response.text });
  } catch (error) {
    console.error('Error en /api/chat/audio:', error);
    res.status(500).json({ error: 'Error al procesar el audio con Gemini', details: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});