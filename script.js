const API_KEY = 'rc_live_85a0ae1e21f44992b526c8f1bb02404c';
const BASE_URL = 'https://api.restcountries.com/countries/v5';

const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');
const countriesGrid = document.getElementById('countries-grid');
const statusMessage = document.getElementById('status-message');
const weatherModal = document.getElementById('weather-modal');
const modalBody = document.getElementById('modal-body');
const closeModalBtn = document.getElementById('close-modal');

// Load a few default countries on page load
window.addEventListener('DOMContentLoaded', () => {
  fetchCountries('United');
});

// Handle search submission
searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const query = searchInput.value.trim();
  if (query) {
    fetchCountries(query);
  }
});

// Fetch country data from REST Countries v5
async function fetchCountries(query) {
  statusMessage.textContent = 'Searching countries...';
  countriesGrid.innerHTML = '';

  try {
    const url = `${BASE_URL}?q=${encodeURIComponent(query)}&limit=12`;
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${API_KEY}`,
      },
    });

    if (!response.ok) {
      throw new Error(`API Error (${response.status}): Check your API key or allowed hostnames.`);
    }

    const result = await response.json();
    const countries = result.data?.objects || [];

    if (countries.length === 0) {
      statusMessage.textContent = `No countries found matching "${query}".`;
      return;
    }

    statusMessage.textContent = `Showing ${countries.length} result(s) for "${query}"`;
    renderCountries(countries);
  } catch (error) {
    statusMessage.textContent = error.message;
  }
}

// Render country cards into the CSS Grid
function renderCountries(countries) {
  countries.forEach((country) => {
    const name = country.names?.common || 'Unknown';
    const capitalObj = country.capitals?.[0];
    const capitalName = capitalObj?.name || 'N/A';
    const lat = capitalObj?.coordinates?.latitude ?? country.coordinates?.latitude;
    const lng = capitalObj?.coordinates?.longitude ?? country.coordinates?.longitude;
    const population = country.population ? country.population.toLocaleString() : 'N/A';
    const region = country.region || 'N/A';
    const flagUrl = country.flag?.png || country.flag?.svg || '';
    const flagEmoji = country.flag?.emoji || '🏳️';

    const card = document.createElement('article');
    card.className = 'country-card';

    card.innerHTML = `
      <div class="flag-container">
        ${
          flagUrl
            ? `<img src="${flagUrl}" alt="Flag of ${name}" loading="lazy" />`
            : `<span style="font-size: 4rem;">${flagEmoji}</span>`
        }
      </div>
      <div class="card-body">
        <h2>${name}</h2>
        <ul class="card-info">
          <li><strong>Capital:</strong> ${capitalName}</li>
          <li><strong>Region:</strong> ${region}</li>
          <li><strong>Population:</strong> ${population}</li>
        </ul>
        <button class="weather-btn">More Details (Weather)</button>
      </div>
    `;

    // Attach click event to fetch live weather for this country
    const btn = card.querySelector('.weather-btn');
    btn.addEventListener('click', () => {
      fetchWeather(name, capitalName, lat, lng);
    });

    countriesGrid.appendChild(card);
  });
}

// Fetch live weather from Open-Meteo (No API Key Needed)
async function fetchWeather(countryName, capitalName, lat, lng) {
  weatherModal.classList.remove('hidden');
  modalBody.innerHTML = `<p>Loading live weather for ${capitalName}, ${countryName}...</p>`;

  if (lat === undefined || lng === undefined) {
    modalBody.innerHTML = `<p>Coordinates unavailable for ${countryName}.</p>`;
    return;
  }

  try {
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code`;
    const response = await fetch(weatherUrl);
    if (!response.ok) throw new Error('Failed to fetch weather data.');

    const data = await response.json();
    const current = data.current;
    const units = data.current_units;

    modalBody.innerHTML = `
      <h2>${capitalName}, ${countryName}</h2>
      <p style="color: var(--text-muted); margin-top: 0.25rem;">
        Condition: <strong>${decodeWeatherCode(current.weather_code)}</strong>
      </p>
      <div class="weather-grid">
        <div class="weather-stat">
          <span>Temperature</span>
          <strong>${current.temperature_2m}${units.temperature_2m}</strong>
        </div>
        <div class="weather-stat">
          <span>Feels Like</span>
          <strong>${current.apparent_temperature}${units.apparent_temperature}</strong>
        </div>
        <div class="weather-stat">
          <span>Humidity</span>
          <strong>${current.relative_humidity_2m}${units.relative_humidity_2m}</strong>
        </div>
        <div class="weather-stat">
          <span>Wind Speed</span>
          <strong>${current.wind_speed_10m} ${units.wind_speed_10m}</strong>
        </div>
      </div>
    `;
  } catch (error) {
    modalBody.innerHTML = `<p style="color: #dc2626;">Error: ${error.message}</p>`;
  }
}

// Convert WMO weather codes from Open-Meteo to readable text
function decodeWeatherCode(code) {
  const codes = {
    0: 'Clear Sky ☀️',
    1: 'Mainly Clear 🌤️',
    2: 'Partly Cloudy ⛅',
    3: 'Overcast ☁️',
    45: 'Foggy 🌫️',
    51: 'Light Drizzle 🌦️',
    61: 'Slight Rain 🌧️',
    63: 'Moderate Rain 🌧️',
    65: 'Heavy Rain ⛈️',
    71: 'Slight Snow ❄️',
    95: 'Thunderstorm ⚡',
  };
  return codes[code] || 'Moderate Conditions 🌍';
}

// Close modal handlers
closeModalBtn.addEventListener('click', () => weatherModal.classList.add('hidden'));
weatherModal.addEventListener('click', (e) => {
  if (e.target === weatherModal) weatherModal.classList.add('hidden');
});