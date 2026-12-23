"use strict";
const $ = id => document.getElementById(id);
const {catalog, search, review} = evidence;
const state = {view: "find", zh: false, question: "conversion", query: "", table: null, follow: 1};
const t = (en, zh) => state.zh ? zh : en;
const bi = words => t(...words);
const fmt = n => n.toLocaleString("en-US");
const icons = {
  468: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 6.5h.1M10 6.5h.1M8 13h7M8 16h4"/>',
  553: '<path d="m8 8 12 5-5 2-2 5zM4 3l2 2M10 2v2M2 10h2M16 4l-2 2M4 16l2-2"/>',
  352: '<path d="M5 3h14v18l-3-2-4 2-4-2-3 2zM9 8h6M9 12h6M9 16h2"/>',
  275: '<circle cx="5.5" cy="16" r="4"/><circle cx="18.5" cy="16" r="4"/><path d="m5.5 16 4-8 3 8H5.5m7 0 4-8h-7M7 5h3m8.5 11-3-12H18"/>',
  222: '<path d="M2 9h20L12 3zM5 12v6M10 12v6M14 12v6M19 12v6M3 21h18"/>',
  332: '<path d="M4 3h16v18H4zM8 7h8M8 11h8M8 15h3v2H8zM14 15h2M14 17h2"/>',
  search: '<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  check: '<path d="m5 12 5 5 9-10"/>', miss: '<path d="M5 12h14"/>',
  link: '<path d="M7 17 18 6M8 6h10v10"/>', down: '<path d="m6 9 6 6 6-6"/>'
};
const icon = k => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${icons[k]}</svg>`;
const views = () => ({find: t("Select a table", "选表"), audit: t("Search experiment", "检索对照"), failure: t("Filter failure", "漏筛案例")});
function draw() {
  document.documentElement.lang = t("en", "zh-CN");
  document.title = views()[state.view] + " | Dataset Compass";
  $("language").textContent = t("中文", "English");
  $("language").lang = t("zh-CN", "en");
  $("nav").setAttribute("aria-label", t("Views", "页面"));
  $("nav").innerHTML = Object.entries(views()).map(([v,label]) =>
    `<button data-view="${v}" aria-current="${state.view===v ? "page" : "false"}">${label}</button>`).join("");
  $("footer").innerHTML = `<span>${t("Offline prototype", "离线原型")}</span><span>${state.view === "find" ?
    t("Six reviewed UCI tables. Only publisher links leave this page.", "六份核对过的 UCI 表。只有打开来源链接才会访问外站。") :
    t("Saved observations from 13 December 2026. No live requests.", "2026 年 12 月 13 日的历史记录。未发起实时请求。")}</span>`;
  ({find: finder, audit, failure})[state.view]();
}
function finder() {
  $("main").innerHTML = `
    <div class="question">
      <label for="question">${t("Choose a research question", "选择一个研究问题")}</label>
      <div class="dropdown">
        <h1 aria-hidden="true">${bi(catalog.questions.find(q => q.id === state.question).name)} ${icon("down")}</h1>
        <select id="question">${catalog.questions.map(q => `<option value="${q.id}" ${state.question===q.id?"selected":""}>${bi(q.name)}</option>`).join("")}</select>
      </div>
    </div>
    <div class="workspace">
      <section class="catalog" aria-label="${t("Dataset list", "数据表列表")}">
        <div class="search">${icon("search")}<input id="search" type="search" autocomplete="off" spellcheck="false"
          aria-label="${t("Search six tables by topic, field or UCI ID", "按主题、字段或编号筛选六份表")}"
          placeholder="${t("Topic, field or UCI number", "搜主题、字段或 UCI 编号")}"></div>
        <p class="hint">${t("Search narrows the list. The question sets the score.", "搜索只筛选列表，分数取决于上方问题。")}</p>
        <div class="summary" id="summary" role="status"></div>
        <div id="results"></div>
        <select id="mobile-list" aria-label="${t("Compare tables","切换数据表")}"></select>
      </section>
      <section id="detail" aria-live="polite"></section>
    </div>`;
  $("search").value = state.query;
  renderTables();
}
function renderTables() {
  const question = catalog.questions.find(q => q.id === state.question);
  const results = rankTables(catalog, state.question, state.query);
  const active = results.find(r => r.table.id === state.table) || results[0];
  state.table = active?.table.id || null;
  const n = results.filter(r => r.fits).length;
  $("summary").innerHTML = `<span>${t(results.length + (results.length===1 ? " table" : " tables"), results.length + " 份表")}</span>
    <span>${n ? t(n+" with all required fields", n+" 份字段齐全") : t("No complete match", "没有完整匹配")}</span>`;
  $("results").innerHTML = results.map(({table:d, matched, fits}) =>
    `<button data-table="${d.id}" aria-pressed="${d.id === state.table}">
       ${icon(d.id)}<span>${bi(d.label)}<small>UCI #${d.id} · ${t("One "+d.grain[0]+" per row", "每行一"+d.grain[1])}</small></span>
       <span class="score ${fits ? "yes":""}" aria-label="${t("Required fields found", "已确认所需条件")} ${matched.length}/${question.needs.length}">${matched.length}/${question.needs.length}</span></button>`).join("");
  $("mobile-list").hidden = !active;
  $("mobile-list").innerHTML = results.map(({table:d,matched}) =>
    `<option value="${d.id}" ${d.id===state.table?"selected":""}>${bi(d.label)} · #${d.id} (${matched.length}/${question.needs.length})</option>`).join("");
  if (!active) {
    $("detail").innerHTML = `<h2>${t("No match in these six tables", "这六份表中没有匹配项")}</h2>
      <p>${t("Try a topic such as shopping, a field such as Revenue, or a UCI number such as 553.", "试试商品行为、Revenue 或 553。这里仅检索六份表。")}</p>
      <button class="action" id="clear">${t("See all six tables", "查看全部六份表")}</button>`;
    return;
  }
  const {table:d, matched, fits} = active;
  const best = rankTables(catalog, state.question).find(r => r.fits);
  const decision = fits ? t("How to calculate it", "建议口径") : best ? t("Try a different table", "换一份表") : t("No single table covers this question", "没有一份表满足全部条件");
  const suggestion = fits || !best ? bi(question.method) :
    `<button class="text-action" data-use="${best.table.id}">${bi(best.table.label)} · UCI #${best.table.id} ${icon("link")}</button>`;
  $("detail").innerHTML = `
    <div class="detail-head"><h2>${bi(d.label)}</h2>
      <a href="${d.link}" rel="noreferrer" target="_blank">UCI #${d.id} ${icon("link")}</a></div>
    <div class="original">${d.title}</div>
    <div class="grain">
      <div class="rowglyph" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div><b>${t("One row per "+d.grain[0], "每行一"+d.grain[1])}</b>
      <small>${t(fmt(d.count)+" rows before filtering", "筛选前 "+fmt(d.count)+" 行")}</small></div>
    </div>
    <h3>${t("Fields needed to answer this question", "回答这个问题需要哪些字段")}</h3>
    <ul class="requirements">${question.needs.map(k => {
      const ok = matched.includes(k);
      return `<li><span class="badge ${ok?"yes":"no"}">${icon(ok?"check":"miss")}</span>${bi(catalog.signals[k])}
        <span class="field ${ok?"":"missing"}">${ok ? d.fields[k] : t("Not established", "未满足")}</span></li>`;
    }).join("")}</ul>
    <div class="decision ${fits?"":"warn"}"><h3>${decision}</h3><div>${suggestion}</div></div>
    <p class="caution"><strong>${t("Limit", "局限")}</strong> ${bi(d.note)}</p>
    ${d.id===468 ? `<button class="text-action" data-view="failure">${t("See how a filter changed this sample", "查看一次漏筛如何改变这批样本")}</button>`:""}`;
}

