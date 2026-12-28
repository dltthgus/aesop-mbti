/* 검사 시작, 문항 이동, 동점 선택, 결과 저장을 담당합니다. */
(() => {
  "use strict";

  const { questions, axes, ties } = window.FableData;
  const store = window.FableStore;
  const start = document.querySelector("#quiz-start");
  const form = document.querySelector("#quiz-questions");
  const alias = document.querySelector("#alias");
  const affiliation = document.querySelector("#affiliation");
  const testDate = document.querySelector("#test-date");
  const previous = document.querySelector("#quiz-prev");
  const next = document.querySelector("#quiz-next");
  const legend = document.querySelector("#question-title");
  const options = document.querySelector("#question-options");
  const progress = document.querySelector("#quiz-progress");
  const step = document.querySelector("#quiz-step");
  const feedback = document.querySelector("#quiz-feedback");
  const answers = [];
  const tieChoices = {};
  let flow = [];
  let current = 0;
  let profile;

  // 날짜 선택에는 브라우저의 현지 날짜를 사용합니다.
  if (!testDate.value) testDate.value = store.localDate();
  const clearError = (event) => event.target.setCustomValidity("");
  [alias, affiliation, testDate].forEach((field) => field.addEventListener("input", clearError));

  function showError(message) {
    feedback.textContent = message;
    feedback.hidden = !message;
  }

  function render() {
    const item = flow[current];
    const selected = item.axis ? item.axis.letters.indexOf(tieChoices[item.axis.key]) : answers[item.index];

    progress.max = flow.length;
    progress.value = current + 1;
    step.textContent = item.axis ? `동점 확인 · ${current + 1}/${flow.length}` : `${current + 1} / ${questions.length}`;
    legend.textContent = item.title;
    options.replaceChildren();

    item.choices.forEach((choice, index) => {
      const label = document.createElement("label");
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "choice";
      radio.value = String(index);
      radio.required = true;
      radio.checked = selected === index;
      label.append(radio, document.createTextNode(choice));
      options.append(label);
    });

    previous.disabled = false;
    next.textContent = current + 1 === flow.length ? "결과 확인 →" : "다음 →";
    legend.focus();
    showError("");
  }

  start.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = store.normalize(alias.value);
    const group = store.normalize(affiliation.value);
    alias.setCustomValidity(name && name.length <= 20 ? "" : "이름 또는 닉네임을 1자에서 20자 사이로 입력해 주세요.");
    affiliation.setCustomValidity(group.length <= 60 ? "" : "소속을 60자 이내로 입력해 주세요.");
    testDate.setCustomValidity(store.validTestDate(testDate.value) ? "" : "검사일을 확인해 주세요.");
    if (!start.reportValidity()) return;
    alias.value = name;
    affiliation.value = group;
    profile = { affiliation: group, testDate: testDate.value };
    flow = questions.map(([, title, first, second], index) => ({ title, index, choices: [first[0], second[0]] }));
    current = 0;
    start.hidden = true;
    form.hidden = false;
    render();
  });

  // 문항에 답을 고르는 즉시 기억해 두어 이전으로 돌아가도 답이 남습니다.
  form.addEventListener("change", (event) => {
    if (event.target.name !== "choice") return;
    const choice = Number(event.target.value);
    const item = flow[current];
    if (item.axis) tieChoices[item.axis.key] = item.axis.letters[choice];
    else answers[item.index] = choice;
  });

  previous.addEventListener("click", () => {
    if (current > 0) {
      current -= 1;
      render();
      return;
    }
    form.hidden = true;
    start.hidden = false;
    showError("");
    alias.focus();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    try {
      if (current === questions.length - 1) {
        const { scores } = store.create(alias.value, answers, {});
        flow.splice(questions.length);
        for (const axis of axes) {
          if (scores[axis.key] !== 3) {
            delete tieChoices[axis.key];
            continue;
          }
          flow.push({ axis, title: `${axis.title}에서 평소 내 모습에 더 가까운 것은?`, choices: ties[axis.key] });
        }
      }
      if (current < flow.length - 1) {
        current += 1;
        render();
        return;
      }
      const record = store.create(alias.value, answers, tieChoices, profile);
      store.save(record);
      location.replace(`result.html?id=${encodeURIComponent(record.id)}`);
    } catch {
      showError("검사 기록을 저장하지 못했어요. 브라우저에서 사이트 저장을 허용하고 다시 눌러 주세요.");
    }
  });
})();
