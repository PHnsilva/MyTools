"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const core = require("../fluxo-core.js");

async function main() {
  const root = path.resolve(__dirname, "..");
  const configFile = path.join(root, "mytools.local.json");
  const config = fs.existsSync(configFile)
    ? core.validateToolConfig(JSON.parse(fs.readFileSync(configFile, "utf8").replace(/^\uFEFF/, ""))).toolPaths : {};
  const tools = {
    dodocx: config.Dodocx || path.join(root, "tools", "Dodocx"),
    nodiagramn: config.Nodiagramn || path.join(root, "tools", "Nodiagramn"),
    draftus: config.Draftus || path.join(root, "tools", "Draftus")
  };
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i].replace(/^--/, "");
    assert.ok(args[i].startsWith("--") && Object.hasOwn(tools, key) && args[i + 1], "Use --dodocx, --nodiagramn ou --draftus com a pasta local.");
    tools[key] = path.resolve(args[i + 1]);
  }
  const entries = {
    dodocx: path.join(tools.dodocx, "bin", "dodocx.cjs"),
    nodiagramn: path.join(tools.nodiagramn, "bin", "nodiagranm.js"),
    draftus: path.join(tools.draftus, "bin", "ghpo.js")
  };
  for (const entry of Object.values(entries)) assert.ok(fs.existsSync(entry), "Ferramenta local ausente " + entry + ".");
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "mytools-integracao-"));
  const write = (file, value) => {
    const destination = path.join(temporary, file);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, typeof value === "string" ? value : JSON.stringify(value, null, 2));
  };
  const read = (file) => JSON.parse(fs.readFileSync(path.join(temporary, file), "utf8"));
  const run = (script, ...parameters) => {
    const result = spawnSync(process.execPath, [script, ...parameters], {
      cwd: temporary, encoding: "utf8", maxBuffer: 8 * 1024 * 1024
    });
    if (result.status !== 0) throw new Error(script + " " + parameters.join(" ") + "\n" + (result.error?.message || "") + "\n" + result.stdout + "\n" + result.stderr);
    return result.stdout;
  };
  const my = (...parameters) => run(path.join(root, "fluxo-cli.cjs"), ...parameters);
  const doc = (...parameters) => run(entries.dodocx, ...parameters);
  try {
    const input = JSON.parse(fs.readFileSync(path.join(tools.dodocx, "examples", "agenda.json"), "utf8"));
    input.documents[0].regions = ["diagrams", "planning"];
    write("entrada.json", input);
    write("escopo.md", "Escopo sintético do acervo.\n");
    write("README.md", "# Acervo\n");
    doc("init-regions", "--root", temporary, "--file", "README.md", "--regions", "diagrams,planning", "--apply", "--json");
    fs.mkdirSync(path.join(temporary, "diagramas"));
    const flow = path.join(temporary, "fluxo.json");
    const passage = path.join(temporary, "passagem.json");
    my("init", flow, "acervo", "Acervo local", "escopo.md", "--document", "Especificação", "--document", "Casos de uso", "--stages", "docs,diagrams,planning");
    doc("generate", "--input", path.join(temporary, "entrada.json"), "--out", temporary, "--formats", "md,pdf", "--flow", flow, "--json");
    my("record", flow, path.join(temporary, "mytools-result-docs.json"));
    run(entries.nodiagramn, "handoff", "map", passage, "--diagram", "activity", "--case", "UC-01",
      "-o", path.join(temporary, "diagramas", "consulta.json"), "--result", path.join(temporary, "mytools-result-diagrams.json"), "--root", temporary);
    my("record", flow, path.join(temporary, "mytools-result-diagrams.json"));
    run(entries.draftus, "handoff-preview", passage, "--out", path.join(temporary, "plano.json"),
      "--review-out", path.join(temporary, "revisao.json"), "--repo", "octocat/acervo", "--owner-type", "user",
      "--result", path.join(temporary, "mytools-result-planning.json"), "--project-root", temporary);
    const loadDraftus = (file) => import(pathToFileURL(path.join(tools.draftus, file)).href);
    const [{ compile }, { sync: applyDraftus, emptyJournal }, { FakeGitHub }] = await Promise.all([
      loadDraftus("src/core.js"), loadDraftus("src/sync.js"), loadDraftus("test/fake-github.js")
    ]);
    const plan = compile(read("plano.json"));
    const api = new FakeGitHub(plan);
    const journal = emptyJournal(plan, "octocat");
    const draftusPreview = await applyDraftus(plan, api, { account: "octocat", journal: structuredClone(journal) });
    assert.equal(draftusPreview.mode, "preview");
    assert.equal(api.writes.length, 0);
    const applied = await applyDraftus(plan, api, { account: "octocat", apply: true, journal, save: async () => {} });
    assert.equal(applied.mode, "applied");
    assert.deepEqual(applied.pending, []);
    assert.ok(Object.keys(applied.issues).length > 0);
    const writes = api.writes.length;
    await applyDraftus(plan, api, { account: "octocat", apply: true, journal, save: async () => {} });
    assert.equal(api.writes.length, writes);
    const { prepareWorkResult, saveWorkResult } = await loadDraftus("src/work-result.js");
    const appliedStage = path.join(temporary, "mytools-result-planning-applied.json");
    const resultPaths = await prepareWorkResult({
      root: temporary, planPath: path.join(temporary, "plano.json"), journalPath: path.join(temporary, "journal.json"),
      resultPath: path.join(temporary, "resultado-aplicado.json"), stagePath: appliedStage
    });
    await saveWorkResult(resultPaths, read("plano.json"), plan, applied, journal);
    my("record", flow, appliedStage);
    const manifest = {
      version: 1, projectId: "acervo", targets: { diagrams: ["README.md", "especificacao.md"], planning: ["README.md", "especificacao.md"] },
      results: [
        { id: "DG-01", kind: "diagrams", title: "Consulta", revision: "r1", approval: "approved", sourceIds: ["SRC-01"], result: "mytools-result-diagrams.json" },
        { id: "PL-01", kind: "planning", title: "Plano", revision: "r1", approval: "approved", sourceIds: ["SRC-01"], result: "mytools-result-planning-applied.json" }
      ]
    };
    write("manifesto.json", manifest);
    const sync = (file, apply) => JSON.parse(doc("sync", "--root", temporary, "--manifest", path.join(temporary, file),
      "--handoff", passage, ...(apply ? ["--apply"] : []), "--json"));
    const receipt = sync("manifesto.json", true);
    assert.equal(receipt.applied, true);
    assert.equal(receipt.conflicts.length, 0);
    assert.ok(receipt.changes.length >= 2);
    assert.match(fs.readFileSync(path.join(temporary, "especificacao.md"), "utf8"), /Contexto fornecido pelo Nodiagramn/);
    const readme = fs.readFileSync(path.join(temporary, "README.md"), "utf8");
    for (const url of Object.values(applied.issues)) assert.ok(readme.includes(url));
    write("recibo.json", receipt);
    my("refresh-docs", flow, "recibo.json", "--include", "README.md");
    my("check", flow);
    assert.equal(sync("manifesto.json", true).changes.length, 0);
    const { workArtifacts } = await import(pathToFileURL(path.join(tools.draftus, "src", "work-artifacts.js")));
    const wrapped = workArtifacts(read("passagem.json"), {
      target: { owner: "octocat", ownerType: "user", repositories: ["octocat/acervo"] }, reference: "passagem.json"
    }).workPlan;
    core.validateWorkPlan(wrapped, { id: "acervo" });
    write("plano-novo.json", wrapped);
    write("resultado-novo.json", { stage: "planning", outputs: [{ kind: "work-plan", path: "plano-novo.json" }], validation: "Prévia local." });
    manifest.results[1].id = "PL-02";
    manifest.results[1].result = "resultado-novo.json";
    write("manifesto-novo.json", manifest);
    const preview = sync("manifesto-novo.json", false);
    assert.equal(preview.conflicts.length, 0);
    assert.ok(preview.changes.length);
    const real = fs.realpathSync(temporary);
    assert.equal(path.dirname(real), fs.realpathSync(os.tmpdir()));
    assert.match(path.basename(real), /^mytools-integracao-/);
    fs.rmSync(real, { recursive: true, force: true });
    console.log("Passagem local de documentação, diagrama, planejamento e retorno conferida.");
  } catch (error) {
    throw new Error("Arquivos de diagnóstico preservados em " + temporary + ".\n" + error.stack);
  }
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
