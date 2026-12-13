# MyTools — escopo da instalação local

## Objetivo

Manter um ponto de entrada local que instala e seleciona quatro repositórios independentes para uso pelo Codex: Prototypa, Dodocx, Draftus e Nodiagramn. MyTools contém o catálogo, o instalador e a interface; o código, as dependências e as instruções específicas permanecem em cada ferramenta.

Antes de instalar, o catálogo explica finalidade, recursos publicados, modos de uso, pré-requisitos e limitações. Conteúdo em branches ou PRs não é apresentado como disponível na branch padrão.

## Casos de uso

1. Clonar ou atualizar os quatro repositórios em subpastas separadas de `tools/`.
2. Abrir a interface estática em `index.html` ou com `Open-MyTools.ps1`.
3. Selecionar uma ferramenta, copiar sua instrução e colá-la no Codex.
4. Fazer o Codex consultar o repositório local escolhido e seguir as instruções próprias dele.
5. Comparar as capacidades publicadas antes de instalar ou usar uma ferramenta.

## Requisitos

- Windows, PowerShell e Git instalado.
- Conexão com GitHub para clonar ou atualizar os quatro repositórios públicos.
- Node.js 24 ou superior e npm para instalar as dependências do Nodiagramn.
- Não é necessário servidor web, banco de dados, conta MyTools ou API de modelo.
- Depois de clonar as ferramentas, abrir e usar o seletor não exige conexão.

## Regras de funcionamento

- Cada ferramenta é mantida como clone Git separado na sua própria subpasta. O instalador clona a branch padrão publicada.
- Antes de atualizar um clone existente, confere o endereço do remoto, exige árvore de trabalho limpa e branch local igual à branch padrão remota; aplica apenas `git pull --ff-only` nessa branch. Clones modificados, em outra branch ou em `detached HEAD` são preservados e informados como pendência.
- O instalador não substitui pasta que não seja clone do repositório esperado e não instala dependências presumidas para Prototypa, Dodocx ou Draftus.
- Para Nodiagramn, executa `npm ci --ignore-scripts` quando o pacote está presente, a instalação/atualização do clone teve sucesso e Node.js 24 ou superior e `npm.cmd` estão disponíveis.
- A interface copia o nome, o caminho local e a instrução somente da ferramenta selecionada. Ela não executa as ferramentas nem chama APIs.
- O catálogo separa a finalidade declarada, recursos na branch padrão e trabalho ainda em PR; não inventa comandos não documentados.
- Cada ferramenta responde por seus testes e medições de economia de tokens. MyTools não garante qualquer percentual.

## Estado verificado

Em 13/12/2026, os quatro repositórios estavam públicos e usavam `main` como branch padrão. Prototypa e Dodocx tinham README de apresentação, sem implementação publicada. Draftus também tinha apenas README em `main`; sua implementação CLI/MCP seguia em rascunho no PR #4. Nodiagramn tinha a CLI 0.2.0 em `main`, com C4 de implantação, UML de atividades e casos de uso, catálogo offline e edição incremental; ainda sem release publicada.

O instalador segue as branches padrão, portanto não baixa recursos existentes somente em PRs. Clonar um repositório não significa que ele já contenha uma implementação pronta. Consulte `docs/catalogo-ferramentas.md` para os detalhes por ferramenta.

## Custos e hospedagem

O MyTools não provisiona hospedagem, serviços ou chamadas de modelos. Git e a instalação de dependências transferem arquivos dos repositórios públicos e do npm; o instalador usa `--ignore-scripts`. A primeira instalação do Nodiagramn precisa de conexão. A geração posterior de diagramas é local, conforme a documentação do Nodiagramn.

A entrega atual é local. Avaliar hospedagem compatível poderá ser trabalho posterior e não faz parte deste sistema.

## Critérios de aceite

- Interface, armazenamento local, documentação e script de abertura usam MyTools e o mascote Sloth.
- Catálogo e instalador listam Prototypa, Dodocx, Draftus e Nodiagramn nos repositórios corretos.
- O catálogo pré-instalação explica finalidade, recursos publicados, modos de uso, pré-requisitos e limitações.
- Os quatro repositórios ficam em diretórios separados, sem misturar códigos.
- A instrução copiada aponta somente para a ferramenta selecionada e sua pasta local.
- Atualizações preservam clones com alterações locais, outra branch ou estado detached.
- O fluxo permanece local e estático, sem API paga ou hospedagem.
- O diagrama PNG mostra as quatro ferramentas como repositórios separados e o acesso seletivo do Codex.
- A validação cobre MyTools, sem executar testes de produto nem benchmarks de economia das ferramentas.

## Referência consultada

Em 12/12/2026 foram consultados o [README do Triangulum](https://github.com/PHnsilva/Triangulum/blob/main/README.md) e seu [AGENTS.md](https://github.com/PHnsilva/Triangulum/blob/main/AGENTS.md). A organização de README como apresentação e índice foi adaptada ao MyTools; o catálogo registra a conferência atual dos repositórios e branches de origem.
