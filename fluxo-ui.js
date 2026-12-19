"use strict";

const core = globalThis.MyToolsFlow;
const byId = (id) => document.getElementById(id);
const value = (id) => byId(id).value.trim();
const lines = (id) => value(id).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
const pretty = (object) => JSON.stringify(object, null, 2);
let flow = null;
let dirty = false;

function message(text) { byId("message").textContent = text; }
function run(action) {
  try { action(); }
  catch (error) { message(error.message); }
}
function option(select, value, label) {
  const item = document.createElement("option");
  item.value = value;
  item.textContent = label;
  select.appendChild(item);
}
function updateActions() {
  const select = byId("action");
  select.replaceChildren();
  for (const action of core.ACTIONS[value("entry")]) {
    option(select, action, core.ACTION_LABELS[action]);
  }
}
function updateRoute() {
  const area = byId("route-stages");
  area.replaceChildren();
  const first = core.STAGES.findIndex((stage) => stage.id === value("entry"));
  byId("route-options").hidden = value("mode") === "single";
  for (const [index, stage] of core.STAGES.entries()) {
    if (index < first) continue;
    const choice = document.createElement("div");
    choice.className = "route-choice";
    const label = document.createElement("label");
    const check = document.createElement("input");
    check.type = "checkbox";
    check.value = stage.id;
    check.checked = true;
    check.disabled = index === first;
    label.appendChild(check);
    label.appendChild(document.createTextNode(stage.tool));
    choice.appendChild(label);
    if (index !== first) {
      const action = document.createElement("select");
      action.dataset.stageAction = stage.id;
      action.setAttribute("aria-label", "Ação de " + stage.tool);
      for (const name of core.ACTIONS[stage.id]) option(action, name, core.ACTION_LABELS[name]);
      check.addEventListener("change", () => { action.disabled = !check.checked; });
      choice.appendChild(action);
    }
    area.appendChild(choice);
  }
}
for (const stage of core.STAGES) option(byId("entry"), stage.id, stage.tool);
for (const stage of core.STAGES) {
  const label = document.createElement("label");
  const input = document.createElement("input");
  input.id = "tool-path-" + stage.id;
  input.placeholder = "Pasta padrão";
  label.appendChild(document.createTextNode(stage.tool));
  label.appendChild(input);
  byId("tool-path-fields").appendChild(label);
}
byId("entry").addEventListener("change", () => { updateActions(); updateRoute(); });
byId("mode").addEventListener("change", updateRoute);
updateActions();
updateRoute();

