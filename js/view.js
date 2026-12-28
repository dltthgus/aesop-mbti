/* 결과와 비교 화면에서 공유하는 안전한 DOM 생성 함수입니다. */
window.FableView = (() => {
  "use strict";

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function scores(record) {
    const list = element("div", null, "score-list");
    for (const [index, axis] of window.FableData.axes.entries()) {
      const count = record.scores[axis.key];
      const total = 6;
      const [left, right] = axis.letters;
      const line = element("div", null, "score-line");
      const ratio = element("span", `${left} ${count} · ${right} ${total - count}`);
      const bar = element("div", null, "score-bar");
      const fill = element("span");
      fill.style.width = `${count / total * 100}%`;
      fill.dataset.edge = String(count === 0 || count === total);
      bar.append(fill);
      bar.setAttribute("aria-hidden", "true");
      line.append(element("strong", axis.title), ratio, bar);
      const explanation = `${left} ${axis.ends[0]} · ${right} ${axis.ends[1]}`;
      line.append(element("small", count === 3 ? `${explanation} · 동점 시 ${record.type[index]} 선택` : explanation));
      list.append(line);
    }
    return list;
  }

  return { element, scores };
})();
