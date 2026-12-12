# MyTools — escopo da instalação local

## Objetivo

Reunir num único ponto de entrada local a instalação e a seleção de quatro repositórios independentes para uso pelo Codex: Prototypa, Dodocx, Draftus e Nodiagramn. MyTools mantém o catálogo, prepara os clones locais e copia uma instrução curta que direciona o Codex somente à ferramenta selecionada.

Oferecer também um catálogo pré-instalação que explique a finalidade, as capacidades publicadas, os modos de uso, os pré-requisitos e as limitações de cada ferramenta, sem apresentar trabalho em PR como se já estivesse disponível na branch padrão.

## Casos de uso

1. Instalar ou atualizar os quatro repositórios em `tools/` com `install.ps1`.
2. Abrir a interface estática em `index.html` ou com `Open-MyTools.ps1`.
3. Selecionar uma ferramenta, copiar sua instrução e colá-la no Codex.
4. O Codex consultar o README e os arquivos necessários do repositório local indicado, seguindo as instruções próprias daquela ferramenta.
5. Consultar o catálogo antes de instalar para escolher uma ferramenta adequada e confirmar se a capacidade desejada já está disponível na branch padrão.

## Requisitos

- Windows, PowerShell e Git instalado.
- Acesso GitHub aos repositórios privados Prototypa, Dodocx e Draftus.
- Node.js 24 LTS ou superior para preparar as dependências do Nodiagramn.
- A interface não exige servidor web, banco de dados, conta própria ou API de modelo.
- A interface opera localmente depois de aberta. Instalar e atualizar repositórios requer conexão com GitHub; preparar Nodiagramn requer também baixar as dependências declaradas no lockfile.

## Regras de funcionamento

- Os quatro códigos permanecem nos respectivos repositórios. O instalador clona a branch padrão publicada e atualiza clones compatíveis com `git pull --ff-only`.
- O instalador não sobrescreve uma pasta que não seja clone do repositório esperado e não instala dependências presumidas para Prototypa, Dodocx ou Draftus.
- O instalador executa `npm ci --ignore-scripts` no Nodiagramn somente quando o pacote existe e o clone foi atualizado com sucesso.
- A interface copia apenas o nome, o caminho local e a instrução da ferramenta selecionada. Ela não executa ferramentas nem chama APIs.
- Cada ferramenta conserva a responsabilidade por seus próprios testes e pela evolução da economia de tokens. MyTools não mede nem garante um percentual de economia.
- O catálogo separa propósito declarado, capacidade implementada na branch padrão e trabalho ainda em PR; não inventa comandos de ferramentas sem instruções publicadas.

## Estado verificado nas branches padrão

Na conferência de 2026-12-12, Prototypa, Dodocx e Draftus tinham apenas README em `main`. O Draftus tinha uma implementação de CLI/MCP em PR aberto, ainda fora da branch padrão. Nodiagramn tinha uma CLI de diagramas C4 em `main`.

O instalador segue as branches padrão, portanto os códigos e documentos disponíveis apenas em PRs não serão incluídos nem considerados versões prontas pelo MyTools. A seleção no catálogo indica o destino do projeto, não valida o estado de implementação de cada ferramenta. Consulte `docs/catalogo-ferramentas.md` antes de instalar.

## Custos e hospedagem

O MyTools não cria cobranças por hospedagem, execução de modelos ou API. GitHub e o tráfego de rede ficam sujeitos à conta existente. A primeira instalação do Nodiagramn baixa somente as dependências fixadas pelo repositório, sem scripts de instalação.

A entrega atual é local. Uma hospedagem compatível pode ser estudada depois, sem fazer parte desta instalação.

## Critérios de aceite

- Interface, armazenamento local, documentação e script de abertura usam MyTools e a marca do mascote Sloth.
- Catálogo e instalador apontam para Prototypa, Dodocx, Draftus e Nodiagramn nos endereços atuais.
- README e catálogo detalhado permitem comparar propósito, disponibilidade na branch padrão, uso, pré-requisitos e limitações antes da instalação.
- Cada repositório é instalado em seu próprio diretório local.
- A instrução copiada menciona somente a ferramenta selecionada e aponta para sua pasta local.
- O fluxo permanece estático e local, sem API paga ou hospedagem.
- O diagrama PNG representa a implantação local e é gerado pela instalação local de Nodiagranm.
- A validação cobre os arquivos e o fluxo de integração do MyTools; não executa testes de produto nem benchmarks de economia de tokens pertencentes às ferramentas.

## Referência consultada

Em 2026-12-12 foram consultados o [README do Triangulum](https://github.com/PHnsilva/Triangulum/blob/main/README.md) e seu [AGENTS.md](https://github.com/PHnsilva/Triangulum/blob/main/AGENTS.md). A organização de README como apresentação e índice foi adaptada ao contexto do MyTools; as descrições abaixo foram verificadas nos repositórios e branches de origem.
