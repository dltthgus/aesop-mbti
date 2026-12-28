/* 관리자 확인, 명시적 기록 전송과 Supabase 조회를 담당합니다. */
(() => {
  "use strict";

  const config = window.FableSupabaseConfig;
  const { cast } = window.FableData;
  const store = window.FableStore;
  const find = (id) => document.getElementById(id);
  const feedback = find("admin-feedback");
  const loginPanel = find("login-panel");
  const tools = find("admin-tools");
  const login = find("login-form");
  const upload = find("upload-form");
  const localList = find("admin-local-records");
  const cloudList = find("admin-cloud-records");
  const consent = find("admin-consent");
  const uploadButton = find("upload-button");
  let client;
  let admin;
  let local = [];

  function notice(message) {
    feedback.textContent = message;
    feedback.hidden = !message;
  }

  function loadSdk() {
    // 일반 페이지에서는 SDK가 필요 없습니다. 관리자 연결을 켠 뒤 이 화면에서만 로드합니다.
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js";
      script.integrity = "sha384-8iyj9fdzaHyaEbnrpV+/XO7DfQDpyCLUCXjvf8ZUSCdo2V6Tl2aFEkgp+PKsaN+p";
      script.crossOrigin = "anonymous";
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
  }

  function renderLocal() {
    localList.replaceChildren();
    local = [];
    try {
      local = store.list();
      if (!local.length) localList.textContent = "전송할 로컬 기록이 없습니다.";
    } catch {
      localList.textContent = "브라우저에서 로컬 기록을 읽을 수 없습니다.";
    }
    for (const record of local) {
      const label = document.createElement("label");
      label.className = "check";
      const choice = document.createElement("input");
      choice.type = "checkbox";
      choice.name = "records";
      choice.value = record.id;
      label.append(choice, document.createTextNode(`${record.alias} · ${record.type} · ${store.formatDate(record.completedAt)}`));
      localList.append(label);
    }
    uploadButton.disabled = !local.length;
  }

  async function refreshCloud() {
    const account = admin;
    if (!account) return;
    cloudList.textContent = "불러오는 중입니다.";
    try {
      const { data, error } = await client.from("aesop_results")
        .select("alias, personality_type, completed_at").order("completed_at", { ascending: false }).limit(100);
      if (admin !== account) return;
      if (error) throw error;
      if (!data.length) {
        cloudList.textContent = "아직 전송한 기록이 없습니다.";
        return;
      }
      const list = document.createElement("ul");
      list.className = "source-list";
      for (const row of data) {
        const item = document.createElement("li");
        const character = cast[row.personality_type]?.[0] ?? "";
        item.textContent = `${row.alias} · ${row.personality_type} ${character} · ${store.formatDate(row.completed_at)}`;
        list.append(item);
      }
      cloudList.replaceChildren(list);
    } catch {
      if (admin === account) cloudList.textContent = "목록을 불러오지 못했습니다. 연결과 관리자 설정을 확인해 주세요.";
    }
  }

  async function logout() {
    admin = null;
    tools.hidden = true;
    cloudList.replaceChildren();
    localList.replaceChildren();
    local = [];
    consent.checked = false;
    login.reset();
    loginPanel.hidden = false;
    const { error } = await client.auth.signOut({ scope: "local" });
    notice(error ? "관리자 화면을 닫았습니다. 다시 로그인하기 전에 이 탭을 새로고침해 주세요." : "로그아웃했습니다.");
  }

  login.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = login.querySelector("button");
    button.disabled = true;
    notice("관리자 권한을 확인하고 있습니다.");
    try {
      const { data, error } = await client.auth.signInWithPassword({
        email: find("admin-email").value,
        password: find("admin-password").value
      });
      if (error || !data.user) throw new Error("login");
      const access = await client.rpc("is_aesop_admin");
      if (access.error || access.data !== true) {
        await client.auth.signOut({ scope: "local" });
        notice("이 계정의 관리자 권한을 확인할 수 없습니다. SQL 적용과 관리자 등록 상태를 확인해 주세요.");
        return;
      }
      admin = data.user;
      loginPanel.hidden = true;
      find("admin-account").textContent = admin.email ?? "관리자";
      tools.hidden = false;
      notice("");
      renderLocal();
      await refreshCloud();
    } catch {
      notice("로그인하지 못했습니다. 이메일, 비밀번호와 Supabase 연결 설정을 확인해 주세요.");
    } finally {
      find("admin-password").value = "";
      button.disabled = false;
    }
  });

  upload.addEventListener("submit", async (event) => {
    event.preventDefault();
    const account = admin;
    if (!account || !consent.checked) return;
    const selected = new Set(new FormData(upload).getAll("records"));
    if (!selected.size) {
      notice("전송할 회차를 한 건 이상 선택해 주세요.");
      return;
    }

    uploadButton.disabled = true;
    notice("선택한 기록을 전송하고 있습니다.");
    try {
      // 같은 관리자와 같은 회차 ID 조합의 재전송은 SQL 제약으로 한 번만 저장됩니다.
      const records = store.list().filter((record) => selected.has(record.id));
      if (records.length !== selected.size) {
        renderLocal();
        notice("삭제된 로컬 기록이 있어 전송하지 않았습니다. 전송할 기록을 다시 선택해 주세요.");
        return;
      }
      const payload = records.map((record) => ({
        uploaded_by: account.id, record_id: record.id, quiz_version: record.version,
        alias: record.alias, completed_at: record.completedAt, personality_type: record.type,
        e_count: record.scores.EI, s_count: record.scores.SN, t_count: record.scores.TF, j_count: record.scores.JP
      }));
      const { error } = await client.from("aesop_results").upsert(payload, {
        onConflict: "uploaded_by,record_id", ignoreDuplicates: true
      });
      if (error) throw error;
      if (admin !== account) return;
      consent.checked = false;
      renderLocal();
      notice(`선택한 ${payload.length}건을 처리했습니다. 이미 저장된 기록은 그대로 표시됩니다.`);
      await refreshCloud();
    } catch {
      if (admin === account) notice("전송을 완료하지 못했습니다. 연결과 관리자 권한을 확인한 뒤 다시 시도해 주세요.");
    } finally {
      if (admin === account) uploadButton.disabled = !local.length;
    }
  });

  find("admin-logout").addEventListener("click", async () => {
    try {
      await logout();
    } catch {
      notice("이 탭을 닫거나 새로고침해 관리자 세션을 종료해 주세요.");
    }
  });
  find("reload-cloud").addEventListener("click", refreshCloud);

  async function init() {
    if (!config.enabled) {
      notice("Supabase 연결이 꺼져 있습니다. 검사와 회차 비교는 이 브라우저에서 이용할 수 있습니다.");
      return;
    }
    try {
      const url = new URL(config.url);
      if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" ||
          url.search || url.hash || !config.publishableKey.startsWith("sb_publishable_")) {
        throw new Error("config");
      }
      await loadSdk();
      client = window.supabase.createClient(url.origin, config.publishableKey, {
        auth: { persistSession: false, detectSessionInUrl: false }
      });
      notice("");
      loginPanel.hidden = false;
    } catch {
      notice("Supabase 연결을 준비하지 못했습니다. 프로젝트 URL, 공개 키와 인터넷 연결을 확인해 주세요.");
    }
  }

  init();
})();
