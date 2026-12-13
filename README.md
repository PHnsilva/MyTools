# MyTools

Central local para instalar e escolher uma ferramenta para o Codex. A marca usa o mascote Sloth.

> **Licença:** [Licença Proprietária de Consulta (LPC) 1.0](LICENSE). Quer usar, adaptar ou integrar esta ferramenta? Envie uma breve descrição para [PHnsilva1@gmail.com](mailto:PHnsilva1@gmail.com) e aguarde autorização expressa por escrito antes de começar. Consulte o arquivo [LICENSE](LICENSE) para os termos completos.

MyTools mantém separados os repositórios Prototypa, Dodocx, Draftus e Nodiagramn. A interface copia uma instrução curta com o caminho da ferramenta selecionada; o Codex recebe somente essa seleção. Cada projeto mantém seu próprio código, documentação, dependências e testes.

Os quatro repositórios de ferramentas estão públicos. Consulte o [catálogo antes de escolher](docs/catalogo-ferramentas.md): ele explica a finalidade, os recursos que estão em `main`, os modos de uso documentados, os pré-requisitos e o que ainda está pendente. Clonar um repositório não significa que ele já tenha uma implementação pronta.

## Instalação e uso local

Para pessoas com autorização de uso, o MyTools roda no Windows com PowerShell e Git. Node.js 24 ou superior e npm são necessários para preparar as dependências do Nodiagramn.

Na pasta do MyTools, instale ou atualize as ferramentas e abra o seletor:

```powershell
.\install.ps1
.\Open-MyTools.ps1
```

O instalador baixa a branch padrão de cada repositório público em uma pasta separada dentro de `tools/`. Em clones existentes, confere o remoto, exige alterações locais salvas e a branch padrão selecionada e atualiza somente com fast-forward. Se encontrar mudanças locais, outra branch ou `detached HEAD`, preserva o clone e informa a pendência.

Para Nodiagramn, quando `package.json` estiver disponível e Node.js 24 ou superior estiver instalado, o script prepara as dependências fixadas com `npm ci --ignore-scripts`. Prototypa, Dodocx e Draftus não recebem comandos de instalação que seus repositórios ainda não publicaram.

Na interface, selecione uma ferramenta e clique em **Copiar instrução para o Codex**. Cole o texto no Codex. O seletor é uma página estática: não executa as ferramentas nem chama APIs ou serviços externos. Depois de clonar os repositórios, a seleção local funciona sem conexão.

## Estado das ferramentas

Conferido em 13/12/2026: Prototypa e Dodocx ainda têm apenas README em `main`; Draftus tem a implementação CLI/MCP em desenvolvimento no PR #4; Nodiagramn publica a CLI 0.2.0 em `main`, incluindo diagramas C4, UML, catálogo offline e edição incremental. Nodiagramn ainda não tem release publicada. O catálogo detalha cada recurso e separa o que está publicado do que permanece em PR.

Consulte também o [escopo, requisitos e estado do sistema](docs/escopo.md) e o [diagrama de implantação local](docs/arquitetura-local.png).

## Custos e economia de tokens

O MyTools não hospeda serviços, executa modelos nem chama APIs pagas. A instalação usa GitHub e npm; o instalador desativa scripts de instalação das dependências. O sistema apenas encaminha a instrução da ferramenta selecionada. Cada projeto é responsável por seus próprios testes e medições; MyTools não garante um percentual de economia de tokens.
