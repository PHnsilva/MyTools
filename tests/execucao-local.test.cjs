"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { projectFile } = require("../execucao-local.cjs");

const root = path.resolve(__dirname, "..");
const cli = path.join(root, "fluxo-cli.cjs");
const write = (file, value) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof value === "string" ? value : JSON.stringify(value));
};
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" });

test("recusa caminhos externos e arquivos ausentes", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mytools-path-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.throws(() => projectFile(dir, "../fora"));
  assert.throws(() => projectFile(dir, "ausente.json", true));
  assert.equal(projectFile(dir, "docs/modelo.json"), path.join(dir, "docs", "modelo.json"));
});

test("executa a sequência, retoma e exige aprovação exata antes de escrever", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mytools-run-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const at = (name) => path.join(dir, name);
  const handoff = JSON.parse(fs.readFileSync(path.join(root, "examples/fluxo/passagem.json"), "utf8"));
  write(at("base.json"), handoff);
  write(at("escopo.md"), "# Agenda\n");
  write(at("entrada.json"), {});
  const shared = `
const fs=require("node:fs"), path=require("node:path"), crypto=require("node:crypto");
const a=process.argv.slice(2), opt=(k)=>a[a.indexOf(k)+1];
const save=(p,v)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(v));};
const rel=(p)=>path.relative(process.cwd(),p).replaceAll("\\\\","/");
const result=(p,stage,outputs)=>save(p,{stage,outputs,validation:"CLI sintética."});
fs.appendFileSync("calls.jsonl",JSON.stringify(a)+"\\n");
`;
  const tools = { version: 1, toolPaths: { Dodocx: at("dodocx"), Nodiagramn: at("nodiagramn"), Draftus: at("draftus") } };
  write(at("dodocx/bin/dodocx.cjs"), shared + `
if(a[0]==="sync"){
  const p="docs/projeto/doc.md", before=fs.readFileSync(p), after=Buffer.from("# Documento atualizado");
  const hash=(b)=>crypto.createHash("sha256").update(b).digest("hex");
  const receipt={version:1,projectId:"agenda",applied:a.includes("--apply"),conflicts:[],
    changes:[{path:p,beforeSha256:hash(before),afterSha256:hash(after)}]};
  if(receipt.applied)fs.writeFileSync(p,after);
  console.log(JSON.stringify(receipt));
} else {
const out=opt("--out"); fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,"doc.md"),"# Documento");
fs.copyFileSync("base.json",path.join(out,"passagem.json"));
result("mytools-result-docs.json","docs",[{kind:"documentation",path:rel(path.join(out,"doc.md"))},{kind:"handoff",path:rel(path.join(out,"passagem.json"))}]);
}
`);
  write(at("nodiagramn/bin/nodiagranm.js"), shared + `
const out=opt("-o"), png=out.replace(/\\.json$/,".png");
save(out,{version:1,diagram:"activity"});
fs.writeFileSync(png,Buffer.from([137,80,78,71,13,10,26,10]));
result(opt("--result"),"diagrams",[{kind:"diagram-source",path:rel(out)},{kind:"diagram-image",path:rel(png)}]);
`);
  write(at("draftus/bin/ghpo.js"), shared + `
if(a[0]==="handoff-preview"){
  save(opt("--out"),{version:1,namespace:"agenda",target:{owner:"test",ownerType:"user",repositories:["test/agenda"]},issues:[{key:"A",title:"Tarefa",dependsOn:[]}]});
  save(opt("--review-out"),{}); save(opt("--result"),{});
} else if(a[0]==="organize"&&a.includes("--yes")){
  const plan=JSON.parse(fs.readFileSync(a[1])), url="https://github.com/test/agenda/issues/1";
  const digest=crypto.createHash("sha256").update(JSON.stringify(plan)).digest("hex");
  save(opt("--work-result"),{version:1,kind:"draftus-work-result",mode:"applied",namespace:"agenda",plan:{path:rel(a[1]),sha256:digest},project:"https://github.com/users/test/projects/1",issues:{A:url},bindings:{A:{repo:"test/agenda",number:1,nodeId:"I_1",url}},pending:[],requiresReview:false});
  result(opt("--stage-result"),"planning",[{kind:"work-plan",path:rel(a[1])},{kind:"work-result",path:rel(opt("--work-result"))}]);
} else process.exit(1);
`);
  write(at("tools.json"), tools);
  write(at("manifest.json"), {});
  write(at("run.json"), { version: 1, docs: { input: "entrada.json", out: "docs/projeto" },
    diagrams: { type: "activity", case: "UC-01", source: "docs/modelo.json", result: "diagramas.json" },
    planning: { repo: "test/agenda", ownerType: "user", plan: "plan.json", review: "review.json",
      preview: "preview.json", result: "result.json", stageResult: "stage.json", journal: ".local/journal.json" },
    sync: { manifest: "manifest.json", receipt: "sync.json" } });
  let r = run("init", at("fluxo.json"), "agenda", "Agenda", "escopo.md", "--stages", "docs,diagrams,planning", "--document", "Documento");
  assert.equal(r.status, 0, r.stderr);
  const args = ["run-local", at("fluxo.json"), "--config", "run.json", "--tools", at("tools.json")];
  r = run(...args);
  assert.equal(r.status, 0, r.stderr);
  const preview = JSON.parse(r.stdout);
  assert.equal(preview.status, "awaiting-approval");
  assert.equal(run(...args).status, 0);
  r = run(...args, "--apply-github", "--account", "test", "--approve-plan-sha256", "0".repeat(64));
  assert.notEqual(r.status, 0);
  assert.doesNotMatch(fs.readFileSync(at("calls.jsonl"), "utf8"), /organize/);
  r = run(...args, "--apply-github", "--account", "test", "--approve-plan-sha256", preview.sha256, "--sync-docs");
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).status, "completed");
  assert.equal(fs.readFileSync(at("docs/projeto/doc.md"), "utf8"), "# Documento atualizado");
  assert.equal(run(...args, "--sync-docs").status, 0);
  assert.equal(run("check", at("fluxo.json")).status, 0);
  assert.equal(run(...args).status, 0);
});
