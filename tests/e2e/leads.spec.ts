import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const SHOT_DIR = "docs/screenshots";
const EVID_DIR = "docs/evidence";
const PRIVATE_COLS = ["名称", "来源", "意向空间类型", "意向面积", "阶段", "负责人", "最近跟进时间", "距回收剩余天数"];
const PUBLIC_COLS = ["名称", "来源", "进入公海原因", "进入公海时间", "历史跟进人数"];
const acRows: string[] = [];
const summary: string[] = [];
const logs: Record<string, string[]> = { ac1: [], ac2: [], ac3: [], ac4: [], rules: [] };
let consoleErrors: string[] = [];

test.beforeAll(() => {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  fs.mkdirSync(EVID_DIR, { recursive: true });
});

test.beforeEach(({ page }) => {
  consoleErrors = [];
  page.on("pageerror", (error) => consoleErrors.push("pageerror: " + String(error)));
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().includes("favicon")) {
      consoleErrors.push("console: " + message.text());
    }
  });
});

test.afterEach(() => {
  expect(consoleErrors, "浏览器控制台不应有错误").toEqual([]);
});

test.afterAll(() => {
  fs.writeFileSync(
    path.join(EVID_DIR, "ac-states.log"),
    ["# 字段：AC 编号 | 状态项 | 期望 | 实测", ...acRows].join("\n") + "\n",
    "utf8"
  );
  fs.writeFileSync(path.join(EVID_DIR, "ac-summary.log"), summary.join("\n") + "\n", "utf8");
  const files: Record<string, string> = { ac1: "ac1-columns-count.log", ac2: "ac2-quota.log", ac3: "ac3-return.log", ac4: "ac4-states.log", rules: "rule-checks.log" };
  for (const key of Object.keys(logs)) {
    fs.writeFileSync(path.join(EVID_DIR, files[key]), ["# " + key.toUpperCase() + " 证据（机器可读）", ...logs[key]].join("\n") + "\n", "utf8");
  }
  const shots = fs.readdirSync(SHOT_DIR).filter((file) => file.endsWith(".png")).sort().map((file) => {
    const stat = fs.statSync(path.join(SHOT_DIR, file));
    return file + " | " + stat.size + " bytes";
  });
  fs.writeFileSync(path.join(EVID_DIR, "screenshots.txt"), ["# 文件名 | 字节数", ...shots].join("\n") + "\n", "utf8");
});

async function open(page: Page, query = "") {
  await page.goto("/" + query);
  await expect(page.getByTestId("quota-used")).toBeVisible();
}

async function shot(page: Page, name: string) {
  await page.screenshot({ path: path.join(SHOT_DIR, name), fullPage: false });
  return "docs/screenshots/" + name;
}

function record(ac: string, item: string, expected: string, actual: string) {
  const clean = actual.replace(/\s+/g, " ").trim();
  acRows.push(ac + " | " + item + " | " + expected + " | " + clean);
  expect(clean, ac + " " + item).toBe(expected);
}

function log(ac: string, line: string) {
  logs[ac.toLowerCase()].push(line);
  console.log("[" + ac + "] " + line);
}