function audit() {
  const a = summarize(search,"original"), b = summarize(search,"expanded");
  const original = search.filter(r => r.mode === "original");
  const rows = original.map(r => [r,search.find(s => s.query === r.query && s.mode === "expanded")]);
  const max = Math.max(...search.map(r => r.candidates));
  const bar = r => `<span class="bars ${r.mode}"><i style="width:${75*r.candidates/max}%"></i>${r.candidates}</span>`;
  const metric = (key, text, end="") => `<tr><th scope="row">${text}</th><td>${a[key]}${end}</td><td>${b[key]}${end}</td></tr>`;
  const fraction = "/"+rows.length;
  $("main").innerHTML = `
    <h1 class="title">${t("Did broader search find useful data?", "扩大搜索，真的能找到有用的数据吗？")}</h1>
    <p class="intro">${t("The earlier prototype searched a local catalogue and Hugging Face. The second setting added related terms and translations to the same eleven queries.", "原版检索本地目录和 Hugging Face。同样的 11 个查询，第二种设置允许用相关词和译词补查。")}</p>
    <div class="study">
      <section><h2>${t("Candidates per query", "每个查询的候选数")}</h2>
        <table class="chart"><thead><tr><th>${t("Query","查询")}</th><th>${t("Original","只用原词")}</th><th>${t("Expanded","允许补查")}</th></tr></thead>
        <tbody>${rows.map(([r,s]) => `<tr class="${!r.candidates&&s.candidates?"gained":""}"><th scope="row">${r.query}</th><td>${bar(r)}</td><td>${bar(s)}</td></tr>`).join("")}</tbody></table>
        <p class="caption">${t("Shading marks searches that previously returned nothing.", "浅蓝底标出原先没有候选、补查后有结果的两项。")}</p></section>
      <section><h2>${t("Two more hits, five more requests", "多两次命中，多五次请求")}</h2>
        <table class="totals"><thead><tr><th>${t("Measure","观察项")}</th><th>${t("Original","原词")}</th><th>${t("Expanded","补查")}</th></tr></thead>
        <tbody>${metric("hits",t("Any candidate","有候选"),fraction)}
        ${metric("supported",t("Evidence in top five","前五项有记录依据"),fraction)}
        ${metric("requests",t("External list requests","外站列表请求"))}</tbody></table>
        <p>${t("A separate review checked for relevant records or preview fields in the first five results. This measures coverage. It cannot tell us how often users chose correctly.", "独立核对前五个结果，至少一项有相关记录或预览字段才算有依据。这能观察覆盖范围，无法推算用户选对表的概率。")}</p>
        <div class="decision"><h3>customer journey</h3>${t("Four new candidates. Three had shopping records and one described news browsing. All came from local hints.", "补查新增四项本地候选。三项有购物记录，另一项是新闻阅读路径。")}</div>
        <div class="decision warn"><h3>${t("用户研究 · User research", "用户研究")}</h3>${t("One title appeared, with no verified columns. I would ask what the user wants to study before suggesting a table.", "只找到一个标题，没有可核验的列。我会先问清研究目标，再推荐数据表。")}</div>
      </section>
    </div>`;
}
function failure() {
  const attempts = review.follow_ups, bad = attempts[1], good = attempts[2];
  const current = attempts[state.follow];
  const base = review.first_turn;
  const applied = current.observed.Revenue === "TRUE", intended = current.intended.Revenue === "TRUE";
  const missed = intended && !applied;
  const who = purchase => purchase ? t("Returning visits with a purchase", "有成交的回访") : t("All returning visits", "全部回访");
  const row = (title, value) => `<div class="applied"><span>${title}</span><b>${value}</b></div>`;
  $("main").innerHTML = `
    <h1 class="title">${t("One character changed the sample", "一个字改变了统计人群")}</h1>
    <p class="intro">${t("Each run started with the same 12,330 shopping visits. Select a follow-up to see which visits the prototype actually counted.", "每次试验都从相同的 12,330 次网购访问开始。选择一种追问，核对系统究竟统计了哪些访问。")}</p>
    <div class="study fail">
      <section><h2>${t("Choose a recorded follow-up", "选择一条历史追问")}</h2>
        <p>${base.zh} ${t("<br>"+base.en,"")}</p>
        <div class="phrases">${attempts.map((v,i)=>`<button data-follow="${i}" aria-pressed="${i===state.follow}"><b lang="zh-CN">${v.zh.replace(/(有|已)成交/,"<mark>$1</mark>成交")}</b>${t("<small>"+v.en+"</small>","")}</button>`).join("")}</div>
        <p class="caption">${t("The two purchase requests mean the same thing. Their execution routes differed, so this comparison cannot isolate a model effect.", "后两种问法都要求成交，但实际执行路径不同，不能把差异单独归因于模型。")}</p></section>
      <section aria-live="polite">
        <h2>${t("What went into the chart", "实际进入图表的数据")}</h2>
        ${row(t("Requested", "要求"),who(intended))}
        ${row(t("Applied", "执行"),who(applied))}
        <div class="observed">
          <strong>${fmt(current.sessions)}</strong> ${t("of "+fmt(base.sessions)+" visits", "次访问，共 "+fmt(base.sessions)+" 次")}
          <div class="track"><div style="width:${current.sessions/base.sessions*100}%"></div></div>
          <b>${current.mean_pages.toFixed(2)}</b> ${t("product pages per visit", "页商品浏览量 / 次访问")}
        </div>
        <div class="decision ${missed?"warn":""}"><h3>${missed?t("Purchase condition lost", "漏掉了成交条件"):t("Filters match the request", "筛选符合要求")}</h3>
          ${missed?t("The chart included "+fmt(bad.sessions-good.sessions)+" extra visits. Applying both conditions gives "+good.mean_pages+" pages per visit.", "多计 "+fmt(bad.sessions-good.sessions)+" 次访问。应用两个条件时，每次访问平均浏览 "+good.mean_pages+" 页。"):
          applied?t("Both VisitorType and Revenue were applied.", "同时筛选了 VisitorType 和 Revenue。"):t("Visitors could leave without buying. This request includes them.", "这次追问包含没有成交的回访。")}</div>
        <p class="caption">${t("Recorded route", "记录的路径")} · ${t(current.route, current.route === "rule fallback" ? "规则回退" : "模型选取字段")} · ${current.runs} ${t(current.runs===1?"run":"runs","次")}</p>
      </section>
    </div>`;
}

