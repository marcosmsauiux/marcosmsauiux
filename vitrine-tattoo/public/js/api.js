async function chamar(metodo, rota, corpo) {
  const r = await fetch('/api/' + rota, {
    method: metodo,
    headers: corpo ? { 'Content-Type': 'application/json' } : {},
    body: corpo && JSON.stringify(corpo),
  });
  if (r.status === 204) return null;
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.erro || 'Sem conexão. Tente de novo.'), { status: r.status });
  return j;
}

export const api = {
  abertura: (b) => chamar('POST', 'abertura', b),
  entrar: (b) => chamar('POST', 'entrar', b),
  sessao: (b) => chamar('POST', 'sessao', b),
  eventos: (b) => chamar('POST', 'eventos', b),
  // Usado na saída: o navegador entrega mesmo com a aba fechando.
  despedida: (b) => navigator.sendBeacon?.('/api/eventos', JSON.stringify(b)),
  login: (senha) => chamar('POST', 'login', { senha }),
  sair: () => chamar('DELETE', 'login'),
  painel: (dias) => chamar('GET', 'painel?dias=' + dias),
  mudar: (b) => chamar('POST', 'painel', b),
};
