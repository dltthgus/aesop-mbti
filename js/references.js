/* 참고문헌의 16개 배정 이유를 결과와 동일한 데이터에서 표시합니다. */
(() => {
  "use strict";

  const { cast, source } = window.FableData;
  const list = document.querySelector("#reference-cast");
  for (const [type, [character, story, anchor, reason]] of Object.entries(cast)) {
    const row = document.createElement("details");
    const title = document.createElement("summary");
    const description = document.createElement("p");
    const link = document.createElement("a");
    title.textContent = `${type} · ${character} · 〈${story}〉`;
    description.textContent = reason;
    link.href = source + anchor;
    link.className = "text-link";
    link.textContent = "영문 우화 읽기 ↗";
    row.append(title, description, link);
    list.append(row);
  }
})();