function fileName() {
  const name = core.relativePath(value("flow-name"), "Nome do fluxo");
  if (name.includes("/") || !name.toLowerCase().endsWith(".json")) {
    throw new Error("Use um nome de arquivo JSON sem pastas.");
  }
  return name;
}
function toolConfig() {
  const toolPaths = {};
  for (const stage of core.STAGES) {
    const location = value("tool-path-" + stage.id);
    if (location) toolPaths[stage.tool] = location;
  }
  return core.validateToolConfig({ version: 1, toolPaths });
}
function downloadJson(name, data) {
  const url = URL.createObjectURL(new Blob([pretty(data) + "\n"], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
byId("tool-config-file").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const config = core.validateToolConfig(JSON.parse(await file.text()));
    for (const stage of core.STAGES) byId("tool-path-" + stage.id).value = config.toolPaths[stage.tool] || "";
    message("Configuração local carregada.");
  } catch (error) { message(error.message); }
  finally { event.target.value = ""; }
});
byId("export-config").addEventListener("click", () => run(() => {
  downloadJson("mytools.local.json", toolConfig());
  message("Salve mytools.local.json na pasta do MyTools para a CLI.");
}));
function localRoot() {
  if (location.protocol !== "file:") throw new Error("Abra o MyTools pela instalação local.");
  const url = new URL(".", location.href);
  let root = decodeURIComponent(url.pathname);
  if (/^\/[A-Za-z]:\//.test(root)) root = root.slice(1).replaceAll("/", "\\");
  if (url.host) root = "\\\\" + url.host + root.replaceAll("/", "\\");
  return root.replace(/[\\/]+$/, "") || "/";
}
function join(root, child) {
  const sep = /^[A-Za-z]:|^\\\\/.test(root) ? "\\" : "/";
  return root.replace(/[\\/]+$/, "") + sep + child.replaceAll("/", sep);
}
function render() {
  byId("progress").hidden = !flow;
  byId("export").disabled = !flow;
  byId("updates").hidden = true;
  byId("reopen").hidden = true;
  byId("instruction").hidden = true;
  if (!flow) return;
  byId("progress-title").textContent = "Etapas · " + flow.project.name;
  const stages = byId("stages");
  stages.replaceChildren();
  const reset = byId("reset-stage");
  reset.replaceChildren();
  const labels = { pending: "Pendente", blocked: "Com pendência", completed: "Concluída" };
  for (const stage of flow.stages) {
    const name = core.STAGES.find((item) => item.id === stage.id).tool;
    const li = document.createElement("li");
    const title = document.createElement("strong");
    title.textContent = name + " · " + labels[stage.status];
    li.appendChild(title);
    if (stage.reason) li.appendChild(document.createTextNode(stage.reason));
    if (stage.validation) {
      const detail = document.createElement("small");
      detail.textContent = stage.validation + " · " +
        (stage.verification === "files-checked" ? "Arquivos conferidos pela CLI" : "Evidência declarada");
      li.appendChild(detail);
    }
    for (const output of stage.outputs) {
      const item = document.createElement("div");
      item.textContent = output.kind + " · " + output.path;
      li.appendChild(item);
    }
    stages.appendChild(li);
    if (stage.status !== "pending") option(reset, stage.id, name);
  }
  const next = core.nextStage(flow);
  byId("copy").disabled = !next;
  byId("updates").hidden = !next;
  byId("reopen").hidden = !reset.options.length;
  if (next) {
    byId("result").value = pretty({
      stage: next.id,
      outputs: next.outputs.map((kind) => ({ kind, path: "" })),
      validation: ""
    });
  }
}
function canReplace() {
  return !dirty || window.confirm("Há alterações sem exportação. Deseja substituir o fluxo nesta aba?");
}
byId("create-form").addEventListener("submit", (event) => {
  event.preventDefault();
  run(() => {
    const stages = value("mode") === "single" ? [value("entry")]
      : Array.from(byId("route-stages").querySelectorAll("input:checked"), (input) => input.value);
    const actions = {};
    for (const select of byId("route-stages").querySelectorAll("select[data-stage-action]")) {
      if (stages.includes(select.dataset.stageAction)) actions[select.dataset.stageAction] = select.value;
    }
    const created = core.createFlow(
      { id: value("project-id"), name: value("project-name") },
      { scope: value("scope"), inputFiles: lines("inputs"), documents: lines("documents"), handoff: value("handoff") },
      {
        mode: value("mode"), entry: value("entry"), action: value("action"),
        stages, actions
      }
    );
    if (!canReplace()) return;
    flow = created;
    dirty = true;
    render();
    message("Fluxo criado nesta aba. Exporte para a pasta do projeto.");
  });
});
byId("import-file").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const imported = core.validateFlow(JSON.parse(await file.text()));
    if (!canReplace()) return;
    flow = imported;
    dirty = false;
    byId("flow-name").value = file.name;
    render();
    message("Fluxo aberto. Confira os arquivos com a CLI.");
  } catch (error) { message(error.message); }
  finally { event.target.value = ""; }
});
byId("export").addEventListener("click", () => run(() => {
  if (!flow) return;
  const name = fileName();
  downloadJson(name, flow);
  dirty = false;
  message("Fluxo exportado. Guarde o arquivo na pasta do projeto.");
}));
byId("copy").addEventListener("click", async () => {
  try {
    if (!flow) return;
    const root = core.absolutePath(value("project-root"), "Pasta do projeto");
    const mytools = localRoot();
    const instruction = core.buildInstruction(flow, {
      projectRoot: root, flowFile: join(root, fileName()), cliRoot: mytools,
      toolsRoot: join(mytools, "tools"), toolPaths: toolConfig().toolPaths,
      contract: join(mytools, "docs/contrato-fluxo.md")
    });
    const preview = byId("instruction");
    preview.textContent = instruction;
    preview.hidden = false;
    try { await navigator.clipboard.writeText(instruction); }
    catch (_) {
      const field = document.createElement("textarea");
      field.value = instruction;
      field.readOnly = true;
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      const copied = document.execCommand("copy");
      field.remove();
      if (!copied) { message("Selecione e copie a instrução exibida."); return; }
    }
    message("Instrução copiada para o Codex.");
  } catch (error) { message(error.message); }
});
byId("record-form").addEventListener("submit", (event) => {
  event.preventDefault();
  run(() => {
    flow = core.recordStage(flow, JSON.parse(value("result")), "declared");
    dirty = true;
    render();
    message("Resultado declarado. Exporte e confira os arquivos com a CLI.");
  });
});
byId("block-form").addEventListener("submit", (event) => {
  event.preventDefault();
  run(() => {
    const next = core.nextStage(flow);
    flow = core.blockStage(flow, next.id, value("block-reason"));
    byId("block-reason").value = "";
    dirty = true;
    render();
    message("Pendência registrada. Exporte o fluxo.");
  });
});
byId("reset-form").addEventListener("submit", (event) => {
  event.preventDefault();
  run(() => {
    if (!window.confirm("Reabrir a etapa e todas as posteriores?")) return;
    flow = core.resetStage(flow, value("reset-stage"), value("reset-reason"));
    byId("reset-reason").value = "";
    dirty = true;
    render();
    message("Etapa reaberta. Exporte o fluxo.");
  });
});
window.addEventListener("beforeunload", (event) => {
  if (dirty) { event.preventDefault(); event.returnValue = ""; }
});
