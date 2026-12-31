#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { createHash, randomUUID } = require("node:crypto");
const flowCore = require("./fluxo-core.js");

const usage = [
  "Uso",
  "  node fluxo-cli.cjs init <fluxo.json> <id> <nome> <arquivo principal>",
  "    [--mode sequence|single] [--entry docs|diagrams|planning|prototype]",
  "    [--stages docs,diagrams,planning,prototype] [--action create|model|organize|review]",
  "    [--actions etapa:ação,etapa:ação]",
  "    [--document <nome>] [...]",
  "    [--input <arquivo relativo>] [...] [--handoff <arquivo relativo>]",
  "  node fluxo-cli.cjs status|check|next <fluxo.json>",
  "  node fluxo-cli.cjs record <fluxo.json> <resultado.json>",
  "  node fluxo-cli.cjs refresh-docs <fluxo.json> <recibo-relativo.json> [--include <documento.md> ...]",
  "  node fluxo-cli.cjs block <fluxo.json> <etapa> <motivo>",
  "  node fluxo-cli.cjs reset <fluxo.json> <etapa> <motivo>",
  "  node fluxo-cli.cjs run-local <fluxo.json> --config <arquivo-relativo> [--tools <config-absoluta>]",
  "    [--apply-github --account LOGIN --approve-plan-sha256 HASH] [--sync-docs]"
].join("\n");

function readJson(file) {
  try { return parseJson(fs.readFileSync(file, "utf8")); }
  catch (error) { throw new Error("Não foi possível ler o JSON " + file + ". " + error.message); }
}
function parseJson(value) { return JSON.parse(value.replace(/^\uFEFF/, "")); }
function toolPaths() {
  const file = path.join(__dirname, "mytools.local.json");
  if (!fs.existsSync(file)) return {};
  return flowCore.validateToolConfig(readJson(file)).toolPaths;
}
function fileInProject(root, relative) {
  const normalized = flowCore.relativePath(relative);
  const target = path.resolve(root, ...normalized.split("/"));
  let real;
  try { real = fs.realpathSync(target); }
  catch { throw new Error("Arquivo ausente " + normalized + "."); }
  const difference = path.relative(fs.realpathSync(root), real);
  if (difference === ".." || difference.startsWith(".." + path.sep) || path.isAbsolute(difference)) {
    throw new Error("O arquivo aponta para fora do projeto " + normalized + ".");
  }
  const stat = fs.statSync(real);
  if (!stat.isFile() || stat.size === 0) throw new Error("O caminho deve apontar para um arquivo com conteúdo " + normalized + ".");
  return real;
}
function fingerprint(file) {
  return createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}
