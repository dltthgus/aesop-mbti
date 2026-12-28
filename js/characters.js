/* 결과에 사용하는 같은 자료로 읽기 전용 인물 카드를 구성합니다. */
(() => {
  "use strict";

  const { cast, source } = window.FableData;
  const gallery = document.querySelector("#character-gallery");
  for (const [type, [name, caption, entry, description, , , trait]] of Object.entries(cast)) {
    const card = document.createElement("article");
    card.className = "character-card";
    const top = document.createElement("div");
    top.className = "character-card-top";
    // 결과 화면과 같은 유형별 삽화를 표시합니다.
    const portrait = document.createElement("span");
    portrait.className = "fable-portrait card-portrait";
    portrait.dataset.type = type;
    portrait.setAttribute("aria-hidden", "true");
    const title = document.createElement("h2");
    title.textContent = name;
    const badge = document.createElement("span");
    badge.className = "type-pill";
    badge.textContent = type;
    top.append(portrait, title, badge);

    const subtitle = document.createElement("p");
    subtitle.className = "character-card-subtitle";
    subtitle.textContent = `${trait} · 〈${caption}〉`;
    const summary = document.createElement("p");
    summary.className = "hint";
    summary.textContent = description;
    const link = document.createElement("a");
    link.className = "text-link";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.href = source + entry;
    link.textContent = "우화 원문 ↗";
    link.setAttribute("aria-label", `${name} 우화 원문`);
    card.append(top, subtitle, summary, link);
    gallery.append(card);
  }
})();
