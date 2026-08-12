/**
 * @fileoverview Gerenciador de requisições climáticas e manipulação da interface para a aplicação BitWeather.
 * Consume a API Open-Meteo (Geocoding e Forecast) tratando exceções e atualizando elementos dinâmicos do DOM.
 * @author BitWeather Team
 */

/**
 * Mapeamento de Códigos WMO da Open-Meteo para Descrições e Ícones da biblioteca Weather Icons.
 * @constant {Object.<number, {desc: string, iconDay: string, iconNight: string}>}
 */
const weatherCodeMap = {
  0: { desc: 'Céu limpo', iconDay: 'wi-day-sunny', iconNight: 'wi-night-clear' },
  1: { desc: 'Predominantemente limpo', iconDay: 'wi-day-sunny-overcast', iconNight: 'wi-night-alt-partly-cloudy' },
  2: { desc: 'Parcialmente nublado', iconDay: 'wi-day-cloudy', iconNight: 'wi-night-alt-cloudy' },
  3: { desc: 'Encoberto', iconDay: 'wi-cloudy', iconNight: 'wi-cloudy' },
  45: { desc: 'Nevoeiro', iconDay: 'wi-fog', iconNight: 'wi-fog' },
  48: { desc: 'Nevoeiro com geada', iconDay: 'wi-fog', iconNight: 'wi-fog' },
  51: { desc: 'Garoa leve', iconDay: 'wi-day-sprinkle', iconNight: 'wi-night-alt-sprinkle' },
  53: { desc: 'Garoa moderada', iconDay: 'wi-sprinkle', iconNight: 'wi-sprinkle' },
  55: { desc: 'Garoa densa', iconDay: 'wi-rain', iconNight: 'wi-rain' },
  61: { desc: 'Chuva leve', iconDay: 'wi-day-showers', iconNight: 'wi-night-alt-showers' },
  63: { desc: 'Chuva moderada', iconDay: 'wi-rain', iconNight: 'wi-rain' },
  65: { desc: 'Chuva forte', iconDay: 'wi-rain-wind', iconNight: 'wi-rain-wind' },
  80: { desc: 'Pancadas de chuva leves', iconDay: 'wi-day-rain', iconNight: 'wi-night-alt-rain' },
  95: { desc: 'Tempestade', iconDay: 'wi-thunderstorm', iconNight: 'wi-thunderstorm' }
};

/**
 * Objeto de clima padrão para códigos WMO não mapeados.
 * @constant {{desc: string, iconDay: string, iconNight: string}}
 */
const defaultWeather = { desc: 'Condição desconhecida', iconDay: 'wi-na', iconNight: 'wi-na' };

/**
 * Normaliza uma string removendo acentos e convertendo para minúsculas.
 *
 * @param {string} str - A string de texto a ser normalizada.
 * @returns {string} String sem acentos e em letras minúsculas.
 * @example
 * removeAccents("São Paulo"); // Retorna "sao paulo"
 */
