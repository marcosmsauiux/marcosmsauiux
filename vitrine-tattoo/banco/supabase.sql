-- Só no Supabase, depois de esquema.sql: usuário próprio da página, sem poder de dono.
-- Defina a senha à parte: alter role vitrine password '...';
do $$ begin
  if not exists (select from pg_roles where rolname = 'vitrine') then create role vitrine login; end if;
end $$;
grant usage on schema public to vitrine;
do $$ declare t text; begin
  foreach t in array array['leads','sessoes','eventos','aberturas','limites'] loop
    execute format('grant select, insert, update, delete on %I to vitrine', t);
    execute format('drop policy if exists vitrine on %I', t);
    execute format('create policy vitrine on %I to vitrine using (true) with check (true)', t);
  end loop;
end $$;
