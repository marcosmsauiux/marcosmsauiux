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

// preco: valor fechado em reais. de: preço anterior, riscado. vezes: parcelas no cartão.
// inteira: a capa é uma arte 4:5 (1080x1350) e aparece sem corte.
// projetos: total de desenhos, quando a página ainda não mostra todos.
export const catalogos = [
  { id: 'combo-3', nome: 'Combo 3 tattoos', capa: 'sol-e-frase', preco: 180,
    texto: 'Três tattoos por um valor só.' },
  { id: 'combo-5', nome: 'Combo 5 tattoos', capa: 'costela-de-adao', preco: 300,
    texto: 'Cinco tattoos por um valor só.' },
  { id: 'aura', nome: 'Catálogo Aura', capa: 'capa-aura', inteira: true, de: 847, preco: 347, vezes: 3, projetos: 30,
    texto: '30 projetos exclusivos.' },
  { id: 'lumina', nome: 'Catálogo Lumina', capa: 'capa-lumina', inteira: true, de: 350, preco: 199, projetos: 30,
    texto: '30 projetos exclusivos.' },
];
const COMBOS = ['combo-3', 'combo-5'];

// Para incluir uma tattoo: foto em public/fotos/<id>.webp e uma linha aqui.
// catalogos: em quais combos ela entra. Sem isso, só aparece no portfólio.
export const tattoos = [
  { id: 'sol-e-frase', nome: 'Sol e frase', local: 'Ombro', catalogos: COMBOS },
  { id: 'costela-de-adao', nome: 'Costela-de-adão', catalogos: COMBOS },
  { id: 'pai-e-filho', nome: 'Pai e filho', local: 'Peito', catalogos: COMBOS },
  { id: 'ampulheta-e-orquideas', nome: 'Ampulheta e orquídeas', catalogos: ['aura'] },
  { id: 'rosa-e-chave', nome: 'Rosa e chave', catalogos: ['aura'] },
  { id: 'peonia', nome: 'Peônia', catalogos: ['aura'] },
  { id: 'libelula-e-lua', nome: 'Libélula e lua', catalogos: ['lumina'] },
  { id: 'agua-viva', nome: 'Água-viva', catalogos: ['lumina'] },
  { id: 'onca-e-lirio', nome: 'Onça e lírio', catalogos: ['lumina'] },
  { id: 'beija-flor', nome: 'Beija-flor e ramos', local: 'Antebraço' },
  { id: 'buque', nome: 'Buquê de flores' },
  { id: 'olho-geometrico', nome: 'Olho geométrico', local: 'Antebraço' },
  { id: 'lobo-geometrico', nome: 'Lobo geométrico', local: 'Antebraço' },
  { id: 'superacao', nome: 'Superação', local: 'Antebraço' },
  { id: 'fases-da-lua', nome: 'Fases da lua', local: 'Costas' },
  { id: 'olho-sol', nome: 'Olho e sol', local: 'Mão' },
  { id: 'mandala-pescoco', nome: 'Mandala', local: 'Pescoço' },
  { id: 'manga-fechada', nome: 'Braço fechado', local: 'Braço' },
  { id: 'gnomo', nome: 'Gnomo e cogumelos' },
  { id: 'coringa-e-rosa', nome: 'Coringa e rosa', local: 'Braço' },
  { id: 'coruja', nome: 'Coruja geométrica' },
  { id: 'triangulo-e-olho', nome: 'Triângulo e olho' },
];

export const portfolio = ['costela-de-adao', 'olho-geometrico', 'mandala-pescoco', 'gnomo', 'beija-flor', 'coringa-e-rosa', 'buque', 'lobo-geometrico'];

// Só depoimento real. Print: { foto: 'print-1.webp', nome: 'Ana' }. Texto: { texto: '...', nome: 'Ana' }.
export const depoimentos = [];

// Pergunta sem resposta não aparece para o cliente.
export const duvidas = [
  { id: 'agendar', pergunta: 'Como faço para agendar?', resposta: 'Abra um catálogo ou combo e toque no botão de agendar. Você marca o dia e o horário, e o pedido chega no meu WhatsApp para eu confirmar.' },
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
