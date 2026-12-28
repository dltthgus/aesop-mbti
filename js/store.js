/* 검사 계산과 브라우저 저장을 화면 코드에서 함께 쓰는 함수입니다. */
window.FableStore = (() => {
  "use strict";

  const { version, axes, questions, cast } = window.FableData;
  const prefix = "aesop-personality:v1:result:";
  const latestKey = "aesop-personality:v1:latest";
  const isId = (value) => typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
  const normalize = (name) => name.normalize("NFKC").trim().replace(/\s+/g, " ");
  const aliasKey = (name) => normalize(name).toLocaleLowerCase("ko");

  // YYYY-MM-DD는 선택한 검사일을 시간대 변환 없이 저장하는 형식입니다.
  function localDate(date = new Date()) {
    const year = String(date.getFullYear()).padStart(4, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function validTestDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
  }

  // 버전이 맞고 결과에 필요한 필드만 정상인 기록을 표시합니다.
  function valid(value) {
    if (!value || value.version !== version || !isId(value.id) ||
        typeof value.alias !== "string" || !value.alias.trim() || value.alias.length > 20 ||
        typeof value.completedAt !== "string" || !Number.isFinite(Date.parse(value.completedAt)) ||
        !Object.hasOwn(cast, value.type)) return false;
    // 예전 버전에서 작성한 기록에는 소속과 검사일을 넣지 않았습니다.
    if ((value.testDate !== undefined && !validTestDate(value.testDate)) ||
        (value.affiliation !== undefined &&
          (typeof value.affiliation !== "string" || value.affiliation.length > 60))) return false;
    return axes.every(({ key, letters }, index) => {
      const count = value.scores?.[key];
      return Number.isInteger(count) && count >= 0 && count <= 6 &&
        (count === 3 || value.type[index] === letters[count > 3 ? 0 : 1]);
    });
  }

  function decode(raw) {
    try {
      const value = JSON.parse(raw);
      return valid(value) ? value : null;
    } catch {
      return null;
    }
  }

  function list() {
    const items = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key?.startsWith(prefix)) continue;
      const item = decode(localStorage.getItem(key));
      if (item && key === prefix + item.id) items.push(item);
    }
    return items.sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  }

  function read(id) {
    const recordId = id ?? localStorage.getItem(latestKey);
    if (isId(recordId)) {
      const item = decode(localStorage.getItem(prefix + recordId));
      if (item?.id === recordId) return item;
    }
    return id == null ? list()[0] ?? null : null;
  }

  function create(alias, choices, tieChoices, profile) {
    const scores = Object.fromEntries(axes.map(({ key }) => [key, 0]));
    questions.forEach(([key, , ...options], index) => {
      const choice = options[choices[index]];
      if (!choice) throw new Error("답하지 않은 문항이 있습니다.");
      if (choice[1] === key[0]) scores[key] += 1;
    });
    const type = axes.map(({ key, letters }) => {
      if (scores[key] === 3) return tieChoices[key] ?? "?";
      return letters[scores[key] > 3 ? 0 : 1];
    }).join("");
    const record = { id: crypto.randomUUID(), version, alias: normalize(alias), completedAt: new Date().toISOString(), type, scores };
    if (profile) {
      record.affiliation = profile.affiliation;
      record.testDate = profile.testDate;
    }
    return record;
  }

  // 각각 별도 키에 저장해 여러 탭에서 작성한 검사 결과를 서로 덮어쓰지 않게 합니다.
  function save(item) {
    if (!valid(item)) throw new Error("검사 결과를 확인해 주세요.");
    localStorage.setItem(prefix + item.id, JSON.stringify(item));
    try {
      localStorage.setItem(latestKey, item.id);
    } catch {
      // 최근 결과 포인터가 저장되지 않아도 기록 ID로 결과를 열 수 있습니다.
    }
  }

  function remove(id) {
    if (!isId(id)) return;
    localStorage.removeItem(prefix + id);
    if (localStorage.getItem(latestKey) === id) localStorage.removeItem(latestKey);
  }

  const formatDate = (date) => new Intl.DateTimeFormat("ko-KR", {
    year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"
  }).format(new Date(date));

  // 이전 기록은 선택한 날짜 대신 기존 완료 시각을 보여 줍니다.
  const displayTestDate = (record) => record.testDate ?? formatDate(record.completedAt);

  return { normalize, aliasKey, list, read, create, save, remove, formatDate, localDate, validTestDate, displayTestDate };
})();
