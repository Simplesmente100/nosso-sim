export type ReadyTextCategory =
  | "boas_vindas"
  | "historia"
  | "presentes"
  | "agradecimento"
  | "adiamento";

export interface ReadyTextTemplate {
  id: string;
  categoria: ReadyTextCategory;
  titulo: string;
  texto: string;
}

export const READY_TEXT_CATEGORIES: Record<ReadyTextCategory, string> = {
  boas_vindas: "Boas-vindas no site",
  historia: "Nossa história",
  presentes: "Mensagem da lista de presentes",
  agradecimento: "Agradecimento de presente",
  adiamento: "Comunicado de adiamento"
};

export const READY_TEXTS: ReadyTextTemplate[] = [
  {
    id: "bv-classico",
    categoria: "boas_vindas",
    titulo: "Clássico e acolhedor",
    texto: "Criamos este espaço com muito carinho para compartilhar cada detalhe do nosso grande dia. A contagem regressiva já começou e ter você ao nosso lado torna tudo ainda mais especial!"
  },
  {
    id: "bv-descontraido",
    categoria: "boas_vindas",
    titulo: "Leve e descontraído",
    texto: "Sim, vamos casar! Prepare o coração, o sorriso e o sapato confortável para a pista. Aqui você encontra todas as informações sobre a cerimônia, a festa e como confirmar sua presença."
  },
  {
    id: "bv-intimista",
    categoria: "boas_vindas",
    titulo: "Intimista e poético",
    texto: "O amor que construímos ao longo dessa caminhada merece ser celebrado ao lado das pessoas que mais amamos. Seja bem-vindo(a) ao nosso site — mal podemos esperar para te abraçar!"
  },
  {
    id: "hist-encontro",
    categoria: "historia",
    titulo: "Do primeiro encontro ao sim",
    texto: "Nossa história começou de um jeito inesperado e, desde a primeira conversa, sentimos que havia algo especial. Entre viagens, risadas, aprendizados e sonhos compartilhados, descobrimos que a vida é muito mais bonita juntos. Agora, estamos prontos para o próximo capítulo!"
  },
  {
    id: "hist-amizade",
    categoria: "historia",
    titulo: "De amigos a companheiros de vida",
    texto: "O que começou como uma amizade sincera cresceu aos poucos até se transformar no maior amor das nossas vidas. Cada passo nos trouxe até este dia, e celebrar nossa união com você é a realização de um sonho."
  },
  {
    id: "pres-carinho",
    categoria: "presentes",
    titulo: "Gentil e sem compromisso",
    texto: "Sua presença é o nosso maior presente! Mas, se desejar nos presentear, preparamos listas com experiências de lua de mel, itens para nossa casa nova e opções de contribuição livre via PIX."
  },
  {
    id: "pres-cha",
    categoria: "presentes",
    titulo: "Para Chá de Panela / Chá Bar",
    texto: "Estamos montando nosso cantinho com muito amor! Escolha um item do nosso Chá de Panela ou Chá Bar e deixe uma mensagem carinhosa para guardarmos para sempre."
  },
  {
    id: "agrad-padrao",
    categoria: "agradecimento",
    titulo: "Agradecimento caloroso",
    texto: "Muito obrigado(a) pelo presente e pelo carinho! Ficamos imensamente felizes em saber que você faz parte da nossa história. Mal podemos esperar para celebrar juntos!"
  },
  {
    id: "adiam-carinhoso",
    categoria: "adiamento",
    titulo: "Nova data com carinho",
    texto: "Pensando no melhor para todos que amamos, decidimos remarcar a data do nosso casamento. Nosso amor continua firme e a vontade de celebrar ao seu lado só aumentou! Anote a nova data e continue contando os dias conosco."
  },
  {
    id: "adiam-objetivo",
    categoria: "adiamento",
    titulo: "Comunicado objetivo",
    texto: "Informamos que o nosso casamento ganhou uma nova data. Todos os detalhes atualizados já estão disponíveis em nosso site. Contamos com a sua compreensão e esperamos você nesse novo dia especial!"
  }
];
