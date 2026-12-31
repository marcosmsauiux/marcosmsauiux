// Tudo que você edita na vitrine fica aqui.
// O "id" é o que o rastreio guarda: depois de publicar, não mude o id de um item.
export const estudio = {
  nome: 'Marcos Junio',
  cidade: 'Divinópolis',
  whatsapp: '5537999498604',
  instagram: 'marcosjunioink',
};

export const catalogos = [
  { id: 'blackwork', nome: 'Blackwork', capa: 'gnomo', texto: 'Preto forte, contraste e peça grande.' },
  { id: 'floral', nome: 'Floral', capa: 'costela-de-adao', texto: 'Folhas, flores e ramos que seguem o corpo.' },
  { id: 'geometria', nome: 'Geometria', capa: 'olho-geometrico', texto: 'Linhas retas, hexágonos e simetria.' },
  { id: 'traco-fino', nome: 'Traço fino', capa: 'fases-da-lua', texto: 'Desenho leve, frase e símbolo.' },
];

// Para incluir uma tattoo: foto em public/fotos/<id>.webp e uma linha aqui.
export const tattoos = [
  { id: 'gnomo', catalogo: 'blackwork', nome: 'Gnomo e cogumelos' },
  { id: 'coringa-e-rosa', catalogo: 'blackwork', nome: 'Coringa e rosa', local: 'Braço' },
  { id: 'olho-sol', catalogo: 'blackwork', nome: 'Olho e sol', local: 'Mão' },
  { id: 'manga-fechada', catalogo: 'blackwork', nome: 'Braço fechado', local: 'Braço' },
  { id: 'costela-de-adao', catalogo: 'floral', nome: 'Costela-de-adão' },
  { id: 'beija-flor', catalogo: 'floral', nome: 'Beija-flor e ramos', local: 'Antebraço' },
  { id: 'buque', catalogo: 'floral', nome: 'Buquê de flores' },
  { id: 'olho-geometrico', catalogo: 'geometria', nome: 'Olho geométrico', local: 'Antebraço' },
  { id: 'lobo-geometrico', catalogo: 'geometria', nome: 'Lobo geométrico', local: 'Antebraço' },
  { id: 'superacao', catalogo: 'geometria', nome: 'Superação', local: 'Antebraço' },
  { id: 'mandala-pescoco', catalogo: 'geometria', nome: 'Mandala', local: 'Pescoço' },
  { id: 'coruja', catalogo: 'geometria', nome: 'Coruja geométrica' },
  { id: 'triangulo-e-olho', catalogo: 'geometria', nome: 'Triângulo e olho' },
  { id: 'fases-da-lua', catalogo: 'traco-fino', nome: 'Fases da lua', local: 'Costas' },
  { id: 'sol-e-frase', catalogo: 'traco-fino', nome: 'Sol e frase', local: 'Ombro' },
  { id: 'pai-e-filho', catalogo: 'traco-fino', nome: 'Pai e filho', local: 'Peito' },
];

export const quando = [
  { id: 'este-mes', nome: 'Este mês' },
  { id: 'ate-3-meses', nome: 'Até 3 meses' },
  { id: 'so-olhando', nome: 'Só olhando' },
];

export const achar = (lista, id) => lista.find((x) => x.id === id);
export const linkWhats = (numero, msg) => `https://wa.me/${numero}?text=${encodeURIComponent(msg)}`;
