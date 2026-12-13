# Catálogo das ferramentas

Este guia serve para escolher uma ferramenta antes de instalar. Foi conferido em 13/12/2026 nos repositórios públicos, nos READMEs da branch padrão `main` e, quando indicado, no PR de implementação.

## O que o MyTools faz

O MyTools instala os quatro repositórios em pastas separadas, abre uma interface local e copia uma instrução para o Codex apontando somente para a ferramenta selecionada. Ele não combina os códigos, não executa as ferramentas e não chama modelos ou APIs. O código e as instruções de uso de cada ferramenta continuam no repositório dela.

No Windows, instale Git, Node.js 24 ou superior e npm. Na pasta do MyTools, execute:

```powershell
.\install.ps1
.\Open-MyTools.ps1
```

Git clona as branches padrão públicas em `tools/`. O instalador prepara dependências com `npm ci --ignore-scripts` somente para Nodiagramn. Depois, selecione uma ferramenta, copie a instrução e cole no Codex. A interface funciona sem servidor e pode ser aberta sem conexão depois que os arquivos locais estiverem disponíveis.

O MyTools instala o conteúdo que está em `main`. Branches de desenvolvimento e PRs abertos não são tratados como versões disponíveis. “Instalada” significa que o repositório foi clonado; não significa que exista uma implementação executável publicada nele.

## Ferramentas

| Ferramenta | Para que serve | O que está disponível em `main` em 13/12/2026 |
| --- | --- | --- |
| [Prototypa](https://github.com/PHnsilva/Prototypa) | Transformar requisitos e fluxos em wireframes. | README de apresentação; ainda sem implementação ou instruções executáveis. |
| [Dodocx](https://github.com/PHnsilva/Dodocx) | Estruturar, revisar e manter documentação de projetos em Markdown, PDF e outros formatos. | README de apresentação; ainda sem implementação ou instruções executáveis. |
| [Draftus](https://github.com/PHnsilva/Draftus) | Organizar GitHub Projects entre repositórios e organizações. | README de apresentação; CLI/MCP está em desenvolvimento no [PR #4](https://github.com/PHnsilva/Draftus/pull/4), ainda fora de `main`. |
| [Nodiagramn](https://github.com/PHnsilva/Nodiagramn) | Criar e editar diagramas locais em PNG. | CLI 0.2.0 em `main`: diagramas C4 de implantação, UML de atividades e casos de uso, catálogo offline de tecnologias/logos e edição incremental. O README informa que ainda não há release publicada. |

### Prototypa

O README de `main` apresenta a ferramenta como um meio de converter requisitos e fluxos em wireframes claros, revisáveis e exportáveis. O repositório ainda não publica uma implementação, comando de instalação ou modo de uso executável. O MyTools permite localizar e selecionar o repositório, mas não transforma essa apresentação em uma ferramenta pronta.

### Dodocx

O README de `main` descreve uma ferramenta para estruturar, revisar e manter documentação de projetos em Markdown, PDF e outros formatos documentais. A branch padrão ainda contém somente essa apresentação; não publica implementação nem passos de execução.

### Draftus

O propósito declarado é organizar GitHub Projects entre repositórios e organizações. A branch padrão ainda contém somente o README. Uma CLI local e um servidor MCP stdio estão descritos no [PR de implementação #4](https://github.com/PHnsilva/Draftus/pull/4), que permanece aberto em rascunho; essa implementação não é baixada pelo MyTools.

O PR descreve planejamento e aplicação de alterações em Projects e Issues, com perfis de quadro, campos, dependências, iterações e views. Esses recursos são trabalho em desenvolvimento, não capacidades disponíveis em `main`. Para usá-los será necessário aguardar a integração e seguir as instruções e limites que forem publicados no repositório.

### Nodiagramn

Nodiagramn transforma uma entrada JSON em PNG com layout automático. Em `main`, a CLI oferece:

- **C4 de implantação:** elementos, ambientes, tecnologias, dependências e relações entre sistemas.
- **UML de atividades:** ações, raias, decisões, junções e fluxo de processo.
- **UML de casos de uso:** atores, objetivos e relações `include` e `extend`.
- **Catálogo offline:** pesquisa fichas de orientação arquitetural e IDs de tecnologias/logos que podem ser usados em diagramas.
- **Edição de diagramas existentes:** acompanha JSON e PNG, consulta elementos, prepara e valida alterações incrementais, renderiza a revisão e mantém histórico com reversão.

Requer Git, Node.js 24 ou superior e npm. No checkout de Nodiagramn, as instruções do repositório documentam:

```powershell
npm.cmd ci --ignore-scripts
node .\bin\nodiagranm.js .\examples\implantacao.json --check
node .\bin\nodiagranm.js .\examples\implantacao.json -o .\examples\implantacao.png
node .\bin\nodiagranm.js .\examples\atividades.json -o .\examples\atividades.png
node .\bin\nodiagranm.js .\examples\casos-de-uso.json -o .\examples\casos-de-uso.png
node .\bin\nodiagranm.js catalog search "banco distribuído" --kind decisions --json
node .\bin\nodiagranm.js --help
```

Para editar um diagrama existente, consulte a seção **Evoluir um diagrama existente** do README de Nodiagramn; ela documenta `track`, `query`, deltas, prévia, histórico e reversão. O nome do repositório é **Nodiagramn**; `nodiagranm` é o nome do comando e do arquivo CLI.

## Independência, licença e limites

Cada pasta em `tools/` é um clone de um repositório independente. O Codex recebe apenas o nome e o caminho da ferramenta selecionada; MyTools não copia as instruções das outras ferramentas para a conversa.

O repositório MyTools usa a Licença Proprietária de Consulta (LPC) 1.0. As quatro ferramentas mantêm seus próprios repositórios, branches e licenças. Antes de qualquer uso, consulte o `LICENSE` e a branch padrão do repositório correspondente; a licença do MyTools não concede autorização para usar o código das outras ferramentas. Se o pedido de licença delas ainda estiver somente em PR, esse PR não altera os termos de `main`.

O MyTools não mede nem promete economia de tokens. Cada ferramenta responde pelos próprios testes e medições. A interface local não cria hospedagem, servidor ou chamadas pagas; a instalação baixa repositórios públicos e, para Nodiagramn, dependências declaradas no lockfile.
