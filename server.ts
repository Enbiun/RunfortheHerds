import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

type FocusMode = 'breed-standards' | 'coat-genetics' | 'biomechanics';

const FOCUS_INSTRUCTIONS: Record<FocusMode, string> = {
  'breed-standards':
    'Focus on real-world equine breed conformation standards: wither height in hands and meters, shoulder/croup/pastern angles, topline balance, head profile, bone density, and distinguishing silhouette proportions.',
  'coat-genetics':
    'Focus on accurate equine coat color genetics (Extension, Agouti, Cream, Dun, Gray, Sabino, Tobiano, Appaloosa/Leopard complex), pigment distribution, points, primitive markings, and white marking inheritance.',
  biomechanics:
    'Focus on equine osteology, musculoskeletal landmarks, joint angles, stay apparatus, scapular rotation, cervical/lumbar articulation, and footfall biomechanics across walk, trot, canter, and gallop.',
};

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add your key in the Settings > Secrets panel.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/equine-reference', async (req, res) => {
    try {
      const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
      const rawFocus = req.body?.focus as FocusMode | undefined;
      const focus: FocusMode =
        rawFocus && rawFocus in FOCUS_INSTRUCTIONS ? rawFocus : 'breed-standards';

      if (!rawQuery || rawQuery.length > 400) {
        res.status(400).json({
          error: 'Please enter a concise equine anatomy, genetics, or breed question (up to 400 characters).',
        });
        return;
      }

      const ai = createGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Equine 3D Modeling & Conformation Reference Query: ${rawQuery}`,
        config: {
          systemInstruction:
            'You are an expert equine anatomist, conformation judge, and equine geneticist assisting a 3D horse modeling studio ("Run for the Herds"). ' +
            FOCUS_INSTRUCTIONS[focus] +
            ' Provide concise, structured, factual reference notes tailored for 3D sculptural accuracy (include real metric/hands numbers and joint angles where relevant). Keep the answer focused under 220 words using clean short paragraphs or plain bullet points.',
          tools: [{ googleSearch: {} }],
        },
      });

      const answer = response.text?.trim() ?? '';
      if (!answer) {
        res.status(502).json({
          error: 'No reference content was returned for that query. Please try rephrasing.',
        });
        return;
      }

      const chunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const seenUris = new Set<string>();
      const sources: Array<{ title: string; uri: string }> = [];

      for (const chunk of chunks) {
        const uri = chunk?.web?.uri;
        const title = chunk?.web?.title;
        if (uri && !seenUris.has(uri)) {
          seenUris.add(uri);
          sources.push({
            title: title || new URL(uri).hostname,
            uri,
          });
        }
      }

      res.json({
        answer,
        sources: sources.slice(0, 6),
        query: rawQuery,
        focus,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach equine reference service.';
      const status =
        message.includes('API_KEY') || message.includes('PERMISSION_DENIED')
          ? 401
          : message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;
      res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Run for the Herds studio server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
