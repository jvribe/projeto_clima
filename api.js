/**
 * @fileoverview Gerenciador de requisições climáticas, previsão semanal e manipulação do DOM para o BitWeather.
 * @author João Ribeiro (jvribe)
 */

const weatherCodeMap = {
  0: { desc: 'CÉU LIMPO', iconDay: 'wi-day-sunny', iconNight: 'wi-night-clear' },
  1: { desc: 'PREDOMINANTEMENTE LIMPO', iconDay: 'wi-day-sunny-overcast', iconNight: 'wi-night-alt-partly-cloudy' },
  2: { desc: 'PARCIALMENTE NUBLADO', iconDay: 'wi-day-cloudy', iconNight: 'wi-night-alt-cloudy' },
  3: { desc: 'ENCOBERTO', iconDay: 'wi-cloudy', iconNight: 'wi-cloudy' },
  45: { desc: 'NEVOEIRO', iconDay: 'wi-fog', iconNight: 'wi-fog' },
  48: { desc: 'NEVOEIRO COM GEADA', iconDay: 'wi-fog', iconNight: 'wi-fog' },
  51: { desc: 'GAROA LEVE', iconDay: 'wi-day-sprinkle', iconNight: 'wi-night-alt-sprinkle' },
  53: { desc: 'GAROA MODERADA', iconDay: 'wi-sprinkle', iconNight: 'wi-sprinkle' },
  55: { desc: 'GAROA DENSA', iconDay: 'wi-rain', iconNight: 'wi-rain' },
  61: { desc: 'CHUVA LEVE', iconDay: 'wi-day-showers', iconNight: 'wi-night-alt-showers' },
  63: { desc: 'CHUVA MODERADA', iconDay: 'wi-rain', iconNight: 'wi-rain' },
  65: { desc: 'CHUVA FORTE', iconDay: 'wi-rain-wind', iconNight: 'wi-rain-wind' },
  80: { desc: 'PANCADAS DE CHUVA', iconDay: 'wi-day-rain', iconNight: 'wi-night-alt-rain' },
  95: { desc: 'TEMPESTADE', iconDay: 'wi-thunderstorm', iconNight: 'wi-thunderstorm' }
};

const defaultWeather = { desc: 'CONDIÇÃO DESCONHECIDA', iconDay: 'wi-na', iconNight: 'wi-na' };
const daysOfWeek = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];

