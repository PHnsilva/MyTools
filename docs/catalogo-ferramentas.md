# Catálogo das ferramentas

Consulte este guia antes de instalar. A conferência de 21/12/2026 considerou as branches padrão e os PRs indicados. Os quatro repositórios estavam públicos. A instalação segue a branch padrão e preserva as pastas locais modificadas.

| Ferramenta | Finalidade | Estado verificado em `main` |
| --- | --- | --- |
| [Dodocx](https://github.com/PHnsilva/Dodocx) | Estruturar, revisar e manter documentação de projetos. | README de apresentação. Os PRs [#2](https://github.com/PHnsilva/Dodocx/pull/2) e [#3](https://github.com/PHnsilva/Dodocx/pull/3) estavam em rascunho. |
| [Nodiagramn](https://github.com/PHnsilva/Nodiagramn) | Criar e editar diagramas locais em PNG. | CLI 0.2.0 com C4 de implantação, UML de atividades e casos de uso, catálogo offline e edição incremental. O [PR #46](https://github.com/PHnsilva/Nodiagramn/pull/46) estava em rascunho. |
| [Draftus](https://github.com/PHnsilva/Draftus) | Organizar GitHub Projects e Issues. | README de apresentação. A CLI/MCP permanece em desenvolvimento nos PRs [#4](https://github.com/PHnsilva/Draftus/pull/4) e [#18](https://github.com/PHnsilva/Draftus/pull/18). |
| [Prototypa](https://github.com/PHnsilva/Prototypa) | Transformar requisitos e fluxos em wireframes revisáveis. | README de apresentação. O [PR #1](https://github.com/PHnsilva/Prototypa/pull/1) tratava da licença. |

## Instalação

No Windows, instale Git, Node.js 24 ou superior e npm. Na pasta do MyTools, execute

~~~powershell
.\install.ps1
.\Open-MyTools.ps1
~~~

O instalador clona os repositórios em `tools/`. Para Nodiagramn, prepara as dependências publicadas com `npm ci --ignore-scripts`. Os demais repositórios ainda não publicam comandos de instalação executáveis em `main`. PRs em desenvolvimento não são instalados automaticamente.

## Versões do fluxo principal

O fluxo local verificado usa revisões de desenvolvimento de
[Dodocx](https://github.com/PHnsilva/Dodocx),
[Nodiagramn](https://github.com/PHnsilva/Nodiagramn) e
[Draftus](https://github.com/PHnsilva/Draftus). Em `main`, o Dodocx e o
Draftus ainda apresentam apenas a documentação inicial. O Nodiagramn publica
a CLI de diagramas, mas a adaptação à passagem MyTools está na revisão local
de desenvolvimento. O instalador padrão não obtém essas adaptações.

Para conferir o fluxo antes da integração das revisões, use cópias locais
das branches indicadas no [registro de validação](validacao-fluxo.md) e
configure os caminhos em `mytools.local.json` conforme o
[guia do fluxo](fluxo.md). As revisões locais ainda podem não estar disponíveis
no GitHub. Os links acima apontam para os repositórios oficiais.

## Uso independente

Selecione a ferramenta no MyTools e copie a instrução para o Codex. Para criar uma rota parcial ou revisar um artefato existente, abra [o fluxo](../fluxo.html) e selecione a ação e as entradas. Cada ferramenta pode receber arquivos existentes. O manifesto de passagem é opcional na entrada independente.

As ações de criação, revisão e integração descritas no fluxo são objetivos de coordenação. Quando a implementação nativa ainda não estiver publicada, registre a pendência e consulte o repositório da ferramenta.

### Nodiagramn

Em seu checkout, consulte o README e os exemplos nativos. O nome da CLI publicada ainda é `nodiagranm`.

~~~powershell
npm.cmd ci --ignore-scripts
node .\bin\nodiagranm.js .\examples\implantacao.json --check
node .\bin\nodiagranm.js .\examples\implantacao.json -o .\examples\implantacao.png
node .\bin\nodiagranm.js .\examples\atividades.json -o .\examples\atividades.png
node .\bin\nodiagranm.js .\examples\casos-de-uso.json -o .\examples\casos-de-uso.png
node .\bin\nodiagranm.js catalog search 'banco distribuído' --kind decisions --json
node .\bin\nodiagranm.js --help
~~~

Para evoluir um diagrama existente, consulte a seção de edição incremental do README. A CLI documenta consultas, prévias, aplicação de deltas, histórico e reversão.

### Draftus

Os PRs descrevem uma CLI e servidor MCP para planejar e aplicar alterações em Issues e Projects. Consulte a revisão específica antes de usar. Escritas no GitHub exigem autorização.

### Dodocx e Prototypa

Os READMEs apresentam as finalidades. Geração, modelagem e revisão independentes estão em definição nos projetos. Os comandos ainda não estão publicados em `main`.

## Licença e limites

O MyTools usa a Licença Proprietária de Consulta 1.0. Consulte o `LICENSE` de cada ferramenta antes de usá-la. Solicitações de autorização podem ser enviadas a [PHnsilva1@gmail.com](mailto:PHnsilva1@gmail.com).

Cada ferramenta responde pelos próprios testes e medições de tokens. O MyTools encaminha instruções e referências locais. A economia percentual ainda precisa ser medida em cada ferramenta.
