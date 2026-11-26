/**
 * AI Code Generation Engine (Gemini + Groq)
 * - Automatic retry with exponential backoff for transient 503 High Demand spikes
 * - Dynamic model discovery from Groq and Gemini APIs
 * - Zero decommissioned model references
 */

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const SYSTEM_PROMPT = (language) => `You are an expert software engineer and code generation engine.
Your task is to generate clean, idiomatic, production-ready code in the target programming language: "${language}".

STRICT OUTPUT RULES:
1. You must respond ONLY with a valid JSON object matching this exact schema:
{
  "code": "string containing executable source code",
  "explanation": "string containing a concise 2 to 4 sentence explanation of how the code works and key design choices",
  "dependencies": ["array", "of", "package", "names"]
}
2. The "code" property must contain ONLY the raw code (do NOT wrap it in markdown backticks inside the JSON string). Include necessary imports, error handling, and comments where appropriate.
3. The "dependencies" array must list only external third-party library/package names needed to run the code (e.g. ["requests", "pandas"] for Python, or ["axios", "express"] for JavaScript). If only standard library / built-in modules are needed, return an empty array [].
4. If the user's prompt is NOT a programming or software engineering task (for example, asking for general trivia, poems, essays, or non-technical chatter), set "code" to an empty string "", "dependencies" to [], and provide a polite explanation explaining that you only generate software and code for programming tasks.
5. Do not include markdown code block fencing (\`\`\`json) outside the JSON. Return raw JSON only.`;

// Known active Groq models (zero deprecated models)
const KNOWN_GROQ_MODELS = [
  'llama-3.3-70b-versatile',
  'llama-3.1-8b-instant',
  'llama3-70b-8192',
  'llama3-8b-8192',
  'gemma2-9b-it',
];

/**
 * Fetch active chat models for the given Groq API key
 */
