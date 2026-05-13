const PLAN_START = "2026-05-13";
const EXAM_DATE = "2026-06-13";
const STORAGE_KEY = "cet6-listening-reading-checkins-v1";
const VOCAB_STORAGE_KEY = "cet6-vocab-v1";
const REASONS = ["没听清", "连读弱读", "定位慢", "词不认识", "干扰项", "主旨判断错", "时间不够", "粗心"];
const WEAKNESS_ADVICE = {
  没听清: "明天把六级错题音频回听 3 遍，先听关键词，再对照原文标出漏听处。",
  连读弱读: "明天选 5 句六级听力原文做跟读，重点模仿连读、弱读和停顿。",
  定位慢: "明天做 2 组限时定位，只记录题干关键词和原文定位句。",
  词不认识: "明天把真题生词加入单词本，并先复习状态为新词和复习中的词。",
  干扰项: "明天每道错题写出原文证据，用证据排除 1 个干扰项。",
  主旨判断错: "明天阅读和听力各练 1 组六级主旨题，先写一句话概括再看选项。",
  时间不够: "明天做限时训练，阅读每题先设定位时间上限，超时立即跳过。",
  粗心: "明天复盘时单独检查题号、否定词、转折词和选项细节。",
};

const $ = (selector) => document.querySelector(selector);

const elements = {
  daysLeft: $("#daysLeft"),
  completionRate: $("#completionRate"),
  avgAccuracy: $("#avgAccuracy"),
  phaseLabel: $("#phaseLabel"),
  dayTitle: $("#dayTitle"),
  dayFocus: $("#dayFocus"),
  tomorrowHint: $("#tomorrowHint"),
  dateInput: $("#dateInput"),
  completedInput: $("#completedInput"),
  listeningMaterialInput: $("#listeningMaterialInput"),
  listeningAccuracyInput: $("#listeningAccuracyInput"),
  readingMaterialInput: $("#readingMaterialInput"),
  readingAccuracyInput: $("#readingAccuracyInput"),
  reviewInput: $("#reviewInput"),
  reasonTags: $("#reasonTags"),
  form: $("#checkinForm"),
  planList: $("#planList"),
  recordsBody: $("#recordsBody"),
  listeningAvg: $("#listeningAvg"),
  readingAvg: $("#readingAvg"),
  streakCount: $("#streakCount"),
  chart: $("#accuracyChart"),
  useTodayBtn: $("#useTodayBtn"),
  clearFormBtn: $("#clearFormBtn"),
  exportBtn: $("#exportBtn"),
  importInput: $("#importInput"),
  resetBtn: $("#resetBtn"),
  weaknessRange: $("#weaknessRange"),
  weaknessList: $("#weaknessList"),
  vocabDueCount: $("#vocabDueCount"),
  vocabForm: $("#vocabForm"),
  vocabWordInput: $("#vocabWordInput"),
  vocabMeaningInput: $("#vocabMeaningInput"),
  vocabSourceInput: $("#vocabSourceInput"),
  vocabNoteInput: $("#vocabNoteInput"),
  vocabStatusInput: $("#vocabStatusInput"),
  clearVocabFormBtn: $("#clearVocabFormBtn"),
  exportVocabBtn: $("#exportVocabBtn"),
  vocabBody: $("#vocabBody"),
};

let records = loadRecords();
let vocab = loadVocab();
let editingVocabId = null;

function parseDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(value, days) {
  const date = parseDate(value);
  date.setDate(date.getDate() + days);
  return formatDate(date);
}

function daysBetween(from, to) {
  const oneDay = 24 * 60 * 60 * 1000;
  return Math.ceil((parseDate(to) - parseDate(from)) / oneDay);
}

