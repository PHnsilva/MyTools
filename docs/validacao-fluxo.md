# Validação conjunta do fluxo

## Fluxo principal sem Prototypa

Em 21/12/2026, a execução local com o exemplo sintético Acervo percorreu
Dodocx, Nodiagramn e Draftus. O Dodocx gerou documentos em Markdown e PDF e
a passagem. O Nodiagramn gerou o diagrama e seu contexto. O Draftus produziu
a prévia local do planejamento. A aplicação do Draftus foi exercitada com o
adaptador simulado, incluindo os vínculos e uma segunda execução sem novas
escritas. O Dodocx incorporou os resultados à documentação,
e o MyTools registrou o recibo sem reabrir as etapas seguintes.

| Projeto | Revisão de código | Branch local |
| --- | --- | --- |
| MyTools | `38e592c` e alterações desta revisão | `fix/retorno-documental` |
| Dodocx | `c035811` | `codex/dodocx-batch-integration` |
| Nodiagramn | `e83fc07` | `feat/modelagem-livre-contexto` |
| Draftus | `1a78dac` | `codex/mytools-4-guided-organization` |

A conferência final aceitou os arquivos atualizados e seus hashes. O MyTools
conferiu o resultado aplicado do Draftus, os vínculos e os endereços das issues.
Repetir
a sincronização não produziu alterações. A prévia também aceitou o envelope
novo do Draftus. Não houve escrita no GitHub real nem avaliação de economia de tokens.
O exemplo não comprova publicação, aplicação remota ou qualidade semântica.

As suítes locais registraram 14 testes aprovados no MyTools, 207 no Nodiagramn
e 185 no Draftus. No Dodocx, 34 passaram e quatro foram omitidos. Três desses
quatro exigem uma cópia histórica específica do MyTools e um exige Prototypa.

Para repetir com as cópias locais indicadas em `mytools.local.json` ou nas
pastas padrão, execute `node tests/integracao-local.cjs`. Também é possível
informar as pastas explicitamente com `--dodocx`, `--nodiagramn` e
`--draftus`. O teste usa arquivos temporários sintéticos e preserva a pasta
de diagnóstico em caso de falha.

## Registro histórico do fluxo com quatro ferramentas

Em 20/12/2026, uma sequência local com o projeto sintético Acervo local percorreu as quatro ferramentas. O MyTools registrou as saídas de cada etapa e conferiu os arquivos e seus hashes. O resultado final de `check` foi válido e `next` informou que o fluxo estava concluído.

## Revisões utilizadas

| Projeto | Revisão | Branch de desenvolvimento |
| --- | --- | --- |
| MyTools | `ba68f86` na criação e `8b004a4` na conferência final | `feat/4-fluxo-integrado` |
| Dodocx | `35c8387` | `codex/dodocx-mytools-handoff` |
| Nodiagramn | `f758140` | `feat/mytools-passage-adapter` |
| Draftus | `e6a340c` | `codex/mytools-4-local-preview` |
| Prototypa | `2ff92b6` | `codex/prototypa-fluxo-parcial` |

A execução usou Node.js 24.22.3. As adaptações das quatro ferramentas estavam em cópias locais das branches de desenvolvimento.

O PNG de arquitetura foi regenerado com a revisão local `83f2bb8` do Nodiagramn, que atualiza a marca nos rodapés. A passagem conjunta acima usou `f758140`.

## Resultados

- Dodocx gerou dois documentos e uma passagem com três fontes, dois requisitos e uma dúvida registrada.
- Nodiagramn gerou e validou o modelo, o PNG e o rastreio de um diagrama de atividade.
- Draftus gerou uma prévia local de dois itens de trabalho, sem gravar no GitHub.
- Prototypa gerou o modelo e a prévia HTML da jornada `UI-01`.
- MyTools registrou as quatro etapas com a verificação `files-checked` e conferiu os arquivos ao final.

## Limites e reprodução

A execução utilizou dados estruturados e comandos das ferramentas. A escolha das entradas e a avaliação do conteúdo continuam com o agente. A qualidade visual e a acessibilidade do protótipo exigem revisão. A economia de tokens da sequência completa ainda precisa ser medida em tarefas comparáveis.

Para repetir, prepare as versões indicadas, instale as dependências documentadas em cada repositório e configure os caminhos locais conforme o [guia do fluxo](fluxo.md). Use o [contrato de passagem](contrato-fluxo.md) e os [exemplos](../examples/fluxo/) para criar um projeto sintético. Após registrar as etapas, confira o arquivo com `node fluxo-cli.cjs check CAMINHO_DO_FLUXO`.
