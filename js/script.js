// 메뉴바: 화면 위로 지나가면 고정하고, 다시 올라오면 제자리로 돌린다
const header = document.querySelector('header');
const nav = document.querySelector('nav');

if (header && nav) {
    let navTop; // 메뉴바의 원래 위치

    const fixNav = () => {
        nav.classList.toggle('fixed', window.scrollY > navTop);
    };

    // 고정되면 메뉴바 자리가 비므로, 아래 내용이 튀지 않게 header 높이를 그대로 유지한다
    const measure = () => {
        nav.classList.remove('fixed');
        header.style.minHeight = '';
        navTop = nav.getBoundingClientRect().top + window.scrollY;
        header.style.minHeight = `${header.offsetHeight}px`;
        fixNav();
    };

    measure();
    window.addEventListener('scroll', fixNav, { passive: true });
    window.addEventListener('resize', measure);
    document.fonts.ready.then(measure); // 글꼴이 바뀌면 높이가 달라진다
}

// 하위 페이지: 작품을 누르면 크게 보기
const viewer = document.querySelector('.viewer');

if (viewer) {
    const viewerImg = viewer.querySelector('img');
    const viewerTitle = viewer.querySelector('p');

    document.querySelectorAll('.gallery .img-wrap').forEach((link) => {
        link.addEventListener('click', (e) => {
            // Ctrl, Cmd, Shift를 누른 채 클릭하면 새 탭에서 열리도록 그대로 둔다
            if (e.ctrlKey || e.metaKey || e.shiftKey) return;

            e.preventDefault();
            viewerImg.src = link.querySelector('img').currentSrc || link.href;
            viewerImg.alt = link.querySelector('img').alt;
            viewerTitle.textContent = link.nextElementSibling.textContent;
            viewer.showModal();
        });
    });

    // 닫기 버튼이나 이미지 바깥을 누르면 닫기 (Esc 키는 기본으로 동작)
    viewer.addEventListener('click', (e) => {
        if (e.target !== viewerImg) viewer.close();
    });
}

// 메인: 배너 옆으로 넘기기
const slider = document.querySelector('.banner-slider');

if (slider) {
    const AUTO_TIME = 6000; // 자동으로 넘어가는 시간 (1000 = 1초)

    const track = slider.querySelector('.banner-track');
    const banners = [...track.children];
    const prevButton = slider.querySelector('.banner-prev');
    const nextButton = slider.querySelector('.banner-next');
    const dotsBox = slider.querySelector('.banner-dots');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    let current = 0;
    let timer;

    // 끝에서 다음을 누르면 처음으로, 처음에서 이전을 누르면 끝으로 이동
    const goTo = (index) => {
        const target = (index + banners.length) % banners.length;
        track.scrollTo({
            left: target * track.clientWidth,
            behavior: reduceMotion.matches ? 'auto' : 'smooth',
        });
    };

    const dots = banners.map((banner, i) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.setAttribute('aria-label', `${i + 1}번째 배너 보기`);
        dot.addEventListener('click', () => goTo(i));
        dotsBox.append(dot);
        return dot;
    });

    const showCurrent = () => {
        dots.forEach((dot, i) => dot.setAttribute('aria-current', i === current));
        // 화면에 없는 배너는 Tab 키로 이동하지 않게 한다
        banners.forEach((banner, i) => { banner.tabIndex = i === current ? 0 : -1; });
    };

    const stop = () => clearTimeout(timer);

    // 마우스를 올렸거나, 키보드로 선택했거나, 움직임 줄이기 설정이면 자동으로 넘기지 않는다
    const start = () => {
        stop();
        if (reduceMotion.matches || document.hidden || slider.matches(':hover') || slider.querySelector(':focus-visible')) return;
        timer = setTimeout(() => goTo(current + 1), AUTO_TIME);
    };

    // 버튼, 손가락, 자동 넘김 모두 스크롤로 움직이므로 여기서 현재 배너를 맞춘다
    track.addEventListener('scroll', () => {
        current = Math.round(track.scrollLeft / track.clientWidth);
        showCurrent();
        start();
    });

    prevButton.addEventListener('click', () => goTo(current - 1));
    nextButton.addEventListener('click', () => goTo(current + 1));

    slider.addEventListener('pointerenter', stop);
    slider.addEventListener('pointerleave', start);
    slider.addEventListener('focusin', start);
    slider.addEventListener('focusout', () => setTimeout(start));
    document.addEventListener('visibilitychange', start);
    reduceMotion.addEventListener('change', start);

    [prevButton, nextButton, dotsBox].forEach((el) => { el.hidden = false; });
    showCurrent();
    start();
}

