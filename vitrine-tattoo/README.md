# Vitrine tattoo

Catálogo de tatuagens com cadastro (nome e WhatsApp), rastreio de interesse e painel de follow-up.

- `/`: vitrine que o cliente vê
- `/painel`: quem entrou, o que viu, por quanto tempo, e a mensagem pronta para chamar

No painel, toque em qualquer linha de catálogo, tattoo ou etapa para ver nome e telefone de quem está ali. Tocar na pessoa abre a ficha dela.

## Editar o catálogo

Tudo em `public/js/catalogo.js`: preços, depoimentos, dúvidas, sua foto e as tattoos. Cada tattoo entra nos catálogos listados em `catalogos`; sem isso, só no portfólio. Depoimentos e dúvidas sem conteúdo não aparecem. As dúvidas são uma conversa automática com respostas fixas, e por isso o topo diz "Respostas rápidas".

O cadastro é um pop-up que abre 1,5 s depois da entrada. Dá para fechar, e ele volta quando a pessoa abre um catálogo.

A agenda (`agenda` no mesmo arquivo) define dias, horários e folgas. Ela monta um pedido no WhatsApp: não reserva nem sabe o que já está ocupado.

Cores: 60% `--fundo`, 30% `--apoio` e `--grafite` (cards do carrossel), 10% `--lima` (ação principal e item escolhido).
 Para incluir uma tattoo, salve a foto em `public/fotos/<id>.webp` e acrescente uma linha. Não mude o `id` de um item já publicado: é ele que liga o histórico à tattoo.

As fotos atuais são recortes provisórios de prints do Instagram, com 352 px. Troque pelas originais (quadradas, 1200 px).

## Colocar no ar

1. Crie um Postgres (Supabase ou Neon) e rode `banco/esquema.sql`. No Supabase, rode também `banco/supabase.sql` e conecte com o usuário `vitrine`.
2. Importe o repositório na Vercel com Root Directory `vitrine-tattoo`.
3. Configure as variáveis de `.env.exemplo`. No Supabase, `DATABASE_CA` é obrigatório.
4. Nos anúncios, use `?utm_source=instagram&utm_campaign=NOME&utm_content=ANUNCIO`.

## O que é medido

| Dado | Como |
| --- | --- |
| Tempo por catálogo e tattoo | A tattoo conta quando a pessoa para no card por 0,7 s. Só com a página visível; para após 45 s sem toque |
| Entrada e saída | Saída é o último sinal do navegador |
| Visitas | Voltar em menos de 30 min continua a mesma visita |
| Ações | Seções vistas, dúvidas abertas, abrir a agenda, dia e horário pedidos, WhatsApp, Instagram |
| Origem | UTM, clique do Meta ou site anterior |

Antes do cadastro só existe um contador anônimo por dia.

### Temperatura (0 a 100)

WhatsApp 40; pediu dia e horário 30, só abriu a agenda 15; tempo vendo tattoos até 20; voltou outro dia ou depois de 30 min 10. Quente a partir de 60, morno a partir de 25. Os pesos são um ponto de partida: ajuste em `public/js/interesse.js` quando houver agendamentos para comparar.

## Rodar local

```sh
npm install
cp .env.exemplo .env   # preencha
npm run dev
npm run demo           # gera demo/saida, versão sem servidor
DATABASE_URL=postgres://postgres@localhost/teste npm test   # apaga as tabelas do banco "teste"
```
