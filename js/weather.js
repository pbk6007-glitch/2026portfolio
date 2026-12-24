// 오늘 날씨에 따라 눈이나 비 내리기
// 주소 뒤에 ?weather=snow 또는 ?weather=rain 을 붙이면 날씨와 상관없이 미리 볼 수 있다

// 날씨를 확인할 도시: 다른 도시로 바꾸려면 이름과 위도, 경도를 바꾼다
const CITY = { name: '서울', latitude: 37.5665, longitude: 126.978 };

const WEATHER_CACHE_TIME = 30 * 60 * 1000; // 30분 동안은 받아 둔 날씨를 다시 쓴다

const WEATHER_TYPES = {
    snow: { name: '눈', label: '눈이', codes: [71, 73, 75, 77, 85, 86] },
    rain: { name: '비', label: '비가', codes: [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 97, 99] },
};

// 저장 공간을 쓸 수 없는 브라우저에서도 멈추지 않게 한다
const readStore = (store, key) => {
    try { return JSON.parse(window[store].getItem(key)); } catch { return null; }
};
const writeStore = (store, key, value) => {
    try { window[store].setItem(key, JSON.stringify(value)); } catch { /* 저장하지 못해도 괜찮다 */ }
};

// Open-Meteo에서 지금 날씨 번호를 받아 온다 (키가 필요 없고, 방문자의 위치는 묻지 않는다)
const getWeatherCode = async () => {
    const key = `weather-${CITY.latitude},${CITY.longitude}`;
    const saved = readStore('sessionStorage', key);
    if (saved && Date.now() - saved.time < WEATHER_CACHE_TIME) return saved.code;

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${CITY.latitude}&longitude=${CITY.longitude}&current=weather_code`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`날씨를 받지 못했습니다 (${response.status})`);

    const code = (await response.json()).current.weather_code;
    writeStore('sessionStorage', key, { code, time: Date.now() });
    return code;
};

// 화면 전체에 눈이나 비를 그린다. 클릭은 그대로 통과한다
const createFall = (type) => {
    const canvas = document.createElement('canvas');
    canvas.className = 'weather-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');

    let width;
    let height;
    let drops = [];
    let frame = 0;
    let lastTime;

    const random = (min, max) => min + Math.random() * (max - min);

    const createDrop = () => (type === 'snow'
        ? { x: random(0, width), y: random(0, height), size: random(2, 5), speed: random(30, 75), sway: random(0, Math.PI * 2) }
        : { x: random(0, width), y: random(0, height), size: random(12, 24), speed: random(550, 850) });

    const resize = () => {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = width * ratio;
        canvas.height = height * ratio;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        // 화면이 클수록 많이, 그래도 너무 많지는 않게
        drops = Array.from({ length: Math.min(110, Math.round(width * height / 14000)) }, createDrop);
    };

    const drawSnow = (drop) => {
        ctx.beginPath();
        ctx.arc(drop.x + Math.sin(drop.sway) * 14, drop.y, drop.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    };

    const drawRain = (drop) => {
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - drop.size * 0.15, drop.y + drop.size);
        ctx.stroke();
    };

    const draw = (time) => {
        const seconds = Math.min((time - (lastTime ?? time)) / 1000, 0.05);
        lastTime = time;

        ctx.clearRect(0, 0, width, height);
        if (type === 'snow') {
            // 밝은 바탕에서도 보이도록 흰 눈에 옅은 블루 테두리를 두른다
            ctx.fillStyle = 'rgb(255 255 255 / 0.85)';
            ctx.strokeStyle = 'rgb(91 136 178 / 0.45)';
            ctx.lineWidth = 1;
        } else {
            ctx.strokeStyle = 'rgb(91 136 178 / 0.5)';
            ctx.lineWidth = 1.5;
        }

        drops.forEach((drop) => {
            drop.y += drop.speed * seconds;
            if (type === 'snow') drop.sway += seconds;
            else drop.x -= drop.speed * seconds * 0.15;

            if (drop.y > height + 10) {
                drop.y = -30;
                drop.x = random(0, width * 1.1);
            }
            (type === 'snow' ? drawSnow : drawRain)(drop);
        });

        frame = requestAnimationFrame(draw);
    };

    return {
        start() {
            if (frame) return;
            document.body.append(canvas);
            resize();
            window.addEventListener('resize', resize);
            lastTime = undefined;
            frame = requestAnimationFrame(draw);
        },
        stop() {
            cancelAnimationFrame(frame);
            frame = 0;
            window.removeEventListener('resize', resize);
            canvas.remove();
        },
    };
};

// 화면 효과를 한 버튼으로 끄고 켠다. 크리스마스 효과(js/christmas.js)도 함께 쓴다
const effects = [];
const effectButton = document.createElement('button');
effectButton.type = 'button';
effectButton.className = 'weather-button';

const reduceEffects = window.matchMedia('(prefers-reduced-motion: reduce)');
let isEffectOn = readStore('localStorage', 'weather-effect') !== false;

const updateEffects = () => {
    // 움직임 줄이기 설정이면 효과와 버튼 모두 보이지 않는다
    effectButton.hidden = reduceEffects.matches;
    effectButton.textContent = `${effects.map((effect) => effect.name).join('·')} 효과 ${isEffectOn ? '끄기' : '켜기'}`;
    effects.forEach((effect) => {
        if (isEffectOn && !reduceEffects.matches) effect.start();
        else effect.stop();
    });
};

const addEffect = (effect) => {
    effects.push(effect);
    document.body.append(effectButton);
    updateEffects();
};

effectButton.addEventListener('click', () => {
    isEffectOn = !isEffectOn;
    writeStore('localStorage', 'weather-effect', isEffectOn);
    updateEffects();
});
reduceEffects.addEventListener('change', updateEffects);

const showWeather = (type) => addEffect({ name: WEATHER_TYPES[type].name, ...createFall(type) });

// Open-Meteo 사용 조건에 따라 날씨를 쓴 곳에 출처를 적는다
const showSource = (type) => {
    const source = document.createElement('p');
    source.className = 'weather-source';
    source.innerHTML = `지금 ${CITY.name}에 ${WEATHER_TYPES[type].label} 내려요. `
        + '<a href="https://open-meteo.com/" target="_blank" rel="noopener">Weather data by Open-Meteo.com</a>'
        + ' (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>)';
    document.querySelector('footer')?.append(source);
};

const startWeather = async () => {
    const preview = new URLSearchParams(location.search).get('weather');
    if (Object.hasOwn(WEATHER_TYPES, preview ?? '')) {
        showWeather(preview);
        return;
    }

    try {
        const code = await getWeatherCode();
        const type = Object.keys(WEATHER_TYPES).find((key) => WEATHER_TYPES[key].codes.includes(code));
        if (!type) return; // 맑거나 흐리면 아무것도 내리지 않는다
        showWeather(type);
        showSource(type);
    } catch (error) {
        // 날씨를 받지 못해도 사이트는 그대로 보인다
        console.info(error);
    }
};

startWeather();
