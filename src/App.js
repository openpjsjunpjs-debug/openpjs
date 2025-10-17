import React, { useState, useEffect } from "react";

// WeatherKeeper - single-file React app (App.jsx)
// - 기본 React (no external UI libs)
// - OpenWeatherMap 5-day / 3-hour forecast 사용 (API 키 필요)
// - 기능: 현재 위치 기반 조회, 시간대별 강수확률 파싱, 큰 배너 형태의 '우산 챙기세요' 알림, 간단한 설정 저장(localStorage)

export default function App() {
  const [apiKey, setApiKey] = useState('YOUR_OPENWEATHERMAP_API_KEY');
  const [coords, setCoords] = useState(null);
  const [city, setCity] = useState('');
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [umbrellaThreshold, setUmbrellaThreshold] = useState(() => {
    const v = localStorage.getItem('uk_threshold');
    return v ? Number(v) : 40; // 기본 강수확률 임계값 40%
  });

  // helper: fetch forecast by lat/lon
  async function fetchForecastByCoords(lat, lon) {
    if (!apiKey || apiKey === 'YOUR_OPENWEATHERMAP_API_KEY') {
      setError('OpenWeatherMap API 키를 설정하세요 (앱 상단 입력).');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('API 응답 오류');
      const data = await res.json();
      setForecast(data);
      setCity(data.city && data.city.name ? `${data.city.name}, ${data.city.country}` : '');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  // get user's current location
  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setError('브라우저에서 위치 정보를 사용할 수 없습니다.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setCoords({ lat: latitude, lon: longitude });
      },
      (err) => setError(err.message)
    );
  };

  // fetch when coords change
  useEffect(() => {
    if (coords) fetchForecastByCoords(coords.lat, coords.lon);
  }, [coords]);

  // fetch by manually entered city name (simple geocoding via openweathermap 'q' param)
  const fetchByCity = async () => {
    if (!apiKey || apiKey === 'YOUR_OPENWEATHERMAP_API_KEY') {
      setError('OpenWeatherMap API 키를 설정하세요 (앱 상단 입력).');
      return;
    }
    if (!city) {
      setError('도시명을 입력하세요.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const url = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('도시를 찾을 수 없습니다.');
      const data = await res.json();
      setForecast(data);
      setCoords({ lat: data.city.coord.lat, lon: data.city.coord.lon });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  // parse the forecast to determine next 12 hours chance of rain
  function getRainSummary() {
    if (!forecast || !forecast.list) return null;
    // forecast.list는 3시간 간격 항목
    // 앞으로 12시간(=4 항목) 체크
    const items = forecast.list.slice(0, 4);
    // openweathermap의 각 항목에 'pop' (probability of precipitation) 필드가 있을 수 있음 (0-1)
    const pops = items.map((it) => (it.pop != null ? Math.round(it.pop * 100) : 0));
    const maxPop = Math.max(...pops);
    const willRain = maxPop >= umbrellaThreshold;
    return { pops, maxPop, willRain, items };
  }

  const rainSummary = getRainSummary();

  // Save settings
  useEffect(() => {
    localStorage.setItem('uk_threshold', String(umbrellaThreshold));
  }, [umbrellaThreshold]);

  // Simple UI styles (inline)
  const containerStyle = {
    fontFamily: 'system-ui, -apple-system, Roboto, "Noto Sans KR", "Segoe UI", Arial',
    maxWidth: 840,
    margin: '24px auto',
    padding: 20,
    borderRadius: 12,
    boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
    background: '#ffffff'
  };

  const bannerStyle = {
    padding: 18,
    borderRadius: 10,
    marginBottom: 16,
    textAlign: 'center'
  };

  return (
    <div style={{ background: '#f5f7fb', minHeight: '100vh', padding: 24 }}>
      <div style={containerStyle}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ margin: 0 }}>날씨키퍼 🌧️</h1>
          <div style={{ fontSize: 12, color: '#666' }}>비에 안 젖고 싶은 사람들 모여라</div>
        </header>

        <section style={{ marginTop: 18 }}>
          <label style={{ display: 'block', fontSize: 13, marginBottom: 8 }}>OpenWeatherMap API Key</label>
          <input
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="API 키를 입력하세요"
            style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #ddd' }}
          />
          <small style={{ color: '#888' }}>
            * 무료 API 키로 테스트 가능합니다. (https://openweathermap.org)
          </small>
        </section>

        <section style={{ marginTop: 18, display: 'flex', gap: 8, alignItems: 'center' }}>
          <button onClick={useMyLocation} style={{ padding: '8px 12px', borderRadius: 8 }}>내 위치 사용</button>
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="도시 이름 입력 (예: Seoul)"
            style={{ flex: 1, padding: 8, borderRadius: 6, border: '1px solid #ddd' }}
          />
          <button onClick={fetchByCity} style={{ padding: '8px 12px', borderRadius: 8 }}>검색</button>
        </section>

        <section style={{ marginTop: 18 }}>
          <div style={{ marginBottom: 8 }}>우산 알림 임계값: {umbrellaThreshold}%</div>
          <input
            type="range"
            min={0}
            max={100}
            value={umbrellaThreshold}
            onChange={(e) => setUmbrellaThreshold(Number(e.target.value))}
            style={{ width: '100%' }}
          />
        </section>

        {loading && <div style={{ marginTop: 12 }}>로딩 중...</div>}
        {error && <div style={{ marginTop: 12, color: 'crimson' }}>오류: {error}</div>}

        {/* Large lockscreen-like weather banner */}
        <section style={{ marginTop: 18 }}>
          <div style={{ ...bannerStyle, background: rainSummary && rainSummary.willRain ? '#ffefef' : '#eef7ff', border: '1px solid rgba(0,0,0,0.04)' }}>
            <h2 style={{ margin: '6px 0' }}>{rainSummary && rainSummary.willRain ? '우산 챙기세요 ☂️' : '오늘은 괜찮아요 ☀️'}</h2>
            <div style={{ color: '#444' }}>
              {rainSummary ? (
                <>
                  다음 12시간 최대 강수확률: <strong>{rainSummary.maxPop}%</strong>
                  <div style={{ marginTop: 8 }}>
                    시간대별: {rainSummary.pops.map((p, i) => (
                      <span key={i} style={{ marginRight: 8 }}>{p}%</span>
                    ))}
                  </div>
                </>
              ) : (
                <div style={{ color: '#888' }}>위치 또는 도시를 입력 후 날씨를 불러오세요.</div>
              )}
            </div>
          </div>
        </section>

        {/* Detailed small forecast list */}
        <section style={{ marginTop: 12 }}>
          <h3 style={{ margin: '6px 0' }}>{city || '조회된 도시 없음'}</h3>
          {forecast && forecast.list ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 8 }}>
              {forecast.list.slice(0, 8).map((it, idx) => (
                <div key={idx} style={{ padding: 10, borderRadius: 8, background: '#fafafa', border: '1px solid #f0f0f0' }}>
                  <div style={{ fontSize: 12 }}>{new Date(it.dt * 1000).toLocaleString()}</div>
                  <div style={{ fontSize: 18, fontWeight: 600 }}>{Math.round(it.main.temp)}°C</div>
                  <div style={{ fontSize: 12 }}>{it.weather[0].description}</div>
                  <div style={{ marginTop: 6, fontSize: 12 }}>강수확률: {it.pop != null ? Math.round(it.pop * 100) : 0}%</div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ color: '#888' }}>상세 예보 없음</div>
          )}
        </section>

        <footer style={{ marginTop: 20, fontSize: 12, color: '#666' }}>
          <div>간단한 데모용 앱입니다. 실제 배경화면(락스크린) 변경이나 푸시 알림은 추가 백엔드/권한이 필요합니다.</div>
        </footer>
      </div>
    </div>
  );
}