// 웹: 글꼴에 따라 작품 높이가 조금씩 달라지므로, 실제 크기를 재서 액자를 꽉 맞춘다
// 파일을 더블클릭해서 열면 브라우저가 크기를 알려 주지 않아 HTML에 적어 둔 값을 그대로 쓴다
document.querySelectorAll('.web-frame[data-crop]').forEach((frame) => {
    const iframe = frame.querySelector('iframe');

    const fit = () => {
        const work = iframe.contentDocument?.querySelector(frame.dataset.crop);
        if (!work?.clientHeight) return;

        const box = work.getBoundingClientRect();
        frame.style.setProperty('--x', box.left + work.clientLeft + 1); // clientLeft, clientTop은 테두리 두께, 1px씩 더 안쪽을 잘라 선이 비치지 않게 한다
        frame.style.setProperty('--y', box.top + work.clientTop + 1);
        frame.style.setProperty('--w', work.clientWidth - 2);
        frame.style.setProperty('--h', work.clientHeight - 2);
    };

    const fitWithFonts = () => {
        fit();
        iframe.contentDocument?.fonts.ready.then(fit);
    };

    iframe.addEventListener('load', fitWithFonts);
    if (iframe.contentDocument?.readyState === 'complete') fitWithFonts();
});

// 연락: 메일 주소 이어 붙이기
document.querySelectorAll('.email').forEach((link) => {
    const address = `${link.dataset.id}@${link.dataset.domain}`;
    link.textContent = address;
    link.href = `mailto:${address}`;
});

// 영상: 파일을 더블클릭해서 열면(file://) 유튜브가 페이지 안 재생을 막아 오류 153이 뜬다
// 이때만 영상 자리에 썸네일을 두고, 누르면 유튜브에서 새 창으로 열리게 한다
if (location.protocol === 'file:') {
    document.querySelectorAll('iframe.video').forEach((video) => {
        const link = document.createElement('a');
        link.className = 'video video-link';
        link.href = video.src.replace('/embed/', '/watch?v=').split('?rel')[0];
        link.target = '_blank';
        link.rel = 'noopener';
        link.setAttribute('aria-label', `${video.title} 유튜브에서 보기 (새 창)`);

        const poster = document.createElement('img');
        poster.src = video.dataset.poster;
        poster.alt = '';

        const label = document.createElement('span');
        label.textContent = '유튜브에서 보기';

        link.append(poster, label);
        video.replaceWith(link);
    });
}

// 영상: 절반 넘게 보이면 소리 없이 자동으로 재생하고, 화면에서 벗어나면 멈춘다
// 직접 멈췄거나 끝까지 본 영상, 움직임 줄이기 설정에서는 자동으로 재생하지 않는다
const autoPlay = (element, play, pause) => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const state = { visible: false, stopped: false };

    new IntersectionObserver(([entry]) => {
        state.visible = entry.isIntersecting;
        if (!state.visible) pause();
        else if (!state.stopped && !reduceMotion.matches) play();
    }, { threshold: 0.5 }).observe(element);

    return {
        onPlay: () => { state.stopped = false; },
        onPause: () => { if (state.visible) state.stopped = true; },
    };
};

// 폴더에 넣은 영상 파일
document.querySelectorAll('video.video').forEach((video) => {
    const { onPlay, onPause } = autoPlay(video, () => video.play().catch(() => {}), () => video.pause());
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
});

// 유튜브 영상 (주소에 enablejsapi=1이 있는 것만)
const youtubeVideos = document.querySelectorAll('iframe.video[src*="enablejsapi=1"]');

if (youtubeVideos.length) {
    window.onYouTubeIframeAPIReady = () => {
        youtubeVideos.forEach((iframe) => {
            let handlers;
            new YT.Player(iframe, {
                events: {
                    onReady: ({ target }) => {
                        target.mute(); // 소리가 꺼져 있어야 브라우저가 자동 재생을 허락한다
                        handlers = autoPlay(iframe, () => target.playVideo(), () => target.pauseVideo());
                    },
                    onStateChange: ({ data }) => {
                        if (data === YT.PlayerState.PLAYING) handlers?.onPlay();
                        if (data === YT.PlayerState.PAUSED || data === YT.PlayerState.ENDED) handlers?.onPause();
                    },
                },
            });
        });
    };

    const api = document.createElement('script');
    api.src = 'https://www.youtube.com/iframe_api';
    document.head.append(api);
}
