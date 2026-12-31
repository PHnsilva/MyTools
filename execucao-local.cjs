"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { spawnSync } = require("node:child_process");
const core = require("./fluxo-core.js");

const hash = (value) => createHash("sha256").update(value).digest("hex");
const read = (file) => JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
const fail = (message) => { throw new Error(message); };

// Confere também os ancestrais existentes para impedir saídas por links.
function projectFile(root, name, required = false) {
  const relative = core.relativePath(name);
  const target = path.resolve(root, ...relative.split("/"));
  const actualRoot = fs.realpathSync(root);
  let parent = target;
  while (!fs.existsSync(parent)) {
    const next = path.dirname(parent);
    if (next === parent) fail("Caminho local inválido.");
    parent = next;
  }
  const real = fs.realpathSync(parent);
  const difference = path.relative(actualRoot, real);
  if (difference === ".." || difference.startsWith(".." + path.sep) || path.isAbsolute(difference)) {
    fail("Caminho fora do projeto " + relative + ".");
  }
  if (required && (!fs.existsSync(target) || !fs.statSync(target).isFile())) fail("Arquivo ausente " + relative + ".");
  return target;
}

function runLocal({ flowFile, configFile, toolsFile, apply = false, syncDocs = false, account, approvedHash }) {
  const flowPath = path.resolve(flowFile), root = path.dirname(flowPath);
  const configPath = projectFile(root, configFile, true);
  const config = read(configPath);
  if (config.version !== 1) fail("Configuração de execução v1 esperada.");
  const tools = core.validateToolConfig(read(toolsFile)).toolPaths;
  const entries = { Dodocx: "bin/dodocx.cjs", Nodiagramn: "bin/nodiagranm.js", Draftus: "bin/ghpo.js" };
  for (const [name, entry] of Object.entries(entries)) {
    if (!tools[name] || !fs.existsSync(path.join(tools[name], entry))) fail("Instalação local ausente para " + name + ".");
  }
  const file = (name, required = false) => projectFile(root, name, required);
  const flow = read(flowPath);
  core.validateFlow(flow);
  const stages = flow.route.stages;
  if (flow.route.mode !== "sequence" || stages.join(",") !== "docs,diagrams,planning" ||
      flow.route.actions.docs !== "create" || flow.route.actions.diagrams !== "model" ||
      flow.route.actions.planning !== "organize") fail("A execução local exige a sequência criar, modelar e organizar.");
  if (!config.docs || !config.diagrams || !config.planning) fail("Configuração incompleta.");
  if (typeof config.diagrams.source !== "string" || !/\.json$/i.test(config.diagrams.source)) {
    fail("A fonte do diagrama deve terminar em .json.");
  }
  for (const name of [config.docs.out, config.diagrams.source, config.diagrams.result,
    config.planning.plan, config.planning.review, config.planning.preview, config.planning.result,
    config.planning.stageResult, config.planning.journal]) fileName(name);
  if (config.sync) {
    fileName(config.sync.manifest);
    fileName(config.sync.receipt);
    for (const name of config.sync.include ?? []) fileName(name);
  }
  if (syncDocs && !config.sync) fail("Informe o manifesto e o recibo de sincronização.");
  function fileName(name) { projectFile(root, name); }
  if (apply && (!account || !/^[a-f0-9]{64}$/.test(approvedHash ?? ""))) {
    fail("Informe a conta e o SHA-256 do plano revisado para autorizar a escrita no GitHub.");
  }
  const inputFiles = [...new Set([flow.request.scope, ...flow.request.inputFiles, config.docs.input,
    config.diagrams.context, config.diagrams.documentContext, config.sync?.manifest].filter(Boolean))];
  const signature = hash(JSON.stringify([path.basename(flowPath), flow.project, flow.route, flow.request, config]) +
    inputFiles.map((name) => hash(fs.readFileSync(file(name, true)))).join(""));
  const statePath = configPath + ".run-state.json", lock = statePath + ".lock";
  const invoke = (script, args) => {
    const result = spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024, windowsHide: true });
    if (result.error || result.status !== 0) fail((result.stderr || result.stdout || result.error?.message || "Falha na ferramenta.").trim());
    return result.stdout.trim();
  };
  const mytools = path.join(__dirname, "fluxo-cli.cjs");
  const tool = (name, args) => invoke(path.join(tools[name], entries[name]), args);
  const record = (result) => invoke(mytools, ["record", flowPath, file(result, true)]);
  const check = () => invoke(mytools, ["check", flowPath]);
  const exists = (name) => fs.existsSync(file(name));
  const fresh = (names) => { for (const name of names) if (exists(name)) fail("Saída já existe " + name + "."); };
  const fd = fs.openSync(lock, "wx");
  try {
    const syncRecorded = () => config.sync && read(flowPath).events.some((event) =>
      event.action === "docs-synchronized" && event.receipt === config.sync.receipt);
    const refresh = () => invoke(mytools, ["refresh-docs", flowPath, config.sync.receipt,
      ...(config.sync.include ?? []).flatMap((name) => ["--include", name])]);
    if (fs.existsSync(statePath)) {
      if (read(statePath).signature !== signature) fail("A configuração ou as entradas mudaram. Revise o estado antes de continuar.");
      if (syncDocs && exists(config.sync.receipt) && !syncRecorded()) refresh();
      check();
    } else {
      if (apply || flow.stages.some((stage) => stage.status !== "pending")) fail("Inicie a execução local antes de aplicar ou retomar.");
      check();
      fs.writeFileSync(statePath, JSON.stringify({ version: 1, flow: path.basename(flowPath), signature }, null, 2) + "\n", { flag: "wx" });
    }
    const status = (id) => read(flowPath).stages.find((stage) => stage.id === id).status;
    if (status("docs") !== "completed") {
      fresh([config.docs.out, "mytools-result-docs.json"]);
      fs.mkdirSync(path.dirname(file(config.docs.out)), { recursive: true });
      tool("Dodocx", ["generate", "--input", file(config.docs.input, true), "--out", file(config.docs.out), "--flow", flowPath, "--json"]);
      record("mytools-result-docs.json");
    }
    if (status("diagrams") !== "completed") {
      const d = config.diagrams;
      if (!["activity", "usecase", "deployment"].includes(d.type)) fail("Notação de diagrama inválida.");
      fresh([d.source, d.source.replace(/\.json$/i, ".png"), d.result]);
      fs.mkdirSync(path.dirname(file(d.source)), { recursive: true });
      fs.mkdirSync(path.dirname(file(d.result)), { recursive: true });
      const args = ["handoff", "map", file(config.docs.out + "/passagem.json", true), "--diagram", d.type,
        "-o", file(d.source), "--result", file(d.result), "--root", root];
      if (d.case) args.push("--case", d.case);
      if (d.context) args.push("--context", file(d.context, true));
      if (d.documentContext) args.push("--document-context", file(d.documentContext, true));
      tool("Nodiagramn", args);
      record(d.result);
    }
    const p = config.planning;
    const planPath = file(p.plan), reviewPath = file(p.review), previewPath = file(p.preview);
    if (status("planning") !== "completed") {
      if (!exists(p.plan)) {
        if (apply) fail("Gere e revise a prévia antes de autorizar a escrita.");
        fresh([p.plan, p.review, p.preview]);
        fs.mkdirSync(path.dirname(planPath), { recursive: true });
        tool("Draftus", ["handoff-preview", file(config.docs.out + "/passagem.json", true), "--out", planPath,
          "--repo", p.repo, "--owner-type", p.ownerType, "--review-out", reviewPath, "--namespace", read(flowPath).project.id,
          "--result", previewPath, "--project-root", root]);
      }
      for (const name of [p.plan, p.review, p.preview]) file(name, true);
      const planHash = hash(fs.readFileSync(planPath));
      if (!apply) return { status: "awaiting-approval", plan: p.plan, review: p.review, sha256: planHash };
      if (approvedHash !== planHash) fail("O plano mudou ou o hash informado não corresponde à prévia.");
      fresh([p.result, p.stageResult]);
      fs.mkdirSync(path.dirname(file(p.journal)), { recursive: true });
      tool("Draftus", ["organize", planPath, "--account", account, "--yes", "--journal", file(p.journal),
        "--work-result", file(p.result), "--stage-result", file(p.stageResult), "--project-root", root]);
      record(p.stageResult);
      check();
    }
    if (syncDocs && !syncRecorded()) {
      const s = config.sync;
      const args = ["sync", "--root", root, "--manifest", file(s.manifest, true),
        "--handoff", file(config.docs.out + "/passagem.json", true), "--json"];
      const preview = JSON.parse(tool("Dodocx", args));
      if (preview.conflicts?.length) fail("A sincronização tem conflitos. Revise a prévia.");
      if (preview.changes?.length) {
        fresh([s.receipt]);
        const raw = tool("Dodocx", [...args, "--apply"]);
        const receipt = JSON.parse(raw);
        if (!receipt.applied || receipt.conflicts?.length) fail("A sincronização não foi aplicada.");
        fs.mkdirSync(path.dirname(file(s.receipt)), { recursive: true });
        fs.writeFileSync(file(s.receipt), raw + "\n", { flag: "wx" });
        refresh();
      }
    }
    check();
    return { status: "completed", result: p.result, ...(syncDocs ? { sync: syncRecorded() ? config.sync.receipt : "unchanged" } : {}) };
  } finally {
    fs.closeSync(fd);
    fs.unlinkSync(lock);
  }
}

module.exports = { runLocal, projectFile };
