## Marcos Júnio

`IA Aplicada` · `1º cliente pagante em produção` · `3 projetos públicos` · `TypeScript · Next.js · Python`

**IA aplicada a produto que cobra.** Coloco modelo dentro de software que tem
cliente pagante, e cuido da parte que ninguém mostra em demonstração: o que
acontece quando o modelo erra, quem aprova antes de valer, e como desfazer.

Modelo bom em laboratório é fácil. O difícil é o que vem depois: resposta errada
em cima de dado de cliente, pessoa precisando entender por que o sistema decidiu
aquilo, e alguém tendo que reverter às 21h. É nessa parte que eu trabalho.

### Em produção

**Plataforma multi-tenant de vitrine e pedidos** (privado)
Cada cliente com seu subdomínio, cobrança recorrente, painel instalável como
aplicativo. Tem um editor de criativos onde o layout vai para um modelo de visão
e volta com crítica de composição, atrás de autenticação, limite de taxa e teto
de tamanho, porque chamada de modelo é endpoint pago e endpoint pago sem freio é
prejuízo. Primeiro cliente real no ar, cobrando de verdade.

### Código público

**[vexa-hub](https://github.com/marcosmsauiux/vexa-hub)**
Console que transforma pedido em texto livre, vindo do Slack, em alteração
revisada e reversível em três sites WordPress. O classificador decide tipo,
temporada e destino de cada pedido, e **aprende com a correção do operador**:
quando ele reescreve um valor, aquilo é guardado como memória de formato; quando
confirma o destino, como memória de escopo. As duas alimentam a próxima
classificação, então o classificador é heurística funcionando e dataset rotulado
se acumulando ao mesmo tempo.

Nada é aplicado sem duas aprovações humanas, e a segunda **lê o site de novo** em
vez de confiar no que acabou de escrever. 58 rotas, 20 tabelas, três dependências
de produção.

**[lupa](https://github.com/marcosmsauiux/lupa)**
Aplicativo de assinatura que ensina a ler uma empresa antes de comprar a ação, e
se recusa a dizer o que comprar. O que ele guarda são as anotações de estudo de
cada pessoa, e **quem garante esse isolamento é o banco**: uma tabela alcançável
pelo navegador, com permissão por coluna, e doze com RLS forçado e nenhuma
policy, o que não é "quase privado", é invisível.

A cobrança fica atrás de um contrato de provedor, com um provedor em memória que
acompanha o repositório, então o ciclo pago inteiro roda local, reembolso e
estorno inclusive, sem conta em gateway nenhum.

**[iris-audit](https://github.com/marcosmsauiux/iris-audit)**
Auditoria contínua de sites com classificação de severidade, quadro de triagem e
execução agendada. Serve para descobrir que um link quebrou antes do cliente
descobrir.

### Como eu trabalho

**Invariante crítica mora no banco, não no código.** Isolamento entre clientes é
RLS forçado e testado contra Postgres de verdade, não um `where` que alguém pode
esquecer. Escrita concorrente é trigger que recusa revisão velha, não o último
que grava ganha.

**Idempotência é restrição, não caminho de código.** Webhook de cobrança grava o
evento e responde; quem processa vem depois, e a própria linha é a fila de
retentativa. O índice único é o que impede cobrar duas vezes.

**Falha fechada.** Sem segredo configurado, nada é aceito. Evento que não dá para
atribuir a ninguém é marcado e guardado, nunca descartado em silêncio, porque
silêncio é o que torna problema de cobrança impossível de investigar depois.

**Humano no circuito, com rastro.** Em sistema que decide algo que vale dinheiro,
a sugestão é da máquina e a palavra final é de uma pessoa. Toda ação que muda
acesso ou altera site de cliente fica registrada com autor e motivo.

### Stack

**IA aplicada:** Python, APIs de LLM (OpenAI, Anthropic), modelos de visão,
classificação de texto, contrato de provedor para não acoplar o produto a um
fornecedor. OpenAI vision em produção.

**Produto e back-end:** TypeScript, JavaScript, Next.js App Router, React, Node,
Express, Postgres com Supabase, RLS, Zod.

**Front-end:** HTML, CSS, Tailwind.

**Qualidade e entrega:** Vitest, `node:test`, Playwright, PGlite para testar banco
de verdade, Vercel.
