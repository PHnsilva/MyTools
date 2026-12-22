"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const core = require("../fluxo-core.js");

const root = path.resolve(__dirname, "..");
const cli = path.join(root, "fluxo-cli.cjs");
const example = JSON.parse(fs.readFileSync(path.join(root, "examples/fluxo/passagem.json"), "utf8"));
const project = { id: "agenda", name: "Agenda de salas" };
const request = { scope: "docs/escopo.md", documents: ["Especificação"], inputFiles: [] };
const locations = {
  projectRoot: "C:\\Projetos\\Agenda", flowFile: "C:\\Projetos\\Agenda\\fluxo.json",
  cliRoot: "C:\\MyTools", toolsRoot: "C:\\MyTools\\tools", contract: "C:\\MyTools\\docs\\contrato-fluxo.md"
};
function result(stage, outputs) {
  return { stage, outputs: Object.entries(outputs).map(([kind, file]) => ({ kind, path: file })), validation: "Evidência de teste." };
}
function copy(value) { return JSON.parse(JSON.stringify(value)); }

test("ordem completa, rotas parciais e uso independente", () => {
  const full = core.createFlow(project, request);
  assert.deepEqual(full.stages.map((stage) => stage.id), ["docs", "diagrams", "planning", "prototype"]);
  assert.deepEqual(core.nextStage(full).outputs, ["documentation", "handoff"]);
  const partial = core.createFlow(project, request, {
    mode: "sequence", entry: "diagrams", action: "model", stages: ["diagrams", "prototype"], actions: { prototype: "review" }
  });
  assert.deepEqual(partial.stages.map((stage) => stage.id), ["diagrams", "prototype"]);
  const modeled = core.recordStage(partial, result("diagrams", { "diagram-source": "modelo.json", "diagram-image": "modelo.png" }));
  assert.equal(core.nextStage(modeled).action, "review");
  assert.deepEqual(core.nextStage(modeled).outputs, ["review"]);
  const reviewed = core.createFlow(project, { scope: "docs/modelo.json", inputFiles: [] }, {
    mode: "single", entry: "diagrams", action: "review"
  });
  assert.deepEqual(core.nextStage(reviewed).outputs, ["review"]);
  assert.throws(() => core.recordStage(reviewed, result("diagrams", { review: "docs/modelo.json" })), /separado/);
  const doc = core.createFlow(project, request, { mode: "single", entry: "docs" });
  assert.deepEqual(core.nextStage(doc).outputs, ["documentation"]);
  for (const entry of ["docs", "diagrams", "planning", "prototype"]) {
    const flow = core.createFlow(project, { scope: "arquivo.md" }, { mode: "single", entry, action: "review" });
    assert.equal(core.nextStage(flow).action, "review");
  }
});

test("rota, ação e caminhos inválidos são recusados", () => {
  for (const stages of [["diagrams", "docs"], ["docs", "docs"], ["prototype"], []]) {
    assert.throws(() => core.createFlow(project, request, { mode: "sequence", entry: "docs", stages }));
  }
  assert.throws(() => core.createFlow(project, request, { mode: "single", entry: "docs", stages: ["docs", "prototype"] }));
  assert.throws(() => core.createFlow(project, request, { mode: "single", entry: "planning", action: "model" }));
  assert.throws(() => core.createFlow(project, request, { mode: "single", entry: "docs", actions: { prototype: "review" } }));
  assert.throws(() => core.createFlow(project, { scope: "escopo.md" }));
  for (const scope of ["../segredo", "C:\\segredo", "/segredo", "a/../b", "a//b"]) {
    assert.throws(() => core.createFlow(project, { ...request, scope }));
  }
});

test("pendência, ordem e reabertura preservam histórico", () => {
  const initial = core.createFlow(project, request);
  const doc = result("docs", { documentation: "docs/spec.md", handoff: "docs/passagem.json" });
  const diagram = result("diagrams", { "diagram-source": "docs/modelo.json", "diagram-image": "docs/modelo.png" });
  assert.throws(() => core.recordStage(initial, diagram));
  const blocked = core.blockStage(initial, "docs", "Falta a fonte.");
  assert.equal(core.nextStage(blocked).status, "blocked");
  assert.throws(() => core.blockStage(blocked, "diagrams", "Aguardar"));
  const documented = core.recordStage(blocked, doc);
  const modeled = core.recordStage(documented, diagram);
  assert.equal(core.nextStage(modeled).id, "planning");
  const reset = core.resetStage(modeled, "docs", "Escopo revisado.");
  assert.equal(core.nextStage(reset).id, "docs");
  assert.equal(reset.stages[1].status, "pending");
  assert.equal(reset.events.at(-1).previous.length, 2);
  assert.equal(initial.events.length, 1);
});