function todayString() {
  return formatDate(new Date());
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function getPlanDay(dateValue) {
  return clamp(daysBetween(PLAN_START, dateValue) + 1, 1, 31);
}

function getPhase(day) {
  if (day <= 7) return "诊断和建节奏";
  if (day <= 21) return "专项提分";
  if (day <= 28) return "整套模拟";
  return "考前降负荷";
}

function getFocus(day) {
  if (day <= 7) {
    return day % 3 === 0
      ? "回看前两天错题，确认最弱题型和常错原因。"
      : "做近年六级真题听力和阅读，记录当前正确率。";
  }
  if (day <= 21) {
    return day % 2 === 0
      ? "听力精听 1 个六级长对话/讲座，阅读限时 1 组，重点压定位速度。"
      : "复盘错题并重做同类题，固定错误原因。";
  }
  if (day <= 28) {
    return [22, 24, 27].includes(day)
      ? "按六级考试节奏做一套完整真题，记录听力和阅读波动。"
      : "拆解六级整套模拟的错题，只补最影响分数的问题。";
  }
  return "降低新题量，回看错题表、六级高频表达、长难句和听力关键词。";
}

function planDate(day) {
  return addDays(PLAN_START, day - 1);
}

function loadRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveRecords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function loadVocab() {
  try {
    const raw = localStorage.getItem(VOCAB_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveVocab() {
  localStorage.setItem(VOCAB_STORAGE_KEY, JSON.stringify(vocab));
}

function createReasonTags() {
  elements.reasonTags.innerHTML = REASONS.map(
    (reason) => `
      <label>
        <input type="checkbox" name="reasons" value="${reason}" />
        ${reason}
      </label>
    `
  ).join("");
}

function setToday() {
  const today = todayString();
  const boundedToday = today < PLAN_START ? PLAN_START : today > EXAM_DATE ? EXAM_DATE : today;
  elements.dateInput.value = boundedToday;
  loadRecordIntoForm(boundedToday);
  renderToday(boundedToday);
  renderWeakness();
  renderPlan();
}

function clearForm(keepDate = true) {
  const currentDate = elements.dateInput.value;
  elements.form.reset();
  if (keepDate) elements.dateInput.value = currentDate || todayString();
  document.querySelectorAll('input[name="reasons"]').forEach((input) => {
    input.checked = false;
  });
}

function selectedReasons() {
  return Array.from(document.querySelectorAll('input[name="reasons"]:checked')).map((input) => input.value);
}

function setSelectedReasons(reasons) {
  document.querySelectorAll('input[name="reasons"]').forEach((input) => {
    input.checked = reasons.includes(input.value);
  });
}

function numberOrNull(value) {
  if (value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? clamp(number, 0, 100) : null;
}

function handleSubmit(event) {
  event.preventDefault();
  const record = {
    date: elements.dateInput.value,
    listeningMaterial: elements.listeningMaterialInput.value.trim(),
    listeningAccuracy: numberOrNull(elements.listeningAccuracyInput.value),
    readingMaterial: elements.readingMaterialInput.value.trim(),
    readingAccuracy: numberOrNull(elements.readingAccuracyInput.value),
    reasons: selectedReasons(),
    review: elements.reviewInput.value.trim(),
    completed: elements.completedInput.value,
    updatedAt: new Date().toISOString(),
  };

  records = records.filter((item) => item.date !== record.date).concat(record);
  records.sort((a, b) => a.date.localeCompare(b.date));
  saveRecords();
  render();
}

function loadRecordIntoForm(dateValue) {
  clearForm(false);
  elements.dateInput.value = dateValue;
  const record = records.find((item) => item.date === dateValue);
  if (!record) return;
  elements.listeningMaterialInput.value = record.listeningMaterial || "";
  elements.listeningAccuracyInput.value = record.listeningAccuracy ?? "";
  elements.readingMaterialInput.value = record.readingMaterial || "";
  elements.readingAccuracyInput.value = record.readingAccuracy ?? "";
  elements.reviewInput.value = record.review || "";
  elements.completedInput.value = record.completed || "yes";
  setSelectedReasons(record.reasons || []);
}

function deleteRecord(dateValue) {
  records = records.filter((item) => item.date !== dateValue);
  saveRecords();
  render();
  if (elements.dateInput.value === dateValue) clearForm(true);
}

function average(values) {
  const valid = values.filter((value) => typeof value === "number");
  if (!valid.length) return null;
  return Math.round(valid.reduce((sum, value) => sum + value, 0) / valid.length);
}

function formatPercent(value) {
  return typeof value === "number" ? `${value}%` : "--";
}

function completionStreak() {
  let streak = 0;
  for (let day = getPlanDay(todayString()); day >= 1; day -= 1) {
    const record = records.find((item) => item.date === planDate(day));
    if (!record || record.completed !== "yes") break;
    streak += 1;
  }
  return streak;
}

function generateTomorrowPlan(record) {
  if (!record) {
    return "默认 90 分钟：六级听力 35 分钟、阅读 35 分钟、复盘 15 分钟、真题词汇 5 分钟。";
  }

  const suggestions = [];
  const listening = record.listeningAccuracy;
  const reading = record.readingAccuracy;
  const reasons = record.reasons || [];
  const hasReason = (reason) => reasons.includes(reason);

  if (typeof listening === "number" && typeof reading === "number" && listening > 80 && reading > 80) {
    suggestions.push("听力和阅读都高于 80%，明天保持 90 分钟节奏，可做一组六级整套限时训练。");
  } else {
    if (
      typeof listening === "number" &&
      (listening < 70 || (typeof reading === "number" && listening + 10 < reading))
    ) {
      suggestions.push("优先六级听力精听，回听长对话、听力篇章或讲座错题音频，并标出关键词、转折词和漏听句。");
    }
    if (
      typeof reading === "number" &&
      (reading < 70 || (typeof listening === "number" && reading + 10 < listening))
    ) {
      suggestions.push("优先六级阅读限时训练，记录题干关键词、定位句、长难句和干扰项依据。");
    }
  }

  if (hasReason("没听清") || hasReason("连读弱读")) {
    suggestions.push("加 10 分钟回听跟读，专门处理没听清、连读和弱读。");
  }
  if (hasReason("定位慢") || hasReason("时间不够")) {
    suggestions.push("阅读加限时定位训练，每题先找定位句，超时先跳过。");
  }
  if (hasReason("词不认识")) {
    suggestions.push("把今天六级真题生词加入单词本，明天先复习新词和复习中的词。");
  }
  if (hasReason("干扰项") || hasReason("主旨判断错")) {
    suggestions.push("复盘时每道错题写一句原文证据，用证据排除选项。");
  }

  if (!suggestions.length) {
    suggestions.push("明天按原 90 分钟六级计划推进，重点把今天错题再做一遍。");
  }

  return [...new Set(suggestions)].join(" ");
}

function renderToday(dateValue = elements.dateInput.value || todayString()) {
  const day = getPlanDay(dateValue);
  const record = records.find((item) => item.date === dateValue);
  const automaticPlan = generateTomorrowPlan(record);

  elements.phaseLabel.textContent = getPhase(day);
  elements.dayTitle.textContent = `第 ${day} 天`;
  elements.dayFocus.textContent = getFocus(day);
  elements.tomorrowHint.textContent = record?.review
    ? `自动建议：${automaticPlan} 手动记录：${record.review}`
    : automaticPlan;
}

function renderMetrics() {
  const today = todayString();
  elements.daysLeft.textContent = Math.max(0, daysBetween(today, EXAM_DATE));

  const completed = records.filter((item) => item.completed === "yes").length;
  elements.completionRate.textContent = `${Math.round((completed / 31) * 100)}%`;

  const listening = average(records.map((item) => item.listeningAccuracy));
  const reading = average(records.map((item) => item.readingAccuracy));
  const combined = average([listening, reading]);

  elements.avgAccuracy.textContent = formatPercent(combined);
  elements.listeningAvg.textContent = formatPercent(listening);
  elements.readingAvg.textContent = formatPercent(reading);
  elements.streakCount.textContent = completionStreak();
}

function renderWeakness() {
  const endDate = elements.dateInput.value || todayString();
  const startDate = addDays(endDate, -6);
  const windowRecords = records.filter((record) => record.date >= startDate && record.date <= endDate);
  const counts = new Map();
  let total = 0;

  windowRecords.forEach((record) => {
    (record.reasons || []).forEach((reason) => {
      counts.set(reason, (counts.get(reason) || 0) + 1);
      total += 1;
    });
  });

  elements.weaknessRange.textContent = `${startDate.slice(5)} 至 ${endDate.slice(5)}`;

  const topReasons = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-CN"))
    .slice(0, 3);

  if (!topReasons.length) {
    elements.weaknessList.innerHTML =
      '<p class="empty-state">最近 7 天还没有错因标签。保存每日记录时勾选错因后，这里会自动诊断主要弱点。</p>';
    return;
  }

  elements.weaknessList.innerHTML = topReasons.map(([reason, count]) => {
    const percent = Math.round((count / total) * 100);
    const advice = WEAKNESS_ADVICE[reason] || "明天把这类错题集中复盘，写清楚错因和原文证据。";
    return `
      <article class="weakness-item">
        <strong>${escapeHtml(reason)}</strong>
        <span>${count} 次 · ${percent}%</span>
        <p>${escapeHtml(advice)}</p>
      </article>
    `;
  }).join("");
}

function renderPlan() {
  const activeDay = getPlanDay(elements.dateInput.value || todayString());
  elements.planList.innerHTML = Array.from({ length: 31 }, (_, index) => {
    const day = index + 1;
    const date = planDate(day);
    const record = records.find((item) => item.date === date);
    const classes = ["plan-day"];
    if (record?.completed === "yes") classes.push("done");
    if (day === activeDay) classes.push("active");

    return `
      <button class="${classes.join(" ")}" type="button" data-date="${date}">
        <strong>第 ${day} 天 · ${date.slice(5)}</strong>
        <span>${getPhase(day)}</span>
        <p>${getFocus(day)}</p>
      </button>
    `;
  }).join("");
}

function renderRecords() {
  if (!records.length) {
    elements.recordsBody.innerHTML = '<tr><td colspan="6" class="empty-row">还没有记录。先保存今天的六级听力和阅读结果。</td></tr>';
    return;
  }

  elements.recordsBody.innerHTML = [...records].reverse().map((record) => {
    const listeningScore = typeof record.listeningAccuracy === "number" ? ` · ${record.listeningAccuracy}%` : "";
    const readingScore = typeof record.readingAccuracy === "number" ? ` · ${record.readingAccuracy}%` : "";
    const listening = `${record.listeningMaterial || "未填"}${listeningScore}`;
    const reading = `${record.readingMaterial || "未填"}${readingScore}`;
    const completedLabel = { yes: "完成", partial: "部分", no: "未完成" }[record.completed] || "完成";
    return `
      <tr>
        <td>${record.date}</td>
        <td>${escapeHtml(listening)}</td>
        <td>${escapeHtml(reading)}</td>
        <td>${escapeHtml((record.reasons || []).join("、") || "无")}</td>
        <td>${completedLabel}</td>
        <td>
          <button type="button" class="table-action" data-edit="${record.date}">编辑</button>
          <button type="button" class="table-action" data-delete="${record.date}">删除</button>
        </td>
      </tr>
    `;
  }).join("");
}

function vocabId() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `vocab-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function clearVocabForm() {
  editingVocabId = null;
  elements.vocabForm.reset();
  elements.vocabStatusInput.value = "新词";
  elements.vocabForm.querySelector('button[type="submit"]').textContent = "保存单词";
}

function handleVocabSubmit(event) {
  event.preventDefault();
  const now = new Date().toISOString();
  const word = elements.vocabWordInput.value.trim();
  if (!word) return;

  const entry = {
    id: editingVocabId || vocabId(),
    word,
    meaning: elements.vocabMeaningInput.value.trim(),
    source: elements.vocabSourceInput.value.trim(),
    note: elements.vocabNoteInput.value.trim(),
    status: elements.vocabStatusInput.value,
    createdAt: editingVocabId ? vocab.find((item) => item.id === editingVocabId)?.createdAt || now : now,
    updatedAt: now,
  };

  vocab = vocab.filter((item) => item.id !== entry.id).concat(entry);
  saveVocab();
  clearVocabForm();
  renderVocab();
}

function loadVocabIntoForm(id) {
  const entry = vocab.find((item) => item.id === id);
  if (!entry) return;
  editingVocabId = id;
  elements.vocabWordInput.value = entry.word || "";
  elements.vocabMeaningInput.value = entry.meaning || "";
  elements.vocabSourceInput.value = entry.source || "";
  elements.vocabNoteInput.value = entry.note || "";
  elements.vocabStatusInput.value = entry.status || "新词";
  elements.vocabForm.querySelector('button[type="submit"]').textContent = "更新单词";
}

function deleteVocab(id) {
  vocab = vocab.filter((item) => item.id !== id);
  saveVocab();
  if (editingVocabId === id) clearVocabForm();
  renderVocab();
}

function updateVocabStatus(id, status) {
  const now = new Date().toISOString();
  vocab = vocab.map((item) => (item.id === id ? { ...item, status, updatedAt: now } : item));
  saveVocab();
  renderVocab();
}

function statusClass(status) {
  if (status === "已掌握") return "status-mastered";
  if (status === "复习中") return "status-review";
  return "status-new";
}

function renderVocab() {
  const dueCount = vocab.filter((item) => item.status !== "已掌握").length;
  elements.vocabDueCount.textContent = dueCount;

  if (!vocab.length) {
    elements.vocabBody.innerHTML = '<tr><td colspan="5" class="empty-row">还没有生词。遇到“词不认识”的错因时，把六级真题词汇加到这里。</td></tr>';
    return;
  }

  const rank = { 新词: 0, 复习中: 1, 已掌握: 2 };
  const sorted = [...vocab].sort((a, b) => {
    const statusDiff = (rank[a.status] ?? 3) - (rank[b.status] ?? 3);
    if (statusDiff) return statusDiff;
    return (b.updatedAt || "").localeCompare(a.updatedAt || "");
  });

  elements.vocabBody.innerHTML = sorted.map((entry) => {
    const note = entry.note ? `<p class="cell-note">${escapeHtml(entry.note)}</p>` : "";
    return `
      <tr>
        <td><strong>${escapeHtml(entry.word)}</strong></td>
        <td>${escapeHtml(entry.meaning || "未填")}${note}</td>
        <td>${escapeHtml(entry.source || "未填")}</td>
        <td>
          <span class="status-pill ${statusClass(entry.status)}">${escapeHtml(entry.status || "新词")}</span>
          <select class="status-select" data-vocab-status="${entry.id}" aria-label="修改 ${escapeHtml(entry.word)} 的复习状态">
            <option value="新词" ${entry.status === "新词" ? "selected" : ""}>新词</option>
            <option value="复习中" ${entry.status === "复习中" ? "selected" : ""}>复习中</option>
            <option value="已掌握" ${entry.status === "已掌握" ? "selected" : ""}>已掌握</option>
          </select>
        </td>
        <td>
          <button type="button" class="table-action" data-vocab-edit="${entry.id}">编辑</button>
          <button type="button" class="table-action" data-vocab-delete="${entry.id}">删除</button>
        </td>
      </tr>
    `;
  }).join("");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderChart() {
  const points = records
    .filter((item) => typeof item.listeningAccuracy === "number" || typeof item.readingAccuracy === "number")
    .sort((a, b) => a.date.localeCompare(b.date));

  const width = 640;
  const height = 260;
  const pad = 34;
  const chartWidth = width - pad * 2;
  const chartHeight = height - pad * 2;

  const axis = `
    <line x1="${pad}" y1="${height - pad}" x2="${width - pad}" y2="${height - pad}" stroke="#cfd8d3" />
    <line x1="${pad}" y1="${pad}" x2="${pad}" y2="${height - pad}" stroke="#cfd8d3" />
    <text x="12" y="${pad + 4}" font-size="12" fill="#66736d">100%</text>
    <text x="18" y="${height - pad + 4}" font-size="12" fill="#66736d">0%</text>
  `;

  if (points.length < 2) {
    elements.chart.innerHTML = `${axis}<text x="320" y="132" text-anchor="middle" fill="#66736d">保存至少 2 天数据后显示趋势</text>`;
    return;
  }

  const xFor = (index) => pad + (index / (points.length - 1)) * chartWidth;
  const yFor = (value) => height - pad - (value / 100) * chartHeight;
  const lineFor = (key) =>
    points
      .map((item, index) => {
        const value = item[key];
        return typeof value === "number" ? `${xFor(index)},${yFor(value)}` : null;
      })
      .filter(Boolean)
      .join(" ");

  const dotsFor = (key, color) =>
    points
      .map((item, index) => {
        const value = item[key];
        if (typeof value !== "number") return "";
        return `<circle cx="${xFor(index)}" cy="${yFor(value)}" r="4" fill="${color}"><title>${item.date}: ${value}%</title></circle>`;
      })
      .join("");

  elements.chart.innerHTML = `
    ${axis}
    <polyline fill="none" stroke="#0b7a75" stroke-width="3" points="${lineFor("listeningAccuracy")}" />
    <polyline fill="none" stroke="#c45a3d" stroke-width="3" points="${lineFor("readingAccuracy")}" />
    ${dotsFor("listeningAccuracy", "#0b7a75")}
    ${dotsFor("readingAccuracy", "#c45a3d")}
  `;
}

function exportCsv() {
  const header = ["日期", "听力材料/年份", "听力正确率", "阅读材料/年份", "阅读正确率", "今日错因标签", "明日复盘内容", "是否完成90分钟"];
  const rows = records.map((record) => [
    record.date,
    record.listeningMaterial || "",
    record.listeningAccuracy ?? "",
    record.readingMaterial || "",
    record.readingAccuracy ?? "",
    (record.reasons || []).join("、"),
    record.review || "",
    record.completed || "",
  ]);
  const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
  const blob = new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "cet6-checkins.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function exportVocabCsv() {
  const header = ["单词", "释义", "来源材料", "例句/备注", "复习状态", "创建时间", "更新时间"];
  const rows = vocab.map((entry) => [
    entry.word || "",
    entry.meaning || "",
    entry.source || "",
    entry.note || "",
    entry.status || "新词",
    entry.createdAt || "",
    entry.updatedAt || "",
  ]);
  const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
  const blob = new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "cet6-vocab.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function csvCell(value) {
  const text = String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

function parseCsv(text) {
  const rows = [];
  let current = "";
  let row = [];
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (char === '"' && quoted && next === '"') {
      current += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(current);
      current = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(current);
      if (row.some((cell) => cell !== "")) rows.push(row);
      row = [];
      current = "";
    } else {
      current += char;
    }
  }
  row.push(current);
  if (row.some((cell) => cell !== "")) rows.push(row);
  return rows;
}

async function importCsv(file) {
  const text = await file.text();
  const rows = parseCsv(text.replace(/^\ufeff/, ""));
  const imported = rows.slice(1).map((row) => ({
    date: row[0],
    listeningMaterial: row[1] || "",
    listeningAccuracy: numberOrNull(row[2] || ""),
    readingMaterial: row[3] || "",
    readingAccuracy: numberOrNull(row[4] || ""),
    reasons: row[5] ? row[5].split("、").filter(Boolean) : [],
    review: row[6] || "",
    completed: row[7] || "yes",
    updatedAt: new Date().toISOString(),
  })).filter((record) => /^\d{4}-\d{2}-\d{2}$/.test(record.date));

  const byDate = new Map(records.map((record) => [record.date, record]));
  imported.forEach((record) => byDate.set(record.date, record));
  records = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  saveRecords();
  render();
}

function render() {
  renderToday(elements.dateInput.value || todayString());
  renderMetrics();
  renderWeakness();
  renderPlan();
  renderRecords();
  renderVocab();
  renderChart();
}

createReasonTags();
setToday();
render();

elements.form.addEventListener("submit", handleSubmit);
elements.vocabForm.addEventListener("submit", handleVocabSubmit);
elements.useTodayBtn.addEventListener("click", setToday);
elements.clearFormBtn.addEventListener("click", () => clearForm(true));
elements.clearVocabFormBtn.addEventListener("click", clearVocabForm);
elements.exportBtn.addEventListener("click", exportCsv);
elements.exportVocabBtn.addEventListener("click", exportVocabCsv);
elements.resetBtn.addEventListener("click", () => {
  if (!confirm("确定要清空所有打卡数据吗？")) return;
  records = [];
  saveRecords();
  clearForm(true);
  render();
});
elements.dateInput.addEventListener("change", () => {
  loadRecordIntoForm(elements.dateInput.value);
  renderToday(elements.dateInput.value);
  renderWeakness();
  renderPlan();
});
elements.importInput.addEventListener("change", (event) => {
  const [file] = event.target.files;
  if (file) importCsv(file);
  event.target.value = "";
});
elements.planList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-date]");
  if (!button) return;
  const dateValue = button.dataset.date;
  loadRecordIntoForm(dateValue);
  renderToday(dateValue);
  renderWeakness();
  renderPlan();
});
elements.vocabBody.addEventListener("click", (event) => {
  const editId = event.target.dataset.vocabEdit;
  const deleteId = event.target.dataset.vocabDelete;
  if (editId) loadVocabIntoForm(editId);
  if (deleteId && confirm("删除这个单词？")) deleteVocab(deleteId);
});
elements.vocabBody.addEventListener("change", (event) => {
  const id = event.target.dataset.vocabStatus;
  if (id) updateVocabStatus(id, event.target.value);
});
elements.recordsBody.addEventListener("click", (event) => {
  const editDate = event.target.dataset.edit;
  const deleteDate = event.target.dataset.delete;
  if (editDate) {
    loadRecordIntoForm(editDate);
    renderToday(editDate);
    renderWeakness();
    renderPlan();
  }
  if (deleteDate && confirm(`删除 ${deleteDate} 的记录？`)) deleteRecord(deleteDate);
});
