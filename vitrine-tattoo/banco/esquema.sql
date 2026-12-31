-- Rode uma vez no banco. Pode rodar de novo sem perder dados.
create table if not exists leads (
  id             uuid primary key default gen_random_uuid(),
  nome           text not null check (length(nome) between 2 and 60),
  whatsapp       text not null unique check (whatsapp ~ '^55[1-9][1-9]9[0-9]{8}$'),
  aceita_ofertas boolean not null default false,
  aceite_em      timestamptz not null default now(),
  status         text not null default 'novo'
                 check (status in ('novo','chamado','agendou','sem_interesse')),
  criado_em      timestamptz not null default now()
);

create table if not exists sessoes (
  id          uuid primary key default gen_random_uuid(),
  lead_id     uuid not null references leads on delete cascade,
  origem      text,
  campanha    text,
  anuncio     text,
  dispositivo text,
  inicio      timestamptz not null default now(),
  -- Última notícia do navegador: é o horário de saída.
  fim         timestamptz not null default now()
);
create index if not exists sessoes_lead on sessoes (lead_id, inicio);
create index if not exists sessoes_fim on sessoes (fim);

-- O id nasce no navegador. Reenviar o mesmo evento só atualiza o tempo,
-- então conexão ruim não duplica nem perde contagem.
create table if not exists eventos (
  id        uuid primary key,
  sessao_id uuid not null references sessoes on delete cascade,
  tipo      text not null check (tipo in
            ('inicio','catalogo','tattoo','privacidade',
             'curtiu','descurtiu','agenda','horario','whatsapp','instagram','secao','duvida')),
  catalogo  text,
  tattoo    text,
  valor     text,
  ms        integer not null default 0 check (ms >= 0),
  criado_em timestamptz not null default now()
);
create index if not exists eventos_sessao on eventos (sessao_id, criado_em);

-- Contagem anônima de quem abriu a página e ainda não tinha cadastro.
create table if not exists aberturas (
  dia    date not null,
  origem text not null default '',
  total  integer not null default 0,
  primary key (dia, origem)
);

create table if not exists limites (
  chave  text not null,
  janela timestamptz not null,
  total  integer not null default 1,
  primary key (chave, janela)
);

-- No Supabase as tabelas de public ficam expostas na API REST.
-- RLS ligado e nenhuma policy: por lá ninguém lê nem escreve.
alter table leads     enable row level security;
alter table sessoes   enable row level security;
alter table eventos   enable row level security;
alter table aberturas enable row level security;
alter table limites   enable row level security;
