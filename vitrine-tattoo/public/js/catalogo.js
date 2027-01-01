// Tudo que você edita na vitrine fica aqui.
// O "id" é o que o rastreio guarda: depois de publicar, não mude o id de um item.
export const estudio = {
  nome: 'Marcos Junio',
  cidade: 'Divinópolis',
  whatsapp: '5537999498604',
  instagram: 'marcosjunioink',
  // Sua foto em public/fotos/, por exemplo 'marcos.webp'. Sem ela, a capa usa uma tattoo.
  foto: 'marcos.webp',
  capa: 'olho-sol',
  // Rosto que aparece na conversa das dúvidas.
  avatar: 'avatar.webp',
  // true mostra os espaços que ainda faltam preencher. Só a demonstração liga isso.
  rascunho: false,
};

// preco: valor fechado em reais. de: preço anterior, riscado. vezes: parcelas no cartão.
// regras: mural que abre na primeira entrada no catálogo.
// capa: arte 4:5, mostrada sem corte. Precisa de <capa>.webp (1080x1350) e <capa>-720.webp (720x900).
export const catalogos = [
  { id: 'aura', nome: 'Catálogo Aura', capa: 'capa-aura', de: 847, preco: 347, vezes: 3,
    texto: '29 projetos exclusivos.',
    regras: [
      ['Projetos', 'Só os desenhos do catálogo, sem alterações.'],
      ['Tamanho', 'Até 25 cm. Acima disso, R$ 35 por centímetro a mais. Tamanho menor não reduz o valor.'],
      ['Local da tatuagem', 'Qualquer parte do braço ou da perna.'],
      ['Pagamento', 'R$ 347 no Pix ou em dinheiro, ou 3x de R$ 115,67 sem juros no cartão. Acima de 3x, com juros.'],
      ['Agendamento', 'Sinal de R$ 50, abatido no dia da tatuagem.'],
      ['Brinde', 'Pague o valor total no agendamento e ganhe 1 mini tattoo de até 7 cm.', 'destaque'],
      ['Exclusividade', 'Catálogo exclusivo Marcos Junio. Proibido o uso por outros tatuadores.'],
    ] },
  { id: 'lumina', nome: 'Catálogo Lumina', capa: 'capa-lumina', de: 350, preco: 199,
    texto: '29 projetos exclusivos.',
    regras: [
      ['Tamanho', 'Até 15 cm.'],
      ['Local da tatuagem', 'Antebraço, canela e panturrilha.'],
      ['Pagamento', 'R$ 199 no Pix ou em dinheiro, ou em até 3x sem juros no cartão. Acima de 3x, com juros.'],
      ['Agendamento', 'Sinal de R$ 50, abatido no dia da tatuagem.'],
    ] },
];

