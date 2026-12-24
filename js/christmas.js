// 크리스마스 효과: 홈 맨 위 뒤쪽에서 산타가 트리를 한 바퀴 돌고 지나간다
// 주소 뒤에 ?santa 를 붙이면 날짜와 상관없이 미리 볼 수 있다

const SANTA_DATES = { from: '12-01', to: '12-31' }; // 나오는 기간 (월-일)
const SANTA_REST = 20; // 한 번 지나간 뒤 다시 나올 때까지 쉬는 시간 (초)
const SANTA_SPEED = 150; // 1초에 움직이는 거리 (px)

const TREE_SVG = `
<svg class="santa-tree" viewBox="0 0 110 165">
    <path fill="#2A5A8A" d="M48 140h14v22H48z"/>
    <path fill="#5B88B2" d="M55 78 C66 104 84 124 106 138 C90 147 72 142 55 146 C38 142 20 147 4 138 C26 124 44 104 55 78Z"/>
    <path fill="#6C98C1" d="M55 46 C64 70 78 90 96 102 C82 110 68 106 55 110 C42 106 28 110 14 102 C32 90 46 70 55 46Z"/>
    <path fill="#7DA8D0" d="M55 14 C62 36 72 54 85 66 C74 73 65 70 55 73 C45 70 36 73 25 66 C38 54 48 36 55 14Z"/>
    <path fill="#FBF9E4" d="M55 2l3.8 8 8.7 1-6.4 6 1.7 8.7-7.8-4.3-7.8 4.3 1.7-8.7-6.4-6 8.7-1z"/>
    <g fill="#FBF9E4"><circle cx="48" cy="56" r="3"/><circle cx="66" cy="62" r="3"/><circle cx="38" cy="94" r="3.5"/><circle cx="60" cy="88" r="3.5"/><circle cx="78" cy="98" r="3.5"/><circle cx="28" cy="132" r="4"/><circle cx="52" cy="124" r="4"/><circle cx="80" cy="130" r="4"/></g>
</svg>`;

const SLEIGH_SVG = `
<svg class="santa-sleigh" viewBox="0 0 200 80">
    <!-- 고삐 -->
    <path fill="none" stroke="#2A5A8A" stroke-width="1.5" d="M58 36 Q96 46 150 33"/>
    <!-- 선물 자루 -->
    <path fill="#7DA8D0" d="M8 45 C2 28 10 17 21 16 L19 10 L28 10 L26 16 C36 20 38 34 34 47Z"/>
    <!-- 산타 -->
    <path fill="#2A5A8A" d="M32 50 C30 34 37 26 46 26 C54 27 58 34 57 50Z"/>
    <path fill="#2A5A8A" d="M48 31 L66 34 L65 40 L47 39Z"/>
    <circle fill="#FBF9E4" cx="66" cy="37" r="3.5"/>
    <circle fill="#FBF9E4" cx="48" cy="21" r="7"/>
    <path fill="#FBF9E4" d="M43 22 C44 34 52 37 57 31 C58 27 56 24 55 22Z"/>
    <path fill="#2A5A8A" d="M40 17 C41 7 50 5 55 14 L55 17Z M43 11 C38 7 34 10 32 15 L35 16 C37 12 39 13 41 15Z"/>
    <circle fill="#FBF9E4" cx="33" cy="17" r="3"/>
    <rect fill="#FBF9E4" x="38.5" y="15" width="18.5" height="4" rx="2"/>
    <!-- 썰매 -->
    <path fill="#5B88B2" d="M4 38 C10 40 12 46 20 46 L56 46 C64 46 66 38 75 38 C74 54 66 62 54 62 L22 62 C10 62 3 52 4 38Z"/>
    <path fill="none" stroke="#2A5A8A" stroke-width="2.5" stroke-linecap="round" d="M24 62v8 M52 62v8 M10 70 H70 C80 70 83 62 77 58"/>
    <!-- 루돌프 -->
    <g fill="#2A5A8A">
        <path d="M122 38 C130 32 146 35 156 35 C160 30 163 22 168 18 C174 15 180 19 187 24 C188 28 184 30 179 29 C174 31 172 42 164 49 C152 53 136 51 126 50 C120 48 118 42 122 38Z"/>
        <path d="M123 38 L115 33 L119 43Z M167 20 L160 17 L166 24Z"/>
    </g>
    <path fill="none" stroke="#2A5A8A" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" d="M126 47 L119 57 L110 62 M131 49 L128 60 L120 68 M157 48 L168 55 L178 52 M152 50 L160 62 L171 63"/>
    <path fill="none" stroke="#2A5A8A" stroke-width="2" stroke-linecap="round" d="M170 18 C166 12 166 7 169 2 M167 11 L160 7 M173 17 C173 11 176 7 181 5 M174 11 L171 6"/>
    <circle fill="#FBF9E4" cx="188" cy="25" r="3"/>
    <path fill="none" stroke="#FBF9E4" stroke-width="2.5" d="M157 34 L164 48"/>
</svg>`;