function removeAccents(str) {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/**
 * Busca a latitude e longitude de uma cidade utilizando a API de Geocodificação da Open-Meteo.
 *
 * @async
 * @param {string} cityName - Nome da cidade a ser pesquisada.
 * @returns {Promise<{lat: number, lon: number, name: string, admin1: string}>} Coordenadas e dados da cidade.
 * @throws {Error} Se o nome da cidade for inválido, se houver erro de rede, falha na API ou se a cidade não for encontrada.
 * @example
 * const coords = await getCoordinates("São Paulo");
 * console.log(coords.lat, coords.lon);
 */
async function getCoordinates(cityName) {
  const cleanInput = cityName.trim();
  
  if (/^\d+$/.test(cleanInput) || cleanInput.length < 2) {
    throw new Error('Nome de cidade inválido.');
  }

  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanInput)}&count=5&language=pt&format=json`;
  
  let response;
  try {
    response = await fetch(url);
  } catch (err) {
    throw new Error('Falha de rede. Verifique sua conexão com a internet.');
  }

  if (!response.ok) {
    throw new Error('Erro ao consultar o serviço de localização.');
  }

  const data = await response.json();

  if (!data.results || data.results.length === 0) {
    throw new Error('Cidade não encontrada. Tente novamente.');
  }

  const searchNormalized = removeAccents(cleanInput);
  const matchedCity = data.results.find(item => {
    const itemNormalized = removeAccents(item.name);
    return itemNormalized.includes(searchNormalized) || searchNormalized.includes(itemNormalized);
  });

  if (!matchedCity) {
    throw new Error('Cidade não encontrada. Tente novamente.');
  }

  return {
    lat: matchedCity.latitude,
    lon: matchedCity.longitude,
    name: matchedCity.name,
    admin1: matchedCity.admin1 ? `, ${matchedCity.admin1}` : ''
  };
}

/**
 * Obtém os dados climáticos atuais baseados em latitude e longitude via API Open-Meteo Forecast.
 *
 * @async
 * @param {number} lat - Latitude da localização.
 * @param {number} lon - Longitude da localização.
 * @returns {Promise<{temperature: number, weathercode: number, is_day: number}>} Dados do clima atual.
 * @throws {Error} Se houver erro na rede, resposta insatisfatória ou ausência de dados do clima.
 * @example
 * const weather = await fetchWeatherData(-23.55, -46.63);
 * console.log(weather.temperature);
 */
async function fetchWeatherData(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`;
  
  let response;
  try {
    response = await fetch(url);
  } catch (err) {
    throw new Error('Falha de rede ao buscar dados do clima.');
  }

  if (!response.ok) {
    throw new Error('Falha na resposta da API de clima.');
  }

  const data = await response.json();
  if (!data.current_weather) {
    throw new Error('Dados climáticos indisponíveis.');
  }

  return data.current_weather;
}

/**
 * Retorna a data atual formatada por extenso no padrão PT-BR.
 *
 * @returns {string} Data formatada (ex: "segunda-feira, 13 de outubro de 2025").
 */
function getFormattedDate() {
  const now = new Date();
  const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
  return now.toLocaleDateString('pt-BR', options);
}

/**
 * Exibe a mensagem de erro na caixa de mensagens do Frontend.
 *
 * @param {string} message - Texto da mensagem de erro a ser exibida.
 */
function showError(message) {
  const errorBox = document.getElementById('error-message');
  if (errorBox) {
    errorBox.innerText = message;
    errorBox.classList.remove('hidden');
  }
}

/**
 * Inicializa os manipuladores de evento e listeners do DOM no navegador.
 */
function initApp() {
  if (typeof document === 'undefined') return;

  document.body.className = 'day-bg';
  const searchForm = document.getElementById('search-form');
  
  if (searchForm) {
    searchForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      if (!navigator.onLine) {
        showError('Você está sem conexão com a internet.');
        return;
      }

      const cityInput = document.getElementById('city-input');
      const resultDiv = document.getElementById('result');
      const errorBox = document.getElementById('error-message');
      
      const city = cityInput ? cityInput.value.trim() : '';
      if (!city) return;

      if (errorBox) errorBox.classList.add('hidden');
      if (resultDiv) resultDiv.classList.add('hidden');

      try {
        const coords = await getCoordinates(city);
        const weather = await fetchWeatherData(coords.lat, coords.lon);

        const isDay = weather.is_day === 1;
        const weatherInfo = weatherCodeMap[weather.weathercode] || defaultWeather;

        const cityNameEl = document.getElementById('city-name');
        const queryDateEl = document.getElementById('query-date');
        const cityTempEl = document.getElementById('city-temp');
        const weatherDescEl = document.getElementById('weather-description');
        const iconElement = document.getElementById('weather-icon');

        if (cityNameEl) cityNameEl.innerText = `${coords.name}${coords.admin1}`;
        if (queryDateEl) queryDateEl.innerText = getFormattedDate();
        if (cityTempEl) cityTempEl.innerText = `${Math.round(weather.temperature)}°C`;
        if (weatherDescEl) weatherDescEl.innerText = weatherInfo.desc;
        if (iconElement) iconElement.className = `wi ${isDay ? weatherInfo.iconDay : weatherInfo.iconNight}`;

        document.body.className = isDay ? 'day-bg' : 'night-bg';

        if (resultDiv) resultDiv.classList.remove('hidden');
      } catch (error) {
        showError(error.message);
      }
    });
  }
}

// Inicializa no navegador se o DOM estiver pronto
if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
}

// Exportação para suporte do Jest no ambiente Node
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    getCoordinates,
    fetchWeatherData,
    removeAccents,
    weatherCodeMap
  };
}