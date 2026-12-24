// 크리스마스 효과: 홈 맨 위 뒤쪽에서 산타가 트리를 한 바퀴 돌고 지나간다
// 주소 뒤에 ?santa 를 붙이면 날짜와 상관없이 미리 볼 수 있다

const SANTA_DATES = { from: '12-01', to: '12-31' }; // 나오는 기간 (월-일)
const SANTA_REST = 20; // 한 번 지나간 뒤 다시 나올 때까지 쉬는 시간 (초)
const SANTA_SPEED = 150; // 1초에 움직이는 거리 (px)

// 그림은 모두 직접 그린 선과 점이다. 오른쪽을 보고 달리는 모습이 기준
const DEER = {
    scale: 0.62,
    body: new Path2D('M-28 0 C-20 -6 -4 -3 6 -3 C10 -8 13 -16 18 -20 C24 -23 30 -19 37 -14 C38 -10 34 -8 29 -9 C24 -7 22 4 14 11 C2 15 -14 13 -24 12 C-30 10 -32 4 -28 0Z M-27 0 L-35 -6 L-31 5Z M17 -18 L10 -21 L16 -14Z'),
    antler: new Path2D('M20 -20 C16 -26 16 -31 19 -36 M17 -27 L10 -31 M23 -21 C23 -27 26 -31 31 -33 M24 -27 L21 -32'),
};

const SLEIGH = {
    scale: 0.72,
    sack: new Path2D('M-32 3 C-38 -14 -30 -25 -19 -26 L-21 -32 L-12 -32 L-14 -26 C-4 -22 -2 -8 -6 5Z'),
    suit: new Path2D('M-8 8 C-10 -8 -3 -16 6 -16 C14 -15 18 -8 17 8Z M8 -11 L26 -8 L25 -2 L7 -3Z M0 -25 C1 -35 10 -37 15 -28 L15 -25Z M3 -31 C-2 -35 -6 -32 -8 -27 L-5 -26 C-3 -30 -1 -29 1 -27Z'),
    face: new Path2D('M1 -23 C1 -8 13 -5 17 -12 C18 -16 16 -20 15 -25Z M-10 -25 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0 M23 -5 a3.5 3.5 0 1 0 7 0 a3.5 3.5 0 1 0 -7 0'),
    seat: new Path2D('M-36 -4 C-30 -2 -28 4 -20 4 L16 4 C24 4 26 -4 33 -8 C40 -11 42 -3 37 -2 C35 12 26 20 14 20 L-18 20 C-30 20 -37 10 -36 -4Z'),
    runner: new Path2D('M-16 20 v8 M12 20 v8 M-32 28 H30 C40 28 43 20 37 16'),
};

const WHITE = '#FFFFFF';
const PEARL = '#FBF9E4';
const EDGE = 'rgb(42 90 138 / 0.75)'; // 밝은 바탕에서 흰 그림이 묻히지 않게 하는 테두리