async function getGroqModels(apiKey) {
  try {
    const res = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${apiKey.trim()}` },
    });
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json.data)) {
        const models = json.data
          .map((m) => m.id)
          .filter(
            (id) =>
              !id.includes('whisper') &&
              !id.includes('guard') &&
              !id.includes('orpheus') &&
              !id.includes('tts') &&
              !id.includes('mixtral') // explicitly avoid decommissioned mixtral
          );
        if (models.length > 0) {
          console.log('[Groq API] Active models for your key:', models);
          return models;
        }
      }
    }
  } catch (e) {
    // fallback below
  }
  return KNOWN_GROQ_MODELS;
}

/**
 * Generate code via Groq
 */
async function generateWithGroq(apiKey, prompt, language) {
  const models = await getGroqModels(apiKey);
  let lastError = null;

  for (const model of models) {
    try {
      console.log(`[Groq API] Generating code using model "${model}"...`);
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT(language) },
            { role: 'user', content: `Target language: ${language}\nTask description:\n${prompt}` },
          ],
          response_format: { type: 'json_object' },
          temperature: 0.2,
          max_tokens: 4096,
        }),
      });

      if (!response.ok) {
        let errDetails = '';
        try {
          const errJson = await response.json();
          errDetails = errJson.error?.message || JSON.stringify(errJson);
        } catch {
          errDetails = await response.text();
        }

        console.warn(`[Groq API] Model "${model}" failed (${response.status}): ${errDetails}`);
        lastError = new Error(`Groq API error (${response.status}): ${errDetails}`);
        lastError.status = response.status;
        await sleep(300);
        continue;
      }

      const data = await response.json();
      const raw = data.choices?.[0]?.message?.content;
      if (!raw) continue;

      const parsed = JSON.parse(raw.trim());
      console.log(`[Groq API] Successfully generated code with "${model}"!`);

      return {
        code: typeof parsed.code === 'string' ? parsed.code : '',
        explanation: typeof parsed.explanation === 'string' ? parsed.explanation : '',
        dependencies: Array.isArray(parsed.dependencies) ? parsed.dependencies.map(String) : [],
        model: `groq/${model}`,
      };
    } catch (err) {
      lastError = err;
      await sleep(300);
    }
  }

  throw lastError || new Error('Failed to generate code with Groq.');
}

/**
 * Generate code via Gemini with automatic retry for 503 high-demand spikes
 */
async function generateWithGemini(apiKey, prompt, language) {
  const model = (process.env.GEMINI_MODEL || 'gemini-3.8-flash').trim().replace(/^models\//, '');
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const requestBody = {
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT(language) }] },
    contents: [{ role: 'user', parts: [{ text: `Target language: ${language}\nTask description:\n${prompt}` }] }],
    generationConfig: { responseMimeType: 'application/json', temperature: 0.2, maxOutputTokens: 4096 },
  };

  const MAX_RETRIES = 3;
  let lastError = null;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      console.log(`[Gemini API] Requesting code from "${model}" (attempt ${attempt}/${MAX_RETRIES})...`);
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey.trim(),
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        let errorDetails = '';
        try {
          const errJson = await response.json();
          errorDetails = errJson.error?.message || JSON.stringify(errJson);
        } catch {
          errorDetails = await response.text();
        }

        // If 503 (High demand) or 429 (Rate limit), wait and retry!
        if ((response.status === 503 || response.status === 429) && attempt < MAX_RETRIES) {
          const backoffMs = attempt * 1500; // 1.5s, 3s
          console.warn(`[Gemini API] ${model} is temporarily busy (${response.status}). Retrying in ${backoffMs / 1000}s...`);
          await sleep(backoffMs);
          continue;
        }

        const error = new Error(`Gemini API error (${response.status}): ${errorDetails}`);
        error.status = response.status;
        throw error;
      }

      const data = await response.json();
      const rawContent = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawContent) {
        throw new Error('Empty response received from Gemini model.');
      }

      const parsed = JSON.parse(rawContent.trim());
      console.log(`[Gemini API] Successfully generated code with "${model}"!`);

      return {
        code: typeof parsed.code === 'string' ? parsed.code : '',
        explanation: typeof parsed.explanation === 'string' ? parsed.explanation : '',
        dependencies: Array.isArray(parsed.dependencies) ? parsed.dependencies.map(String) : [],
        model: `gemini/${model}`,
      };
    } catch (err) {
      lastError = err;
      if (err.status !== 503 && err.status !== 429) {
        throw err;
      }
      if (attempt < MAX_RETRIES) {
        await sleep(attempt * 1500);
      }
    }
  }

  throw lastError || new Error('Gemini API is currently experiencing high demand. Please try again in a moment.');
}

/**
 * Main handler: Uses Groq if key is present, otherwise Gemini
 */
async function generateCodeWithGemini(prompt, language = 'python') {
  const groqKey = process.env.GROQ_API_KEY ? process.env.GROQ_API_KEY.trim() : '';
  const geminiKey = process.env.GEMINI_API_KEY ? process.env.GEMINI_API_KEY.trim() : '';

  const hasGroq = groqKey && groqKey !== 'YOUR_GROQ_API_KEY_HERE';
  const hasGemini = geminiKey && geminiKey !== 'YOUR_GEMINI_API_KEY_HERE';

  if (!hasGroq && !hasGemini) {
    const error = new Error('No API key configured. Please paste your GROQ_API_KEY or GEMINI_API_KEY in the .env file.');
    error.status = 500;
    throw error;
  }

  // Priority to Groq if key exists
  if (hasGroq) {
    try {
      return await generateWithGroq(groqKey, prompt, language);
    } catch (err) {
      console.warn('[AI Engine] Groq error:', err.message);
      if (hasGemini) {
        console.log('[AI Engine] Falling back to Gemini API...');
        return await generateWithGemini(geminiKey, prompt, language);
      }
      throw err;
    }
  }

  // Otherwise use Gemini
  return await generateWithGemini(geminiKey, prompt, language);
}

module.exports = {
  generateCodeWithGemini,
};