function verifyFiles(flow, root) {
  flowCore.validateFlow(flow);
  fileInProject(root, flow.request.scope);
  for (const input of flow.request.inputFiles) fileInProject(root, input);
  if (flow.request.handoff) flowCore.validateHandoff(readJson(fileInProject(root, flow.request.handoff)), flow.project);
  const priorFiles = [flow.request.scope, ...flow.request.inputFiles, ...(flow.request.handoff ? [flow.request.handoff] : [])]
    .map((file) => fileInProject(root, file));
  for (const stage of flow.stages) {
    if (stage.status !== "completed") continue;
    const workResults = stage.outputs.filter((output) => output.kind === "work-result");
    if (workResults.length) {
      const plans = stage.outputs.filter((output) => output.kind === "work-plan");
      if (workResults.length !== 1 || plans.length !== 1) throw new Error("Registre um plano e um resultado aplicado do Draftus.");
      const plan = readJson(fileInProject(root, plans[0].path));
      const hash = createHash("sha256").update(JSON.stringify(plan)).digest("hex");
      flowCore.validateWorkResult(readJson(fileInProject(root, workResults[0].path)), plan, plans[0].path, hash);
    }
    const currentFiles = stage.outputs.filter((output) => output.kind !== "review")
      .map((output) => fileInProject(root, output.path));
    for (const output of stage.outputs) {
      const file = fileInProject(root, output.path);
      if (output.kind === "review" && [...priorFiles, ...currentFiles].some((previous) => path.relative(previous, file) === "")) {
        throw new Error("O relatório de revisão deve ser um arquivo separado " + output.path + ".");
      }
      const key = flowCore.relativePath(output.path);
      if (stage.verification === "files-checked" && stage.fingerprints[key] !== fingerprint(file)) {
        throw new Error("A saída mudou desde o registro " + key + ". Reabra a etapa " + stage.id + " antes de continuar.");
      }
      if (output.kind === "handoff") flowCore.validateHandoff(readJson(file), flow.project);
      if (output.kind === "work-plan") flowCore.validateWorkPlan(readJson(file), flow.project);
      if (["diagram-source", "diagram-trace"].includes(output.kind)) {
        const value = readJson(file);
        if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("A saída deve ser um objeto JSON " + output.path + ".");
      }
      if (output.kind === "diagram-image") {
        const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
        const handle = fs.openSync(file, "r");
        try {
          const header = Buffer.alloc(8);
          if (fs.readSync(handle, header, 0, 8, 0) !== 8 || !header.equals(signature)) {
            throw new Error("A imagem não é PNG " + output.path + ".");
          }
        } finally { fs.closeSync(handle); }
      }
    }
    priorFiles.push(...stage.outputs.map((output) => fileInProject(root, output.path)));
  }
}
function encode(value) { return JSON.stringify(value, null, 2) + "\n"; }
function initOptions(args) {
  const route = {}, request = { documents: [], inputFiles: [] };
  for (let i = 0; i < args.length; i += 2) {
    const option = args[i], value = args[i + 1];
    if (!value || value.startsWith("--")) throw new Error(usage);
    if (option === "--mode") route.mode = value;
    else if (option === "--entry") route.entry = value;
    else if (option === "--stages") route.stages = value.split(",");
    else if (option === "--action") route.action = value;
    else if (option === "--actions") {
      route.actions = {};
      for (const pair of value.split(",")) {
        const parts = pair.split(":");
        if (parts.length !== 2 || !parts[0] || !parts[1] || Object.hasOwn(route.actions, parts[0])) throw new Error(usage);
        Object.defineProperty(route.actions, parts[0], { value: parts[1], enumerable: true });
      }
    }
    else if (option === "--document") request.documents.push(value);
    else if (option === "--input") request.inputFiles.push(value);
    else if (option === "--handoff") request.handoff = value;
    else throw new Error("Opção desconhecida " + option + ".\n" + usage);
  }
  return { route, request };
}
function saveExisting(file, original, value) {
  if (fs.lstatSync(file).isSymbolicLink()) throw new Error("O arquivo do fluxo não pode ser um link.");
  const temporary = file + "." + randomUUID() + ".tmp";
  try {
    fs.writeFileSync(temporary, encode(value), { flag: "wx" });
    if (fs.readFileSync(file, "utf8") !== original) throw new Error("O fluxo mudou durante a operação. Leia o estado atual e tente novamente.");
    fs.renameSync(temporary, file);
  } finally {
    if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
  }
}
function main(args) {
  const [command, filename, ...rest] = args;
  if (!command || ["help", "--help", "-h"].includes(command)) { console.log(usage); return; }
  if (!filename) throw new Error(usage);
  const file = path.resolve(filename), root = path.dirname(file);
  if (command === "run-local") {
    const options = { flowFile: file, toolsFile: path.join(__dirname, "mytools.local.json") };
    const seen = new Set();
    for (let i = 0; i < rest.length; i++) {
      const key = rest[i];
      if (seen.has(key)) throw new Error("Opção repetida " + key + ".");
      seen.add(key);
      if (key === "--apply-github") { options.apply = true; continue; }
      if (key === "--sync-docs") { options.syncDocs = true; continue; }
      const names = { "--config": "configFile", "--tools": "toolsFile", "--account": "account", "--approve-plan-sha256": "approvedHash" };
      if (!Object.hasOwn(names, key) || !rest[i + 1] || rest[i + 1].startsWith("--")) throw new Error(usage);
      options[names[key]] = rest[++i];
    }
    if (!options.configFile || (!options.apply && (options.account || options.approvedHash))) throw new Error(usage);
    console.log(JSON.stringify(require("./execucao-local.cjs").runLocal(options)));
    return;
  }
  if (command === "init") {
    const [id, name, scope, ...options] = rest;
    if (!id || !name || !scope) throw new Error(usage);
    const { route, request } = initOptions(options);
    const flow = flowCore.createFlow({ id, name }, { ...request, scope }, route);
    verifyFiles(flow, root);
    fs.writeFileSync(file, encode(flow), { flag: "wx" });
    console.log("Fluxo criado em " + file + ".");
    return;
  }
  if (!["status", "check", "next", "record", "refresh-docs", "block", "reset"].includes(command)) throw new Error(usage);
  const original = fs.readFileSync(file, "utf8");
  const flow = flowCore.validateFlow(parseJson(original));
  if (["status", "check", "next"].includes(command) && rest.length) throw new Error(usage);
  if (command === "status" || command === "check" || command === "next") {
    verifyFiles(flow, root);
    if (command === "check") { console.log("Fluxo e arquivos locais conferidos."); return; }
    if (command === "status") {
      console.log(JSON.stringify({ project: flow.project, stages: flow.stages }, null, 2));
      return;
    }
    const cliRoot = __dirname;
    console.log(flowCore.buildInstruction(flow, {
      projectRoot: root, flowFile: file, cliRoot,
      toolsRoot: path.join(cliRoot, "tools"),
      toolPaths: toolPaths(),
      contract: path.join(cliRoot, "docs", "contrato-fluxo.md")
    }));
    return;
  }
  let updated;
  if (command === "record") {
    if (rest.length !== 1) throw new Error(usage);
    const result = readJson(path.resolve(rest[0]));
    updated = flowCore.recordStage(flow, result);
    verifyFiles(updated, root);
    const stage = updated.stages.find((item) => item.id === result.stage);
    stage.fingerprints = Object.fromEntries(stage.outputs.map((output) => [
      output.path, fingerprint(fileInProject(root, output.path))
    ]));
    stage.verification = "files-checked";
    updated.events.at(-1).verification = "files-checked";
    verifyFiles(updated, root);
  } else if (command === "refresh-docs") {
    if (!rest.length || rest.length % 2 !== 1) throw new Error(usage);
    const additional = [];
    for (let i = 1; i < rest.length; i += 2) {
      if (rest[i] !== "--include" || !rest[i + 1]) throw new Error(usage);
      additional.push(rest[i + 1]);
    }
    const receiptPath = flowCore.relativePath(rest[0], "Recibo");
    const receiptFile = fileInProject(root, receiptPath);
    const receipt = readJson(receiptFile);
    updated = flowCore.refreshDocs(flow, receipt, receiptPath, fingerprint(receiptFile), additional);
    for (const change of receipt.changes) {
      if (fingerprint(fileInProject(root, change.path)) !== change.afterSha256) {
        throw new Error("O arquivo não corresponde à versão aplicada no recibo " + change.path + ".");
      }
    }
    verifyFiles(updated, root);
  } else {
    if (rest.length !== 2) throw new Error(usage);
    updated = command === "block"
      ? flowCore.blockStage(flow, rest[0], rest[1])
      : flowCore.resetStage(flow, rest[0], rest[1]);
  }
  saveExisting(file, original, updated);
  console.log("Fluxo atualizado em " + file + ".");
}
try { main(process.argv.slice(2)); }
catch (error) { console.error("Erro " + error.message); process.exitCode = 1; }
