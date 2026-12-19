# Escopo do MyTools

## Objetivo

Oferecer uma central local para instalar, escolher e coordenar Dodocx, Nodiagramn, Draftus e Prototypa. Cada ferramenta mantém seu repositório, código, licença e instruções próprios.

## Casos de uso

1. Consultar o catálogo antes de instalar e clonar os repositórios em pastas separadas.
2. Selecionar uma ferramenta e copiar sua instrução para o Codex.
3. Criar uma rota com as ferramentas necessárias, em ordem, e registrar resultados locais.
4. Começar em qualquer etapa de um projeto existente ou usar uma ferramenta sozinha para criar, modelar, organizar ou revisar.
5. Reabrir uma etapa quando seus arquivos mudarem, preservando o histórico.

## Regras e requisitos

- A sequência completa segue Dodocx, Nodiagramn, Draftus e Prototypa. Uma rota pode omitir etapas.
- A entrada independente aceita arquivos existentes. Uma passagem estruturada é opcional nesse caso.
- O Dodocx produz documentação e passagem quando há etapas seguintes. Os dados devem preservar fontes e dúvidas.
- Revisões registram achados em arquivo separado. Alterar originais exige autorização específica.
- A interface copia uma instrução para a próxima etapa. A CLI verifica arquivos e registra resultados locais.
- O instalador preserva clones modificados, em outra branch ou em estado detached. Atualiza apenas a branch padrão com fast-forward.
- Cada ferramenta responde pelos seus testes e medições de tokens. O MyTools não garante economia percentual.

## Ambiente e custos

Windows, PowerShell, Git e Node.js 24 ou superior. O npm prepara as dependências publicadas do Nodiagramn com scripts de instalação desativados. Clonar e atualizar exige conexão. A interface e a CLI locais não provisionam serviços ou chamadas pagas.

## Aceite

- Catálogo e instalador identificam os quatro repositórios corretos.
- Rotas completas, parciais e independentes respeitam a ordem escolhida.
- Interface e CLI permitem registrar resultados e pendências.
- Arquivos ausentes, referências inválidas e saídas modificadas são informados pela CLI.
- Diagrama e documentação descrevem os limites da integração e o estado publicado.

## Referências consultadas

Em 19/12/2026 foram consultados o [README](https://github.com/PHnsilva/Triangulum/blob/42a9c8d7d11754849c920fd345a48081895795e5/README.md), o [AGENTS.md](https://github.com/PHnsilva/Triangulum/blob/42a9c8d7d11754849c920fd345a48081895795e5/AGENTS.md), o [guia de início](https://github.com/PHnsilva/Triangulum/blob/42a9c8d7d11754849c920fd345a48081895795e5/biblioteca/guias/iniciar-projeto.md) e os índices de [arquitetura](https://github.com/PHnsilva/Triangulum/blob/42a9c8d7d11754849c920fd345a48081895795e5/biblioteca/arquitetura/README.md) e [diagramas](https://github.com/PHnsilva/Triangulum/blob/42a9c8d7d11754849c920fd345a48081895795e5/biblioteca/diagramas/README.md). A rastreabilidade e a separação entre evidência e proposta foram adaptadas ao fluxo local.

Consulte o [contrato](contrato-fluxo.md), o [guia de uso](fluxo.md), o [catálogo](catalogo-ferramentas.md) e o [diagrama de implantação](arquitetura-local.png).
