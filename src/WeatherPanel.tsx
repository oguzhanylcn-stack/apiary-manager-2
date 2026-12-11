import { useEffect, useState } from "react";

type Apiary = {
  id: string;
  name: string;
  location: string | null;
  altitude_m: number | null;
};

type WeatherData = {
  current: {
    temperature_2m: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    weather_code: number;
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
    precipitation_sum: number[];
  };
};

type WeatherRecord = {
  locationLabel: string;
  fetchedAt: string;
  data: WeatherData;
};

const YAZICIK = { lat: 40.4789, lon: 37.1319 };
const RAIN_CODES = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99];
const SNOW_CODES = [71, 73, 75, 77, 85, 86];

function weatherLabel(code: number) {
  if (code === 0) return "Açık";
  if (code === 1 || code === 2) return "Az bulutlu";
  if (code === 3) return "Kapalı";
  if (code === 45 || code === 48) return "Sisli";
  if ([51, 53, 55, 56, 57].includes(code)) return "Çisenti";
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "Yağmurlu";
  if (SNOW_CODES.includes(code)) return "Karlı";
  if (RAIN_CODES.includes(code)) return "Sağanak";
  return "Parçalı bulutlu";
}

function weatherIcon(code: number) {
  if (SNOW_CODES.includes(code)) return "❄️";
  if (RAIN_CODES.includes(code)) return "🌧️";
  if (code === 45 || code === 48) return "🌫️";
  if (code === 0) return "☀️";
  if (code === 1 || code === 2) return "🌤️";
  if (code === 3) return "☁️";
  return "🌥️";
}

function beekeepingAdvice(weather: WeatherData) {
  const { temperature_2m: temp, wind_speed_10m: wind, weather_code: code } = weather.current;
  if (RAIN_CODES.includes(code) || SNOW_CODES.includes(code) || temp < 14 || wind >= 28) {
    return {
      level: "avoid",
      title: "Kovanı açmayı ertele",
      detail: RAIN_CODES.includes(code) || SNOW_CODES.includes(code)
        ? "Yağış veya kar ihtimali var. Bugün dış kontrollerle yetin; uçuş tahtası ve kovan çevresini gözlemle."
        : temp < 14
          ? "Hava serin. Yavrunun üşümemesi için çerçeve kontrolünü daha sıcak bir güne bırak."
          : "Rüzgâr kuvvetli. Kovanı açmak yerine dışarıdan gözlem ve gerekli hazırlıkları yap.",
    };
  }
  if (temp < 17 || wind >= 18 || code === 45 || code === 48) {
    return {
      level: "caution",
      title: "Yalnızca kısa ve gerekli kontrol",
      detail: "Hava sınırda. Zorunluysa hızlı stok kontrolü yap; uzun süreli çerçeve incelemesini uygun koşullara bırak.",
    };
  }
  return {
    level: "good",
    title: "Saha çalışması için elverişli",
    detail: "Hava koşulları genel olarak uygun görünüyor. Yine de arılığın gerçek mikroklimasını, rüzgârı ve koloninin durumunu kontrol et.",
  };
}

function formatDay(date: string, index: number) {
  if (index === 0) return "Bugün";
  if (index === 1) return "Yarın";
  return new Date(date + "T12:00:00").toLocaleDateString("tr-TR", { weekday: "short" });
}

