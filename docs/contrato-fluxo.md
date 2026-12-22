# Contrato local do fluxo

O contrato descreve referências e resultados para o MyTools. Cada ferramenta mantém seus formatos nativos. O agente prepara a passagem quando ela é necessária. A CLI do MyTools não converte documentos nem executa ferramentas.

## Rota e estado

O arquivo do fluxo usa JSON UTF-8 com `version` igual a `1`. O exemplo abaixo inicia somente a revisão de um diagrama existente.

~~~json
{
  "version": 1,
  "project": { "id": "agenda", "name": "Agenda" },
  "route": {
    "mode": "single",
    "entry": "diagrams",
    "action": "review",
    "stages": ["diagrams"],
    "actions": { "diagrams": "review" }
  },
  "request": {
    "scope": "docs/implantacao.json",
    "documents": [],
    "inputFiles": ["docs/escopo.md"]
  },
  "stages": [{ "id": "diagrams", "status": "pending", "outputs": [] }],
  "events": []
}
~~~

Em `route`, `mode` aceita `single` ou `sequence`. `stages` contém as etapas escolhidas na ordem `docs`, `diagrams`, `planning`, `prototype`. Uma sequência pode omitir etapas. `action` indica a ação inicial e `actions` registra a ação de cada etapa. As opções são `create` para documentos, `model` para diagramas e protótipos, `organize` para planejamento ou `review` para qualquer ferramenta.

`request.scope` aponta para o arquivo principal, seja um escopo ou um artefato existente. `inputFiles` lista arquivos adicionais. `documents` descreve os documentos solicitados ao Dodocx. `handoff` é um caminho opcional para uma passagem existente. Os caminhos de arquivos são relativos à pasta do fluxo e não aceitam `..` ou caminhos absolutos.

Cada etapa fica `pending`, `blocked` ou `completed`. Uma pendência registra `reason`. Um resultado concluído registra `outputs`, `validation` e `verification`. A CLI acrescenta hashes SHA-256 das saídas ao registrar o resultado. O histórico `events` preserva registros de conclusão, pendência e reabertura.

O retorno aplicado pelo Dodocx pode ser registrado com `refresh-docs` após
conferir o recibo local de `sync --apply --json`. O evento
`docs-synchronized` preserva os hashes anteriores e novos das alterações,
além do caminho e hash do recibo. A CLI compara os arquivos atuais e os hashes
registrados antes de atualizar a documentação no fluxo. A origem do recibo
deve ser confirmada pelo responsável.
Arquivos Markdown existentes fora das saídas registradas podem ser indicados
com `--include`. O histórico registra essa indicação, sem hash anterior
verificado pelo MyTools.

## Passagem estruturada

O [exemplo de passagem](../examples/fluxo/passagem.json) mostra todos os campos. A passagem é exigida quando o Dodocx cria documentação para etapas posteriores da rota. Para uso independente ou entrada em outra etapa, ela é opcional.

| Campo | Conteúdo |
| --- | --- |
| `version`, `project`, `revision` | Versão `1`, ID e nome do projeto, revisão informada pelo produtor. |
| `sources` | Itens com `id` e `reference` para a origem verificável. Inclua seção ou revisão quando disponível. |
| `requirements` | Itens com `id`, `statement`, `acceptance`, `sourceIds` e `dependsOn`. |
| `useCases` | Itens com `id`, `name`, `steps` e `requirementIds`. |
| `architecture` | Fatos com `id`, `statement`, `requirementIds` e `sourceIds`. |
| `workItems` | Itens com `id`, `title`, `requirementIds` e `dependsOn`. |
| `uiFlows` | Jornadas com `id`, `name`, `useCaseIds` e `steps`. |
| `openQuestions` | Dúvidas com `id`, `question` e `sourceIds`. |

IDs são únicos na passagem. Referências apontam para IDs existentes. Dependências de requisitos e itens de trabalho não podem formar ciclos. `sources` e `requirements` precisam de pelo menos um item. As demais listas podem ficar vazias quando a informação estiver ausente. Registre dúvidas reais em `openQuestions` e preserve a origem dos fatos. A validação verifica estrutura e referências, sem comprovar a correção dos fatos.

## Resultado de uma etapa

O agente grava um JSON separado. O exemplo representa uma saída de documentação.

~~~json
{
  "stage": "docs",
  "outputs": [
    { "kind": "documentation", "path": "docs/especificacao.md" },
    { "kind": "handoff", "path": "docs/passagem.json" }
  ],
  "validation": "Descreva a verificação realizada e a evidência correspondente."
}
~~~

| Etapa | Saídas esperadas |
| --- | --- |
| Dodocx | `documentation` e, quando houver etapa posterior na rota, `handoff`. |
| Nodiagramn | `diagram-source` com JSON nativo e `diagram-image` com PNG. `diagram-trace` é opcional para rastreabilidade. |
| Draftus | `work-plan` em JSON. `work-result` é opcional. |
| Prototypa | `prototype` com arquivo de entrada do modelo editável. `prototype-preview` é opcional. |
| Revisão de qualquer ferramenta | `review` com relatório separado de achados, localização, evidência, impacto e sugestão. |

Para uma revisão, preserve os originais. Alterações nos arquivos examinados exigem autorização específica. O resultado pode incluir outras saídas da própria ferramenta quando pertinentes.

Os caminhos devem apontar para arquivos existentes e não vazios. Para modelos com vários arquivos, indique o arquivo de entrada e documente os demais no resultado da ferramenta. A CLI confere a existência, o formato básico de JSON e PNG quando aplicável, o contrato de passagem e os hashes registrados. Ela não valida a semântica de diagramas, planos ou protótipos. Registre em `validation` a verificação nativa e suas limitações.

Para `work-plan`, a CLI aceita uma configuração ou plano compilado do Draftus
com `version: 1` e `issues`, ou o envelope `draftus-work-plan` v1 com
`project`, `revision` e `config`. Confere chaves, títulos e referências de
dependência. Apenas o envelope identifica o projeto. A validação nativa do
Draftus continua necessária para verificar o plano completo.

Quando houver `work-result`, registre também o plano correspondente. O
resultado aplicado `draftus-work-result` v1 deve referenciar o caminho e o
hash do plano, identificar o Project e incluir um link por issue do repositório
selecionado. O hash usa o JSON do plano serializado sem espaços adicionais,
como no Draftus. Pendências informadas impedem concluir a etapa até a revisão.
Os links são conferidos estruturalmente, sem consulta ao GitHub.
