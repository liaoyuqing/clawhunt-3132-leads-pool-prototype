/* S1-PROTO-014 线索与公海 · 可点击原型（纯前端、内存态 mock） */
(function () {
  "use strict";

  var MOCK_NOW = new Date(window.MOCK_NOW_ISO);
  var QUOTA = window.RULE_MOCK.privateQuotaMax;
  var RETURN_LOCK_DAYS = window.RULE_MOCK.returnLockDays;
  var FIRST_FOLLOW_HOURS = window.RULE_MOCK.firstFollowHours;
  var RECYCLE_PROTECT_DAYS = window.RULE_MOCK.recycleProtectDays;
  var CURRENT_USER = "林岸";
  var SOURCES = ["官网申请", "活动收集", "转介绍", "电话进线", "地推"];
  var STAGES = ["新线索", "已联系", "已带看", "报价中", "已签约", "无效"];
  var SPACE_TYPES = ["工位", "独立办公室", "整层"];
  var REASONS = [
    { code: "overdue", label: "超期未跟进", desc: "超过约定跟进时限，由系统回收" },
    { code: "voluntary", label: "主动退回", desc: "负责人主动释放，转回公海" },
    { code: "offboard", label: "离职回收", desc: "负责人离职后由系统回收" }
  ];
  var SALES = ["林岸", "王芳", "周野", "陈默"];
  var SCENARIOS = ["normal", "private-empty", "public-empty", "loading", "error", "quota-full", "claim-conflict"];
  var STAGE_CLASS = {
    "新线索": "stage-new",
    "已联系": "stage-contacted",
    "已带看": "stage-visited",
    "报价中": "stage-quoted",
    "已签约": "stage-signed",
    "无效": "stage-invalid"
  };

  var state = {
    privateLeads: clone(window.PRIVATE_LEADS),
    publicLeads: clone(window.PUBLIC_LEADS),
    scenario: "normal",
    role: "sales",
    tab: "private",
    filters: { source: "", stage: "", spaceType: "", createdFrom: "", createdTo: "" },
    selected: {},
    toastTimer: null
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function el(id) {
    return document.getElementById(id);
  }

  function esc(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function formatDateTime(iso) {
    if (!iso) return "—";
    if (iso.indexOf("T") === 10 && iso.indexOf("+08:00") > 0) {
      return iso.slice(0, 16).replace("T", " ");
    }
    var d = new Date(iso);
    var bj = new Date(d.getTime() + 8 * 3600 * 1000);
    return bj.getUTCFullYear() + "-" + pad(bj.getUTCMonth() + 1) + "-" + pad(bj.getUTCDate()) + " " + pad(bj.getUTCHours()) + ":" + pad(bj.getUTCMinutes());
  }

  function formatDeadline(iso) {
    var d = new Date(iso);
    var bj = new Date(d.getTime() + 8 * 3600 * 1000);
    return pad(bj.getUTCMonth() + 1) + "-" + pad(bj.getUTCDate()) + " " + pad(bj.getUTCHours()) + ":" + pad(bj.getUTCMinutes());
  }

  function daysFromNow(iso) {
    return (MOCK_NOW.getTime() - new Date(iso).getTime()) / 86400000;
  }

  function recycleDaysLeft(lead) {
    if (lead.stage === "已签约" || lead.stage === "无效") return null;
    var base = lead.lastFollowAt || (lead.createdAt + "T09:00:00+08:00");
    var left = RECYCLE_PROTECT_DAYS - daysFromNow(base);
    return Math.max(0, Math.floor(left));
  }

  function returnLockDaysLeft(lead) {
    if (!lead.returnedBy || lead.returnedBy !== CURRENT_USER || !lead.returnedAt) return 0;
    var left = RETURN_LOCK_DAYS - daysFromNow(lead.returnedAt);
    return left > 0 ? Math.ceil(left) : 0;
  }

  function privateCount() {
    return state.scenario === "private-empty" ? 0 : state.privateLeads.length;
  }

  function publicCount() {
    return state.scenario === "public-empty" ? 0 : state.publicLeads.length;
  }

  function quotaUsed() {
    return state.scenario === "quota-full" ? QUOTA : Math.min(privateCount(), QUOTA);
  }

  function isQuotaFull() {
    return state.scenario === "quota-full" || privateCount() >= QUOTA;
  }

  function syncScenarioData() {
    var fillers = state.privateLeads.filter(function (lead) {
      return lead.id.charAt(0) === "Q";
    });
    if (state.scenario === "quota-full") {
      if (state.privateLeads.length >= QUOTA) return;
      for (var i = state.privateLeads.length; i < QUOTA; i++) {
        var j = i - window.PRIVATE_LEADS.length + 1;
        state.privateLeads.push({
          id: "Q" + pad(j),
          name: "配额示例 " + pad(j) + "（虚构）",
          kind: j % 4 === 0 ? "个人" : "企业",
          source: SOURCES[j % SOURCES.length],
          spaceType: SPACE_TYPES[j % SPACE_TYPES.length],
          area: 20 + ((j * 37) % 420),
          stage: STAGES[j % STAGES.length],
          owner: CURRENT_USER,
          createdAt: "2026-11-" + pad(1 + (j % 26)),
          lastFollowAt: "2026-12-" + pad(1 + (j % 9)) + "T" + pad(9 + (j % 9)) + ":" + pad((j * 7) % 60) + ":00+08:00",
          firstFollowDue: null,
          returnedBy: null,
          returnedAt: null
        });
      }
    } else if (fillers.length) {
      state.privateLeads = state.privateLeads.filter(function (lead) {
        return lead.id.charAt(0) !== "Q";
      });
      state.publicLeads = state.publicLeads.filter(function (lead) {
        return lead.id.indexOf("G-Q") !== 0;
      });
      state.selected = {};
    }
  }

  function hasActiveFilter() {
    var f = state.filters;
    return Boolean(f.source || f.stage || f.spaceType || f.createdFrom || f.createdTo);
  }

  function filteredPrivateLeads() {
    if (state.scenario === "private-empty") return [];
    var f = state.filters;
    return state.privateLeads.filter(function (lead) {
      if (f.source && lead.source !== f.source) return false;
      if (f.stage && lead.stage !== f.stage) return false;
      if (f.spaceType && lead.spaceType !== f.spaceType) return false;
      if (f.createdFrom && lead.createdAt < f.createdFrom) return false;
      if (f.createdTo && lead.createdAt > f.createdTo) return false;
      return true;
    });
  }

  function stageTag(stage) {
    return '<span class="stage-tag ' + (STAGE_CLASS[stage] || "") + '">' + esc(stage) + "</span>";
  }

  function recycleCell(lead) {
    var left = recycleDaysLeft(lead);
    if (left === null) return '<span class="cell-muted">—</span>';
    var cls = left <= 0 ? "is-danger" : left <= 3 ? "is-warn" : "is-ok";
    var text = left <= 0 ? "今日回收" : left + " 天";
    return '<span class="recycle ' + cls + '">' + text + "</span>";
  }

  function followCell(lead) {
    if (lead.firstFollowDue) {
      return '<div class="follow-stack"><span class="cell-muted">尚未跟进</span><span class="first-follow" data-testid="first-follow-' + esc(lead.id) + '">待首次跟进 · 截止 ' + formatDeadline(lead.firstFollowDue) + "</span></div>";
    }
    if (lead.lastFollowAt) return '<span class="follow-time">' + formatDateTime(lead.lastFollowAt) + "</span>";
    return '<span class="cell-warn">尚未跟进</span>';
  }

  function initSelects() {
    el("filter-source").innerHTML = '<option value="">全部来源</option>' + SOURCES.map(function (s) {
      return '<option value="' + esc(s) + '">' + esc(s) + "</option>";
    }).join("");
    el("filter-stage").innerHTML = '<option value="">全部阶段</option>' + STAGES.map(function (s) {
      return '<option value="' + esc(s) + '">' + esc(s) + "</option>";
    }).join("");
    el("filter-space").innerHTML = '<option value="">全部类型</option>' + SPACE_TYPES.map(function (s) {
      return '<option value="' + esc(s) + '">' + esc(s) + "</option>";
    }).join("");
  }

  function syncFilterControls() {
    el("filter-source").value = state.filters.source;
    el("filter-stage").value = state.filters.stage;
    el("filter-space").value = state.filters.spaceType;
    el("filter-date-from").value = state.filters.createdFrom;
    el("filter-date-to").value = state.filters.createdTo;
  }

  function renderCounts() {
    el("private-count").textContent = privateCount();
    el("public-count").textContent = publicCount();
    el("current-user").textContent = CURRENT_USER;
    el("role-pill").textContent = state.role === "supervisor" ? "主管" : "业务员";
    el("role-pill").classList.toggle("is-supervisor", state.role === "supervisor");
  }

  function renderQuota() {
    var used = quotaUsed();
    var full = isQuotaFull();
    el("quota-used").textContent = used;
    el("quota-card").classList.toggle("is-full", full);
    el("quota-bar-fill").style.width = Math.min(100, (used / QUOTA) * 100) + "%";
    el("quota-bar-fill").classList.toggle("is-full", full);
    el("quota-demo-chip").hidden = state.scenario !== "quota-full";
    el("quota-banner").hidden = !full;
  }

  function renderTabs() {
    var isPrivate = state.tab === "private";
    el("tab-private").classList.toggle("is-active", isPrivate);
    el("tab-public").classList.toggle("is-active", !isPrivate);
    el("tab-private").setAttribute("aria-selected", isPrivate ? "true" : "false");
    el("tab-public").setAttribute("aria-selected", isPrivate ? "false" : "true");
  }

  function renderPrivate() {
    var rows = filteredPrivateLeads();
    var tbody = el("private-tbody");
    var table = el("private-table");
    var empty = el("private-empty");
    var emptyTitle = el("private-empty-title");
    var emptyDesc = el("private-empty-desc");
    var emptyAction = el("private-empty-action");
    el("private-select-head").hidden = state.role !== "supervisor";

    tbody.innerHTML = rows.map(function (lead) {
      var mine = lead.owner === CURRENT_USER || state.role === "supervisor";
      var selectCell = state.role === "supervisor"
        ? '<td class="col-select"><input type="checkbox" data-select-id="' + esc(lead.id) + '"' + (state.selected[lead.id] ? " checked" : "") + ' aria-label="选择 ' + esc(lead.name) + '"></td>'
        : "";
      return '<tr data-lead-id="' + esc(lead.id) + '" data-testid="private-row-' + esc(lead.id) + '">' +
        selectCell +
        '<td><div class="name-cell"><span class="name-text">' + esc(lead.name) + '</span><span class="kind-tag">' + esc(lead.kind) + "</span></div></td>" +
        "<td>" + esc(lead.source) + "</td>" +
        "<td>" + esc(lead.spaceType) + "</td>" +
        '<td class="cell-num">' + lead.area + ' <span class="unit">㎡</span></td>' +
        "<td>" + stageTag(lead.stage) + "</td>" +
        "<td>" + esc(lead.owner) + "</td>" +
        "<td>" + followCell(lead) + "</td>" +
        "<td>" + recycleCell(lead) + "</td>" +
        '<td class="cell-action">' + (mine
          ? '<button type="button" class="btn btn-link" data-return-id="' + esc(lead.id) + '" data-testid="return-btn-' + esc(lead.id) + '">退回公海</button>'
          : '<button type="button" class="btn btn-link" disabled title="仅负责人可退回" data-testid="return-btn-' + esc(lead.id) + '">退回公海</button>') +
        "</td></tr>";
    }).join("");

    var emptyMode = null;
    if (state.scenario === "private-empty") {
      emptyMode = "scenario";
      emptyTitle.textContent = "我的私海暂无线索";
      emptyDesc.textContent = "去公海看看，领取后记得 24 小时内完成首次跟进。";
      emptyAction.textContent = "去公海领取";
    } else if (rows.length === 0) {
      emptyMode = "filter";
      emptyTitle.textContent = "没有符合条件的线索";
      emptyDesc.textContent = "调整来源、阶段、意向类型或创建时间后再试。";
      emptyAction.textContent = "清空筛选";
    }
    empty.hidden = !emptyMode;
    emptyAction.dataset.action = emptyMode === "scenario" ? "goto-public" : "reset-filter";
    table.hidden = Boolean(emptyMode);

    var countText;
    if (hasActiveFilter()) {
      countText = "筛选结果 " + rows.length + " 条 / 共 " + privateCount() + " 条";
    } else {
      countText = "共 " + privateCount() + " 条";
    }
    el("filter-count").textContent = countText;

    var checkboxes = tbody.querySelectorAll("[data-select-id]");
    Array.prototype.forEach.call(checkboxes, function (box) {
      box.addEventListener("change", function () {
        if (box.checked) state.selected[box.getAttribute("data-select-id")] = true;
        else delete state.selected[box.getAttribute("data-select-id")];
        updateBatchButton();
        syncSelectAll();
      });
    });
    var returnButtons = tbody.querySelectorAll("[data-return-id]");
    Array.prototype.forEach.call(returnButtons, function (button) {
      button.addEventListener("click", function () {
        var lead = state.privateLeads.find(function (item) { return item.id === button.getAttribute("data-return-id"); });
        if (lead) openReturnModal(lead);
      });
    });
    syncSelectAll();
    updateBatchButton();
  }

  function renderPublic() {
    var tbody = el("public-tbody");
    var table = el("public-table");
    var empty = el("public-empty");
    var leads = state.scenario === "public-empty" ? [] : state.publicLeads;
    var quotaFull = isQuotaFull();
    var claimable = leads.filter(function (lead) {
      return !lead.claimedBy && returnLockDaysLeft(lead) === 0;
    }).length;
    if (quotaFull) claimable = 0;
    el("public-summary").textContent = "共 " + leads.length + " 条 · 可领取 " + claimable + " 条";

    tbody.innerHTML = leads.map(function (lead) {
      var lockLeft = returnLockDaysLeft(lead);
      var control = "";
      if (lead.claimedBy) {
        control = '<span class="claimed-tag" data-testid="claimed-tag-' + esc(lead.id) + '">已被 ' + esc(lead.claimedBy) + " 领取</span>";
      } else if (lockLeft > 0) {
        control = '<button type="button" class="btn btn-claim" disabled aria-disabled="true" data-claim-id="' + esc(lead.id) + '">领取</button>' +
          '<span class="claim-hint">原负责人 7 天内不可再领取（剩 ' + lockLeft + " 天）</span>";
      } else if (quotaFull) {
        control = '<button type="button" class="btn btn-claim" disabled aria-disabled="true" data-claim-id="' + esc(lead.id) + '" title="私海已达 80 条上限">领取</button>';
      } else {
        control = '<button type="button" class="btn btn-claim" data-claim-id="' + esc(lead.id) + '">领取</button>';
      }
      return '<tr data-lead-id="' + esc(lead.id) + '" data-testid="public-row-' + esc(lead.id) + '">' +
        '<td><div class="name-cell"><span class="name-text">' + esc(lead.name) + '</span><span class="kind-tag">' + esc(lead.kind) + "</span></div></td>" +
        "<td>" + esc(lead.source) + "</td>" +
        "<td>" + reasonTag(lead.reason) + "</td>" +
        "<td>" + formatDateTime(lead.enteredAt) + "</td>" +
        '<td class="cell-num">' + lead.followers + ' <span class="unit">人</span></td>' +
        '<td class="cell-action">' + control + "</td></tr>";
    }).join("");

    empty.hidden = leads.length > 0;
    table.hidden = leads.length === 0;

    var claimButtons = tbody.querySelectorAll("[data-claim-id]");
    Array.prototype.forEach.call(claimButtons, function (button) {
      button.addEventListener("click", function () {
        claimLead(button.getAttribute("data-claim-id"));
      });
    });
  }

  function reasonTag(reason) {
    var cls = "reason-other";
    if (reason === "超期未跟进") cls = "reason-overdue";
    else if (reason === "主动退回") cls = "reason-voluntary";
    else if (reason === "离职回收") cls = "reason-offboard";
    return '<span class="reason-tag ' + cls + '">' + esc(reason) + "</span>";
  }

  function renderMode() {
    var loading = state.scenario === "loading";
    var error = state.scenario === "error";
    var loadState = el("load-state");
    if (loading || error) {
      el("tab-panel-private").hidden = true;
      el("tab-panel-public").hidden = true;
      loadState.hidden = false;
      loadState.innerHTML = loading ? loadingHTML() : errorHTML();
      if (error) {
        document.querySelector("[data-testid=error-retry]").addEventListener("click", function () {
          setScenario("normal");
          showToast("线索列表已重新加载");
        });
      }
    } else {
      loadState.hidden = true;
      loadState.innerHTML = "";
      el("tab-panel-private").hidden = state.tab !== "private";
      el("tab-panel-public").hidden = state.tab !== "public";
    }
  }

  function loadingHTML() {
    var rows = "";
    for (var i = 0; i < 8; i += 1) {
      rows += '<div class="skeleton-row"><span class="sk sk-name"></span><span class="sk sk-sm"></span><span class="sk sk-sm"></span><span class="sk sk-sm"></span><span class="sk sk-xs"></span><span class="sk sk-xs"></span></div>';
    }
    return '<div class="skeleton-shell" data-testid="loading-skeleton">' +
      '<div class="skeleton-tip">正在加载线索数据...</div>' +
      '<div class="skeleton-toolbar"><span class="sk sk-filter"></span><span class="sk sk-filter"></span><span class="sk sk-filter"></span></div>' +
      '<div class="skeleton-table">' + rows + "</div>" +
      '<p class="skeleton-foot">加载完成后将展示「我的线索」与「公海」标签页。</p>' +
    "</div>";
  }

  function errorHTML() {
    return '<div class="state-error" data-testid="state-error">' +
      '<div class="error-icon" aria-hidden="true">!</div>' +
      "<h3>加载失败</h3>" +
      "<p>线索服务暂时不可用（mock 500），请稍后重试。</p>" +
      '<div class="error-meta">trace: LEAD-LIST-500 · 请求 /api/v1/leads</div>' +
      '<button type="button" class="btn btn-primary" data-testid="error-retry">重新加载</button>' +
    "</div>";
  }

  function updateBatchButton() {
    var ids = selectedIds();
    var button = el("batch-btn");
    button.hidden = state.role !== "supervisor";
    button.disabled = ids.length === 0;
    button.textContent = "批量转移（" + ids.length + "）";
  }

  function selectedIds() {
    return Object.keys(state.selected).filter(function (id) { return state.selected[id]; });
  }

  function syncSelectAll() {
    var all = el("select-all");
    var rows = filteredPrivateLeads();
    var selectedInView = rows.filter(function (lead) { return state.selected[lead.id]; }).length;
    all.checked = rows.length > 0 && selectedInView === rows.length;
    all.indeterminate = selectedInView > 0 && selectedInView < rows.length;
  }

  function setScenario(name) {
    if (SCENARIOS.indexOf(name) < 0) return;
    state.scenario = name;
    state.selected = {};
    syncScenarioData();
    renderAll();
  }

  function setRole(role) {
    state.role = role === "supervisor" ? "supervisor" : "sales";
    state.selected = {};
    renderAll();
  }

  function setTab(tab) {
    state.tab = tab === "public" ? "public" : "private";
    renderTabs();
    renderMode();
  }

  function resetFilters() {
    state.filters = { source: "", stage: "", spaceType: "", createdFrom: "", createdTo: "" };
    syncFilterControls();
    state.selected = {};
    renderAll();
  }

  function showToast(message) {
    var toast = el("toast");
    toast.textContent = message;
    toast.classList.add("is-visible");
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 3600);
  }

  function currentMockNowLabel() {
    return "2026-12-11 20:00";
  }

  function openReturnModal(lead) {
    var options = REASONS.map(function (reason) {
      return '<label class="reason-option" data-testid="return-reason-row-' + reason.code + '">' +
        '<input type="radio" name="return-reason" value="' + reason.code + '" data-testid="return-reason-' + reason.code + '" />' +
        '<span class="reason-copy"><b>' + reason.label + '</b><small>' + reason.desc + "</small></span>" +
      "</label>";
    }).join("");
    el("modal-root").innerHTML = '<div class="modal-mask" id="modal-mask">' +
      '<div class="modal" data-testid="return-modal" role="dialog" aria-modal="true" aria-labelledby="return-modal-title">' +
        '<div class="modal-head"><h3 id="return-modal-title">退回公海</h3><button type="button" class="icon-btn" id="return-x" data-testid="return-x" aria-label="关闭">×</button></div>' +
        '<div class="modal-body">' +
          '<div class="modal-lead"><span class="name-text">' + esc(lead.name) + '</span><span class="kind-tag">' + esc(lead.kind) + '</span><span class="modal-lead-meta">当前负责人 ' + esc(lead.owner) + "</span></div>" +
          '<div class="field-label">退回原因 <span class="required">*</span><span class="field-note">未选择原因时无法提交</span></div>' +
          '<div class="reason-list">' + options + "</div>" +
          '<div class="field-label" for="return-note">备注 <span class="field-note">选填，最多 200 字</span></div>' +
          '<textarea id="return-note" data-testid="return-note" maxlength="200" rows="3" placeholder="可补充退回说明"></textarea>' +
          '<p class="modal-hint">退回后线索进入公海；你作为原负责人 7 天内不可再领取。</p>' +
        "</div>" +
        '<div class="modal-foot">' +
          '<button type="button" class="btn btn-secondary" id="return-cancel" data-testid="return-cancel">取消</button>' +
          '<button type="button" class="btn btn-primary" id="return-submit" data-testid="return-submit" disabled>确认退回</button>' +
        "</div>" +
      "</div></div>";
    bindModalDismiss();
    var submit = el("return-submit");
    var radios = document.querySelectorAll('input[name="return-reason"]');
    Array.prototype.forEach.call(radios, function (radio) {
      radio.addEventListener("change", function () {
        submit.disabled = !document.querySelector('input[name="return-reason"]:checked');
      });
    });
    submit.addEventListener("click", function () {
      var checked = document.querySelector('input[name="return-reason"]:checked');
      if (!checked) return;
      var reason = REASONS.find(function (item) { return item.code === checked.value; });
      doReturn(lead, reason);
    });
    el("return-cancel").addEventListener("click", closeModal);
    el("return-x").addEventListener("click", closeModal);
  }

  function doReturn(lead, reason) {
    state.privateLeads = state.privateLeads.filter(function (item) { return item.id !== lead.id; });
    delete state.selected[lead.id];
    var publicLead = {
      id: "G-" + lead.id,
      name: lead.name,
      kind: lead.kind,
      source: lead.source,
      spaceType: lead.spaceType,
      area: lead.area,
      reason: reason.label,
      reasonCode: reason.code,
      enteredAt: "2026-12-11T20:00:00+08:00",
      followers: 1,
      returnedBy: CURRENT_USER,
      returnedAt: "2026-12-11T20:00:00+08:00"
    };
    state.publicLeads.unshift(publicLead);
    state.tab = "public";
    closeModal();
    renderAll();
    showToast("已退回公海：" + lead.name + "（原因：" + reason.label + "）");
    var row = document.querySelector('[data-testid="public-row-' + publicLead.id + '"]');
    if (row) {
      row.classList.add("row-flash");
      setTimeout(function () { row.classList.remove("row-flash"); }, 2400);
    }
  }

  function claimLead(id) {
    var lead = state.publicLeads.find(function (item) { return item.id === id; });
    if (!lead) return;
    if (isQuotaFull()) {
      showToast("已达私海上限 80 条，暂不可领取新线索");
      return;
    }
    var lockLeft = returnLockDaysLeft(lead);
    if (lockLeft > 0) {
      showToast("原负责人 7 天内不可再领取（剩 " + lockLeft + " 天）");
      return;
    }
    if (lead.claimedBy) {
      openConflictModal(lead);
      return;
    }
    if (state.scenario === "claim-conflict" && lead.id === "G05") {
      lead.claimedBy = "周野";
      lead.claimedAt = "2026-12-11T20:00:00+08:00";
      renderPublic();
      openConflictModal(lead);
      return;
    }
    var now = currentMockNowLabel();
    state.publicLeads = state.publicLeads.filter(function (item) { return item.id !== lead.id; });
    state.privateLeads.unshift({
      id: "C-" + lead.id,
      name: lead.name,
      kind: lead.kind,
      source: lead.source,
      spaceType: lead.spaceType,
      area: lead.area,
      stage: "新线索",
      owner: CURRENT_USER,
      createdAt: "2026-12-11",
      lastFollowAt: null,
      firstFollowDue: "2026-12-12T20:00:00+08:00",
      claimedAt: "2026-12-11T20:00:00+08:00"
    });
    renderAll();
    showToast("领取成功：请在 24 小时内完成首次跟进（截止 2026-12-12 20:00）");
  }

  function openLockModal() {
    var locked = state.publicLeads.filter(function (lead) {
      return !lead.claimedBy && returnLockDaysLeft(lead) > 0;
    });
    var lead = locked.find(function (item) { return item.returnedBy === CURRENT_USER; }) || locked[0] || null;
    if (!lead) {
      showToast("当前没有处于退回锁定期的线索");
      return;
    }
    var left = returnLockDaysLeft(lead);
    var unlockIso = new Date(new Date(lead.returnedAt).getTime() + RETURN_LOCK_DAYS * 86400000).toISOString();
    el("modal-root").innerHTML = '<div class="modal-mask" id="modal-mask">' +
      '<div class="modal modal-sm" data-testid="lock-modal" role="dialog" aria-modal="true" aria-labelledby="lock-title">' +
        '<div class="modal-head"><h3 id="lock-title">退回锁定 · 7 天内不可再领取</h3><button type="button" class="icon-btn" id="lock-x" data-testid="lock-x" aria-label="关闭">×</button></div>' +
        '<div class="modal-body">' +
          '<div class="lock-icon" aria-hidden="true">锁</div>' +
          '<p class="conflict-text">原负责人 <b>' + esc(lead.returnedBy) + '</b> 退回的线索 <b>' + esc(lead.name) + '</b> 处于 7 天锁定期。</p>' +
          '<p class="modal-lead-line">剩余锁定：<b data-testid="lock-days">剩 ' + left + ' 天</b></p>' +
          '<p class="modal-hint">规则：被退回线索的原负责人自退回之日起 7 天内不可再领取。退回时间 ' + formatDateTime(lead.returnedAt) + '，解锁时间 ' + formatDateTime(unlockIso) + '。</p>' +
        "</div>" +
        '<div class="modal-foot modal-foot-end">' +
          '<button type="button" class="btn btn-primary" id="lock-close" data-testid="lock-close">知道了</button>' +
        "</div>" +
      "</div></div>";
    bindModalDismiss();
    el("lock-close").addEventListener("click", closeModal);
    el("lock-x").addEventListener("click", closeModal);
  }

  function openConflictModal(lead) {
    el("modal-root").innerHTML = '<div class="modal-mask" id="modal-mask">' +
      '<div class="modal modal-sm" data-testid="conflict-modal" role="dialog" aria-modal="true" aria-labelledby="conflict-title">' +
        '<div class="modal-head"><h3 id="conflict-title">领取冲突</h3><button type="button" class="icon-btn" data-testid="conflict-x" aria-label="关闭">×</button></div>' +
        '<div class="modal-body">' +
          '<div class="conflict-icon" aria-hidden="true">!</div>' +
          '<p class="conflict-text">该线索已被 <b>' + esc(lead.claimedBy || "周野") + '</b> 领取，你无法重复领取。</p>' +
          '<p class="modal-hint">系统已同步最新归属，该行「领取」按钮会置灰并标记为已被领取。</p>' +
        "</div>" +
        '<div class="modal-foot modal-foot-end">' +
          '<button type="button" class="btn btn-primary" data-testid="conflict-close">知道了</button>' +
        "</div>" +
      "</div></div>";
    bindModalDismiss();
    document.querySelector('[data-testid=conflict-close]').addEventListener("click", function () {
      closeModal();
      renderAll();
    });
    document.querySelector('[data-testid=conflict-x]').addEventListener("click", function () {
      closeModal();
      renderAll();
    });
  }

  function openBatchModal() {
    var ids = selectedIds();
    if (!ids.length) return;
    var targets = SALES.filter(function (name) { return name !== CURRENT_USER; });
    var options = targets.map(function (name) {
      return '<option value="' + esc(name) + '">' + esc(name) + "</option>";
    }).join("");
    el("modal-root").innerHTML = '<div class="modal-mask" id="modal-mask">' +
      '<div class="modal" data-testid="batch-modal" role="dialog" aria-modal="true" aria-labelledby="batch-title">' +
        '<div class="modal-head"><h3 id="batch-title">批量转移线索</h3><button type="button" class="icon-btn" id="batch-x" data-testid="batch-x" aria-label="关闭">×</button></div>' +
        '<div class="modal-body">' +
          '<p class="modal-lead-line">已选择 <b>' + ids.length + '</b> 条线索，转移后将变更负责人，操作记录写入线索动态。</p>' +
          '<div class="field-label" for="batch-target">目标业务员 <span class="required">*</span></div>' +
          '<select id="batch-target" data-testid="batch-target">' + options + "</select>" +
          '<div class="field-label" for="batch-note">备注 <span class="field-note">选填</span></div>' +
          '<textarea id="batch-note" data-testid="batch-note" maxlength="200" rows="3" placeholder="可补充转移说明"></textarea>' +
          '<p class="modal-hint">批量转移仅主管可见；业务员角色下该入口不渲染。</p>' +
        "</div>" +
        '<div class="modal-foot">' +
          '<button type="button" class="btn btn-secondary" id="batch-cancel" data-testid="batch-cancel">取消</button>' +
          '<button type="button" class="btn btn-primary" id="batch-submit" data-testid="batch-submit">确认转移</button>' +
        "</div>" +
      "</div></div>";
    bindModalDismiss();
    el("batch-cancel").addEventListener("click", closeModal);
    el("batch-x").addEventListener("click", closeModal);
    el("batch-submit").addEventListener("click", function () {
      var target = el("batch-target").value;
      var count = 0;
      state.privateLeads.forEach(function (lead) {
        if (state.selected[lead.id]) {
          lead.owner = target;
          count += 1;
        }
      });
      state.selected = {};
      closeModal();
      renderAll();
      showToast("已将 " + count + " 条线索转移给 " + target + "（mock）");
    });
  }

  function bindModalDismiss() {
    var mask = el("modal-mask");
    mask.addEventListener("click", function (event) {
      if (event.target === mask) closeModal();
    });
  }

  function closeModal() {
    el("modal-root").innerHTML = "";
  }

  function renderDemo() {
    var panel = el("demo-panel");
    panel.classList.toggle("is-collapsed", !state.demoOpen);
    el("demo-toggle").textContent = state.demoOpen ? "收起" : "演示控制";
    el("demo-toggle").setAttribute("aria-expanded", state.demoOpen ? "true" : "false");
    var scenarioButtons = document.querySelectorAll("[data-scenario]");
    Array.prototype.forEach.call(scenarioButtons, function (button) {
      button.classList.toggle("is-active", button.getAttribute("data-scenario") === state.scenario);
    });
    var roleButtons = document.querySelectorAll("[data-role]");
    Array.prototype.forEach.call(roleButtons, function (button) {
      button.classList.toggle("is-active", button.getAttribute("data-role") === state.role);
    });
  }

  function renderAll() {
    renderCounts();
    renderQuota();
    renderTabs();
    renderPrivate();
    renderPublic();
    renderMode();
    renderDemo();
  }

  function resetDemo() {
    state.privateLeads = clone(window.PRIVATE_LEADS);
    state.publicLeads = clone(window.PUBLIC_LEADS);
    state.scenario = "normal";
    state.role = "sales";
    state.tab = "private";
    state.filters = { source: "", stage: "", spaceType: "", createdFrom: "", createdTo: "" };
    state.selected = {};
    syncFilterControls();
    closeModal();
    renderAll();
    showToast("演示数据已重置为初始 30 条样例");
  }

  function readUrlState() {
    var params = new URLSearchParams(window.location.search);
    var scenario = params.get("scenario");
    if (scenario && SCENARIOS.indexOf(scenario) >= 0) state.scenario = scenario;
    if (params.get("role") === "supervisor") state.role = "supervisor";
    if (params.get("tab") === "public") state.tab = "public";
    if (params.get("demo") === "open") state.demoOpen = true;
  }

  function bindEvents() {
    el("tab-private").addEventListener("click", function () { setTab("private"); });
    el("tab-public").addEventListener("click", function () { setTab("public"); });

    el("filter-source").addEventListener("change", function () {
      state.filters.source = el("filter-source").value;
      state.selected = {};
      renderAll();
    });
    el("filter-stage").addEventListener("change", function () {
      state.filters.stage = el("filter-stage").value;
      state.selected = {};
      renderAll();
    });
    el("filter-space").addEventListener("change", function () {
      state.filters.spaceType = el("filter-space").value;
      state.selected = {};
      renderAll();
    });
    el("filter-date-from").addEventListener("change", function () {
      state.filters.createdFrom = el("filter-date-from").value;
      state.selected = {};
      renderAll();
    });
    el("filter-date-to").addEventListener("change", function () {
      state.filters.createdTo = el("filter-date-to").value;
      state.selected = {};
      renderAll();
    });
    el("filter-reset").addEventListener("click", resetFilters);

    el("private-empty-action").addEventListener("click", function () {
      if (el("private-empty-action").dataset.action === "goto-public") {
        setTab("public");
      } else {
        resetFilters();
      }
    });
    el("public-refresh").addEventListener("click", function () {
      setScenario("normal");
      showToast("公海列表已刷新");
    });

    el("select-all").addEventListener("change", function () {
      var checked = el("select-all").checked;
      var rows = filteredPrivateLeads();
      rows.forEach(function (lead) {
        if (checked) state.selected[lead.id] = true;
        else delete state.selected[lead.id];
      });
      renderPrivate();
    });
    el("batch-btn").addEventListener("click", openBatchModal);
    el("lock-detail").addEventListener("click", openLockModal);

    el("demo-toggle").addEventListener("click", function () {
      state.demoOpen = !state.demoOpen;
      renderDemo();
      if (state.demoOpen) {
        var first = document.querySelector("[data-scenario]");
        if (first) first.focus();
      }
    });
    var scenarioButtons = document.querySelectorAll("[data-scenario]");
    Array.prototype.forEach.call(scenarioButtons, function (button) {
      button.addEventListener("click", function () {
        setScenario(button.getAttribute("data-scenario"));
      });
    });
    var roleButtons = document.querySelectorAll("[data-role]");
    Array.prototype.forEach.call(roleButtons, function (button) {
      button.addEventListener("click", function () {
        setRole(button.getAttribute("data-role"));
      });
    });
    el("scenario-reset").addEventListener("click", resetDemo);

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeModal();
    });
  }

  function init() {
    readUrlState();
    syncScenarioData();
    initSelects();
    syncFilterControls();
    bindEvents();
    renderAll();
  }

  init();
})();