test("passagem valida referências, IDs e dependências", () => {
  assert.equal(core.validateHandoff(example, project), example);
  assert.throws(() => core.validateHandoff(example, { id: "outro" }));
  for (const change of [
    (h) => { h.requirements[0].sourceIds = ["inexistente"]; },
    (h) => { h.requirements[0].dependsOn = ["RF-02"]; },
    (h) => { h.workItems[0].dependsOn = ["WI-02"]; },
    (h) => { h.useCases[0].id = "RF-01"; },
    (h) => { h.requirements[1].dependsOn = [" RF-01"]; },
    (h) => { delete h.uiFlows; }
  ]) {
    const invalid = copy(example);
    change(invalid);
    assert.throws(() => core.validateHandoff(invalid, project));
  }
});

test("plano aceita configuração e envelope Draftus e confere referências", () => {
  const config = { version: 1, issues: [
    { key: "base", title: "Base", dependsOn: [] },
    { key: "parte", title: "Parte", dependsOn: ["base"] }
  ] };
  const plan = { version: 1, kind: "draftus-work-plan", project, revision: "1", config };
  assert.equal(core.validateWorkPlan(config, project), config);
  assert.equal(core.validateWorkPlan(plan, project), plan);
  assert.throws(() => core.validateWorkPlan(plan, { id: "outro" }), /projeto/);
  assert.throws(() => core.validateWorkPlan({ items: [] }, project));
  assert.throws(() => core.validateWorkPlan({ ...config, issues: [config.issues[0], config.issues[0]] }, project), /repetida/);
  assert.throws(() => core.validateWorkPlan({ ...config, issues: [{ key: "parte", title: "Parte", dependsOn: ["ausente"] }] }, project), /inexistente/);
});

test("resultado aplicado do Draftus corresponde ao plano e ao repositório", () => {
  const plan = { version: 1, namespace: "agenda", target: { owner: "octocat", ownerType: "user", repositories: ["octocat/agenda"] },
    issues: [{ key: "base", title: "Base" }, { key: "parte", title: "Parte", dependsOn: ["base"] }] };
  const hash = "a".repeat(64);
  const result = { version: 1, kind: "draftus-work-result", mode: "applied", namespace: "agenda",
    plan: { path: "plano.json", sha256: hash }, project: "https://github.com/users/octocat/projects/1",
    issues: { base: "https://github.com/octocat/agenda/issues/1", parte: "https://github.com/octocat/agenda/issues/2" },
    bindings: {
      base: { repo: "octocat/agenda", number: 1, nodeId: "I_1", url: "https://github.com/octocat/agenda/issues/1" },
      parte: { repo: "octocat/agenda", number: 2, nodeId: "I_2", url: "https://github.com/octocat/agenda/issues/2" }
    },
    pending: [], requiresReview: false };
  assert.equal(core.validateWorkResult(result, plan, "plano.json", hash), result);
  for (const change of [
    (r) => { r.plan.sha256 = "b".repeat(64); },
    (r) => { r.plan.path = "outro.json"; },
    (r) => { r.namespace = "outro"; },
    (r) => { r.issues.base = "https://github.com/outro/agenda/issues/1"; },
    (r) => { r.issues.parte = r.issues.base; },
    (r) => { r.bindings.base.nodeId = ""; },
    (r) => { delete r.issues.parte; },
    (r) => { r.pending = ["Revisar view"]; r.requiresReview = true; }
  ]) {
    const invalid = copy(result);
    change(invalid);
    assert.throws(() => core.validateWorkResult(invalid, plan, "plano.json", hash));
  }
});

test("instruções usam apenas a etapa e referências pertinentes", () => {
  const flow = core.createFlow(project, { scope: "docs/modelo.json", inputFiles: ["docs/contexto.md"] }, {
    mode: "single", entry: "diagrams", action: "review"
  });
  const prompt = core.buildInstruction(flow, locations);
  assert.match(prompt, /Nodiagramn para revisar/);
  assert.match(prompt, /docs\\modelo\.json/);
  assert.match(prompt, /docs\\contexto\.md/);
  assert.doesNotMatch(prompt, /Dodocx|Draftus|Prototypa/);
  assert.match(prompt, /"stage":"diagrams"/);
  assert.throws(() => core.buildInstruction(flow, { ...locations, projectRoot: "relativo" }));
});

