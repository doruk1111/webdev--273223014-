
function createAgendaService({
  fetchImpl = fetch,
  apiKey = process.env.GEMINI_API_KEY,
  timeoutMs = 30000
} = {}) {
  async function suggest({ course, topic }) {
    const fallback = {
      title: '',
      agenda: [],
      note: 'AI suggestions are unavailable. Please enter the session details manually.'
    };

    if (!apiKey) {
      console.error('Gemini request failed: GEMINI_API_KEY is missing.');
      return fallback;
    }

    if (!course || !topic) {
      return fallback;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    const finish = (result) => {
      clearTimeout(timeout);
      return result;
    };

    try {
      const response = await fetchImpl(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
          },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: `For a study session in ${course} about ${topic}, suggest a short title and exactly three agenda points. Return only JSON with this format: {"title":"...","agenda":["...","...","..."]}`
              }]
            }]
          })
        }
      );

      if (!response.ok) {
        const errorDetails = await response.text();
        console.error(
          'Gemini API error:',
          response.status,
          errorDetails
        );
        return finish(fallback);
      }

      const data = await response.json();
      const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!generatedText) {
        console.error('Gemini response did not contain generated text.');
        return finish(fallback);
      }

      const cleaned = generatedText
        .replace(/```json|```/g, '')
        .trim();

      const result = JSON.parse(cleaned);

      if (
        typeof result.title !== 'string' ||
        !Array.isArray(result.agenda) ||
        result.agenda.length !== 3 ||
        !result.agenda.every(item => typeof item === 'string')
      ) {
        console.error('Gemini returned an invalid agenda format.');
        return finish(fallback);
      }

      return finish({
        title: result.title,
        agenda: result.agenda,
        note: ''
      });

    } catch (err) {
      console.error('Gemini request failed:', err.message);
      return finish(fallback);
    }
  }

  return { suggest };
}

module.exports = { createAgendaService };
