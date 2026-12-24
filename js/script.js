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
            viewerImg.src = link.href;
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
