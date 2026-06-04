const ddlUnits = document.querySelector("#ddlUnits");
const txtSearch = document.querySelector("#txtSearch");
const btnSearch = document.querySelector("#btnSearch");
const dvCityCountry = document.querySelector("#dvCityCountry");
const dvCurrDate = document.querySelector("#dvCurrDate");
const dvCurrTemp = document.querySelector("#dvCurrTemp");
const pFeelsLike = document.querySelector("#pFeelsLike");
const pHumidity = document.querySelector("#pHumidity");
const pWind = document.querySelector("#pWind");
const pPrecipitation = document.querySelector("#pPrecipitation");
const weatherIconImg = document.querySelector("#weatherIcon");

let weatherData = null;
let currentLat = 52.52, currentLon = 13.405; // Berlin default

async function getGeoDataFromSearch() {
  let search = txtSearch.value.trim();
  if (!search) {
    search = "Berlin";
    txtSearch.value = "Berlin";
  }
  
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(search)}&format=jsonv2&addressdetails=1&limit=1`;
  
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Geocoding failed");
    const result = await response.json();
    
    if (!result || result.length === 0) {
      alert("Location not found. Try another city.");
      return;
    }
    
    const lat = parseFloat(result[0].lat);
    const lon = parseFloat(result[0].lon);
    currentLat = lat;
    currentLon = lon;
    
    loadLocationData(result);
    await getWeatherData(lat, lon);
  } catch (error) {
    console.error(error);
    alert("Could not retrieve location data.");
  }
}

function loadLocationData(locationData) {
  const address = locationData[0]?.address || {};
  const city = address.city || address.town || address.village || address.municipality || "Unknown";
  const countryCode = address.country_code ? address.country_code.toUpperCase() : "";
  const displayCountry = countryCode || "";
  
  dvCityCountry.textContent = `${city}${displayCountry ? `, ${displayCountry}` : ''}`;
  
  const dateOptions = { year: "numeric", month: "short", day: "numeric", weekday: "long" };
  const currDate = new Intl.DateTimeFormat("en-US", dateOptions).format(new Date());
  dvCurrDate.textContent = currDate;
}

async function getWeatherData(lat, lon) {
  let tempUnit = "celsius";
  let windUnit = "kmh";
  let precipUnit = "mm";
  
  if (ddlUnits.value === "F") {
    tempUnit = "fahrenheit";
    windUnit = "mph";
    precipUnit = "inch";
  }
  
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=weather_code,temperature_2m_max,temperature_2m_min&hourly=temperature_2m,weather_code&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,precipitation,wind_speed_10m&wind_speed_unit=${windUnit}&temperature_unit=${tempUnit}&precipitation_unit=${precipUnit}`;
  
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Weather API error");
    weatherData = await response.json();
    loadCurrentWeather();
    loadDailyForecast();
  } catch (error) {
    console.error(error);
    alert("Failed to fetch weather data. Please try later.");
  }
}

function loadCurrentWeather() {
  if (!weatherData) return;
  
  const current = weatherData.current;
  dvCurrTemp.textContent = Math.round(current.temperature_2m);
  pFeelsLike.textContent = Math.round(current.apparent_temperature);
  pHumidity.textContent = current.relative_humidity_2m;
  
  let windUnitSymbol = weatherData.current_units?.wind_speed_10m?.replace("mp/h", "mph") || "km/h";
  pWind.textContent = `${current.wind_speed_10m} ${windUnitSymbol}`;
  
  let precipVal = current.precipitation;
  let precipUnitRaw = weatherData.current_units?.precipitation || "mm";
  if (precipUnitRaw === "inch") precipUnitRaw = "in";
  pPrecipitation.textContent = `${precipVal} ${precipUnitRaw}`;
  
  const wmoCode = current.weather_code;
  const iconName = getWeatherCodeName(wmoCode);
  if (iconName) {
    weatherIconImg.src = `/assets/images/icon-${iconName}.webp`;
    weatherIconImg.alt = iconName;
    weatherIconImg.onerror = () => { weatherIconImg.src = "/assets/images/icon-sunny.webp"; };
  } else {
    weatherIconImg.src = "/assets/images/icon-sunny.webp";
  }
}

function loadDailyForecast() {
  if (!weatherData || !weatherData.daily) return;
  
  const daily = weatherData.daily;
  
  for (let i = 0; i < 7; i++) {
    const dvForecastDay = document.querySelector(`#dvForecastDay${i + 1}`);
    if (!dvForecastDay) continue;
    
    const date = new Date(daily.time[i]);
    const dayOfWeek = new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(date);
    const weatherCode = daily.weather_code[i];
    const weatherIconName = getWeatherCodeName(weatherCode);
    const high = Math.round(daily.temperature_2m_max[i]);
    const low = Math.round(daily.temperature_2m_min[i]);
    
    dvForecastDay.innerHTML = '';
    
    const titleP = document.createElement('p');
    titleP.className = 'daily__day-title';
    titleP.textContent = dayOfWeek;
    
    const iconImg = document.createElement('img');
    iconImg.className = 'daily__day-icon';
    iconImg.src = `/assets/images/icon-${weatherIconName}.webp`;
    iconImg.alt = weatherIconName;
    iconImg.width = 60;
    iconImg.height = 60;
    iconImg.onerror = () => { iconImg.src = "/assets/images/icon-sunny.webp"; };
    
    const tempsDiv = document.createElement('div');
    tempsDiv.className = 'daily__day-temps';
    
    const highSpan = document.createElement('span');
    highSpan.className = 'daily__day-high';
    highSpan.textContent = `${high}°`;
    
    const lowSpan = document.createElement('span');
    lowSpan.className = 'daily__day-low';
    lowSpan.textContent = `${low}°`;
    
    tempsDiv.appendChild(highSpan);
    tempsDiv.appendChild(lowSpan);
    
    dvForecastDay.appendChild(titleP);
    dvForecastDay.appendChild(iconImg);
    dvForecastDay.appendChild(tempsDiv);
  }
}

function getWeatherCodeName(code) {
  const weatherCodes = {
    0: "sunny",
    1: "partly-cloudy",
    2: "partly-cloudy",
    3: "overcast",
    45: "fog",
    48: "fog",
    51: "drizzle",
    53: "drizzle",
    55: "drizzle",
    56: "drizzle",
    57: "drizzle",
    61: "rain",
    63: "rain",
    65: "rain",
    66: "rain",
    67: "rain",
    71: "snow",
    73: "snow",
    75: "snow",
    77: "snow",
    80: "rain",
    81: "rain",
    82: "rain",
    85: "snow",
    86: "snow",
    95: "storm",
    96: "storm",
    99: "storm"
  };
  
  return weatherCodes[code] || "sunny";
}

async function initDefaultWeather() {
  txtSearch.value = "Berlin";
  await getGeoDataFromSearch();
}

btnSearch.addEventListener("click", async (e) => {
  e.preventDefault();
  await getGeoDataFromSearch();
});

ddlUnits.addEventListener("change", async () => {
  if (currentLat && currentLon) {
    await getWeatherData(currentLat, currentLon);
  }
});

txtSearch.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    btnSearch.click();
  }
});

initDefaultWeather();