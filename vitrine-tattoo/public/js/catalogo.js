// Tudo que você edita na vitrine fica aqui.
// O "id" é o que o rastreio guarda: depois de publicar, não mude o id de um item.
export const estudio = {
  nome: 'Marcos Junio',
  cidade: 'Divinópolis',
  whatsapp: '5537999498604',
  instagram: 'marcosjunioink',
  // Sua foto em public/fotos/, por exemplo 'marcos.webp'. Sem ela, a capa usa uma tattoo.
  foto: null,
  capa: 'olho-sol',
  // Rosto que aparece na conversa das dúvidas.
  avatar: 'avatar.webp',
  // true mostra os espaços que ainda faltam preencher. Só a demonstração liga isso.
  rascunho: false,
};

// preco: número em reais. null mostra "Valor sob consulta".
export const catalogos = [
  { id: 'pequenas', nome: 'Pequenas', capa: 'sol-e-frase', preco: null,
    texto: 'Desenho leve, símbolo, frase ou uma folha marcante.' },
  { id: 'antebraco', nome: 'Antebraço', capa: 'beija-flor', preco: null,
    texto: 'Peças que acompanham o comprimento do antebraço.' },
  { id: 'costas-mao-pescoco', nome: 'Costas, mão e pescoço', capa: 'fases-da-lua', preco: null,
    texto: 'Desenhos pensados para regiões de destaque.' },
  { id: 'fechamento', nome: 'Fechamento', capa: 'manga-fechada', preco: null,
    texto: 'Blackwork e geometria para cobrir a região inteira.' },
];

// Para incluir uma tattoo: foto em public/fotos/<id>.webp e uma linha aqui.
export const tattoos = [
  { id: 'sol-e-frase', catalogo: 'pequenas', nome: 'Sol e frase', local: 'Ombro' },
  { id: 'costela-de-adao', catalogo: 'pequenas', nome: 'Costela-de-adão' },
  { id: 'pai-e-filho', catalogo: 'pequenas', nome: 'Pai e filho', local: 'Peito' },
  { id: 'beija-flor', catalogo: 'antebraco', nome: 'Beija-flor e ramos', local: 'Antebraço' },
  { id: 'buque', catalogo: 'antebraco', nome: 'Buquê de flores' },
  { id: 'olho-geometrico', catalogo: 'antebraco', nome: 'Olho geométrico', local: 'Antebraço' },
  { id: 'lobo-geometrico', catalogo: 'antebraco', nome: 'Lobo geométrico', local: 'Antebraço' },
  { id: 'superacao', catalogo: 'antebraco', nome: 'Superação', local: 'Antebraço' },
  { id: 'fases-da-lua', catalogo: 'costas-mao-pescoco', nome: 'Fases da lua', local: 'Costas' },
  { id: 'olho-sol', catalogo: 'costas-mao-pescoco', nome: 'Olho e sol', local: 'Mão' },
  { id: 'mandala-pescoco', catalogo: 'costas-mao-pescoco', nome: 'Mandala', local: 'Pescoço' },
  { id: 'manga-fechada', catalogo: 'fechamento', nome: 'Braço fechado', local: 'Braço' },
  { id: 'gnomo', catalogo: 'fechamento', nome: 'Gnomo e cogumelos' },
  { id: 'coringa-e-rosa', catalogo: 'fechamento', nome: 'Coringa e rosa', local: 'Braço' },
  { id: 'coruja', catalogo: 'fechamento', nome: 'Coruja geométrica' },
  { id: 'triangulo-e-olho', catalogo: 'fechamento', nome: 'Triângulo e olho' },
];

export const portfolio = ['costela-de-adao', 'olho-geometrico', 'mandala-pescoco', 'gnomo', 'beija-flor', 'coringa-e-rosa', 'buque', 'lobo-geometrico'];

// Só depoimento real. Print: { foto: 'print-1.webp', nome: 'Ana' }. Texto: { texto: '...', nome: 'Ana' }.
export const depoimentos = [];

// Pergunta sem resposta não aparece para o cliente.
export const duvidas = [
  { id: 'agendar', pergunta: 'Como faço para agendar?', resposta: 'Escolha uma tattoo no catálogo e toque em "Agendar esta tattoo". Você marca o dia e o horário, e o pedido chega no meu WhatsApp para eu confirmar.' },
  { id: 'sinal', pergunta: 'Precisa pagar sinal?', resposta: null },
  { id: 'pagamento', pergunta: 'Quais as formas de pagamento?', resposta: null },
  { id: 'local', pergunta: 'Onde fica o estúdio?', resposta: null },
];

// Horários que você oferece. 0 é domingo, 6 é sábado. Lista vazia: dia fechado.
export const agenda = {
  semana: {
    0: [],
    1: ['09:00', '11:00', '14:00', '16:00', '18:00'],
    2: ['09:00', '11:00', '14:00', '16:00', '18:00'],
    3: ['09:00', '11:00', '14:00', '16:00', '18:00'],
    4: ['09:00', '11:00', '14:00', '16:00', '18:00'],
    5: ['09:00', '11:00', '14:00', '16:00', '18:00'],
    6: ['09:00', '11:00', '14:00'],
  },
  fechado: ['2027-01-01'], // feriados e folgas, no formato ano-mês-dia
  antecedencia: 1, // dias mínimos antes do horário
  meses: 3, // quantos meses à frente dá para escolher
};

export const achar = (lista, id) => lista.find((x) => x.id === id);
export const linkWhats = (numero, msg) => `https://wa.me/${numero}?text=${encodeURIComponent(msg)}`;
