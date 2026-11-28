import { describe, it, expect, vi, afterEach } from 'vitest';
vi.mock('axios', () => ({ default: { post: vi.fn(), isAxiosError: () => true } }));
import axios from 'axios';
import { getProvider } from '../src/config/llm';
afterEach(() => vi.unstubAllEnvs());
describe('adaptador del proveedor de IA', () => {
  it('traduce assistant a model y limita la espera', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-only-key'); vi.stubEnv('LLM_MODEL', 'test-model');
    vi.mocked(axios.post).mockResolvedValue({ data: { candidates: [{ content: { parts: [{ text: 'Respuesta de prueba' }] }, finishReason: 'STOP' }] } });
    await getProvider().generate('Pregunta', 'Sistema', [{ role: 'assistant', text: 'Texto previo' }]);
    expect(axios.post).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ contents: [{ role: 'model', parts: [{ text: 'Texto previo' }] }, { role: 'user', parts: [{ text: 'Pregunta' }] }] }), expect.objectContaining({ timeout: 30000 }));
  });
});