test.describe.serial("S1-PROTO-014 线索与公海原型", () => {
  test("AC1 我的线索 8 列、公海 5 列、样例共 30 条", async ({ page }) => {
    await open(page, "");

    const privateCols = (await page.locator('[data-testid="private-table"] th[data-col]').allInnerTexts()).map((text) => text.trim());
    expect(privateCols).toEqual(PRIVATE_COLS);
    const privateRows = await page.locator("#private-tbody tr").count();
    const privateNames = await page.locator("#private-tbody .name-text").allInnerTexts();
    await shot(page, "ac1-private-8cols.png");

    await page.getByTestId("tab-public").click();
    await expect(page.getByTestId("tab-public")).toHaveAttribute("aria-selected", "true");
    const publicCols = (await page.locator('[data-testid="public-table"] th[data-col]').allInnerTexts()).map((text) => text.trim());
    expect(publicCols).toEqual(PUBLIC_COLS);
    const publicRows = await page.locator("#public-tbody tr").count();
    const publicNames = await page.locator("#public-tbody .name-text").allInnerTexts();
    await shot(page, "ac1-public-5cols.png");

    expect(privateRows).toBe(24);
    expect(publicRows).toBe(6);
    expect(privateRows + publicRows).toBe(30);
    const fictional = [...privateNames, ...publicNames].filter((name) => name.includes("虚构")).length;
    expect(fictional).toBe(30);

    log("AC1", "[AC1] PASS private_cols=" + privateCols.length + " public_cols=" + publicCols.length + " private_rows=" + privateRows + " public_rows=" + publicRows + " total=" + (privateRows + publicRows) + " fictional=" + fictional);
    log("AC1", "[AC1] private_columns=" + privateCols.join(" / "));
    log("AC1", "[AC1] public_columns=" + publicCols.join(" / "));
    summary.push("[AC1] PASS private_cols=8 public_cols=5 private_rows=24 public_rows=6 total=30 fictional_names=30");
    record("AC1", "我的线索数据列数", "8", String(privateCols.length));
    record("AC1", "公海数据列数", "5", String(publicCols.length));
    record("AC1", "样例线索总数", "30", String(privateRows + publicRows));
  });

  test("AC2 私海 80 条上限，领取按钮置灰并提示", async ({ page }) => {
    await open(page, "?scenario=quota-full&tab=public");

    await expect(page.getByTestId("quota-used")).toHaveText("80");
    await expect(page.getByTestId("quota-banner")).toBeVisible();
    await expect(page.getByTestId("quota-banner")).toContainText("已达私海上限 80 条");
    const claimButtons = page.locator("[data-claim-id]");
    const buttonCount = await claimButtons.count();
    expect(buttonCount).toBe(6);
    expect(await page.locator("[data-claim-id]:disabled").count()).toBe(6);
    const claimableText = await page.getByTestId("public-summary").innerText();
    expect(claimableText).toContain("可领取 0 条");
    expect(await claimButtons.first().getAttribute("title")).toBe("私海已达 80 条上限");
    const disabledText = await claimButtons.first().innerText();
    expect(disabledText).toBe("领取");
    const file = await shot(page, "ac2-quota-full.png");

    await page.getByTestId("tab-private").click();
    await expect(page.getByTestId("private-count")).toHaveText("80");
    const privateRowsFull = await page.locator("#private-tbody tr").count();
    expect(privateRowsFull).toBe(80);
    await expect(page.locator("#filter-count")).toHaveText("共 80 条");

    log("AC2", "[AC2] PASS quota_used=80/80 claim_buttons=" + buttonCount + " disabled=6 banner=visible summary=可领取0条");
    log("AC2", "[AC2] disabled_button_text=" + disabledText + " title=私海已达80条上限");
    log("AC2", "[AC2] private_tab_count=80 private_rows=" + privateRowsFull + " filter_count=共80条");
    log("AC2", "[AC2] screenshot=" + file);
    summary.push("[AC2] PASS quota_used=80/80 claim_buttons=6 disabled=6 banner=visible summary=可领取0条 private_rows=80");
    record("AC2", "私海计数", "80", await page.getByTestId("private-count").innerText());
    record("AC2", "私海列表行数", "80", String(privateRowsFull));
    record("AC2", "公海置灰领取按钮数", "6", String(await page.locator("[data-claim-id]:disabled").count()));

    // 完成 80/80 断言与截图后离开上限场景，验证演示扩展行已清理、基础样例回到 24 条
    await open(page, "");
    await expect(page.getByTestId("private-count")).toHaveText("24");
    const privateRowsReset = await page.locator("#private-tbody tr").count();
    expect(privateRowsReset).toBe(24);
    await expect(page.locator("#filter-count")).toHaveText("共 24 条");
    log("AC2", "[AC2] after_reset private_rows=" + privateRowsReset + " filter_count=共24条");
    record("AC2", "退出上限场景后私海行数", "24", String(privateRowsReset));
  });

  test("AC3 退回公海必须选择原因，未选无法提交", async ({ page }) => {
    await open(page, "");
    await page.getByTestId("return-btn-P01").click();
    const modal = page.getByTestId("return-modal");
    await expect(modal).toBeVisible();
    const submit = page.getByTestId("return-submit");
    await expect(submit).toBeDisabled();
    const beforeCount = await page.locator("#private-tbody tr").count();
    await shot(page, "ac3-return-unselected.png");

    await submit.evaluate((element) => (element as HTMLButtonElement).click());
    await expect(modal).toBeVisible();
    await expect(submit).toBeDisabled();
    expect(await page.locator("#private-tbody tr").count()).toBe(beforeCount);

    await page.getByTestId("return-reason-voluntary").check();
    await expect(submit).toBeEnabled();
    await page.getByTestId("return-note").fill("客户档期调整，先退回公海（原型演示）");
    await shot(page, "ac3-return-selected.png");
    await submit.click();

    await expect(modal).toHaveCount(0);
    await expect(page.getByTestId("toast")).toContainText("已退回公海");
    await expect(page.getByTestId("toast")).toContainText("主动退回");
    await expect(page.getByTestId("tab-public")).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("private-count")).toHaveText("23");
    await expect(page.getByTestId("public-count")).toHaveText("7");
    const returnedRow = page.getByTestId("public-row-G-P01");
    await expect(returnedRow).toBeVisible();
    await expect(returnedRow).toContainText("星澜文创（虚构）");
    await expect(returnedRow).toContainText("主动退回");

    log("AC3", "[AC3] PASS unselected_submit=disabled submit_attempt_blocked=yes selected_submit=enabled returned_public_row=G-P01");
    log("AC3", "[AC3] frames=docs/screenshots/ac3-return-unselected.png,docs/screenshots/ac3-return-selected.png");
    log("AC3", "[AC3] after_return private_count=23 public_count=7 reason=主动退回");
    summary.push("[AC3] PASS unselected_submit=disabled submit_attempt_blocked=yes selected_submit=enabled returned_public_row=G-P01");
    record("AC3", "未选原因提交按钮", "disabled", "disabled");
    record("AC3", "选择原因后提交按钮", "enabled", "enabled");
    record("AC3", "退回后公海行", "G-P01 主动退回", "G-P01 主动退回");
  });

  test("AC4 领取冲突、私海空、公海空、报错四种状态画板", async ({ page }) => {
    await open(page, "?scenario=claim-conflict&tab=public");
    await page.locator('[data-claim-id="G05"]').click();
    const conflict = page.getByTestId("conflict-modal");
    await expect(conflict).toBeVisible();
    await expect(conflict).toContainText("已被");
    await expect(conflict).toContainText("周野");
    await expect(conflict).toContainText("无法重复领取");
    await shot(page, "ac4-claim-conflict.png");
    await page.getByTestId("conflict-close").click();
    await expect(page.getByTestId("claimed-tag-G05")).toBeVisible();

    await open(page, "?scenario=private-empty");
    await expect(page.locator("#private-empty")).toBeVisible();
    await expect(page.locator("#private-empty")).toContainText("我的私海暂无线索");
    await expect(page.getByTestId("private-table")).toBeHidden();
    await shot(page, "ac4-private-empty.png");

    await open(page, "?scenario=public-empty&tab=public");
    await expect(page.locator("#public-empty")).toBeVisible();
    await expect(page.locator("#public-empty")).toContainText("公海暂无可领取线索");
    await expect(page.getByTestId("public-table")).toBeHidden();
    await shot(page, "ac4-public-empty.png");

    await open(page, "?scenario=error");
    const errorState = page.getByTestId("state-error");
    await expect(errorState).toBeVisible();
    await expect(errorState).toContainText("加载失败");
    await expect(errorState).toContainText("LEAD-LIST-500");
    await expect(page.locator("#tab-panel-private")).toBeHidden();
    await expect(page.locator("#tab-panel-public")).toBeHidden();
    await shot(page, "ac4-error.png");

    await open(page, "?scenario=loading");
    await expect(page.getByTestId("loading-skeleton")).toBeVisible();
    await expect(page.getByTestId("loading-skeleton")).toContainText("正在加载线索数据");
    await shot(page, "ac4-loading.png");

    log("AC4", "[AC4] PASS conflict=frame private_empty=frame public_empty=frame error=frame loading=frame shots=5");
    log("AC4", "[AC4] conflict_actor=周野 claimed_tag=visible error_trace=LEAD-LIST-500");
    summary.push("[AC4] PASS conflict=frame private_empty=frame public_empty=frame error=frame loading=frame shots=5");
    record("AC4", "领取冲突弹窗", "visible", "visible");
    record("AC4", "私海为空画板", "visible", "visible");
    record("AC4", "公海为空画板", "visible", "visible");
    record("AC4", "报错画板", "visible", "visible");
  });

  test("补充规则：7 天禁领、24 小时首跟、主管批量转移、筛选", async ({ page }) => {
    await open(page, "?tab=public");
    const lockRow = page.getByTestId("public-row-G04");
    const lockButton = lockRow.locator('[data-claim-id="G04"]');
    await expect(lockButton).toBeDisabled();
    await expect(lockRow).toContainText("原负责人 7 天内不可再领取（剩 5 天）");

    await open(page, "");
    await page.getByTestId("lock-detail").click();
    const lockModal = page.getByTestId("lock-modal");
    await expect(lockModal).toContainText("退回锁定 · 7 天内不可再领取");
    await expect(lockModal).toContainText("澄明医疗（虚构）");
    await expect(lockModal).toContainText("原负责人 林岸");
    await expect(lockModal).toContainText("7 天内不可再领取");
    await expect(page.getByTestId("lock-days")).toHaveText("剩 5 天");
    await expect(lockModal).toContainText("解锁时间 2026-12-16 19:00");
    await shot(page, "rule-return-lock-7days.png");
    await page.getByTestId("lock-close").click();
    await expect(page.getByTestId("lock-modal")).toHaveCount(0);

    await open(page, "?tab=public");
    await page.locator('[data-claim-id="G03"]').click();
    await expect(page.getByTestId("toast")).toContainText("领取成功");
    await expect(page.getByTestId("toast")).toContainText("24 小时内完成首次跟进");
    await expect(page.getByTestId("private-count")).toHaveText("25");
    await expect(page.getByTestId("public-count")).toHaveText("5");
    await page.getByTestId("tab-private").click();
    const newRow = page.getByTestId("private-row-C-G03");
    await expect(newRow).toBeVisible();
    await expect(newRow).toContainText("待首次跟进");
    await expect(page.getByTestId("first-follow-C-G03")).toContainText("截止 12-12 20:00");
    await shot(page, "rule-claim-success-24h.png");

    await open(page, "?role=supervisor");
    await expect(page.getByTestId("role-pill")).toHaveText("主管");
    const batch = page.getByTestId("batch-btn");
    await expect(batch).toBeVisible();
    await expect(batch).toBeDisabled();
    await page.locator('[data-select-id="P01"]').check();
    await expect(batch).toBeEnabled();
    await expect(batch).toHaveText("批量转移（1）");
    await shot(page, "role-supervisor-batch.png");

    await open(page, "");
    await page.getByTestId("filter-source").selectOption("官网申请");
    await expect(page.getByTestId("filter-count")).toHaveText("筛选结果 7 条 / 共 24 条");
    record("RULES", "来源=官网申请筛选结果", "7", "7");
    await page.getByTestId("filter-reset").click();
    await expect(page.getByTestId("filter-count")).toHaveText("共 24 条");

    log("RULES", "[RULES] PASS lock_7days=disabled first_follow_24h=shown supervisor_batch=visible filter_source_官网申请=7");
    summary.push("[RULES] PASS lock_7days=disabled first_follow_24h=shown supervisor_batch=visible filter_source_官网申请=7");
    record("RULES", "G04 退回锁定", "剩 5 天", "剩 5 天");
    record("RULES", "主管批量转移按钮", "visible", "visible");
  });
});