test("instrução de planejamento liga a passagem à prévia e à aplicação autorizada", () => {
  let flow = core.createFlow(project, request, { mode: "sequence", entry: "docs", stages: ["docs", "planning"] });
  flow = core.recordStage(flow, result("docs", { documentation: "docs/spec.md", handoff: "docs/passagem.json" }));
  const prompt = core.buildInstruction(flow, locations);
  assert.match(prompt, /handoff-preview/);
  assert.match(prompt, /--work-result/);
  assert.match(prompt, /--stage-result/);
  assert.match(prompt, /Somente após autorização específica/);
  assert.match(prompt, /docs\\passagem\.json/);
  assert.doesNotMatch(prompt, /Prototypa/);
});

test("pastas locais podem apontar para cópias de trabalho específicas", () => {
  const config = core.validateToolConfig({ version: 1, toolPaths: { Nodiagramn: "C:\\Trabalho\\diagramas" } });
  const flow = core.createFlow(project, { scope: "docs/modelo.json" }, {
    mode: "single", entry: "diagrams", action: "review"
  });
  const prompt = core.buildInstruction(flow, { ...locations, toolPaths: config.toolPaths });
  assert.match(prompt, /C:\\Trabalho\\diagramas/);
  assert.throws(() => core.validateToolConfig({ version: 1, toolPaths: { Outra: "C:\\Projeto" } }));
  assert.throws(() => core.validateToolConfig({ version: 1, toolPaths: { Draftus: "relativo" } }));
});

function withProject(fn) {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "mytools-flow-test-"));
  try {
    fs.mkdirSync(path.join(temporary, "docs"));
    const write = (file, value) => fs.writeFileSync(path.join(temporary, file), typeof value === "string" || Buffer.isBuffer(value) ? value : JSON.stringify(value));
    write("docs/escopo.md", "Escopo de teste.");
    const flow = path.join(temporary, "fluxo.json");
    const invoke = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" });
    const ok = (...args) => {
      const response = invoke(...args);
      assert.equal(response.status, 0, response.stderr || response.stdout);
      return response.stdout;
    };
    const fail = (...args) => {
      const response = invoke(...args);
      assert.notEqual(response.status, 0, response.stdout);
      return response.stderr;
    };
    fn({ temporary, write, flow, ok, fail });
  } finally {
    const parent = path.resolve(os.tmpdir());
    assert.equal(path.dirname(path.resolve(temporary)), parent);
    assert.match(path.basename(temporary), /^mytools-flow-test-/);
    fs.rmSync(temporary, { recursive: true, force: true });
  }
}

test("CLI percorre as quatro etapas e detecta saídas alteradas", () => withProject(({ temporary, write, flow, ok, fail }) => {
  ok("init", flow, "agenda", "Agenda de salas", "docs/escopo.md", "--document", "Especificação");
  fail("init", flow, "agenda", "Agenda de salas", "docs/escopo.md", "--document", "Especificação");
  assert.match(ok("next", flow), /Dodocx/);
  write("docs/spec.md", "Documento de teste.");
  write("docs/passagem.json", example);
  write("resultado.json", result("docs", { documentation: "docs/spec.md", handoff: "docs/passagem.json" }));
  ok("record", flow, path.join(temporary, "resultado.json"));
  assert.match(ok("next", flow), /Nodiagramn/);
  write("docs/modelo.json", { version: 1, example: true });
  write("docs/modelo.trace.json", { version: 1, source: "RF-01" });
  // Apenas a assinatura PNG é necessária para este teste de transporte.
  write("docs/modelo.png", Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]));
  write("resultado.json", result("diagrams", { "diagram-source": "docs/modelo.json", "diagram-image": "docs/modelo.png", "diagram-trace": "docs/modelo.trace.json" }));
  ok("record", flow, path.join(temporary, "resultado.json"));
  write("docs/plano.json", { version: 1, issues: [{ key: "RF-01", title: "Item de teste" }] });
  write("resultado.json", result("planning", { "work-plan": "docs/plano.json" }));
  ok("record", flow, path.join(temporary, "resultado.json"));
  write("docs/prototipo.html", "<p>Modelo de teste</p>");
  write("resultado.json", result("prototype", { prototype: "docs/prototipo.html" }));
  ok("record", flow, path.join(temporary, "resultado.json"));
  assert.match(ok("next", flow), /concluído/);
  ok("check", flow);
  const state = JSON.parse(fs.readFileSync(flow, "utf8"));
  assert.equal(state.stages[0].verification, "files-checked");
  assert.match(state.stages[0].fingerprints["docs/spec.md"], /^[a-f0-9]{64}$/);
  write("docs/spec.md", "Documento alterado.");
  assert.match(fail("check", flow), /mudou/);
  ok("reset", flow, "docs", "Revisão da fonte.");
  assert.match(ok("next", flow), /Dodocx/);
}));

