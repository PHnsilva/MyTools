# MyTools

Central local para escolher uma das ferramentas e orientar o Codex para o repositório correspondente. A marca visual usa o mascote Sloth.

> **Licença:** [Licença Proprietária de Consulta (LPC) 1.0](LICENSE). Quer usar, adaptar ou integrar esta ferramenta? Envie uma breve descrição para [PHnsilva1@gmail.com](mailto:PHnsilva1@gmail.com) e aguarde autorização expressa por escrito antes de começar. Consulte [LICENSE](LICENSE) para os termos completos.

O MyTools mantém os quatro repositórios independentes. A interface copia uma instrução curta que aponta somente para a ferramenta selecionada; cada ferramenta conserva seu código, dependências, documentação e testes no próprio repositório.

Antes de instalar, consulte o [catálogo de ferramentas](docs/catalogo-ferramentas.md), com finalidades, capacidades confirmadas, exemplos de uso, pré-requisitos e limitações.

## Ferramentas

| Ferramenta | Uso | Repositório |
| --- | --- | --- |
| **Prototypa** | Transformar requisitos e fluxos em wireframes. | [PHnsilva/Prototypa](https://github.com/PHnsilva/Prototypa) |
| **Dodocx** | Estruturar, revisar e manter documentação de projetos. | [PHnsilva/Dodocx](https://github.com/PHnsilva/Dodocx) |
| **Draftus** | Organizar GitHub Projects entre repositórios e organizações. | [PHnsilva/Draftus](https://github.com/PHnsilva/Draftus) |
| **Nodiagramn** | Gerar diagramas a partir de descrições JSON. | [PHnsilva/Nodiagramn](https://github.com/PHnsilva/Nodiagramn) |

## Instalar localmente

No Windows, instale o Git e tenha acesso de leitura aos repositórios. Para preparar as quatro ferramentas, execute na pasta do MyTools:

```powershell
.\install.ps1
```

O instalador clona os repositórios em tools/ usando a branch padrão e atualiza os clones existentes com git pull --ff-only. Ele recusa substituir pastas que não sejam clones do repositório esperado.

Quando encontra o pacote do Nodiagramn, o instalador prepara suas dependências com npm ci --ignore-scripts. Isso requer Node.js 24 LTS ou superior. Os outros repositórios não recebem comandos de instalação presumidos.

Se algum repositório estiver privado, o Git precisa estar autenticado com uma conta que tenha acesso de leitura. O conteúdo instalado vem da branch padrão publicada no GitHub; arquivos locais ou mudanças que existam apenas em branches e PRs não integrados não são copiados automaticamente.

## Escolher e usar uma ferramenta

Abra `index.html` no navegador ou execute:

```powershell
.\Open-MyTools.ps1
```

Selecione uma ferramenta e use **Copiar instrução para o Codex**. Cole o texto no Codex. A instrução contém o caminho absoluto da ferramenta escolhida, para funcionar mesmo quando o Codex estiver em outro diretório, e orienta o agente a consultar apenas os arquivos necessários daquele repositório.

O catálogo detalhado informa se cada capacidade está na branch padrão. Na verificação de 2026-12-12, Prototypa, Dodocx e Draftus ainda tinham somente README em `main`; a implementação do Draftus estava em PR aberto, enquanto Nodiagramn já tinha CLI em `main`. O instalador não trata código de branches ou PRs não integrados como versão instalada.

O seletor não executa as ferramentas. O Codex lê o repositório local selecionado e segue as instruções da própria ferramenta. A interface é estática e funciona sem servidor; depois da instalação inicial, não precisa de conexão para escolher uma ferramenta. Instalar e atualizar os repositórios exige conexão com o GitHub.

## Custos e testes

O MyTools não chama APIs de modelos, não provisiona hospedagem e não faz cobranças. A instalação usa GitHub e, para o Nodiagramn, baixa as dependências declaradas pelo próprio repositório. Os custos e testes específicos de cada ferramenta pertencem ao respectivo projeto.

A economia de tokens deve ser medida e documentada por cada ferramenta. O MyTools apenas seleciona uma delas e evita encaminhar ao Codex as instruções das outras.

## Escopo e arquitetura

Consulte [escopo, requisitos e estado das ferramentas](docs/escopo.md) e o [diagrama do fluxo local](docs/arquitetura-local.png).
