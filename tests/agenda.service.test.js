
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createAgendaService } = require('../services/agenda');

test('AC-8: missing API key returns a manual-entry fallback', async () => {
  const service = createAgendaService({
    apiKey: '',
    fetchImpl: async () => {
      throw new Error('Fetch should not be called');
    }
  });

  const result = await service.suggest({
    course: 'CS101',
    topic: 'Arrays'
  });

  assert.strictEqual(result.title, '');
  assert.strictEqual(result.agenda.length, 0);
  assert.ok(result.note.length > 0);
});

test('missing course or topic returns a manual-entry fallback', async () => {
  const service = createAgendaService({
    apiKey: 'fake-key',
    fetchImpl: async () => {
      throw new Error('Fetch should not be called');
    }
  });

  const missingCourse = await service.suggest({
    course: '',
    topic: 'Arrays'
  });

  const missingTopic = await service.suggest({
    course: 'CS101',
    topic: ''
  });

  assert.strictEqual(missingCourse.title, '');
  assert.strictEqual(missingCourse.agenda.length, 0);
  assert.ok(missingCourse.note.length > 0);

  assert.strictEqual(missingTopic.title, '');
  assert.strictEqual(missingTopic.agenda.length, 0);
  assert.ok(missingTopic.note.length > 0);
});

test('fake Gemini client returns a title and three agenda points', async () => {
  const fakeFetch = async () => ({
    ok: true,
    json: async () => ({
      candidates: [{
        content: {
          parts: [{
            text: JSON.stringify({
              title: 'Understanding Arrays',
              agenda: [
                'Introduction to arrays',
                'Array operations',
                'Practical exercises'
              ]
            })
          }]
        }
      }]
    })
  });

  const service = createAgendaService({
    apiKey: 'fake-key',
    fetchImpl: fakeFetch
  });

  const result = await service.suggest({
    course: 'CS101',
    topic: 'Arrays'
  });

  assert.strictEqual(result.title, 'Understanding Arrays');
  assert.strictEqual(result.agenda.length, 3);
  assert.strictEqual(result.note, '');
});

test('provider HTTP failure returns a manual-entry fallback', async () => {
  const service = createAgendaService({
    apiKey: 'fake-key',
    fetchImpl: async () => ({
      ok: false,
      status: 503,
      text: async () => 'Service unavailable'
    })
  });

  const result = await service.suggest({
    course: 'CS101',
    topic: 'Arrays'
  });

  assert.strictEqual(result.title, '');
  assert.strictEqual(result.agenda.length, 0);
  assert.ok(result.note.length > 0);
});

test('provider response without text returns a manual-entry fallback', async () => {
  const service = createAgendaService({
    apiKey: 'fake-key',
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        candidates: []
      })
    })
  });

  const result = await service.suggest({
    course: 'CS101',
    topic: 'Arrays'
  });

  assert.strictEqual(result.title, '');
  assert.strictEqual(result.agenda.length, 0);
  assert.ok(result.note.length > 0);
});

test('invalid JSON from provider returns a manual-entry fallback', async () => {
  const service = createAgendaService({
    apiKey: 'fake-key',
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{ text: 'not valid JSON' }]
          }
        }]
      })
    })
  });

  const result = await service.suggest({
    course: 'CS101',
    topic: 'Arrays'
  });

  assert.strictEqual(result.title, '');
  assert.strictEqual(result.agenda.length, 0);
  assert.ok(result.note.length > 0);
});

test('invalid agenda format returns a manual-entry fallback', async () => {
  const service = createAgendaService({
    apiKey: 'fake-key',
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                title: 'Understanding Arrays',
                agenda: ['Only one point']
              })
            }]
          }
        }]
      })
    })
  });

  const result = await service.suggest({
    course: 'CS101',
    topic: 'Arrays'
  });

  assert.strictEqual(result.title, '');
  assert.strictEqual(result.agenda.length, 0);
  assert.ok(result.note.length > 0);
});

test('provider failure returns a manual-entry fallback', async () => {
  const service = createAgendaService({
    apiKey: 'fake-key',
    fetchImpl: async () => {
      throw new Error('Provider unavailable');
    }
  });

  const result = await service.suggest({
    course: 'CS101',
    topic: 'Arrays'
  });

  assert.strictEqual(result.title, '');
  assert.strictEqual(result.agenda.length, 0);
  assert.ok(result.note.length > 0);
});

test('provider timeout returns a manual-entry fallback', async () => {
  const service = createAgendaService({
    apiKey: 'fake-key',
    timeoutMs: 20,
    fetchImpl: (_url, options) => new Promise((resolve, reject) => {
      options.signal.addEventListener('abort', () => {
        const error = new Error('Request timed out');
        error.name = 'AbortError';
        reject(error);
      });
    })
  });

  const result = await service.suggest({
    course: 'CS101',
    topic: 'Arrays'
  });

  assert.strictEqual(result.title, '');
  assert.strictEqual(result.agenda.length, 0);
  assert.ok(result.note.length > 0);
});

test('agenda with a non-string item returns a manual-entry fallback', async () => {
  const service = createAgendaService({
    apiKey: 'fake-key',
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                title: 'Understanding Arrays',
                agenda: [
                  'Introduction',
                  123,
                  'Practical exercises'
                ]
              })
            }]
          }
        }]
      })
    })
  });

  const result = await service.suggest({
    course: 'CS101',
    topic: 'Arrays'
  });

  assert.strictEqual(result.title, '');
  assert.strictEqual(result.agenda.length, 0);
  assert.ok(result.note.length > 0);
});

test('non-string title returns a manual-entry fallback', async () => {
  const service = createAgendaService({
    apiKey: 'fake-key',
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                title: 123,
                agenda: ['Point 1', 'Point 2', 'Point 3']
              })
            }]
          }
        }]
      })
    })
  });

  const result = await service.suggest({
    course: 'CS101',
    topic: 'Arrays'
  });

  assert.strictEqual(result.title, '');
  assert.strictEqual(result.agenda.length, 0);
  assert.ok(result.note.length > 0);
});

test('non-array agenda returns a manual-entry fallback', async () => {
  const service = createAgendaService({
    apiKey: 'fake-key',
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                title: 'Understanding Arrays',
                agenda: 'Not an array'
              })
            }]
          }
        }]
      })
    })
  });

  const result = await service.suggest({
    course: 'CS101',
    topic: 'Arrays'
  });

  assert.strictEqual(result.title, '');
  assert.strictEqual(result.agenda.length, 0);
  assert.ok(result.note.length > 0);
});
test('provider response without candidates returns a manual-entry fallback', async () => {
  const service = createAgendaService({
    apiKey: 'fake-key',
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({})
    })
  });

  const result = await service.suggest({
    course: 'CS101',
    topic: 'Arrays'
  });

  assert.strictEqual(result.title, '');
  assert.strictEqual(result.agenda.length, 0);
  assert.ok(result.note.length > 0);
});

test('agenda service uses default options when none are provided', async () => {
  const originalApiKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  try {
    const service = createAgendaService();
    const result = await service.suggest({
      course: 'CS101',
      topic: 'Arrays'
    });

    assert.strictEqual(result.title, '');
    assert.strictEqual(result.agenda.length, 0);
    assert.ok(result.note.length > 0);
  } finally {
    if (originalApiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalApiKey;
    }
  }
});