test("CLI aceita revisão isolada e rejeita arquivos ausentes ou inválidos", () => withProject(({ temporary, write, flow, ok, fail }) => {
  write("docs/modelo.json", { version: 1 });
  ok("init", flow, "agenda", "Agenda", "docs/modelo.json", "--mode", "single", "--entry", "diagrams", "--action", "review");
  assert.match(ok("next", flow), /Nodiagramn para revisar/);
  write("resultado.json", result("diagrams", { review: "docs/revisao.md" }));
  assert.match(fail("record", flow, path.join(temporary, "resultado.json")), /ausente/);
  write("docs/revisao.md", "Achados de teste.");
  ok("block", flow, "diagrams", "Aguardar revisão.");
  ok("record", flow, path.join(temporary, "resultado.json"));
  ok("check", flow);
  write("docs/modelo.png", "Não é PNG.");
  const another = path.join(temporary, "outro.json");
  ok("init", another, "agenda", "Agenda", "docs/escopo.md", "--mode", "single", "--entry", "diagrams");
  write("resultado.json", result("diagrams", { "diagram-source": "docs/modelo.json", "diagram-image": "docs/modelo.png" }));
  assert.match(fail("record", another, path.join(temporary, "resultado.json")), /PNG/);
  const partial = path.join(temporary, "parcial.json");
  ok("init", partial, "agenda", "Agenda", "docs/escopo.md", "--entry", "diagrams", "--stages", "diagrams,prototype", "--actions", "diagrams:review,prototype:review");
  assert.match(ok("next", partial), /Nodiagramn para revisar/);
  write("resultado.json", result("diagrams", { review: "docs/revisao.md" }));
  ok("record", partial, path.join(temporary, "resultado.json"));
  assert.match(ok("next", partial), /Prototypa para revisar/);
}));

test("retorno aplicado pelo Dodocx atualiza documentos sem reabrir etapas posteriores", () => withProject(({ temporary, write, flow, ok, fail }) => {
  const sha = (value) => createHash("sha256").update(value).digest("hex");
  const before = "# Documento inicial\n";
  const after = "# Documento atualizado\n";
  ok("init", flow, "agenda", "Agenda", "docs/escopo.md", "--document", "Especificação", "--stages", "docs,diagrams,planning");
  write("docs/spec.md", before);
  write("docs/spec.pdf", "PDF anterior");
  write("docs/passagem.json", example);
  write("resultado.json", { stage: "docs", outputs: [
    { kind: "documentation", path: "docs/spec.md" }, { kind: "documentation", path: "docs/spec.pdf" },
    { kind: "handoff", path: "docs/passagem.json" }
  ], validation: "Documentos conferidos." });
  ok("record", flow, path.join(temporary, "resultado.json"));
  write("docs/modelo.json", { version: 1 });
  write("docs/modelo.png", Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]));
  write("resultado.json", result("diagrams", { "diagram-source": "docs/modelo.json", "diagram-image": "docs/modelo.png" }));
  ok("record", flow, path.join(temporary, "resultado.json"));
  const original = fs.readFileSync(flow, "utf8");
  const receipt = { version: 1, projectId: "agenda", applied: true, conflicts: [], changes: [
    { path: "docs/spec.md", beforeSha256: sha(before), afterSha256: sha(after) },
    { path: "docs/spec.pdf", beforeSha256: sha("PDF anterior"), afterSha256: sha("PDF atualizado") }
  ] };
  write("docs/spec.md", after);
  write("docs/spec.pdf", "PDF atualizado");
  write("recibo.json", receipt);
  assert.match(fail("check", flow), /mudou/);
  for (const change of [
    (r) => { r.projectId = "outro"; },
    (r) => { r.applied = false; },
    (r) => { r.conflicts = [{ path: "docs/spec.md" }]; },
    (r) => { r.changes[0].beforeSha256 = sha("outra versão"); },
    (r) => { r.changes[0].afterSha256 = sha("versão ausente"); },
    (r) => { r.changes.push(r.changes[0]); },
    (r) => { r.changes[0].path = "docs/modelo.json"; },
    (r) => { r.changes[0].path = "../fora.md"; }
  ]) {
    const invalid = copy(receipt);
    change(invalid);
    write("invalido.json", invalid);
    fail("refresh-docs", flow, "invalido.json");
    assert.equal(fs.readFileSync(flow, "utf8"), original);
  }
  write("docs/modelo.json", { version: 2 });
  assert.match(fail("refresh-docs", flow, "recibo.json"), /mudou/);
  assert.equal(fs.readFileSync(flow, "utf8"), original);
  write("docs/modelo.json", { version: 1 });
  ok("refresh-docs", flow, "recibo.json");
  ok("check", flow);
  assert.match(ok("next", flow), /Draftus/);
  const updated = JSON.parse(fs.readFileSync(flow, "utf8"));
  assert.equal(updated.stages[0].fingerprints["docs/spec.md"], sha(after));
  assert.equal(updated.stages[1].status, "completed");
  assert.equal(updated.events.at(-1).action, "docs-synchronized");
  ok("refresh-docs", flow, "recibo.json");
  assert.equal(JSON.parse(fs.readFileSync(flow, "utf8")).events.length, updated.events.length);
}));