const createSanta = () => {
    const scene = document.createElement('div');
    scene.className = 'santa-scene';
    scene.setAttribute('aria-hidden', 'true');
    scene.innerHTML = TREE_SVG + SLEIGH_SVG;
    const tree = scene.querySelector('.santa-tree');
    const sleigh = scene.querySelector('.santa-sleigh');

    const RADIUS = 125; // 트리를 도는 크기
    const HALF = 95; // 썰매 그림 너비의 절반
    let frame = 0;
    let startTime;

    const draw = (time) => {
        startTime ??= time + 1500; // 페이지가 열리고 잠시 뒤에 출발
        frame = requestAnimationFrame(draw);

        const treeBox = tree.getBoundingClientRect();
        const treeX = treeBox.left + treeBox.width / 2;
        const moved = Math.max(0, time - startTime) / 1000 * SANTA_SPEED;
        const toTree = treeX + HALF; // 왼쪽 화면 밖에서 트리 앞까지
        const around = RADIUS * Math.PI * 2; // 한 바퀴
        const toEnd = scene.offsetWidth - treeX + HALF; // 트리 앞에서 오른쪽 화면 밖까지

        if (moved > toTree + around + toEnd) {
            startTime = time + SANTA_REST * 1000;
            sleigh.style.visibility = 'hidden';
            return;
        }

        // 트리 앞에서 0도, 트리 뒤에서 180도
        const angle = Math.min(Math.max(moved - toTree, 0), around) / RADIUS;
        const front = Math.cos(angle);
        const straight = moved - Math.min(Math.max(moved - toTree, 0), around);

        const x = straight - HALF + Math.sin(angle) * RADIUS;
        const y = 128 - (1 - front) * 28 + Math.sin(moved / 45) * 4;
        const size = 0.85 + front * 0.15; // 뒤로 가면 조금 작게
        // 옆으로 돌 때 폭이 좁아졌다가 반대쪽을 본다
        const turn = Math.sign(front || 1) * Math.max(Math.abs(front), 0.12);

        sleigh.style.visibility = 'visible';
        sleigh.style.zIndex = front < 0 ? 1 : 3; // 트리 뒤에 있으면 가려진다
        sleigh.style.transform = `translate(${x - HALF}px, ${y - 38}px) scale(${size * turn}, ${size})`;
    };

    return {
        start() {
            if (frame) return;
            document.body.append(scene);
            startTime = undefined;
            frame = requestAnimationFrame(draw);
        },
        stop() {
            cancelAnimationFrame(frame);
            frame = 0;
            sleigh.style.visibility = 'hidden';
            scene.remove();
        },
    };
};

const today = new Date();
const monthDay = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
const isSantaDay = monthDay >= SANTA_DATES.from && monthDay <= SANTA_DATES.to;

if (isSantaDay || new URLSearchParams(location.search).has('santa')) {
    addEffect({ name: '산타', ...createSanta() });
}
