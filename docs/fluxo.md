# Uso do fluxo local

Para executar a sequência principal pelas CLIs instaladas, consulte [Execução local](execucao-local.md). A escrita no GitHub exige a aprovação explícita do plano.

Consulte a [validação conjunta](validacao-fluxo.md) para conhecer as revisões, os resultados e os limites da execução com dados sintéticos.

Abra [a interface do fluxo](../fluxo.html) pelo MyTools ou use a CLI com Node.js 24 ou superior. O fluxo organiza referências e instruções para o Codex. A execução das ferramentas continua seguindo a documentação de cada repositório.

## Escolher a rota

| Situação | Escolha |
| --- | --- |
| Projeto novo com todas as etapas | Sequência iniciada em Dodocx, com as quatro ferramentas selecionadas. |
| Projeto existente que precisa de diagrama e protótipo | Sequência iniciada em Nodiagramn, com Nodiagramn e Prototypa selecionados. |
| Revisão de um diagrama, documento, plano ou protótipo | Somente a ferramenta correspondente, com a ação revisar. |
| Modelagem de uma parte existente | Somente Nodiagramn ou Prototypa, com a ação modelar e os arquivos relevantes. |

As etapas escolhidas seguem a ordem Dodocx, Nodiagramn, Draftus e Prototypa. A rota pode omitir etapas e começar com arquivos já existentes. Escolha criar, modelar, organizar ou revisar conforme a ferramenta. O arquivo principal pode ser um escopo ou um artefato. Informe outros arquivos quando forem necessários. A passagem estruturada é opcional para entrada independente.

## Pela interface

1. Abra `fluxo.html` ou o link em `index.html`.
2. Informe o projeto, o arquivo principal relativo à pasta do projeto, a rota e a ação.
3. Informe a pasta absoluta do projeto e exporte o fluxo para essa pasta.
4. Copie a próxima instrução para o Codex. Confira os arquivos e a validação produzidos pela ferramenta.
5. Registre o resultado JSON, exporte novamente e confira os arquivos com a CLI antes de seguir.

A interface mantém o estado em memória até a exportação. O navegador não consegue conferir os arquivos locais. A CLI registra hashes quando o resultado é salvo por ela. Resultados registrados pela interface ficam marcados como declarados.

## Usar cópias locais específicas

Em **Pastas locais das ferramentas**, informe os caminhos absolutos dos repositórios que deseja usar. Exporte a configuração como `mytools.local.json` na pasta do MyTools. A CLI lê esse arquivo automaticamente. Para usar os mesmos caminhos nas interfaces, carregue o arquivo pela opção de configuração. Campos vazios usam os clones em `tools/`.

O arquivo fica ignorado pelo Git. Exemplo de configuração para outra máquina

~~~json
{
  "version": 1,
  "toolPaths": {
    "Dodocx": "C:\\Projetos\\Dodocx",
    "Nodiagramn": "C:\\Projetos\\Nodiagramn",
    "Draftus": "C:\\Projetos\\Draftus",
    "Prototypa": "C:\\Projetos\\Prototypa"
  }
}
~~~

Cada caminho pode apontar para uma cópia de trabalho do repositório. Confira a branch e a disponibilidade da implementação antes de usar.

## Pela CLI

Os exemplos usam uma pasta de projeto que já contém os arquivos indicados. Ajuste os caminhos à sua instalação.

~~~powershell
$mytools = 'C:\Projetos\MyTools'
$projeto = 'C:\Projetos\Agenda'
$fluxo = Join-Path $projeto 'mytools-flow.json'

node "$mytools\fluxo-cli.cjs" init $fluxo agenda 'Agenda' 'docs/escopo.md' --document 'Especificação' --document 'Casos de uso'
node "$mytools\fluxo-cli.cjs" next $fluxo
node "$mytools\fluxo-cli.cjs" status $fluxo
~~~

Para revisar apenas um artefato existente

~~~powershell
node "$mytools\fluxo-cli.cjs" init $fluxo agenda 'Agenda' 'docs/implantacao.json' --mode single --entry diagrams --action review --input 'docs/escopo.md'
~~~

