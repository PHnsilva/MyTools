# Validação conjunta do fluxo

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