const createSanta = () => {
    const canvas = document.createElement('canvas');
    canvas.className = 'santa-scene';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');

    const HEIGHT = 220;
    const RADIUS = 135; // 트리를 도는 크기
    const GAPS = [0, 56, 112, 176]; // 맨 앞 순록부터 썰매까지의 간격
    const TREE = { top: 34, bottom: 196, half: 62 };
    const TAIL = 300; // 썰매 뒤 반짝이까지 모두 화면 밖으로 나가는 거리

    let width;
    let treeX;
    let ratio;
    let treeImage;
    let lights = [];
    let frame = 0;
    let startTime;

    const dot = (c, x, y, r) => {
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
    };

    // 별에서 쏟아지는 빛 입자로 된 트리. 점이 많아서 한 번만 그려 두고 다시 쓴다
    const drawTreeImage = () => {
        treeImage = document.createElement('canvas');
        treeImage.width = 240 * ratio;
        treeImage.height = HEIGHT * ratio;
        const c = treeImage.getContext('2d');
        c.scale(ratio, ratio);
        c.translate(120, 0);

        // 밝은 입자가 돋보이도록 뒤에 까는 블루 빛
        const cone = c.createLinearGradient(0, TREE.top, 0, TREE.bottom);
        cone.addColorStop(0, 'rgb(91 136 178 / 0.75)');
        cone.addColorStop(1, 'rgb(91 136 178 / 0.4)');
        c.filter = 'blur(7px)';
        c.fillStyle = cone;
        c.beginPath();
        c.moveTo(0, TREE.top);
        c.lineTo(TREE.half, TREE.bottom - 6);
        c.quadraticCurveTo(0, TREE.bottom + 12, -TREE.half, TREE.bottom - 6);
        c.fill();
        c.filter = 'none';

        // 가운데로 갈수록 촘촘한 고운 입자
        for (let i = 0; i < 1500; i++) {
            const depth = Math.sqrt(Math.random());
            const spread = (Math.random() + Math.random() + Math.random()) / 1.5 - 1;
            c.fillStyle = Math.random() < 0.6 ? PEARL : WHITE;
            c.globalAlpha = 0.35 + Math.random() * 0.5;
            dot(c, spread * TREE.half * 1.1 * depth, TREE.top + depth * (TREE.bottom - TREE.top), 0.4 + Math.random() * 0.7);
        }
        c.globalAlpha = 1;

        // 꼭대기의 별과 번지는 빛
        const glow = c.createRadialGradient(0, TREE.top, 0, 0, TREE.top, 34);
        glow.addColorStop(0, 'rgb(255 255 255 / 0.95)');
        glow.addColorStop(1, 'rgb(255 255 255 / 0)');
        c.fillStyle = glow;
        dot(c, 0, TREE.top, 34);
        c.fillStyle = PEARL;
        c.strokeStyle = EDGE;
        c.lineWidth = 1;
        c.beginPath();
        for (let i = 0; i < 10; i++) {
            const r = i % 2 ? 4.5 : 11;
            const angle = i * Math.PI / 5 - Math.PI / 2;
            c.lineTo(Math.cos(angle) * r, TREE.top + Math.sin(angle) * r);
        }
        c.closePath();
        c.fill();
        c.stroke();

        // 트리를 나선으로 감은 전구. 반짝이도록 화면에는 매번 새로 그린다
        lights = Array.from({ length: 46 }, (_, i) => {
            const depth = Math.sqrt((i + 3) / 49);
            const angle = i * 0.62;
            return {
                x: Math.sin(angle) * TREE.half * 0.88 * depth,
                y: TREE.top + depth * (TREE.bottom - TREE.top - 14) + Math.cos(angle) * 5 * depth,
                size: Math.cos(angle) > 0 ? 2 : 1.2,
                phase: Math.random() * Math.PI * 2,
            };
        });
    };

    const resize = () => {
        ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = canvas.clientWidth;
        treeX = width * 0.8;
        canvas.width = width * ratio;
        canvas.height = HEIGHT * ratio;
        drawTreeImage();
    };

    // 출발점에서 moved만큼 갔을 때의 위치. 순록과 썰매가 저마다 이 길을 차례로 따라간다
    const place = (moved) => {
        const around = RADIUS * Math.PI * 2;
        const turning = Math.min(Math.max(moved - treeX, 0), around);
        const angle = turning / RADIUS; // 트리 앞에서 0도, 트리 뒤에서 180도
        return {
            x: moved - turning + Math.sin(angle) * RADIUS,
            y: 146 - (1 - Math.cos(angle)) * 34 + Math.sin(moved / 80) * 9,
            front: Math.cos(angle),
        };
    };

    const paint = (path, color, line) => {
        if (line) {
            ctx.lineWidth = line + 2.5;
            ctx.strokeStyle = EDGE;
            ctx.stroke(path);
            ctx.lineWidth = line;
            ctx.strokeStyle = color;
            ctx.stroke(path);
        } else {
            ctx.lineWidth = 2;
            ctx.strokeStyle = EDGE;
            ctx.stroke(path);
            ctx.fillStyle = color;
            ctx.fill(path);
        }
    };

    const drawDeer = (step) => {
        const swing = Math.sin(step) * 7;
        const legs = new Path2D(`M-22 9 L${-29 - swing} 18 L${-37 - swing} 23 M-18 11 L${-21 + swing} 21 L${-28 + swing} 28
            M8 10 L${18 + swing} 17 L${27 + swing} 14 M3 12 L${11 - swing} 22 L${20 - swing} 24`);
        paint(legs, WHITE, 3.5);
        paint(DEER.antler, WHITE, 2);
        paint(DEER.body, WHITE);
    };

    const drawSleigh = () => {
        paint(SLEIGH.runner, WHITE, 2.5);
        paint(SLEIGH.sack, PEARL);
        paint(SLEIGH.suit, '#7DA8D0');
        paint(SLEIGH.face, WHITE);
        paint(SLEIGH.seat, WHITE);
    };

    // 트리 뒤쪽(behind)과 앞쪽을 나누어 그린다
    const drawTeam = (moved, behind) => {
        const team = GAPS.map((gap) => ({ ...place(moved - gap), ahead: place(moved - gap + 2), moved: moved - gap }));
        const isHere = (depth) => (depth < 0) === behind;

        // 썰매 뒤로 흩날리는 반짝이
        for (let i = 0; i < 16; i++) {
            const spot = place(moved - 215 - i * 6);
            if (!isHere(spot.front)) continue;
            ctx.globalAlpha = 1 - i / 16;
            ctx.fillStyle = WHITE;
            dot(ctx, spot.x, spot.y + 8 + Math.sin(i * 12.9) * 11, 1 + (i % 3) * 0.6);
        }
        ctx.globalAlpha = 1;

        // 고삐
        team.slice(1).forEach((back, i) => {
            const lead = team[i];
            if (!isHere((lead.front + back.front) / 2)) return;
            const rein = new Path2D();
            rein.moveTo(lead.x, lead.y);
            rein.quadraticCurveTo((lead.x + back.x) / 2, (lead.y + back.y) / 2 + 9, back.x + back.front * 18, back.y);
            paint(rein, WHITE, 1);
        });

        team.forEach((one, i) => {
            if (!isHere(one.front)) return;
            const art = i === GAPS.length - 1 ? SLEIGH : DEER;
            const size = art.scale * (0.88 + one.front * 0.12); // 뒤로 가면 조금 작게
            // 옆으로 돌 때 폭이 좁아졌다가 반대쪽을 본다
            const turn = Math.sign(one.front || 1) * Math.max(Math.abs(one.front), 0.2);
            ctx.save();
            ctx.translate(one.x, one.y);
            ctx.scale(size * turn, size);
            ctx.rotate((one.ahead.y - one.y) / 2 * 1.3); // 길을 따라 기울기
            if (art === SLEIGH) drawSleigh();
            else drawDeer(one.moved / 11 + i * 1.7);
            ctx.restore();
        });
    };

    const drawSnowHill = (base, wave, alpha) => {
        const snow = ctx.createLinearGradient(0, base - wave, 0, HEIGHT);
        snow.addColorStop(0, `rgb(255 255 255 / ${alpha})`);
        snow.addColorStop(1, 'rgb(255 255 255 / 0)');
        ctx.fillStyle = snow;
        ctx.beginPath();
        ctx.moveTo(0, HEIGHT);
        for (let x = 0; x <= width + 40; x += 40) ctx.lineTo(x, base + Math.sin(x / 260 + base) * wave);
        ctx.lineTo(width, HEIGHT);
        ctx.fill();
    };

    const draw = (time) => {
        frame = requestAnimationFrame(draw);
        startTime ??= time + 1500; // 페이지가 열리고 잠시 뒤에 출발

        const moved = Math.max(0, time - startTime) / 1000 * SANTA_SPEED;
        if (moved > width + RADIUS * Math.PI * 2 + TAIL + 40) startTime = time + SANTA_REST * 1000;
        if (window.scrollY > HEIGHT) return; // 화면에 보이지 않으면 그리지 않는다

        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, width, HEIGHT);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const isRunning = moved > 0;
        if (isRunning) {
            drawTeam(moved - 40, true);
            // 트리에 가려지는 부분을 지운다
            ctx.globalCompositeOperation = 'destination-out';
            ctx.beginPath();
            ctx.moveTo(treeX, TREE.top);
            ctx.lineTo(treeX + TREE.half * 0.92, TREE.bottom);
            ctx.lineTo(treeX - TREE.half * 0.92, TREE.bottom);
            ctx.fill();
            ctx.globalCompositeOperation = 'source-over';
        }

        drawSnowHill(188, 10, 0.55);
        ctx.drawImage(treeImage, treeX - 120, 0, 240, HEIGHT);
        ctx.fillStyle = WHITE;
        lights.forEach((light) => {
            ctx.globalAlpha = 0.65 + Math.sin(time / 600 + light.phase) * 0.35;
            dot(ctx, treeX + light.x, light.y, light.size);
        });
        ctx.globalAlpha = 1;
        drawSnowHill(204, 5, 0.7);

        if (isRunning) drawTeam(moved - 40, false);
    };

    return {
        start() {
            if (frame) return;
            document.body.append(canvas);
            resize();
            window.addEventListener('resize', resize);
            startTime = undefined;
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

const today = new Date();
const monthDay = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
const isSantaDay = monthDay >= SANTA_DATES.from && monthDay <= SANTA_DATES.to;

if (isSantaDay || new URLSearchParams(location.search).has('santa')) {
    addEffect({ name: '산타', ...createSanta() });
}