test("retorno aceita apenas acompanhamentos de Markdown registrado", () => withProject(({ temporary, write, flow, ok, fail }) => {
  const sha = (value) => createHash("sha256").update(value).digest("hex");
  ok("init", flow, "agenda", "Agenda", "docs/escopo.md", "--document", "Especificação", "--mode", "single", "--entry", "docs");
  write("docs/spec.md", "antes");
  write("resultado.json", result("docs", { documentation: "docs/spec.md" }));
  ok("record", flow, path.join(temporary, "resultado.json"));
  write("docs/spec.md", "depois");
  write("docs/spec.pdf", "PDF novo");
  write("recibo.json", { version: 1, projectId: "agenda", applied: true, conflicts: [], changes: [
    { path: "docs/spec.md", beforeSha256: sha("antes"), afterSha256: sha("depois") },
    { path: "docs/spec.pdf", beforeSha256: sha("PDF antigo"), afterSha256: sha("PDF novo") }
  ] });
  ok("refresh-docs", flow, "recibo.json");
  ok("check", flow);
  write("docs/outro.pdf", "outro");
  write("invalido.json", { version: 1, projectId: "agenda", applied: true, conflicts: [], changes: [
    { path: "docs/outro.pdf", beforeSha256: sha("antigo"), afterSha256: sha("outro") }
  ] });
  assert.match(fail("refresh-docs", flow, "invalido.json"), /fora da documentação/);
}));

test("retorno inclui README existente somente quando indicado", () => withProject(({ temporary, write, flow, ok, fail }) => {
  const sha = (value) => createHash("sha256").update(value).digest("hex");
  ok("init", flow, "agenda", "Agenda", "docs/escopo.md", "--document", "Especificação", "--mode", "single", "--entry", "docs");
  write("docs/spec.md", "Documento");
  write("resultado.json", result("docs", { documentation: "docs/spec.md" }));
  ok("record", flow, path.join(temporary, "resultado.json"));
  write("README.md", "README atualizado");
  write("README.pdf", "PDF atualizado");
  write("recibo.json", { version: 1, projectId: "agenda", applied: true, conflicts: [], changes: [
    { path: "README.md", beforeSha256: sha("README anterior"), afterSha256: sha("README atualizado") },
    { path: "README.pdf", beforeSha256: sha("PDF anterior"), afterSha256: sha("PDF atualizado") }
  ] });
  assert.match(fail("refresh-docs", flow, "recibo.json"), /fora da documentação/);
  fail("refresh-docs", flow, "recibo.json", "--include", "README.pdf");
  fail("refresh-docs", flow, "recibo.json", "--include", "README.md", "--include", "README.md");
  fail("refresh-docs", flow, "recibo.json", "--include", "docs/spec.md");
  ok("refresh-docs", flow, "recibo.json", "--include", "README.md");
  ok("check", flow);
  const state = JSON.parse(fs.readFileSync(flow, "utf8"));
  assert.deepEqual(state.events.at(-1).additionalDocuments, ["README.md"]);
}));