// Para incluir uma tattoo: foto em public/fotos/<id>.webp e uma linha aqui.
// catalogos: ['aura'] coloca a tattoo dentro do catálogo. Sem isso, ela só serve ao portfólio.
// numero: o que está escrito na foto. O Aura não tem o 21 e o Lumina não tem o 09.
export const tattoos = [
  { id: 'pai-e-filho', nome: 'Pai e filho', local: 'Peito' },
  { id: 'aura-caveira-lirios', numero: '01', nome: 'Caveira e lírios', catalogos: ['aura'] },
  { id: 'aura-serpente-lirios', numero: '02', nome: 'Serpente e lírios', catalogos: ['aura'] },
  { id: 'aura-ampulheta-orquideas', numero: '03', nome: 'Ampulheta e orquídeas', catalogos: ['aura'] },
  { id: 'aura-bola-cristal', numero: '04', nome: 'Bola de cristal', catalogos: ['aura'] },
  { id: 'aura-mariposa-sol', numero: '05', nome: 'Mariposa e sol', catalogos: ['aura'] },
  { id: 'aura-peonia-ornamental', numero: '06', nome: 'Peônia ornamental', catalogos: ['aura'] },
  { id: 'aura-gato-chapeu', numero: '07', nome: 'Gato com chapéu de bruxa', catalogos: ['aura'] },
  { id: 'aura-pocao', numero: '08', nome: 'Poção do amor', catalogos: ['aura'] },
  { id: 'aura-flores-lua', numero: '09', nome: 'Flores e lua', catalogos: ['aura'] },
  { id: 'aura-onca-folhas', numero: '10', nome: 'Onça e folhas', catalogos: ['aura'] },
  { id: 'aura-peonias-sol', numero: '11', nome: 'Peônias e sol', catalogos: ['aura'] },
  { id: 'aura-leoa-hibiscos', numero: '12', nome: 'Leoa e hibiscos', catalogos: ['aura'] },
  { id: 'aura-onca-flores', numero: '13', nome: 'Onça e flores', catalogos: ['aura'] },
  { id: 'aura-bracelete-floral', numero: '14', nome: 'Bracelete floral e lua', catalogos: ['aura'] },
  { id: 'aura-lotus-ornamental', numero: '15', nome: 'Lótus ornamental', catalogos: ['aura'] },
  { id: 'aura-mariposa-ventos', numero: '16', nome: 'Mariposa e rosa dos ventos', catalogos: ['aura'] },
  { id: 'aura-bussola-flores', numero: '17', nome: 'Bússola e flores', catalogos: ['aura'] },
  { id: 'aura-borboleta-peonias', numero: '18', nome: 'Borboleta e peônias', catalogos: ['aura'] },
  { id: 'aura-rosto-peonias', numero: '19', nome: 'Rosto e peônias', catalogos: ['aura'] },
  { id: 'aura-espelho-peonia', numero: '20', nome: 'Espelho e peônia', catalogos: ['aura'] },
  { id: 'aura-lirios-sol-lua', numero: '22', nome: 'Lírios, sol e lua', catalogos: ['aura'] },
  { id: 'aura-mariposa-copo-de-leite', numero: '23', nome: 'Mariposa e copo-de-leite', catalogos: ['aura'] },
  { id: 'aura-bailarina-peonia', numero: '24', nome: 'Bailarina e peônia', catalogos: ['aura'] },
  { id: 'aura-rosa-chave', numero: '25', nome: 'Rosa e chave', catalogos: ['aura'] },
  { id: 'aura-peonia-pingentes', numero: '26', nome: 'Peônia e pingentes', catalogos: ['aura'] },
  { id: 'aura-ampulheta-borboletas', numero: '27', nome: 'Ampulheta e borboletas', catalogos: ['aura'] },
  { id: 'aura-beija-flor-magnolias', numero: '28', nome: 'Beija-flor e magnólias', catalogos: ['aura'] },
  { id: 'aura-carpa-lotus', numero: '29', nome: 'Carpa e lótus', catalogos: ['aura'] },
  { id: 'aura-coruja-iris', numero: '30', nome: 'Coruja e íris', catalogos: ['aura'] },
  { id: 'lumina-lotus-estrelas', numero: '01', nome: 'Lótus e estrelas', catalogos: ['lumina'] },
  { id: 'lumina-girassol', numero: '02', nome: 'Girassol', catalogos: ['lumina'] },
  { id: 'lumina-lirio-estrelas', numero: '03', nome: 'Lírio e estrelas', catalogos: ['lumina'] },
  { id: 'lumina-lirio', numero: '04', nome: 'Lírio', catalogos: ['lumina'] },
  { id: 'lumina-onca-lirio', numero: '05', nome: 'Onça e lírio', catalogos: ['lumina'] },
  { id: 'lumina-borboletas-ramo', numero: '06', nome: 'Borboletas e ramo', catalogos: ['lumina'] },
  { id: 'lumina-onca', numero: '07', nome: 'Onça', catalogos: ['lumina'] },
  { id: 'lumina-peonia', numero: '08', nome: 'Peônia', catalogos: ['lumina'] },
  { id: 'lumina-lotus-folhas', numero: '10', nome: 'Lótus e folhas', catalogos: ['lumina'] },
  { id: 'lumina-duas-borboletas', numero: '11', nome: 'Duas borboletas', catalogos: ['lumina'] },
  { id: 'lumina-libelula-lua', numero: '12', nome: 'Libélula e lua', catalogos: ['lumina'] },
  { id: 'lumina-folhagem', numero: '13', nome: 'Folhagem', catalogos: ['lumina'] },
  { id: 'lumina-libelula-sol', numero: '14', nome: 'Libélula, lua e raios', catalogos: ['lumina'] },
  { id: 'lumina-sol-lua', numero: '15', nome: 'Sol e lua', catalogos: ['lumina'] },
  { id: 'lumina-ramo-lua', numero: '16', nome: 'Ramo e lua', catalogos: ['lumina'] },
  { id: 'lumina-lotus-haste', numero: '17', nome: 'Lótus com haste', catalogos: ['lumina'] },
  { id: 'lumina-fada-arco', numero: '18', nome: 'Fada com arco', catalogos: ['lumina'] },
  { id: 'lumina-fada-lua', numero: '19', nome: 'Fada na lua', catalogos: ['lumina'] },
  { id: 'lumina-gato-coracao', numero: '20', nome: 'Gato e coração', catalogos: ['lumina'] },
  { id: 'lumina-borboleta', numero: '21', nome: 'Borboleta', catalogos: ['lumina'] },
  { id: 'lumina-folhas-fita', numero: '22', nome: 'Folhas em fita', catalogos: ['lumina'] },
  { id: 'lumina-beija-flor', numero: '23', nome: 'Beija-flor e orquídea', catalogos: ['lumina'] },
  { id: 'lumina-buque', numero: '24', nome: 'Buquê de flores', catalogos: ['lumina'] },
  { id: 'lumina-libelula-flores', numero: '25', nome: 'Libélula e flores', catalogos: ['lumina'] },
  { id: 'lumina-ramo-florido', numero: '26', nome: 'Ramo florido', catalogos: ['lumina'] },
  { id: 'lumina-serpente-ramos', numero: '27', nome: 'Serpente e ramos', catalogos: ['lumina'] },
  { id: 'lumina-sol-rosto', numero: '28', nome: 'Sol com rosto', catalogos: ['lumina'] },
  { id: 'lumina-agua-viva', numero: '29', nome: 'Água-viva', catalogos: ['lumina'] },
  { id: 'lumina-serpente-flores', numero: '30', nome: 'Serpente e flores', catalogos: ['lumina'] },
  { id: 'beija-flor-borboletas', nome: 'Beija-flor e borboletas', local: 'Antebraço' },
  { id: 'ramo-de-flores', nome: 'Ramo de flores' },
  { id: 'frase-costas', nome: 'Flor e frase', local: 'Costas' },
  { id: 'sol-e-frase-ombro', nome: 'Sol e frase', local: 'Ombro' },
  { id: 'raposa', nome: 'Raposa', local: 'Braço' },
  { id: 'costela-de-adao-perna', nome: 'Costela-de-adão' },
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

// Femininas primeiro.
export const portfolio = ['beija-flor-borboletas', 'ramo-de-flores', 'frase-costas', 'sol-e-frase-ombro', 'buque', 'raposa', 'costela-de-adao-perna', 'mandala-pescoco', 'gnomo', 'olho-geometrico', 'coringa-e-rosa', 'lobo-geometrico'];

// Só depoimento real. Print: { foto: 'print-1.webp', nome: 'Ana' }. Texto: { texto: '...', nome: 'Ana' }.
export const depoimentos = [];

// Pergunta sem resposta não aparece para o cliente.
export const duvidas = [
  { id: 'agendar', pergunta: 'Como faço para agendar?', resposta: 'Abra um catálogo e toque no botão de agendar. Você marca o dia e o horário, e o pedido chega no meu WhatsApp para eu confirmar.' },
  { id: 'sinal', pergunta: 'Precisa pagar sinal?', resposta: 'Sim, R$ 50 para reservar seu horário. Esse valor é abatido no dia da tatuagem.' },
  { id: 'pagamento', pergunta: 'Quais as formas de pagamento?', resposta: 'Pix, dinheiro ou cartão de crédito. Até 3x é sem juros; acima disso, tem juros.' },
  { id: 'local', pergunta: 'Onde fica o estúdio?', resposta: 'Rua Mato Grosso, 115, apto 3, Centro, Divinópolis-MG.' },
];

// Segunda a sábado. Cada tattoo leva de 2 a 3 horas; a última começa às 19h e termina às 21h.
const HORARIOS = ['09:00', '13:00', '16:00', '19:00'];
// Horários que você oferece. 0 é domingo, 6 é sábado. Lista vazia: dia fechado.
export const agenda = {
  semana: { 0: [], 1: HORARIOS, 2: HORARIOS, 3: HORARIOS, 4: HORARIOS, 5: HORARIOS, 6: HORARIOS },
  fechado: ['2027-01-01'], // feriados e folgas, no formato ano-mês-dia
  antecedencia: 1, // dias mínimos antes do horário
  meses: 3, // quantos meses à frente dá para escolher
};

export const nomeTattoo = (t) => (t.numero ? `nº ${t.numero}, ${t.nome}` : t.nome);
export const achar = (lista, id) => lista.find((x) => x.id === id);
export const linkWhats = (numero, msg) => `https://wa.me/${numero}?text=${encodeURIComponent(msg)}`;