Para iniciar em diagramas e seguir somente até protótipos

~~~powershell
node "$mytools\fluxo-cli.cjs" init $fluxo agenda 'Agenda' 'docs/escopo.md' --mode sequence --entry diagrams --stages 'diagrams,prototype'
~~~

Para revisar um diagrama e depois modelar o protótipo, acrescente `--actions 'diagrams:review,prototype:model'` ao comando anterior.

Cada comando `init` exige um arquivo de fluxo novo. Use outro nome se já houver um fluxo nessa pasta. Quando a ferramenta produzir as saídas, grave o resultado no formato do [contrato](contrato-fluxo.md) e registre-o

~~~powershell
node "$mytools\fluxo-cli.cjs" record $fluxo (Join-Path $projeto 'mytools-result-docs.json')
node "$mytools\fluxo-cli.cjs" check $fluxo
node "$mytools\fluxo-cli.cjs" next $fluxo
~~~

Para informar um impedimento ou reabrir uma etapa

~~~powershell
node "$mytools\fluxo-cli.cjs" block $fluxo docs 'Falta confirmar o escopo'
node "$mytools\fluxo-cli.cjs" reset $fluxo docs 'Escopo atualizado'
~~~

Use o ID da etapa correspondente à rota. Reabrir uma etapa também reabre as posteriores. Os arquivos produzidos permanecem no projeto e o histórico registra os resultados anteriores.

## Registrar o retorno à documentação

Depois de aprovar e aplicar a sincronização do Dodocx, salve a resposta JSON de
`sync --apply --json` na pasta do projeto, por exemplo em
`dodocx-sync.json`. Registre o recibo antes de consultar a próxima etapa.

~~~powershell
node "$mytools\fluxo-cli.cjs" refresh-docs $fluxo 'dodocx-sync.json'
node "$mytools\fluxo-cli.cjs" check $fluxo
~~~

A CLI exige uma etapa de criação de documentos registrada pela própria CLI,
um recibo aplicado sem conflitos e do mesmo projeto. Confere os hashes
anteriores dos documentos registrados e os hashes atuais de todos os arquivos
alterados. A atualização mantém as etapas posteriores e registra o recibo e as
alterações no histórico. Arquivos acompanhantes não registrados são aceitos
somente quando correspondem a um Markdown registrado ou indicado e alterado
no mesmo recibo. Seus hashes anteriores são declarados pelo Dodocx.

Para incluir um README ou outro Markdown existente que não foi registrado
na etapa, indique-o explicitamente. Seu hash anterior também é declarado pelo
Dodocx. A CLI confere o arquivo atual e registra a indicação no histórico.

~~~powershell
node "$mytools\fluxo-cli.cjs" refresh-docs $fluxo 'dodocx-sync.json' --include 'README.md'
~~~

O recibo é um arquivo local e não comprova sua origem. Confira que ele veio
da operação aprovada. Alterações fora do recibo continuam exigindo revisão e,
quando necessário, reabertura da etapa. Se houver conflito ou divergência, a
CLI preserva o arquivo de fluxo.

## Verificação e limites

- A CLI confere arquivos existentes e não vazios dentro da pasta do projeto. Também verifica a estrutura da passagem, JSON de planos e fontes de diagramas, assinatura PNG e hashes de saídas registradas pela CLI.
- A validação nativa e a revisão visual cabem à ferramenta ou ao responsável. Registre a evidência em `validation`.
- Quando uma ferramenta estiver ausente ou incompleta, registre a pendência. A instrução não cria uma implementação inexistente.
- Draftus pode propor alterações em GitHub Projects. A aplicação exige autorização específica. O MyTools não escreve no GitHub.
- A economia de tokens é medida em cada ferramenta. O fluxo reduz o contexto enviado ao apontar arquivos pertinentes. Não há percentual garantido.

O [exemplo fictício](../examples/fluxo/escopo.md) e sua [passagem](../examples/fluxo/passagem.json) servem para conferir o formato. Consulte o [catálogo](catalogo-ferramentas.md) para conhecer o estado publicado das ferramentas.
