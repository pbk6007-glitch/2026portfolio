// 하위 페이지: 작품을 누르면 크게 보기
const viewer = document.querySelector('.viewer');

if (viewer) {
    const viewerImg = viewer.querySelector('img');
    const viewerTitle = viewer.querySelector('p');

    document.querySelectorAll('.gallery .img-wrap, .gallery .full-view').forEach((link) => {
        link.addEventListener('click', (e) => {
            // Ctrl, Cmd, Shift를 누른 채 클릭하면 새 탭에서 열리도록 그대로 둔다
            if (e.ctrlKey || e.metaKey || e.shiftKey) return;

            e.preventDefault();

            // '전체 보기' 버튼은 data-title을, 작품 칸은 이미지 설명과 아래 작품명을 사용
            const isFullView = link.classList.contains('full-view');
            const title = isFullView ? link.dataset.title : link.nextElementSibling.textContent;

            viewer.classList.toggle('long', isFullView);
            viewerImg.src = link.href;
            viewerImg.alt = isFullView ? title : link.querySelector('img').alt;
            viewerTitle.textContent = title;
            viewer.showModal();
            viewer.scrollTop = 0;
        });
    });

    // 닫기 버튼이나 이미지 바깥을 누르면 닫기 (Esc 키는 기본으로 동작)
    viewer.addEventListener('click', (e) => {
        if (e.target !== viewerImg) viewer.close();
    });
}
