const { getCoordinates, fetchWeatherData } = require('../api.js');

// Mock global da função fetch
global.fetch = jest.fn();

describe('Suíte de Testes do Aplicativo de Clima (BitWeather)', () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ==========================================
  // 3.6. TESTES BÁSICOS
  // ==========================================
  describe('Testes Básicos', () => {

    test('1. Nome de cidade válido retorna dados meteorológicos', async () => {
      // Mock da API de Geocodificação
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [{ name: 'São Paulo', latitude: -23.55, longitude: -46.63, admin1: 'São Paulo' }]
        })
      });

      // Mock da API de Clima
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          current_weather: { temperature: 25, weathercode: 0, is_day: 1 }
        })
      });

      const coords = await getCoordinates('São Paulo');
      expect(coords.name).toBe('São Paulo');
      expect(coords.lat).toBe(-23.55);

      const weather = await fetchWeatherData(coords.lat, coords.lon);
      expect(weather.temperature).toBe(25);
      expect(fetch).toHaveBeenCalledTimes(2);
    });

    test('2. Nome de cidade inexistente lança exceção tratada', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ results: [] })
      });

      await expect(getCoordinates('CidadeQueNaoExiste123')).rejects.toThrow(
        'Cidade não encontrada. Tente novamente.'
      );
    });

    test('3. Entrada vazia ou inválida retorna erro de validação', async () => {
      await expect(getCoordinates('')).rejects.toThrow('Nome de cidade inválido.');
      await expect(getCoordinates('12345')).rejects.toThrow('Nome de cidade inválido.');
      await expect(getCoordinates('a')).rejects.toThrow('Nome de cidade inválido.');
    });

    test('4. Falha da API gera resposta adequada (erro de requisição)', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 500
      });

      await expect(getCoordinates('Rio de Janeiro')).rejects.toThrow(
        'Erro ao consultar o serviço de localização.'
      );
    });
  });

  // ==========================================
  // 3.7. CASOS EXTREMOS
  // ==========================================
  describe('Casos Extremos', () => {

    test('1. Limite de requisições da API excedido (Status 429)', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 429
      });

      await expect(getCoordinates('Curitiba')).rejects.toThrow(
        'Erro ao consultar o serviço de localização.'
      );
    });

    test('2. Conexão de rede lenta/instável (Timeout / Network Error)', async () => {
      global.fetch.mockRejectedValueOnce(new Error('Failed to fetch'));

      await expect(getCoordinates('Belo Horizonte')).rejects.toThrow(
        'Falha de rede. Verifique sua conexão com a internet.'
      );
    });

    test('3. Mudança inesperada no formato da resposta JSON', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ current_weather: null }) // JSON quebrado sem campo esperado
      });

      await expect(fetchWeatherData(-23.55, -46.63)).rejects.toThrow(
        'Dados climáticos indisponíveis.'
      );
    });

  });
});