$("language").addEventListener("click", () => { state.zh = !state.zh; draw(); });
document.addEventListener("click", event => {
  const btn = event.target.closest("button");
  if (!btn) return;
  const {view, table, use, follow} = btn.dataset;
  if (view) {
    state.view = view;
    draw();
    $("nav").querySelector('[aria-current="page"]').focus({preventScroll:true});
    window.scrollTo(0,0);
  } else if (table || use) {
    state.table = Number(table || use);
    if (use) state.query = $("search").value = "";
    renderTables();
    const focus = window.matchMedia("(max-width: 720px)").matches ?
      $("mobile-list") : $("results").querySelector('[aria-pressed="true"]');
    focus.focus({preventScroll:true});
  } else if (follow !== undefined) {
    state.follow = Number(follow);
    failure();
    $("main").querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  } else if (btn.id === "clear") {
    state.query = $("search").value = "";
    renderTables();
    $("search").focus();
  }
});
document.addEventListener("input", event => {
  if (event.target.id !== "search") return;
  state.query = event.target.value;
  state.table = null;
  renderTables();
});
document.addEventListener("change", event => {
  if (event.target.id === "mobile-list") {
    state.table = Number(event.target.value);
    renderTables();
    return;
  }
  if (event.target.id !== "question") return;
  state.question = event.target.value;
  state.query = "";
  state.table = null;
  finder();
  $("question").focus({preventScroll:true});
});
draw();
