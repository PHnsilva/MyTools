(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MyToolsFlow = api;
})(globalThis, function () {
  "use strict";

  const STAGES = [
    {
      id: "docs", tool: "Dodocx", outputs: ["documentation", "handoff"],
      task: "Use o escopo e os documentos solicitados para produzir a documentação e o arquivo de passagem conforme o contrato. Preserve fontes, IDs e dúvidas. Registre apenas fatos fornecidos."
    },
    {
      id: "diagrams", tool: "Nodiagramn", outputs: ["diagram-source", "diagram-image"],
      task: "Use os requisitos, casos de uso e fatos de arquitetura disponíveis. Prepare a entrada nativa da notação adequada, valide com a ferramenta e gere o PNG. Registre o arquivo de rastreabilidade, se houver. Se faltarem fatos, registre a pendência."
    },
    {
      id: "planning", tool: "Draftus", outputs: ["work-plan"],
      task: "Use os requisitos, critérios, dependências e itens de trabalho informados para preparar a prévia de organização. Consulte o diagrama quando necessário. Alterações no GitHub exigem autorização específica."
    },
    {
      id: "prototype", tool: "Prototypa", outputs: ["prototype"],
      task: "Use os casos de uso, jornadas, estados e requisitos de interface informados para gerar o protótipo editável. Consulte as saídas anteriores quando forem úteis. Registre fatos ausentes antes de criar telas."
    }
  ];

  const ACTIONS = {
    docs: ["create", "review"],
    diagrams: ["model", "review"],
    planning: ["organize", "review"],
    prototype: ["model", "review"]
  };
  const ACTION_LABELS = { create: "criar", review: "revisar", model: "modelar", organize: "organizar" };
  const OPTIONAL = {
    docs: ["documentation", "handoff", "review"],
    diagrams: ["diagram-source", "diagram-image", "diagram-trace", "review"],
    planning: ["work-plan", "work-result", "review"],
    prototype: ["prototype", "prototype-preview", "review"]
  };

  function fail(message) { throw new Error(message); }
  function object(value, label) {
    if (!value || typeof value !== "object" || Array.isArray(value)) fail(label + " deve ser um objeto.");
    return value;
  }
  function text(value, label) {
    if (typeof value !== "string" || !value.trim()) fail(label + " deve conter texto.");
    return value.trim();
  }
  function array(value, label, minimum = 0) {
    if (!Array.isArray(value) || value.length < minimum) fail(label + " deve ser uma lista" + (minimum ? " com pelo menos um item." : "."));
    return value;
  }
  function strings(value, label, minimum = 0) {
    const items = array(value, label, minimum).map((item) => text(item, label));
    if (new Set(items).size !== items.length) fail(label + " contém valores repetidos.");
    return items;
  }
  function identifier(value, label) {
    const id = text(value, label);
    if (value !== id || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(id)) fail(label + " deve usar letras, números, ponto, hífen ou sublinhado.");
    return id;
  }
  function relativePath(value, label = "Caminho") {
    const path = text(value, label).replace(/\\/g, "/");
    if (/[\u0000-\u001f:]/.test(path) || path.startsWith("/") ||
        path.split("/").some((part) => !part || part === "." || part === "..")) {
      fail(label + " deve ser relativo à pasta do projeto, sem segmentos . ou ..");
    }
    return path;
  }
  function absolutePath(value, label) {
    const path = text(value, label);
    if (!/^(?:[A-Za-z]:[\\/]|\\\\[^\\]+\\[^\\]+|\/)/.test(path)) fail(label + " deve ser um caminho absoluto.");
    if (/^[A-Za-z]:[\\/]$/.test(path)) return path;
    return path.replace(/[\\/]+$/, "") || "/";
  }
  function validateToolConfig(config) {
    object(config, "Configuração local");
    if (config.version !== 1) fail("Versão da configuração local não suportada.");
    object(config.toolPaths, "Caminhos das ferramentas");
    const known = new Set(STAGES.map((stage) => stage.tool));
    const toolPaths = {};
    for (const [tool, location] of Object.entries(config.toolPaths)) {
      if (!known.has(tool)) fail("Ferramenta desconhecida " + tool + ".");
      toolPaths[tool] = absolutePath(location, "Pasta de " + tool);
    }
    return { version: 1, toolPaths };
  }
  function join(root, path) {
    const separator = /^[A-Za-z]:|^\\\\/.test(root) ? "\\" : "/";
    return root.replace(/[\\/]+$/, "") + separator + path.replace(/\//g, separator);
  }
  function copy(value) { return JSON.parse(JSON.stringify(value)); }
  function now() { return new Date().toISOString(); }
  function stageIndex(id) {
    const index = STAGES.findIndex((stage) => stage.id === id);
    if (index < 0) fail("Etapa desconhecida.");
    return index;
  }
  function routeStages(route) {
    object(route, "Rota");
    if (!["sequence", "single"].includes(route.mode)) fail("Modo de fluxo inválido.");
    const index = stageIndex(route.entry);
    if (!ACTIONS[route.entry].includes(route.action)) fail("Ação inválida para a etapa inicial.");
    const selected = array(route.stages, "Etapas selecionadas", 1);
    if (selected[0] !== route.entry || (route.mode === "single" && selected.length !== 1)) {
      fail("A rota deve começar na ferramenta escolhida.");
    }
    let previous = index - 1;
    object(route.actions, "Ações da rota");
    if (Object.keys(route.actions).some((id) => !selected.includes(id)) || route.actions[route.entry] !== route.action) {
      fail("As ações devem corresponder às etapas selecionadas.");
    }
    return selected.map((id) => {
      const current = stageIndex(id);
      if (current <= previous) fail("Selecione as etapas na ordem definida, sem repetição.");
      if (!ACTIONS[id].includes(route.actions[id])) fail("Ação inválida para " + id + ".");
      previous = current;
      return STAGES[current];
    });
  }
  function stageAction(route, id) {
    return route.actions[id];
  }
  function requiredOutputs(id, action, route) {
    if (id === "docs" && action === "create" && route.stages.length === 1) return ["documentation"];
    return action === "review" ? ["review"] : STAGES[stageIndex(id)].outputs;
  }
  function checkOutputs(id, outputs, action, route) {
    const seen = new Set();
    for (const output of array(outputs, "Saídas", 1)) {
      object(output, "Saída");
      if (!OPTIONAL[id].includes(output.kind)) fail("Tipo de saída inválido para " + id + ".");
      const key = relativePath(output.path, "Caminho da saída").toLowerCase();
      if (seen.has(key)) fail("Saída repetida.");
      seen.add(key);
    }
    for (const kind of requiredOutputs(id, action, route)) {
      if (!outputs.some((output) => output.kind === kind)) fail("Falta a saída " + kind + " em " + id + ".");
    }
    if (id === "docs" && outputs.filter((output) => output.kind === "handoff").length > 1) {
      fail("Registre no máximo um arquivo de passagem.");
    }
  }
  function validateFlow(flow) {
    object(flow, "Fluxo");
    if (flow.version !== 1) fail("Versão do fluxo não suportada.");
    object(flow.project, "Projeto");
    identifier(flow.project.id, "ID do projeto");
    text(flow.project.name, "Nome do projeto");
    object(flow.request, "Requisição");
    relativePath(flow.request.scope, "Arquivo principal");
    strings(flow.request.documents, "Documentos solicitados", flow.route && flow.route.entry === "docs" && flow.route.action === "create" ? 1 : 0);
    for (const file of strings(flow.request.inputFiles, "Arquivos de entrada")) relativePath(file);
    if (flow.request.handoff) relativePath(flow.request.handoff, "Passagem existente");
    const expected = routeStages(flow.route);
    const stages = array(flow.stages, "Etapas", 1);
    if (stages.length !== expected.length) fail("As etapas não correspondem à rota.");
    let outstanding = false;
    stages.forEach((stage, index) => {
      object(stage, "Etapa");
      if (stage.id !== expected[index].id) fail("Ordem de etapas inválida.");
      if (!["pending", "blocked", "completed"].includes(stage.status)) fail("Situação de etapa inválida.");
      if (outstanding && stage.status !== "pending") fail("Uma etapa posterior foi alterada antes da anterior.");
      if (stage.status === "completed") {
        checkOutputs(stage.id, stage.outputs, stageAction(flow.route, stage.id), flow.route);
        const protectedPaths = [
          flow.request.scope, ...flow.request.inputFiles, ...(flow.request.handoff ? [flow.request.handoff] : []),
          ...stages.slice(0, index).flatMap((previous) => previous.outputs.map((output) => output.path)),
          ...stage.outputs.filter((output) => output.kind !== "review").map((output) => output.path)
        ].map((file) => relativePath(file).toLowerCase());
        for (const output of stage.outputs.filter((item) => item.kind === "review")) {
          if (protectedPaths.includes(relativePath(output.path).toLowerCase())) fail("O relatório de revisão deve ser um arquivo separado.");
        }
        text(stage.validation, "Evidência de validação");
        if (!["declared", "files-checked"].includes(stage.verification)) fail("Verificação de arquivos inválida.");
        if (stage.verification === "files-checked") {
          object(stage.fingerprints, "Hashes dos arquivos");
          for (const output of stage.outputs) {
            const hash = stage.fingerprints[relativePath(output.path)];
            if (typeof hash !== "string" || !/^[a-f0-9]{64}$/.test(hash)) fail("Hash de saída inválido.");
          }
        }
      } else {
        if (array(stage.outputs, "Saídas").length) fail("Etapas pendentes não podem ter saídas registradas.");
        if (stage.status === "blocked") text(stage.reason, "Motivo da pendência");
        outstanding = true;
      }
    });
    array(flow.events, "Histórico");
    return flow;
  }
  function createFlow(project, request, route = { mode: "sequence", entry: "docs" }) {
    const entry = route.entry || "docs";
    const first = stageIndex(entry);
    const mode = route.mode || "sequence";
    const stages = route.stages || (mode === "single" ? [entry] : STAGES.slice(first).map((stage) => stage.id));
    const overrides = route.actions || {};
    if (route.action && overrides[entry] && route.action !== overrides[entry]) fail("Ação inicial divergente.");
    const action = route.action || overrides[entry] || ACTIONS[entry][0];
    const actions = Object.fromEntries(stages.map((id) => [id, overrides[id] || (ACTIONS[id] || [])[0]]));
    if (Object.keys(overrides).some((id) => !stages.includes(id))) fail("Ação informada para etapa fora da rota.");
    actions[entry] = action;
    const selected = {
      mode,
      entry,
      action,
      stages,
      actions
    };
    const selectedStages = routeStages(selected);
    const flow = {
      version: 1,
      project: { id: identifier(project.id, "ID do projeto"), name: text(project.name, "Nome do projeto") },
      route: selected,
      request: {
        scope: relativePath(request.scope, "Arquivo principal"),
        documents: strings(request.documents || [], "Documentos solicitados"),
        inputFiles: strings(request.inputFiles || [], "Arquivos de entrada").map((file) => relativePath(file)),
        ...(request.handoff ? { handoff: relativePath(request.handoff) } : {})
      },
      stages: selectedStages.map((stage) => ({ id: stage.id, status: "pending", outputs: [] })),
      events: [{ at: now(), action: "created" }]
    };
    return validateFlow(flow);
  }
  function nextStage(flow) {
    validateFlow(flow);
    const index = flow.stages.findIndex((stage) => stage.status !== "completed");
    if (index < 0) return null;
    const stage = STAGES[stageIndex(flow.stages[index].id)];
    const action = stageAction(flow.route, stage.id);
    return { ...stage, action, outputs: requiredOutputs(stage.id, action, flow.route), status: flow.stages[index].status, reason: flow.stages[index].reason };
  }
  function recordStage(flow, result) {
    const next = nextStage(flow);
    object(result, "Resultado");
    if (!next || result.stage !== next.id) fail("Registre somente a próxima etapa do fluxo.");
    checkOutputs(next.id, result.outputs, next.action, flow.route);
    const updated = copy(flow);
    const index = updated.stages.findIndex((stage) => stage.id === next.id);
    const outputs = result.outputs.map((item) => ({ kind: item.kind, path: relativePath(item.path) }));
    const validation = text(result.validation, "Evidência de validação");
    updated.stages[index] = { id: next.id, status: "completed", outputs, validation, verification: "declared", completedAt: now() };
    updated.events.push({ at: now(), action: "completed", stage: next.id, verification: "declared" });
    return validateFlow(updated);
  }
  function refreshDocs(flow, receipt, receiptPath, receiptSha256, additionalDocuments = []) {
    validateFlow(flow);
    const stage = flow.stages.find((item) => item.id === "docs");
    if (!stage || stage.status !== "completed" || stage.verification !== "files-checked" ||
        stageAction(flow.route, "docs") !== "create") {
      fail("A atualização exige uma etapa de criação de documentos conferida pela CLI.");
    }
    object(receipt, "Recibo do Dodocx");
    if (receipt.version !== 1 || receipt.projectId !== flow.project.id || receipt.applied !== true ||
        !Array.isArray(receipt.conflicts) || receipt.conflicts.length) {
      fail("O recibo deve indicar uma atualização aplicada sem conflitos ao mesmo projeto.");
    }
    const hash = (value) => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
    if (!hash(receiptSha256)) fail("Hash do recibo inválido.");
    const name = relativePath(receiptPath, "Recibo");
    const changes = array(receipt.changes, "Alterações");
    const seen = new Set();
    const documents = new Map(stage.outputs.filter((output) => output.kind === "documentation")
      .map((output) => [relativePath(output.path).toLowerCase(), relativePath(output.path)]));
    const otherPaths = new Set(flow.stages.flatMap((item) => item.outputs
      .filter((output) => item.id !== "docs" || output.kind !== "documentation")
      .map((output) => relativePath(output.path).toLowerCase())));
    const included = new Map();
    for (const file of array(additionalDocuments, "Documentos adicionais")) {
      const key = relativePath(file, "Documento adicional").toLowerCase();
      if (!key.endsWith(".md") || documents.has(key) || otherPaths.has(key) || included.has(key)) {
        fail("Documento adicional inválido ou já registrado " + file + ".");
      }
      included.set(key, relativePath(file));
    }
    const normalized = changes.map((change) => {
      object(change, "Alteração");
      const path = relativePath(change.path, "Arquivo atualizado");
      const key = path.toLowerCase();
      if (seen.has(key) || key === name.toLowerCase() || otherPaths.has(key)) fail("Caminho repetido ou pertencente a outra etapa " + path + ".");
      seen.add(key);
      if (!hash(change.beforeSha256) || !hash(change.afterSha256) || change.beforeSha256 === change.afterSha256) {
        fail("Hashes de alteração inválidos " + path + ".");
      }
      return { path, beforeSha256: change.beforeSha256, afterSha256: change.afterSha256 };
    });
    if (flow.events.some((event) => event.action === "docs-synchronized" && event.receiptSha256 === receiptSha256)) {
      return copy(flow);
    }
    const changed = new Set(normalized.map((change) => change.path.toLowerCase()));
    for (const file of included.keys()) if (!changed.has(file)) fail("Documento adicional ausente do recibo " + file + ".");
    for (const change of normalized) {
      const key = change.path.toLowerCase();
      const tracked = documents.get(key);
      if (tracked) {
        if (stage.fingerprints[tracked] !== change.beforeSha256) fail("A versão anterior não corresponde ao registro " + change.path + ".");
      } else {
        const markdown = key.replace(/\.(pdf|docx|html|txt)$/i, ".md");
        if (!included.has(key) && (markdown === key || (!documents.has(markdown) && !included.has(markdown)) || !changed.has(markdown))) {
          fail("O recibo contém um arquivo fora da documentação registrada " + change.path + ".");
        }
      }
    }
    if (!normalized.length) return copy(flow);
    const updated = copy(flow);
    const target = updated.stages.find((item) => item.id === "docs");
    for (const change of normalized) {
      const tracked = documents.get(change.path.toLowerCase());
      if (tracked) target.fingerprints[tracked] = change.afterSha256;
    }
    updated.events.push({ at: now(), action: "docs-synchronized", receipt: name, receiptSha256, changes: normalized,
      ...(included.size ? { additionalDocuments: [...included.values()] } : {}) });
    return validateFlow(updated);
  }
  function blockStage(flow, id, reason) {
    const next = nextStage(flow);
    if (!next || next.id !== id) fail("Registre uma pendência somente na próxima etapa.");
    const updated = copy(flow);
    const message = text(reason, "Motivo da pendência");
    updated.stages[updated.stages.findIndex((stage) => stage.id === id)] = { id, status: "blocked", outputs: [], reason: message };
    updated.events.push({ at: now(), action: "blocked", stage: id, reason: message });
    return validateFlow(updated);
  }
  function resetStage(flow, id, reason) {
    validateFlow(flow);
    const index = flow.stages.findIndex((stage) => stage.id === id);
    if (index < 0) fail("A etapa não pertence a esta rota.");
    if (flow.stages[index].status === "pending") fail("A etapa já está pendente.");
    const message = text(reason, "Motivo da reabertura");
    const updated = copy(flow);
    const previous = updated.stages.slice(index).filter((stage) => stage.status !== "pending");
    updated.stages = updated.stages.map((stage, i) => i < index ? stage : { id: stage.id, status: "pending", outputs: [] });
    updated.events.push({ at: now(), action: "reset", stage: id, reason: message, previous });
    return validateFlow(updated);
  }

  function validateWorkPlan(plan, project) {
    object(plan, "Plano de trabalho");
    if (plan.kind !== undefined) {
      if (plan.kind !== "draftus-work-plan" || plan.version !== 1) fail("Formato de plano Draftus não suportado.");
      object(plan.project, "Projeto do plano");
      identifier(plan.project.id, "ID do projeto do plano");
      if (project && plan.project.id !== project.id) fail("O projeto do plano não corresponde ao fluxo.");
      text(plan.revision, "Revisão do plano");
    }
    const config = plan.kind === "draftus-work-plan" ? object(plan.config, "Configuração do plano") : plan;
    if (config.version !== 1) fail("Versão do plano de trabalho não suportada.");
    const keys = new Set();
    const issues = array(config.issues, "Issues do plano");
    for (const issue of issues) {
      object(issue, "Issue do plano");
      const key = identifier(issue.key, "Chave da issue");
      if (keys.has(key)) fail("Chave de issue repetida " + key + ".");
      keys.add(key);
      text(issue.title, "Título da issue");
    }
    for (const issue of issues) {
      for (const dependency of strings(issue.dependsOn || [], "Dependências da issue")) {
        if (!keys.has(dependency)) fail("Dependência de issue inexistente " + dependency + ".");
      }
    }
    return plan;
  }
  function validateWorkResult(result, plan, planPath, planHash) {
    validateWorkPlan(plan);
    object(result, "Resultado do Draftus");
    const config = plan.kind === "draftus-work-plan" ? plan.config : plan;
    if (result.version !== 1 || result.kind !== "draftus-work-result" || result.mode !== "applied") {
      fail("Resultado aplicado do Draftus v1 esperado.");
    }
    object(result.plan, "Referência do plano");
    if (relativePath(result.plan.path) !== relativePath(planPath) || result.plan.sha256 !== planHash ||
        result.namespace !== config.namespace) fail("O resultado não corresponde ao plano registrado.");
    if (!Array.isArray(result.pending) || result.requiresReview !== false || result.pending.length) {
      fail("O Draftus informa pendências. Revise-as antes de concluir o planejamento.");
    }
    const owner = text(config.target?.owner, "Owner do plano");
    const ownerType = config.target?.ownerType;
    const projectUrl = typeof result.project === "string" &&
      /^https:\/\/github\.com\/(users|orgs)\/([A-Za-z0-9_.-]+)\/projects\/([1-9]\d*)$/i.exec(result.project);
    if (!["user", "organization"].includes(ownerType) || !projectUrl || projectUrl[2].toLowerCase() !== owner.toLowerCase() ||
        projectUrl[1].toLowerCase() !== (ownerType === "user" ? "users" : "orgs") ||
        config.target.projectNumber && Number(projectUrl[3]) !== config.target.projectNumber) {
      fail("Endereço do Project inválido ou divergente.");
    }
    object(result.issues, "Links das issues");
    object(result.bindings, "Identidades das issues");
    const repositories = array(config.target?.repositories, "Repositórios do plano", 1).map((name) => text(name, "Repositório").toLowerCase());
    const expected = new Map(config.issues.map((issue) => [issue.key, issue]));
    const urls = new Set(), nodeIds = new Set();
    if (Object.keys(result.bindings).length !== expected.size) fail("Identidades de issues incompletas.");
    for (const [key, url] of Object.entries(result.issues)) {
      const match = typeof url === "string" && /^https:\/\/github\.com\/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)\/issues\/[1-9]\d*$/i.exec(url);
      const issue = expected.get(key), binding = result.bindings[key];
      const repository = issue && (issue.repo || config.target.repositories[0]);
      if (!issue || !match || typeof repository !== "string" || !repositories.includes(match[1].toLowerCase()) ||
          match[1].toLowerCase() !== repository.toLowerCase() || !binding ||
          typeof binding.nodeId !== "string" || !binding.nodeId || nodeIds.has(binding.nodeId) ||
          !Number.isSafeInteger(binding.number) || typeof binding.repo !== "string" ||
          binding.repo.toLowerCase() !== repository.toLowerCase() || binding.url !== url ||
          !url.toLowerCase().endsWith("/issues/" + binding.number) || urls.has(url.toLowerCase())) {
        fail("Link de issue inválido ou divergente " + key + ".");
      }
      urls.add(url.toLowerCase());
      nodeIds.add(binding.nodeId);
      expected.delete(key);
    }
    if (expected.size) fail("O resultado não contém links para todas as issues do plano.");
    return result;
  }
  function validateHandoff(handoff, project) {
    object(handoff, "Arquivo de passagem");
    if (handoff.version !== 1) fail("Versão do arquivo de passagem não suportada.");
    object(handoff.project, "Projeto da passagem");
    identifier(handoff.project.id, "ID do projeto da passagem");
    text(handoff.project.name, "Nome do projeto da passagem");
    if (project && handoff.project.id !== project.id) fail("O projeto da passagem não corresponde ao fluxo.");
    text(handoff.revision, "Revisão da passagem");
    const categories = ["sources", "requirements", "useCases", "architecture", "workItems", "uiFlows", "openQuestions"];
    const ids = {};
    const all = new Set();
    for (const category of categories) {
      const entries = array(handoff[category], category, ["sources", "requirements"].includes(category) ? 1 : 0);
      ids[category] = new Set();
      for (const entry of entries) {
        object(entry, category);
        const id = identifier(entry.id, "ID de " + category);
        if (all.has(id)) fail("ID repetido na passagem, " + id + ".");
        all.add(id);
        ids[category].add(id);
      }
    }
    function refs(value, label, category, minimum = 0) {
      const normalized = strings(value, label, minimum);
      for (let index = 0; index < normalized.length; index++) {
        const id = normalized[index];
        if (value[index] !== id) fail(label + " contém um ID com espaços extras.");
        identifier(id, label);
        if (!ids[category].has(id)) fail(label + " aponta para ID inexistente, " + id + ".");
      }
    }
    for (const item of handoff.sources) text(item.reference, "Referência da fonte");
    for (const item of handoff.requirements) {
      text(item.statement, "Requisito");
      strings(item.acceptance, "Critérios de aceite");
      refs(item.sourceIds, "Fontes do requisito", "sources", 1);
      refs(item.dependsOn, "Dependências do requisito", "requirements");
    }
    for (const item of handoff.useCases) {
      text(item.name, "Nome do caso de uso");
      strings(item.steps, "Passos do caso de uso", 1);
      refs(item.requirementIds, "Requisitos do caso de uso", "requirements", 1);
    }
    for (const item of handoff.architecture) {
      text(item.statement, "Fato de arquitetura");
      refs(item.requirementIds, "Requisitos da arquitetura", "requirements");
      refs(item.sourceIds, "Fontes da arquitetura", "sources", 1);
    }
    for (const item of handoff.workItems) {
      text(item.title, "Título do item");
      refs(item.requirementIds, "Requisitos do item", "requirements", 1);
      refs(item.dependsOn, "Dependências do item", "workItems");
    }
    for (const item of handoff.uiFlows) {
      text(item.name, "Nome da jornada");
      refs(item.useCaseIds, "Casos de uso da jornada", "useCases", 1);
      strings(item.steps, "Passos da jornada", 1);
    }
    for (const item of handoff.openQuestions) {
      text(item.question, "Pergunta pendente");
      refs(item.sourceIds, "Fontes da pergunta", "sources");
    }
    for (const category of ["requirements", "workItems"]) {
      const byId = new Map(handoff[category].map((item) => [item.id, item]));
      const visiting = new Set(), visited = new Set();
      function visit(id) {
        if (visiting.has(id)) fail("Ciclo de dependências em " + category + ".");
        if (visited.has(id)) return;
        visiting.add(id);
        for (const dependency of byId.get(id).dependsOn) visit(dependency);
        visiting.delete(id);
        visited.add(id);
      }
      for (const id of byId.keys()) visit(id);
    }
    return handoff;
  }

  function buildInstruction(flow, locations) {
    const next = nextStage(flow);
    if (!next) return "O fluxo está concluído.";
    const projectRoot = absolutePath(locations.projectRoot, "Pasta do projeto");
    const toolsRoot = absolutePath(locations.toolsRoot, "Pasta das ferramentas");
    const contract = absolutePath(locations.contract, "Contrato");
    const cliRoot = absolutePath(locations.cliRoot, "Pasta do MyTools");
    const flowFile = absolutePath(locations.flowFile, "Arquivo do fluxo");
    const toolPath = locations.toolPaths?.[next.tool]
      ? absolutePath(locations.toolPaths[next.tool], "Pasta de " + next.tool)
      : join(toolsRoot, next.tool);
    const lines = [
      "Use " + next.tool + " para " + ACTION_LABELS[next.action] + " no projeto " + flow.project.name + ".",
      "Ferramenta local " + toolPath + ". Leia o README e as instruções desse repositório. Se a implementação estiver ausente, registre a pendência.",
      "Fluxo " + flowFile + ". Projeto " + flow.project.id + ".",
      "Pasta do projeto " + projectRoot + ".",
      "Arquivo principal " + join(projectRoot, flow.request.scope) + ".",
      next.action === "review"
        ? "Revise os arquivos existentes. Registre achados, evidências, limitações e recomendações em um relatório de revisão. Preserve os arquivos originais, salvo autorização específica."
        : next.id === "docs" && flow.route.stages.length === 1
          ? "Produza os documentos solicitados a partir dos arquivos disponíveis. Preserve fontes e registre dúvidas. Gere uma passagem estruturada somente se for útil."
          : next.task
    ];
    if (flow.request.inputFiles.length) {
      lines.push("Outras entradas " + flow.request.inputFiles.map((file) => join(projectRoot, file)).join(", ") + ".");
    }
    if (flow.request.documents.length && next.id === "docs") {
      lines.push("Documentos solicitados " + flow.request.documents.join(", ") + ".");
    }
    const prior = flow.stages.filter((stage) => stage.status === "completed");
    const handoff = prior.flatMap((stage) => stage.outputs).find((item) => item.kind === "handoff");
    const handoffPath = handoff ? handoff.path : flow.request.handoff;
    if (handoffPath) {
      lines.push("Passagem " + join(projectRoot, handoffPath) + ".");
      lines.push("Contrato da passagem " + contract + ".");
    } else if (next.id === "docs" && next.action === "create" && flow.route.stages.length > 1) {
      lines.push("Contrato da passagem " + contract + ".");
    }
    const priorOutputs = prior.flatMap((stage) => stage.outputs)
      .filter((item) => ["documentation", "diagram-source", "diagram-trace", "work-plan", "review", "prototype"].includes(item.kind));
    if (priorOutputs.length) {
      lines.push("Resultados anteriores, se necessários, " + priorOutputs.map((item) => join(projectRoot, item.path)).join(", ") + ".");
    }
    if (next.status === "blocked") lines.push("Pendência registrada " + next.reason + ".");
    const resultFile = join(projectRoot, "mytools-result-" + next.id + ".json");
    const quote = (value) => "'" + value.replace(/'/g, "''") + "'";
    if (next.id === "planning" && next.action === "organize" && handoffPath) {
      const cli = "node " + quote(join(toolPath, "bin/ghpo.js"));
      const plan = quote(join(projectRoot, "draftus-plano.json"));
      const applied = quote(join(projectRoot, "draftus-resultado.json"));
      lines.push("Confirme o repositório, o tipo do owner e a conta GitHub. Substitua os campos entre < > nos comandos.");
      lines.push(cli + " handoff-preview " + quote(join(projectRoot, handoffPath)) + " --out " + plan +
        " --repo <OWNER/REPO> --owner-type <user-ou-organization> --project-root " + quote(projectRoot));
      lines.push(cli + " organize " + plan + " --account <CONTA>");
      lines.push("Confira a prévia. Somente após autorização específica para o alvo, aplique e registre o resultado.");
      lines.push(cli + " organize " + plan + " --account <CONTA> --yes --work-result " + applied +
        " --stage-result " + quote(resultFile) + " --project-root " + quote(projectRoot));
      lines.push("Use caminhos novos se as saídas já existirem. Confira as pendências do Draftus antes de registrar.");
      lines.push("node " + quote(join(cliRoot, "fluxo-cli.cjs")) + " record " + quote(flowFile) + " " + quote(resultFile));
      return lines.join("\n");
    }
    const example = {
      stage: next.id,
      outputs: next.outputs.map((kind) => ({ kind, path: "caminho/arquivo" })),
      validation: "Descreva a validação realizada e sua evidência"
    };
    lines.push("Grave " + resultFile + " como JSON neste formato, substituindo os caminhos e a evidência.");
    lines.push(JSON.stringify(example));
    lines.push("Registre o resultado com a CLI. Se o arquivo de resultado já existir, escolha outro nome e ajuste o comando.");
    lines.push("node " + quote(join(cliRoot, "fluxo-cli.cjs")) + " record " + quote(flowFile) + " " + quote(resultFile));
    return lines.join("\n");
  }

  return { STAGES, ACTIONS, ACTION_LABELS, OPTIONAL, createFlow, validateFlow, validateHandoff, validateWorkPlan, validateWorkResult, nextStage, recordStage, refreshDocs, blockStage, resetStage, buildInstruction, relativePath, absolutePath, validateToolConfig };
});
