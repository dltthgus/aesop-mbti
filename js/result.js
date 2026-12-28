/* 주소에서 회차 ID를 읽어 결과와 우화 장면을 보여 줍니다. */
(() => {
  "use strict";

  const { cast, source } = window.FableData;
  const store = window.FableStore;
  const find = (id) => document.getElementById(id);

  function empty(message) {
    find("result-message").textContent = message;
    find("result-empty").hidden = false;
  }

  let record;
  try {
    record = store.read(new URLSearchParams(location.search).get("id"));
  } catch {
    empty("이 브라우저에서 기록 저장소에 접근할 수 없습니다.");
    return;
  }
  if (!record) {
    empty("이 브라우저에서 열 수 있는 검사 결과가 없어요.");
    return;
  }

  // 별칭을 HTML로 해석하지 않도록 textContent를 사용합니다.
  const [character, story, anchor, description, prompt] = cast[record.type];
  find("result-meta").textContent = [record.alias, record.affiliation, store.displayTestDate(record)].filter(Boolean).join(" · ");
  find("result-type").textContent = record.type;
  find("result-character").textContent = character;
  find("result-portrait").dataset.type = record.type;
  find("result-story").textContent = `〈${story}〉`;
  find("result-description").textContent = description;
  find("result-reflection").textContent = prompt;
  find("result-source").href = source + anchor;
  find("result-scores").replaceWith(window.FableView.scores(record));
  find("compare-result").href = `compare.html?first=${encodeURIComponent(record.id)}`;
  find("result-content").hidden = false;
})();
