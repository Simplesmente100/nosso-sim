export interface BlogArticle {
  slug: string;
  titulo: string;
  categoria: "Planejamento" | "Orçamento" | "Tendências" | "Etiqueta" | "DIY & Economia" | "Lua de Mel";
  tempoLeitura: string;
  resumo: string;
  capa: string;
  dataPublicacao: string;
  conteudo: string[];
  dicasRapidas: string[];
}

export const BLOG_ARTICLES: BlogArticle[] = [
  {
    slug: "checklist-12-meses-casamento-sem-estresse",
    titulo: "Checklist de 12 meses: como organizar o casamento sem estresse",
    categoria: "Planejamento",
    tempoLeitura: "5 min",
    resumo: "Um roteiro prático mês a mês para definir orçamento, lista de convidados, espaço, fornecedores e site do casamento no ritmo certo.",
    capa: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1000&q=80",
    dataPublicacao: "Guia Editorial • Nosso Sim",
    conteudo: [
      "Planejar um casamento envolve dezenas de pequenas decisões que ficam muito mais leves quando seguem uma ordem lógica. O primeiro passo antes de visitar qualquer espaço é alinhar três pilares: o teto de orçamento do casal, uma estimativa realista de convidados e o estilo da celebração.",
      "Entre 12 e 9 meses antes, priorize os fornecedores que atendem apenas um casamento por data: espaço da cerimônia/festa, buffet, fotografia, filmagem e assessoria. Ter o site do casamento no ar cedo também ajuda a centralizar o Save the Date e evitar mensagens repetidas no WhatsApp.",
      "Nos últimos 60 dias, feche a confirmação de presença (RSVP), monte o cronograma do grande dia (linha do tempo) e compartilhe com padrinhos e fornecedores. Deixe a última semana livre para descansar e curtir!"
    ],
    dicasRapidas: [
      "Reserve sempre 10% a 15% do orçamento para imprevistos.",
      "Use o RSVP fechado no site para confirmar o número exato de adultos e crianças.",
      "Compartilhe o painel com sua assessoria usando múltiplos administradores."
    ]
  },
  {
    slug: "lista-de-presentes-pix-como-explicar-com-elegancia",
    titulo: "Lista de presentes via PIX: como apresentar aos convidados com elegância",
    categoria: "Etiqueta",
    tempoLeitura: "4 min",
    resumo: "Transforme presentes em dinheiro em experiências divertidas de lua de mel e casa nova, sem taxa e com total delicadeza.",
    capa: "https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=1000&q=80",
    dataPublicacao: "Guia Editorial • Nosso Sim",
    conteudo: [
      "Muitos casais já moram juntos ou preferem investir na lua de mel em vez de acumular eletrodomésticos repetidos. A forma mais elegante de pedir presentes em dinheiro é criar cotas criativas e simbólicas — como 'Jantar romântico', 'Passeio de barco' ou 'Café da manhã na cama'.",
      "Com o PIX direto no Nosso Sim, o convidado escolhe uma cota carinhosa, escreve um recado especial e paga diretamente para a chave do casal sem perder nenhum percentual em taxas de intermediação.",
      "Não se esqueça da regra de ouro da etiqueta: agradeça cada presente recebido! No painel do casal você acompanha quem presenteou e envia o agradecimento pelo WhatsApp em um clique."
    ],
    dicasRapidas: [
      "Ofereça opções em várias faixas de valor (de R$ 50 a R$ 800+).",
      "Misture itens úteis da casa com cotas bem-humoradas.",
      "Adicione uma breve nota explicando que a presença já é o maior presente."
    ]
  },
  {
    slug: "como-montar-orcamento-casamento-inteligente",
    titulo: "Orçamento de casamento: onde economizar e onde vale investir",
    categoria: "Orçamento",
    tempoLeitura: "6 min",
    resumo: "Entenda a divisão percentual média de um casamento brasileiro e descubra cortes inteligentes que não tiram o brilho da festa.",
    capa: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1000&q=80",
    dataPublicacao: "Guia Editorial • Nosso Sim",
    conteudo: [
      "Em média, espaço + buffet consomem cerca de 45% a 50% do orçamento total de um casamento. Por isso, ajustar a lista de convidados é o fator de maior impacto no custo final.",
      "Onde vale investir: fotografia (é o que fica para sempre), boa comida/bebida e música animada. Onde dá para economizar muito sem perder charme: convites digitais com QR Code, site gratuito em vez de planos pagos, flores da estação e casamento diurno ao ar livre.",
      "Registre cada orçamento, contrato e parcela paga na aba de Orçamento do painel para nunca perder o controle do fluxo de caixa."
    ],
    dicasRapidas: [
      "Casamentos pela manhã ou à tarde costumam ter custos menores de iluminação e bebida.",
      "Use as calculadoras de buffet e bebidas do painel antes de fechar o contrato.",
      "Compare sempre pelo menos 3 orçamentos por categoria."
    ]
  },
  {
    slug: "gravata-digital-e-telao-interativo-na-festa",
    titulo: "Gravata digital e telão interativo: como animar a pista sem maquininha",
    categoria: "Tendências",
    tempoLeitura: "4 min",
    resumo: "Veja como usar QR Codes nas mesas e no telão para reunir fotos dos convidados em tempo real e modernizar o corte da gravata.",
    capa: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1000&q=80",
    dataPublicacao: "Guia Editorial • Nosso Sim",
    conteudo: [
      "A tradicional hora da gravata fica muito mais ágil e divertida quando os convidados podem escanear um QR Code no celular, escolher um valor, mandar um desafio engraçado e fazer o PIX na hora — sem precisar de dinheiro trocado ou maquininha.",
      "Combine a gravata digital com o Telão ao Vivo do Nosso Sim: projete o telão em uma TV ou projetor da festa para exibir as fotos aprovadas do álbum colaborativo, os recados carinhosos e as participações da gravata em tempo real.",
      "Dica prática: coloque um pequeno card com o QR Code do Álbum Colaborativo em cada mesa e peça para um padrinho ou assessora aprovar as fotos pelo celular durante a festa."
    ],
    dicasRapidas: [
      "Teste o telão em tela cheia no local da festa um dia antes.",
      "Ative a moderação do álbum colaborativo para garantir que só fotos legais subam.",
      "Use valores sugeridos divertidos na gravata (ex.: R$ 25, R$ 50, R$ 100, R$ 200)."
    ]
  },
  {
    slug: "convite-digital-e-save-the-date-o-que-colocar",
    titulo: "Save the Date e Convite Digital: o que escrever e quando enviar",
    categoria: "DIY & Economia",
    tempoLeitura: "3 min",
    resumo: "Os prazos ideais de envio e todas as informações essenciais para seus convidados não terem dúvidas no grande dia.",
    capa: "https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=1000&q=80",
    dataPublicacao: "Guia Editorial • Nosso Sim",
    conteudo: [
      "O Save the Date deve ser enviado de 6 a 8 meses antes do casamento (ou até 10 meses se for destination wedding). Ele só precisa ter os nomes do casal, a data, a cidade e o link do site.",
      "Já o convite oficial costuma ser enviado de 2 a 3 meses antes, trazendo horário, endereço, dress code e o prazo limite para confirmação de presença.",
      "No editor de convites do Nosso Sim, você gera versões prontas para Feed e Stories com QR Code apontando direto para o seu site — tudo grátis e em alta resolução."
    ],
    dicasRapidas: [
      "Coloque o link clicável do site junto da imagem ao enviar no WhatsApp.",
      "Peça a confirmação de presença com pelo menos 20 dias de antecedência.",
      "Se o site tiver senha, envie a senha na mesma mensagem do convite."
    ]
  },
  {
    slug: "planejando-lua-de-mel-dos-sonhos-brasil-e-exterior",
    titulo: "Lua de mel dos sonhos: destinos incríveis no Brasil e no exterior",
    categoria: "Lua de Mel",
    tempoLeitura: "5 min",
    resumo: "Ideias de roteiros românticos para diferentes épocas do ano e como usar cotas de lua de mel para financiar a viagem.",
    capa: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80",
    dataPublicacao: "Guia Editorial • Nosso Sim",
    conteudo: [
      "Seja uma praia paradisíaca no Nordeste (como Maragogi, Jericoacoara ou Fernando de Noronha), o charme da Serra Gaúcha no inverno ou um roteiro clássico pela Itália e Grécia, o segredo de uma boa lua de mel é respeitar o ritmo do casal após a maratona do casamento.",
      "Evite marcar voos de madrugada logo após a festa: tire pelo menos um dia de descanso antes de embarcar para aproveitar a viagem com energia.",
      "Cadastre passeios, diárias e jantares reais do seu roteiro na lista de presentes do Nosso Sim para que os convidados sintam que estão participando de cada momento da viagem!"
    ],
    dicasRapidas: [
      "Verifique a estação chuvosa do destino escolhido antes de comprar passagens.",
      "Deixe passaportes, vacinas e vistos conferidos com 90 dias de antecedência.",
      "Crie cotas temáticas com fotos reais do destino na lista de presentes."
    ]
  }
];
