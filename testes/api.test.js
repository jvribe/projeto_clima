const { getCoordinates, fetchWeatherData, removeAccents } = require('../api.js');

global.fetch = jest.fn();

describe('Suíte de Testes - BitWeather API', () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Função Utilitária (removeAccents)', () => {
    test('Deve remover acentos e converter textos para minúsculas', () => {
      expect(removeAccents('São Paulo')).toBe('sao paulo');
      expect(removeAccents('CURITIBA')).toBe('curitiba');
    });
  });

  describe('Busca de Coordenadas (getCoordinates)', () => {
    test('Deve retornar coordenadas válidas para uma cidade existente', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [{ name: 'São Paulo', latitude: -23.55, longitude: -46.63, admin1: 'São Paulo' }]
        })
      });

      const coords = await getCoordinates('São Paulo');
      expect(coords).toEqual({
        lat: -23.55,
        lon: -46.63,
        name: 'São Paulo',
        admin1: ', São Paulo'
      });
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    test('Deve lançar exceção para entradas inválidas ou vazias', async () => {
      await expect(getCoordinates('')).rejects.toThrow('Nome de cidade inválido.');
      await expect(getCoordinates('12345')).rejects.toThrow('Nome de cidade inválido.');
    });

    test('Deve lançar erro quando a cidade não for encontrada', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ results: [] })
      });

      await expect(getCoordinates('CidadeInexistente')).rejects.toThrow(
        'Cidade não encontrada. Tente novamente.'
      );
    });

    test('Deve lidar adequadamente com erros HTTP da API de Geocodificação (ex: 429 ou 500)', async () => {
      global.fetch.mockResolvedValueOnce({ ok: false, status: 500 });

      await expect(getCoordinates('Rio de Janeiro')).rejects.toThrow(
        'Erro ao consultar o serviço de localização.'
      );
    });

    test('Deve lançar erro em falhas de conexão/rede', async () => {
      global.fetch.mockRejectedValueOnce(new Error('Network error'));

      await expect(getCoordinates('Brasília')).rejects.toThrow(
        'Falha de rede. Verifique sua conexão com a internet.'
      );
    });
  });

  describe('Busca de Clima (fetchWeatherData)', () => {
    test('Deve retornar dados do clima com sucesso', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          current: {
            temperature_2m: 22.5,
            weather_code: 1,
            is_day: 1,
            relative_humidity_2m: 60,
            wind_speed_10m: 10,
            precipitation: 0
          },
          daily: {
            time: ['2026-08-12'],
            weathercode: [1],
            temperature_2m_max: [25],
            temperature_2m_min: [15]
          }
        })
      });

      const weather = await fetchWeatherData(-23.55, -46.63);
      expect(weather.temperature).toBe(22.5);
      expect(weather.is_day).toBe(1);
    });

    test('Deve retornar variáveis adicionais de clima (vento, umidade e precipitação)', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          current: {
            temperature_2m: 25.0,
            weather_code: 0,
            is_day: 1,
            wind_speed_10m: 12.5,
            relative_humidity_2m: 70,
            precipitation: 0.2
          },
          daily: {
            time: ['2026-08-12'],
            weathercode: [0],
            temperature_2m_max: [28],
            temperature_2m_min: [18]
          }
        })
      });

      const weather = await fetchWeatherData(-23.55, -46.63);
      expect(weather.windspeed).toBe(12.5);
      expect(weather.humidity).toBe(70);
      expect(weather.precipitation).toBe(0.2);
    });

    test('Deve lançar exceção se a resposta do JSON não contiver dados do clima', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ current: null, daily: null })
      });

      await expect(fetchWeatherData(-23.55, -46.63)).rejects.toThrow(
        'Dados climáticos indisponíveis.'
      );
    });
  });
});