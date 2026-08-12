// Função auxiliar para remover acentos e caracteres especiais
function removeAccents(str) {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// Buscar latitude e longitude pelo nome da cidade
async function getCoordinates(cityName) {
  const cleanInput = cityName.trim();
  
  // Impede buscas apenas numéricas ou com menos de 2 caracteres
  if (/^\d+$/.test(cleanInput) || cleanInput.length < 2) {
    throw new Error('Cidade não encontrada');
  }

  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanInput)}&count=10&language=pt&format=json`;
  const response = await fetch(url);
  const data = await response.json();

  if (!data.results || data.results.length === 0) {
    throw new Error('Cidade não encontrada');
  }

  const searchNormalized = removeAccents(cleanInput);

  // Procura uma correspondência ignorando acentos e maiúsculas/minúsculas
  const matchedCity = data.results.find(item => {
    const itemNormalized = removeAccents(item.name);
    return itemNormalized.includes(searchNormalized) || searchNormalized.includes(itemNormalized);
  });

  if (!matchedCity) {
    throw new Error('Cidade não encontrada');
  }

  return {
    lat: matchedCity.latitude,
    lon: matchedCity.longitude,
    name: matchedCity.name
  };
}

// Buscar temperatura atual
async function fetchTemperature(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`;
  const response = await fetch(url);
  const data = await response.json();
  return data.current_weather.temperature;
}

// Evento do formulário
document.getElementById('search-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const cityInput = document.getElementById('city-input');
  const resultDiv = document.getElementById('result');
  const errorBox = document.getElementById('error-message');
  const cityNameElement = document.getElementById('city-name');
  const cityTempElement = document.getElementById('city-temp');

  const city = cityInput.value.trim();
  if (!city) return;

  // Reseta estado visual
  errorBox.classList.add('hidden');
  resultDiv.classList.add('hidden');

  try {
    const coords = await getCoordinates(city);
    const temp = await fetchTemperature(coords.lat, coords.lon);

    cityNameElement.innerText = coords.name;
    cityTempElement.innerText = `${Math.round(temp)}°C`;
    
    resultDiv.classList.remove('hidden');
  } catch (error) {
    errorBox.classList.remove('hidden');
  }
});