export default function WeatherPanel({ apiaries }: { apiaries: Apiary[] }) {
  const [selectedId, setSelectedId] = useState("YAZICIK");
  const [record, setRecord] = useState<WeatherRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const selectedApiary = apiaries.find((item) => item.id === selectedId);
  const locationName = selectedApiary?.location?.trim() || "Yazıcık, Niksar, Tokat";
  const cacheKey = selectedApiary?.id || "YAZICIK";

  useEffect(() => {
    let active = true;
    const loadWeather = async () => {
      setLoading(true);
      setError("");
      try {
        const cached = localStorage.getItem("apiary-manager-weather-" + cacheKey);
        if (cached && active) setRecord(JSON.parse(cached) as WeatherRecord);

        let lat = YAZICIK.lat;
        let lon = YAZICIK.lon;
        let label = selectedApiary ? locationName : "Yazıcık, Niksar (Tokat)";

        if (selectedApiary && !/yazıcık|yazicik/i.test(locationName)) {
          const query = encodeURIComponent(locationName + ", Tokat, Türkiye");
          const geoResponse = await fetch("https://geocoding-api.open-meteo.com/v1/search?name=" + query + "&count=1&language=tr&format=json");
          if (!geoResponse.ok) throw new Error("Konum bilgisi alınamadı.");
          const geo = await geoResponse.json();
          if (geo.results?.[0]) {
            lat = geo.results[0].latitude;
            lon = geo.results[0].longitude;
            label = [geo.results[0].name, geo.results[0].admin1].filter(Boolean).join(", ");
          } else {
            throw new Error("Bu arılığın konumu bulunamadı. Arılık düzenleme bölümünden ilçe veya köy bilgisini kontrol et.");
          }
        }

        const params = new URLSearchParams({
          latitude: String(lat),
          longitude: String(lon),
          current: "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code",
          daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum",
          timezone: "Europe/Istanbul",
          forecast_days: "4",
        });
        const response = await fetch("https://api.open-meteo.com/v1/forecast?" + params.toString());
        if (!response.ok) throw new Error("Hava durumu servisine şu anda ulaşılamıyor.");
        const data = await response.json() as WeatherData;
        const next: WeatherRecord = { locationLabel: label, fetchedAt: new Date().toISOString(), data };
        if (active) {
          setRecord(next);
          localStorage.setItem("apiary-manager-weather-" + cacheKey, JSON.stringify(next));
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Hava durumu alınamadı.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadWeather();
    return () => { active = false; };
  }, [cacheKey, locationName, selectedApiary?.id]);

  const advice = record ? beekeepingAdvice(record.data) : null;
  const current = record?.data.current;

  return (
    <section className="weather-panel" aria-label="Hava durumu ve arıcılık değerlendirmesi">
      <div className="weather-panel-heading">
        <div>
          <span className="weather-kicker">ARILIĞINIZDA HAVA DURUMU</span>
          <h3>Hava ve saha koşulları</h3>
          <p>Güncel hava, 4 günlük tahmin ve genel arıcılık değerlendirmesi.</p>
        </div>
        <label className="weather-location">
          <span>Konum</span>
          <select value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>
            <option value="YAZICIK">Yazıcık · Niksar</option>
            {apiaries.map((apiary) => (
              <option key={apiary.id} value={apiary.id}>{apiary.name}</option>
            ))}
          </select>
        </label>
      </div>

      {loading && !record ? (
        <div className="weather-loading"><span>☁️</span><div><strong>Hava durumu yükleniyor</strong><small>Konum için güncel tahmin alınıyor.</small></div></div>
      ) : record && current ? (
        <>
          <div className="weather-main">
            <div className="weather-current">
              <div className="weather-current-top">
                <span className="weather-sun">{weatherIcon(current.weather_code)}</span>
                <div><strong>{Math.round(current.temperature_2m)}°</strong><span>{weatherLabel(current.weather_code)}</span></div>
              </div>
              <p>{record.locationLabel}{selectedApiary?.altitude_m ? " · " + selectedApiary.altitude_m + " m rakım" : ""}</p>
              <div className="weather-metrics">
                <span>💧 Nem <b>%{Math.round(current.relative_humidity_2m)}</b></span>
                <span>💨 Rüzgâr <b>{Math.round(current.wind_speed_10m)} km/sa</b></span>
              </div>
            </div>
            <div className={"weather-advice " + (advice?.level || "")}>
              <span className="weather-advice-label">ARICILIK DEĞERLENDİRMESİ</span>
              <strong>{advice?.title}</strong>
              <p>{advice?.detail}</p>
              <small>Bu değerlendirme genel rehberdir; karar öncesi arılıktaki gerçek koşulları gözlemleyin.</small>
            </div>
          </div>

          <div className="weather-forecast">
            {record.data.daily.time.slice(0, 4).map((day, index) => (
              <div className="forecast-day" key={day}>
                <span>{formatDay(day, index)}</span>
                <b>{weatherIcon(record.data.daily.weather_code[index])}</b>
                <small>{weatherLabel(record.data.daily.weather_code[index])}</small>
                <strong>{Math.round(record.data.daily.temperature_2m_max[index])}° <i>{Math.round(record.data.daily.temperature_2m_min[index])}°</i></strong>
                <em>☔ %{record.data.daily.precipitation_probability_max[index] ?? 0}</em>
              </div>
            ))}
          </div>
          <div className="weather-footer">
            <span>{error ? "Canlı veri alınamadı · Son kayıt gösteriliyor" : "Kaynak: Open-Meteo"}</span>
            <span>Son güncelleme: {new Date(record.fetchedAt).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}</span>
          </div>
        </>
      ) : (
        <div className="weather-error">Hava durumu gösterilemiyor. {error || "Biraz sonra tekrar deneyin."}</div>
      )}
      {error && record && <p className="weather-stale-note">{error} Önbellekteki son tahmin gösteriliyor.</p>}
    </section>
  );
}
