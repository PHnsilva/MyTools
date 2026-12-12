# Catálogo das ferramentas

Este guia ajuda a escolher uma ferramenta antes de instalá-la. Foi conferido em 12/12/2026 a partir dos READMEs, guias de uso e branches disponíveis no GitHub.

## Como o catálogo funciona

O MyTools instala a branch padrão de cada repositório. Código que ainda esteja somente em branch de desenvolvimento ou em PR aberto não será instalado. Por isso, abaixo são separados:

- **Disponível na branch padrão:** o que a pessoa recebe ao instalar agora.
- **Em desenvolvimento:** recursos descritos em documentação ou PRs ainda não integrados; não são apresentados como prontos.
- **Uso confirmado:** comandos documentados pelo próprio projeto. Quando não existem, isso é indicado em vez de presumir como instalar ou executar.

## MyTools — instalar e selecionar

O MyTools é a central local para instalar ou atualizar os quatro repositórios, abrir uma interface estática, escolher uma ferramenta e copiar uma instrução curta para o Codex. A instrução aponta para a pasta local da ferramenta escolhida, para que o agente consulte apenas aquele repositório.

No Windows, tenha Git e PowerShell e execute na pasta do MyTools:

```powershell
.\install.ps1
.\Open-MyTools.ps1
```

Na interface, selecione uma ferramenta e use **Copiar instrução para o Codex**. Cole o texto no Codex. O seletor não executa a ferramenta nem chama modelos ou APIs. Depois da instalação, a interface local funciona sem servidor; baixar e atualizar os repositórios requer acesso à internet.

O instalador não presume dependências para Prototypa, Dodocx ou Draftus. Para Nodiagramn, prepara as dependências fixadas com `npm ci --ignore-scripts`; isso exige Node.js 24 LTS ou superior. O catálogo não promete economia de tokens: cada ferramenta responde pelos próprios resultados e medições.

## Ferramentas selecionáveis

| Ferramenta | Finalidade | Estado na branch padrão em 12/12/2026 |
| --- | --- | --- |
| [Prototypa](https://github.com/PHnsilva/Prototypa) | Transformar requisitos e fluxos em wireframes claros, revisáveis e exportáveis. | README de apresentação; sem implementação ou comando de uso publicado em `main`. |
| [Dodocx](https://github.com/PHnsilva/Dodocx) | Gerar e revisar documentação de projetos em Markdown, DOCX, PDF, HTML, TXT e outros formatos documentais. | README de apresentação; a implementação ainda não está publicada em `main`. |
| [Draftus](https://github.com/PHnsilva/Draftus) | Organizar GitHub Issues e Projects com configuração por finalidade, criação e manutenção de issues, campos, dependências, iterações e views. | README de apresentação em `main`; CLI/MCP em desenvolvimento no [PR de implementação #4](https://github.com/PHnsilva/Draftus/pull/4), ainda não incluído pelo instalador. |
| [Nodiagramn](https://github.com/PHnsilva/Nodiagramn) | Gerar PNGs locais de diagramas C4 de implantação a partir de JSON. | CLI implementada em `main`; o próprio README informa que ainda não há release publicada. |

### Prototypa

O objetivo declarado é converter requisitos e fluxos em wireframes que possam ser revisados e exportados. No estado verificado, a branch padrão contém apenas o README com essa descrição. Não há comando de instalação ou execução publicado, então ainda não há um uso que o MyTools possa oferecer ao instalar essa branch.

### Dodocx

O objetivo declarado é criar e revisar documentação em vários formatos. A apresentação atual descreve Markdown, DOCX, PDF, HTML e TXT, entre outros. A branch padrão contém somente o README; os passos de instalação e os recursos executáveis ainda não foram publicados nela.

### Draftus

A implementação em desenvolvimento oferece uma CLI local e um servidor MCP stdio para organizar GitHub Issues e Projects. A documentação do PR descreve perfis simples, Kanban e sprints; planejamento de issues; tipos, prioridade, tamanho e rótulos; dependências; iterações; views; pré-visualização e aplicação autorizada. O agente fornece os fatos e a configuração; a ferramenta monta operações repetitivas e relata pendências.

**Esses recursos estão em PR, não em `main`.** Portanto o instalador atual baixa somente o README. Quando a implementação estiver integrada à branch padrão e licenciada, a documentação do projeto indica Node.js 24 ou superior, GitHub CLI autenticado e uma configuração local. Os comandos documentados para essa versão incluem:

```powershell
node bin/ghpo.js --help
node bin/ghpo.js plan caminho/config.json --out work/plan.json
node bin/ghpo.js organize caminho/config.json --account LOGIN
node bin/ghpo.js organize caminho/config.json --account LOGIN --yes
```

Sem `--yes`, `organize` consulta diferenças; com `--yes`, aplica as mudanças autorizadas no GitHub. Leia o preview e confirme conta, projeto, permissões e alterações antes de aplicar.

Limites documentados no PR: escrita em organizações ainda não foi validada; algumas opções avançadas do roadmap exigem conferência pela interface; tipos e campos globais podem exigir administração. Sub-issues, atribuição automática, milestones, WIP, métricas de fluxo e edição de workflows não estão implementados. A meta de economia de tokens não é uma garantia e ainda não foi comprovada de forma geral.

### Nodiagramn

O comando transforma um JSON conciso em um PNG de C4 de implantação. A entrada descreve ambientes, grupos, instâncias, dependências externas e relações rotuladas; o layout é calculado automaticamente. Há um tema padrão, status opcional e exemplos sintéticos.

Requer Git, Node.js 24 ou superior e npm. Depois de clonar e instalar as dependências no repositório:

```powershell
npm.cmd ci --ignore-scripts
node .\bin\nodiagranm.js .\examples\implantacao.json -o .\examples\implantacao.png
node .\bin\nodiagranm.js .\examples\implantacao.json --check
node .\bin\nodiagranm.js --help
```

A primeira instalação baixa as dependências; depois, a geração de diagramas é local e funciona offline. O PNG é a saída prevista. A implementação em `main` atende C4 de implantação; UML de atividades e casos de uso aparecem no backlog, ainda sem implementação nessa versão. O repositório chama-se **Nodiagramn**, enquanto o comando e o nome usado em partes do README são `nodiagranm`.

## Licença e contato

Cada repositório tem seu próprio estado de licença. A LPC/PSVL está sendo proposta em PRs; um PR aberto não altera as condições da branch padrão até ser integrado. O catálogo MyTools também não concede, por conta própria, autorização para usar o código das demais ferramentas.

Se quiser propor uso, adaptação ou integração, por favor envie um e-mail para [PHnsilva1@gmail.com](mailto:PHnsilva1@gmail.com) com uma breve descrição do projeto e de como pretende usar a ferramenta. Não precisa preparar um documento longo; aguarde a resposta expressa por escrito antes de iniciar o uso. Confira o arquivo de licença no repositório e sua branch padrão para os termos aplicáveis e os direitos concedidos pela plataforma de hospedagem.
