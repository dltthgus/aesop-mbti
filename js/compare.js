/* 같은 별칭 안의 반복 검사와 서로 다른 별칭의 검사 모두 비교합니다. */
(() => {
  "use strict";

  const { axes, cast } = window.FableData;
  const store = window.FableStore;
  const { element, scores } = window.FableView;
  const feedback = document.querySelector("#compare-feedback");
  const controls = document.querySelector("#compare-controls");
  const first = document.querySelector("#first-result");
  const second = document.querySelector("#second-result");
  const output = document.querySelector("#compare-output");
  const history = document.querySelector("#history-list");
  let entries = [];

  function summary(a, b) {
    const changed = axes.flatMap(({ key, letters, title }, index) => {
      const delta = b.scores[key] - a.scores[key];
      if (delta) {
        return [`${title}에서 ${letters[delta > 0 ? 0 : 1]} 쪽 응답이 ${Math.abs(delta)}개 늘었어요.`];
      }
      if (a.type[index] !== b.type[index]) return [`${title}의 분포는 같고 동점에서 고른 글자가 달라졌어요.`];
      return [];
    });
    if (!changed.length) return element("p", "두 회차에서 네 축의 응답 수와 대표 글자가 모두 같아요.", "compare-summary");
    const list = element("ul", null, "compare-summary");
    for (const message of changed) list.append(element("li", message));
    return list;
  }

  function side(entry, title) {
    const node = element("section", null, "compare-side");
    node.append(element("h3", title), element("p", entry.label, "hint"),
      element("p", `${entry.record.type} · ${cast[entry.record.type][0]}`), scores(entry.record));
    return node;
  }

  function compare() {
    output.replaceChildren();
    const a = entries.find(({ record }) => record.id === first.value);
    const b = entries.find(({ record }) => record.id === second.value);
    if (!a || !b) return;
    if (a === b) {
      output.append(element("p", "서로 다른 기록 두 건을 골라 주세요.", "callout"));
      return;
    }
    const grid = element("div", null, "compare-grid");
    grid.append(side(a, "첫 번째 회차"), side(b, "두 번째 회차"));
    output.append(grid, summary(a.record, b.record));
  }

  function selection(select, requested, fallback) {
    select.replaceChildren();
    const groups = new Map();
    for (const entry of entries) {
      if (!groups.has(entry.key)) {
        const group = element("optgroup");
        group.label = entry.record.alias;
        groups.set(entry.key, group);
        select.append(group);
      }
      const option = element("option", `${entry.label} · ${entry.record.type}`);
      option.value = entry.record.id;
      groups.get(entry.key).append(option);
    }
    select.value = entries.some(({ record }) => record.id === requested) ? requested : fallback;
  }

  function renderHistory() {
    history.replaceChildren();
    if (!entries.length) {
      const link = element("a", "성향 검사 시작 →", "button primary");
      link.href = "quiz.html";
      history.append(element("p", "아직 저장된 회차가 없어요.", "callout"), link);
      return;
    }
    const list = element("ul", null, "history-list");
    for (const { record, label } of entries) {
      const row = element("li", null, "history-row");
      const actions = element("div", null, "actions");
      const open = element("a", "결과 보기", "button secondary");
      const remove = element("button", "삭제", "button secondary");
      open.href = `result.html?id=${encodeURIComponent(record.id)}`;
      open.setAttribute("aria-label", `${label} 결과 보기`);
      remove.type = "button";
      remove.setAttribute("aria-label", `${label} 삭제`);
      remove.addEventListener("click", () => {
        if (!window.confirm(`${label} 기록을 이 브라우저에서 삭제할까요?`)) return;
        try {
          store.remove(record.id);
          load();
          feedback.textContent = `기록을 삭제했어요. ${feedback.textContent}`.trim();
          feedback.tabIndex = -1;
          feedback.focus();
        } catch {
          feedback.textContent = "기록을 삭제하는 중 오류가 발생했습니다.";
        }
      });
      actions.append(open, remove);
      row.append(element("p", `${label} · ${record.type}`), actions);
      list.append(row);
    }
    history.append(list);
  }

  function load() {
    try {
      const records = store.list();
      const previousFirst = first.value || new URLSearchParams(location.search).get("first");
      const previousSecond = second.value;
      const rounds = new Map();
      // 오래된 기록부터 세어 별칭 안에서 회차를 표시합니다.
      entries = records.reverse().map((record) => {
        const key = store.aliasKey(record.alias);
        const round = (rounds.get(key) ?? 0) + 1;
        rounds.set(key, round);
        const label = [`${record.alias} ${round}회차`, record.affiliation, store.displayTestDate(record)].filter(Boolean).join(" · ");
        return { record, key, label };
      }).reverse();
      controls.hidden = entries.length < 2;
      if (entries.length >= 2) {
        feedback.textContent = "비교할 회차를 각각 선택하세요.";
        selection(first, previousFirst, entries[0].record.id);
        const entry = entries.find(({ record }) => record.id === first.value);
        const sameAlias = entries.find((item) => item !== entry && item.key === entry.key);
        const fallback = sameAlias ?? entries.find((item) => item !== entry);
        selection(second, previousSecond, fallback.record.id);
        compare();
      } else {
        output.replaceChildren();
        feedback.textContent = "비교하려면 이 브라우저에 검사 기록 두 건 이상이 있어야 해요.";
      }
      renderHistory();
    } catch {
      controls.hidden = true;
      output.replaceChildren();
      history.replaceChildren();
      feedback.textContent = "이 브라우저에서 기록 저장소에 접근할 수 없습니다.";
    }
  }

  first.addEventListener("change", compare);
  second.addEventListener("change", compare);
  // 다른 탭에서 검사를 마치거나 기록을 삭제하면 목록을 갱신합니다.
  window.addEventListener("storage", (event) => {
    if (event.key === null || event.key.startsWith("aesop-personality:v1:result:")) load();
  });
  load();
})();
