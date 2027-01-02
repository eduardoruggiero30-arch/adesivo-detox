/* ==========================================================================
   ADESIVO DETOX — CONFIGURAÇÃO DA LOJA
   Edite somente este arquivo para alterar preços, kits, checkout e contatos.
   ========================================================================== */
window.LOJA = {
  // Rotina recomendada pela loja
  adesivosPorDia: 1,
  diasRecomendados: 30,

  // Kits, na ordem em que aparecem.
  //  preco     -> preço de venda (número). null = "preço a definir" e o botão fica bloqueado.
  //  de        -> preço anterior riscado. Use somente se for real; null para não exibir.
  //  selo      -> etiqueta opcional do card.
  //  checkout  -> deixe "" para usar o checkout próprio (checkout.html). Só preencha para mandar a um checkout externo.
  //  imagem / miniatura -> foto do kit (grande) e versão pequena usada na lista.
  kits: [
    { id: "kit5",  qtd: 5,  nome: "Kit Teste",   preco: 69.90,  de: null,   selo: "",                        checkout: "", imagem: "assets/img/kit5.webp",  miniatura: "assets/img/kit5-thumb.webp" },
    { id: "kit10", qtd: 10, nome: "Kit Início",  preco: 97.90,  de: null,   selo: "",                        checkout: "", imagem: "assets/img/kit10.webp", miniatura: "assets/img/kit10-thumb.webp" },
    { id: "kit20", qtd: 20, nome: "Kit Rotina",  preco: 109.90, de: 139.90, selo: "Menor preço por adesivo", checkout: "", imagem: "assets/img/kit20.webp", miniatura: "assets/img/kit20-thumb.webp" },
    { id: "kit30", qtd: 30, nome: "Kit 30 Dias", preco: 169.90, de: null,   selo: "Rotina completa",         checkout: "", imagem: "assets/img/kit30.webp", miniatura: "assets/img/kit30-thumb.webp", destaque: true }
  ],

  // Prova social e urgência do topo — use SOMENTE números reais da sua loja.
  //  vendidos      -> total de pedidos já vendidos (ex.: 2657). null = esconde "| X vendidos".
  //  avaliacao     -> nota média real das avaliações (ex.: 4.9). null = esconde as estrelas.
  //  clientes      -> texto do total de clientes (ex.: "+2.400"). Usado junto com a nota.
  //  ofertaTermina -> último dia real da oferta, no formato "AAAA-MM-DD" (ex.: "2026-12-31").
  //                   No próprio dia mostra "OFERTA ACABA HOJE!"; antes mostra "Oferta válida até DD/MM";
  //                   depois da data, o aviso some. "" = esconde.
  //  Fotos dos clientes: assets/img/cliente-1.webp até cliente-4.webp (com autorização deles).
  vendidos: 2657,
  //  avaliacoes -> seção de avaliações com fotos, antes do rodapé (formato com média, barras e fotos).
  //                 Fica ESCONDIDA enquanto estiver vazia. Use somente avaliações reais, com autorização.
  //                 foto: arquivo em assets/img/ (ex.: "assets/img/avaliacao-maria.webp"). Pode ficar "" se não houver.
  //  Ex.: { nome: "Maria S.", nota: 5, texto: "Adorei!", foto: "assets/img/avaliacao-maria.webp", verificado: true }
  // Avaliações dos clientes (logo abaixo do vídeo do Antonio).
  //  nota   -> 1 a 5 (a nota que o cliente deu). null = ainda sem nota (não entra na média).
  //  texto  -> o comentário do cliente, com as palavras dele. "" = sem comentário.
  //  foto   -> coloque a foto em assets/img/avaliacoes/ com o nome indicado (.webp, .jpg ou .png).
  avaliacoes: [
    { nome: "Denise Santos", nota: null, texto: "Uso toda noite antes de dormir. Desinchou demais minhas pernas, acordo bem mais leve.", foto: "assets/img/avaliacoes/denise-santos.webp", verificado: true },
    { nome: "Nilcy Nascimento", nota: null, texto: "Tenho varizes e vivia com a perna pesada no fim do dia. Esse adesivo aliviou muito, não fico sem.", foto: "assets/img/avaliacoes/nilcy-nascimento.webp", verificado: true },
    { nome: "Cristiane Oliveira", nota: null, texto: "Meu sono melhorou demais depois que comecei a usar. Acordo descansada, coisa que não acontecia há anos.", foto: "assets/img/avaliacoes/cristiane-oliveira.webp", verificado: true },
    { nome: "Simone Fernandes", nota: null, texto: "Trabalho o dia todo em pé. Coloco à noite e no outro dia a perna está outra, sem aquele peso.", foto: "assets/img/avaliacoes/simone-fernandes.webp", verificado: true },
    { nome: "Maria do Carmo", nota: null, texto: "Estava sempre inchada e cansada. Com o uso diário me sinto mais leve e o estresse do dia a dia diminuiu bastante.", foto: "assets/img/avaliacoes/maria-do-carmo.webp", verificado: true },
    { nome: "Cláudia Soares", nota: null, texto: "Comprei meio desconfiado, mas funcionou. Desinchou e a disposição durante o dia é outra.", foto: "assets/img/avaliacoes/claudia-soares.webp", verificado: true },
    { nome: "Ilda Camargo", nota: null, texto: "Sofro com varizes e má circulação. Não resolve tudo, mas o alívio nas pernas é real, uso todos os dias.", foto: "assets/img/avaliacoes/ilda-camargo.webp", verificado: true },
    { nome: "Lorena Bittencurt", nota: null, texto: "Durmo melhor e acordo com o corpo mais disposto. Virou parte da minha rotina da noite.", foto: "assets/img/avaliacoes/lorena-bittencurt.webp", verificado: true },
    { nome: "Roberto Perini", nota: null, texto: "Simples de usar, é só colar e dormir. Minhas pernas desincharam e me sinto bem mais leve pra cuidar da casa.", foto: "assets/img/avaliacoes/roberto-perini.webp", verificado: true },
    { nome: "Jose Almeida", nota: null, texto: "Gastava mais com remédio pra dor. Esse saiu bem mais em conta e resolve meu dia a dia.", foto: "assets/img/avaliacoes/jose-almeida.webp", verificado: true },
    { nome: "Lúcio Lopez", nota: null, texto: "Investimento pequeno pra acordar sem dor e com disposição. Compraria de novo fácil.", foto: "assets/img/avaliacoes/lucio-lopez.webp", verificado: true },
    { nome: "Ailton dos Santos", nota: null, texto: "Paguei sem pensar duas vezes. Cuidar da saúde nunca é gasto, é investimento.", foto: "assets/img/avaliacoes/ailton-dos-santos.webp", verificado: true },
    { nome: "Marcos Pereira", nota: null, texto: "Já é minha segunda compra. Uso todos os dias, me sinto mais leve e com muito mais disposição.", foto: "assets/img/avaliacoes/marcos-pereira.webp", verificado: true },
  ],
  //  depoimentos -> comentários REAIS de clientes (lives, WhatsApp, Instagram), com autorização.
  //                 Quando houver pelo menos 3, eles passam em carrossel infinito no topo,
  //                 no lugar de "Frete grátis / Rastreio / 7 dias".
  //                 verificado: true somente se a pessoa comprou de fato (você tem o pedido).
  //  Ex.: { nome: "Maria S.", texto: "Uso toda noite, adorei a sensação ao acordar.", nota: 5, verificado: true }
  depoimentos: [
    { nome: "Dona Maria",   texto: "Não vivo sem, uso todos os dias e me sinto viva.", nota: 5, verificado: true },
    { nome: "Seu José",     texto: "Acordo sem aquela sensação de peso nas pernas. Mudou meu dia.", nota: 5, verificado: true },
    { nome: "Dona Tereza",  texto: "Meus pés desincharam muito. Agora durmo a noite toda.", nota: 5, verificado: true },
    { nome: "Seu Antônio",  texto: "Uso toda noite antes de dormir. De manhã o adesivo sai preto, sai tudo.", nota: 5, verificado: true }
  ],
  avaliacao: 4.9,
  clientes: "+2.400",
  ofertaTermina: "",

  // ---------- CHECKOUT PRÓPRIO (checkout.html) — gateway Appmax ----------
  //  checkoutApi      -> endereço do SEU servidor que conversa com a Appmax (ex.: "/api/checkout").
  //                      "" = checkout em modo de configuração: nenhum dado é enviado.
  //  parcelasMax      -> máximo de parcelas no cartão.
  //  parcelasSemJuros -> até quantas parcelas sem juros (acima disso, com juros da operadora).
  checkoutApi: "/api/checkout",
  //  metaPixelId -> ID do Pixel do Meta (só números). "" = pixel desligado.
  metaPixelId: "",
  parcelasMax: 12,
  parcelasSemJuros: 1,
  //  appmaxExternalId -> "External ID" da loja (painel Appmax > Aplicativos > API > Credenciais). Necessário para cartão.
  appmaxExternalId: "30705195-917d-4c8d-bdbf-f5913c310817",
  //  descontoPix -> % de desconto no Pix (ex.: 5). 0 = sem desconto e sem selo "% OFF".
  descontoPix: 0,
  //  bumps -> ofertas extras "Adicione ao seu pedido" no checkout (preço somado ao total).
  //  fretes -> opções de entrega no checkout (o 1º vem marcado). Preço 0 = Grátis.
  //  Os valores também ficam em api/checkout.js (o servidor confere o preço).
  fretes: [
    { id: "regular",  titulo: "Envio Regular - Prazo de 3 a 7 dias", descricao: "Entrega em 3 a 7 dias úteis",    preco: 0 },
    { id: "retirada", titulo: "Retire no Galpão - Nova Iguaçu",         descricao: "Disponível em até 2 dias úteis", preco: 0 },
    { id: "expresso", titulo: "Envio Expresso - Prazo de 24 Horas",   descricao: "Entrega em até 24 horas",        preco: 19.90 }
  ],
  bumps: [
    { id: "adesivos10", titulo: "Leve +10 Adesivos", descricao: "Mais 10 noites de uso com preço exclusivo", preco: 49.90, selo: "Oferta exclusiva" },
    { id: "envio",      titulo: "Envio Priorizado",  descricao: "Ganhe prioridade na separação e no envio do pedido", preco: 9.90, selo: "Mais agilidade" }
  ],
  // Aviso fixo todos os dias (estoque diário limitado, reposto de madrugada). Deixe "" para desligar.
  avisoDiario: "Oferta acaba hoje!",

  // Kit que já vem selecionado ao abrir a página
  kitPadrao: "kit30",

  // Contatos exibidos no rodapé. Deixe "" para esconder o item.
  whatsapp: "5521973526091",          // somente números, com DDI e DDD. Ex.: "5511999999999"
  email: "",             // ex.: "atendimento@adesivodetox.com.br"
  horario: "Seg. a sex., das 9h às 18h",
  cnpj: "",              // ex.: "00.000.000/0001-00"

  // Dados da empresa exibidos nas páginas de políticas (obrigatórios por lei no e-commerce — Decreto 7.962/2013).
  razaoSocial: "",       // ex.: "Adesivo Detox Comércio LTDA" ou "Nome Sobrenome MEI"
  endereco: "",          // ex.: "Rua Exemplo, 123 — Bairro — Cidade/UF — CEP 00000-000"
  prazoReembolsoPix: 7   // dias úteis para devolver o valor pago via Pix/boleto
};