function removeAccents(str) {
  if (!str) return '';
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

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

  if (!response.ok) throw new Error('Erro ao consultar o serviço de localização.');

  const data = await response.json();
  if (!data || !data.results || data.results.length === 0) {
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

async function fetchWeatherData(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,is_day,precipitation,weather_code,wind_speed_10m&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto`;
  
  let response;
  try {
    response = await fetch(url);
  } catch (err) {
    throw new Error('Falha de rede ao buscar dados do clima.');
  }

  if (!response.ok) throw new Error('Falha na resposta da API de clima.');

  const data = await response.json();
  if (!data || !data.current || !data.daily) {
    throw new Error('Dados climáticos indisponíveis.');
  }

  return {
    ...data.current,
    temperature: data.current.temperature_2m,
    windspeed: data.current.wind_speed_10m,
    humidity: data.current.relative_humidity_2m,
    precipitation: data.current.precipitation,
    is_day: data.current.is_day,
    current: data.current,
    daily: data.daily
  };
}

function renderForecast(dailyData) {
  if (typeof document === 'undefined') return;
  const container = document.getElementById('forecast-list');
  if (!container) return;
  container.innerHTML = '';

  for (let i = 0; i < 5; i++) {
    const dateStr = dailyData.time[i];
    const dateObj = new Date(dateStr + 'T00:00:00');
    const dayName = daysOfWeek[dateObj.getDay()];
    const code = dailyData.weathercode[i];
    const max = Math.round(dailyData.temperature_2m_max[i]);
    const min = Math.round(dailyData.temperature_2m_min[i]);
    const info = weatherCodeMap[code] || defaultWeather;

    const dayEl = document.createElement('div');
    dayEl.className = 'forecast-day';
    dayEl.innerHTML = `
      <span class="day-title">${dayName}</span>
      <i class="wi ${info.iconDay} forecast-icon"></i>
      <div class="forecast-temps">
        <span class="temp-max">${max}°</span>
        <span class="temp-min">${min}°</span>
      </div>
    `;
    container.appendChild(dayEl);
  }
}

function showError(message) {
  if (typeof document === 'undefined') return;
  const errorBox = document.getElementById('error-message');
  if (errorBox) {
    errorBox.innerText = message;
    errorBox.classList.remove('hidden');
  }
}

async function searchCity(cityName) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    showError('Você está sem conexão com a internet.');
    return;
  }

  if (typeof document !== 'undefined') {
    const errorBox = document.getElementById('error-message');
    if (errorBox) errorBox.classList.add('hidden');
  }

  try {
    const coords = await getCoordinates(cityName);
    const weatherData = await fetchWeatherData(coords.lat, coords.lon);

    const isDay = weatherData.is_day === 1;
    const weatherInfo = weatherCodeMap[weatherData.weather_code] || defaultWeather;

    if (typeof document !== 'undefined') {
      const elName = document.getElementById('city-name');
      if (elName) elName.innerText = `${coords.name.toUpperCase()}${coords.admin1.toUpperCase()}`;

      const elTemp = document.getElementById('city-temp');
      if (elTemp) elTemp.innerText = `${Math.round(weatherData.temperature)}°C`;

      const elDesc = document.getElementById('weather-description');
      if (elDesc) elDesc.innerText = weatherInfo.desc;

      const elIcon = document.getElementById('weather-icon');
      if (elIcon) elIcon.className = `wi ${isDay ? weatherInfo.iconDay : weatherInfo.iconNight}`;

      const elHum = document.getElementById('humidity-val');
      if (elHum) elHum.innerText = `${weatherData.humidity}%`;

      const elWind = document.getElementById('wind-val');
      if (elWind) elWind.innerText = `${Math.round(weatherData.windspeed)} km/h`;

      const elPrecip = document.getElementById('precip-val');
      if (elPrecip) elPrecip.innerText = `${weatherData.precipitation} mm`;

      document.body.className = isDay ? 'day' : 'night';

      renderForecast(weatherData.daily);
    }

    return weatherData;
  } catch (error) {
    showError(error.message);
    throw error;
  }
}

function setupModal() {
  if (typeof document === 'undefined') return;
  const aboutBtn = document.getElementById('about-btn');
  const aboutModal = document.getElementById('about-modal');
  const closeModal = document.getElementById('close-modal');

  if (aboutBtn && aboutModal && closeModal) {
    aboutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      aboutModal.classList.remove('hidden');
    });

    closeModal.addEventListener('click', () => {
      aboutModal.classList.add('hidden');
    });

    window.addEventListener('click', (e) => {
      if (e.target === aboutModal) {
        aboutModal.classList.add('hidden');
      }
    });
  }
}

function initApp() {
  if (typeof document === 'undefined') return;

  setupModal();

  const searchForm = document.getElementById('search-form');
  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const cityInput = document.getElementById('city-input');
      const city = cityInput ? cityInput.value.trim() : '';
      if (city) {
        searchCity(city);
      }
    });
  }

  searchCity('São Paulo').catch(() => {});
}

// Verifica se está rodando no ambiente de testes do Jest
const isJest = typeof process !== 'undefined' && process.env && process.env.JEST_WORKER_ID !== undefined;

// Executa a inicialização apenas no navegador e fora do Jest
if (typeof window !== 'undefined' && !isJest) {
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
}

// Exportação CommonJS para os testes
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    getCoordinates,
    fetchWeatherData,
    weatherCodeMap,
    searchCity,
    removeAccents
  };
}