# MyTools

Para executar a sequência local de documentação, diagramas e planejamento, consulte [Execução local](docs/execucao-local.md). A escrita no GitHub exige aprovação explícita do plano.

Central local para instalar, escolher e coordenar ferramentas no Codex. A marca usa o mascote Sloth.

> **Licença** — [Licença Proprietária de Consulta (LPC) 1.0](LICENSE). Quer usar, adaptar ou integrar esta ferramenta? Envie uma breve descrição para [PHnsilva1@gmail.com](mailto:PHnsilva1@gmail.com) e aguarde autorização expressa por escrito antes de começar. Consulte o arquivo [LICENSE](LICENSE) para os termos completos.

MyTools mantém Prototypa, Dodocx, Draftus e Nodiagramn em repositórios separados. Cada projeto mantém seu código, documentação, dependências e testes.

Antes de instalar, consulte o [catálogo](docs/catalogo-ferramentas.md). Ele explica a finalidade, os recursos em `main`, os modos de uso e as limitações. Clonar um repositório não garante que haja uma implementação pronta.

## Instalação local

Para pessoas com autorização de uso, o MyTools roda no Windows com PowerShell e Git. Node.js 24 ou superior e npm são necessários para preparar as dependências do Nodiagramn.

Na pasta do MyTools, instale ou atualize as ferramentas e abra o seletor.

~~~powershell
.\install.ps1
.\Open-MyTools.ps1
~~~

O instalador baixa a branch padrão de cada repositório em uma pasta separada dentro de `tools/`. Em clones existentes, confere o remoto e a branch e atualiza somente com fast-forward. Se encontrar alterações locais, outra branch ou `detached HEAD`, preserva o clone e informa a pendência.

Para Nodiagramn, quando `package.json` estiver disponível e Node.js 24 ou superior estiver instalado, o script prepara as dependências com `npm ci --ignore-scripts`. Prototypa, Dodocx e Draftus não recebem comandos de instalação presumidos.

## Escolha e fluxo

Na interface, selecione uma ferramenta e copie a instrução para o Codex. Para coordenar etapas, abra **Fluxo de projeto**. A sequência completa segue Dodocx, Nodiagramn, Draftus e Prototypa. É possível selecionar parte da sequência ou usar uma ferramenta sozinha para criar, modelar, organizar ou revisar arquivos existentes.

O seletor oferece instruções para o Codex. A CLI registra e confere arquivos e pode executar a sequência local de três ferramentas com `run-local`. A organização no GitHub exige conexão e aprovação do plano. Consulte o [guia do fluxo](docs/fluxo.md) e o [contrato de passagem](docs/contrato-fluxo.md).

Para usar cópias de trabalho específicas, configure as pastas locais pelo fluxo. A CLI lê `mytools.local.json` e as interfaces aceitam o arquivo pela opção de carregamento. Os detalhes estão no guia do fluxo.

## Estado das ferramentas

Conferido em 19/12/2026. Prototypa e Dodocx ainda têm apenas apresentação em `main`. Draftus mantém a implementação CLI/MCP em PRs, incluindo o #18. Nodiagramn publica a CLI 0.2.0 em `main`, incluindo diagramas C4, UML, catálogo offline e edição incremental. O [catálogo](docs/catalogo-ferramentas.md) separa recursos publicados e trabalho em desenvolvimento.

Consulte também o [escopo do sistema](docs/escopo.md) e o [diagrama de implantação local](docs/arquitetura-local.png).

## Custos e economia de tokens

O MyTools não hospeda serviços, executa modelos nem chama APIs pagas. A instalação usa GitHub e npm. O instalador desativa scripts de instalação das dependências. Cada projeto é responsável por seus testes e medições. MyTools não garante um percentual de economia de tokens.

## Validação

~~~powershell
node --test .\tests\fluxo.test.cjs .\tests\execucao-local.test.cjs
~~~
