-- M01: site exemplo fictício "Ana Clara & Bruno" (/casal/ana-e-bruno) no banco real.
-- Vitrine somente leitura, marcada com eh_exemplo = true, pertencente a um usuário de sistema
-- sem senha e banido (não consegue entrar). As imagens são ilustrações próprias em /exemplo/*.svg.
-- Idempotente: pode ser executado de novo sem duplicar dados.

do $$
declare
  v_user uuid := 'a0000000-0000-4000-8000-000000000001';
  v_wed uuid := 'a0000000-0000-4000-8000-000000000002';
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change,
    banned_until, is_sso_user, is_anonymous
  )
  values (
    '00000000-0000-0000-0000-000000000000', v_user, 'authenticated', 'authenticated',
    'exemplo@nossosim.invalid', null, null,
    '{"provider":"system","providers":[],"nosso_sim_sistema":true}'::jsonb,
    '{"nome":"Site exemplo (sistema)"}'::jsonb,
    now(), now(), '', '', '', '', 'infinity'::timestamptz, false, false
  )
  on conflict (id) do nothing;

  insert into public.casamentos (
    id, owner_id, slug, nome_1, nome_2, data, hora, tema, publicado, eh_exemplo,
    chave_pix, nome_recebedor_pix, cidade_pix, capa_url, capa_tipo,
    mensagem_boas_vindas, historia_titulo, historia_texto,
    dress_code_titulo, dress_code_texto, dicas_texto, hospedagem_texto,
    clima_cidade, clima_ativo, onboarding
  )
  values (
    v_wed, v_user, 'ana-e-bruno', 'Ana Clara', 'Bruno', '2027-06-19', '16:30', 'classico', true, true,
    '', 'Ana Clara e Bruno', 'Fortaleza', '/exemplo/capa.svg', 'foto',
    'Estamos contando os dias para celebrar o nosso amor ao lado das pessoas que mais amamos. Aqui você encontra todos os detalhes do nosso grande dia!',
    'De um café despretensioso ao nosso para sempre',
    'Nos conhecemos em uma tarde chuvosa de sábado, em uma livraria no centro da cidade. O que começou como uma conversa sobre o mesmo livro virou horas de risadas em um café na esquina.' || chr(10) || chr(10) || 'Cinco anos, muitas viagens, dois cafés da manhã queimados e um pedido inesquecível ao pôr do sol depois, chegou a hora de reunir nossa família e nossos amigos para celebrar o nosso sim!',
    'Passeio Completo / Esporte Fino',
    'A cerimônia será ao ar livre no fim da tarde. Sugerimos tons claros ou neutros, tecidos leves e sapatos confortáveis para o gramado.',
    'Chegue com 20 minutos de antecedência para aproveitar o welcome drink. Haverá estacionamento com manobrista gratuito no local.',
    'Reservamos tarifa especial no Hotel Praia Bela (a 10 minutos do espaço). Basta informar o código ANAEBRUNO na reserva.',
    'Fortaleza', true, '{"status":"concluido","passo":7,"pulados":[]}'::jsonb
  )
  on conflict (id) do nothing;

  insert into public.membros (casamento_id, perfil_id, papel)
  values (v_wed, v_user, 'casal')
  on conflict do nothing;

  if not exists (select 1 from public.eventos where casamento_id = v_wed) then
    insert into public.eventos (casamento_id, tipo, nome, data, hora, local, endereco, mapa_url, lat, lng, dress_code) values
      (v_wed, 'cerimonia', 'Cerimônia ao Pôr do Sol', '2027-06-19', '16:30', 'Capela Jardim das Palmeiras', 'Av. Beira Mar, 2400 — Meireles, Fortaleza - CE', 'https://www.google.com/maps/search/?api=1&query=Av.+Beira+Mar+2400+Fortaleza+CE', -3.7267, -38.4936, 'Passeio Completo'),
      (v_wed, 'festa', 'Recepção & Festa', '2027-06-19', '18:30', 'Espaço Villa do Sol', 'Rua das Dunas, 850 — Praia do Futuro, Fortaleza - CE', 'https://www.google.com/maps/search/?api=1&query=Praia+do+Futuro+Fortaleza+CE', -3.739, -38.454, 'Passeio Completo'),
      (v_wed, 'cha_bar', 'Chá Bar dos Noivos', '2027-05-15', '17:00', 'Terraço do Botânico', 'Rua Silva Jatahy, 420 — Meireles, Fortaleza - CE', 'https://www.google.com/maps/search/?api=1&query=Meireles+Fortaleza+CE', null, null, 'Casual leve');
  end if;

  if not exists (select 1 from public.fotos where casamento_id = v_wed) then
    insert into public.fotos (casamento_id, url, legenda, ordem) values
      (v_wed, '/exemplo/galeria-1.svg', 'Ensaio pré-wedding ao entardecer', 1),
      (v_wed, '/exemplo/galeria-2.svg', 'O pedido que mudou tudo', 2),
      (v_wed, '/exemplo/galeria-3.svg', 'Nosso passeio favorito', 3),
      (v_wed, '/exemplo/galeria-4.svg', 'Brindando aos próximos capítulos', 4);
  end if;

  if not exists (select 1 from public.padrinhos where casamento_id = v_wed) then
    insert into public.padrinhos (casamento_id, nome, papel, lado, foto_url, mensagem, ordem) values
      (v_wed, 'Mariana & Lucas', 'madrinha', 'noiva', '/exemplo/padrinhos-1.svg', 'Amizade de infância que acompanhou cada capítulo da nossa história.', 1),
      (v_wed, 'Rafael & Camila', 'padrinho', 'noivo', '/exemplo/padrinhos-2.svg', 'Parceiros de todas as horas e testemunhas do nosso amor.', 2),
      (v_wed, 'Dona Helena & Seu Carlos', 'homenagem', 'ambos', '', 'Nossos maiores exemplos de carinho, parceria e família.', 3);
  end if;

  if not exists (select 1 from public.paginas_extras where casamento_id = v_wed) then
    insert into public.paginas_extras (casamento_id, slug, titulo, conteudo, imagem_url, visivel, ordem) values
      (v_wed, 'dicas-de-fortaleza', 'Dicas de Fortaleza',
       'Para quem vem de fora aproveitar o fim de semana do casamento, separamos nossos lugares favoritos na cidade:' || chr(10) || chr(10) || '• Passeio no fim de tarde pela Beira-Mar e Mercado dos Peixes.' || chr(10) || '• Café da manhã especial no Dragão do Mar.' || chr(10) || '• Praias tranquilas em Cumbuco e Praia do Futuro.',
       '', true, 1);
  end if;

  if not exists (select 1 from public.recados where casamento_id = v_wed) then
    insert into public.recados (casamento_id, nome, mensagem, status, resposta, criado_em) values
      (v_wed, 'Tia Helena', 'Que Deus abençoe infinitamente a união de vocês! Mal posso esperar para abraçar os dois no altar.', 'aprovado', 'Obrigado pelo carinho, tia! Vai ser lindo ter você lá.', now() - interval '5 days'),
      (v_wed, 'Rafael & Camila', 'Casal mais querido! Já estamos com o traje separado e prontos para a pista de dança.', 'aprovado', null, now() - interval '2 days');
  end if;

  if not exists (select 1 from public.presentes where casamento_id = v_wed) then
    insert into public.presentes (casamento_id, lista, nome, descricao, imagem, valor, cotas_total, cotas_vendidas, ordem) values
      (v_wed, 'Lua de Mel', 'Jantar romântico na lua de mel', 'Um jantar especial à luz de velas para brindar a nova fase.', '/exemplo/presente-jantar.svg', 350, 1, 0, 1),
      (v_wed, 'Lua de Mel', 'Cota das passagens aéreas', 'Ajude o casal a decolar rumo à viagem dos sonhos!', '/exemplo/presente-passagens.svg', 250, 10, 2, 2),
      (v_wed, 'Casa Nova', 'Cafeteira espresso dos sonhos', 'Para começar todas as manhãs da casa nova com café fresquinho.', '/exemplo/presente-cafeteira.svg', 650, 1, 0, 3),
      (v_wed, 'Cotas Divertidas', 'Primeira compra de supermercado', 'Para não faltar nada na geladeira quando voltarmos da viagem.', '/exemplo/presente-mercado.svg', 150, 4, 1, 4),
      (v_wed, 'Lua de Mel', 'Passeio de barco ao pôr do sol', 'Um passeio inesquecível pelo litoral na nossa lua de mel.', '/exemplo/presente-barco.svg', 420, 2, 0, 5);
  end if;

  if not exists (select 1 from public.lojas_externas where casamento_id = v_wed) then
    insert into public.lojas_externas (casamento_id, nome_loja, url, descricao, ordem) values
      (v_wed, 'Amazon Brasil', 'https://www.amazon.com.br/wedding', 'Lista com itens de cozinha e eletroportáteis.', 1),
      (v_wed, 'Camicado', 'https://www.camicado.com.br/lista-de-casamento', 'Aparelho de jantar, taças e decoração para a casa nova.', 2);
  end if;

  if not exists (select 1 from public.enquetes where casamento_id = v_wed) then
    insert into public.enquetes (casamento_id, pergunta, opcoes, ativa, ordem) values
      (v_wed, 'Qual música não pode faltar na pista de dança?', '[{"id":"opt-1","texto":"Clássicos dos anos 90/2000"},{"id":"opt-2","texto":"Sertanejo e pagode animado"},{"id":"opt-3","texto":"Pop internacional e eletrônico"}]'::jsonb, true, 1),
      (v_wed, 'Qual destino vocês acham que combina mais com nossa Lua de Mel?', '[{"id":"opt-a","texto":"Fernando de Noronha"},{"id":"opt-b","texto":"Costa Amalfitana (Itália)"},{"id":"opt-c","texto":"Gramado & Serra Gaúcha"}]'::jsonb, true, 2);
  end if;

  if not exists (select 1 from public.linha_tempo_itens where casamento_id = v_wed) then
    insert into public.linha_tempo_itens (casamento_id, hora, titulo, descricao, local, icone, ordem) values
      (v_wed, '16:00', 'Recepção dos convidados', 'Boas-vindas com água saborizada e música ambiente.', 'Jardim da Fazenda', 'sparkles', 1),
      (v_wed, '16:30', 'Cerimônia', 'Troca de votos e bênção ao pôr do sol.', 'Pergolado Principal', 'heart', 2),
      (v_wed, '17:30', 'Fotos & Coquetel', 'Momento das fotos com padrinhos e família enquanto o coquetel é servido.', 'Varanda', 'camera', 3),
      (v_wed, '19:00', 'Jantar', 'Abertura do buffet e brinde especial dos noivos.', 'Salão Principal', 'utensils', 4),
      (v_wed, '20:30', 'Corte do Bolo & Doces', 'Abertura da mesa de doces e bem-casados.', 'Salão Principal', 'cake', 5),
      (v_wed, '21:15', 'Pista de Dança & Gravata Digital', 'Valsa, DJ e a divertida hora da gravata!', 'Pista de Dança', 'music', 6);
  end if;

  if not exists (select 1 from public.fotos_convidados where casamento_id = v_wed) then
    insert into public.fotos_convidados (casamento_id, nome_convidado, legenda, url, storage_path, tamanho_bytes, status) values
      (v_wed, 'Camila (Madrinha)', 'Brinde especial no pré-casamento! Que venha o grande dia!', '/exemplo/album-1.svg', '', 1200, 'aprovado');
  end if;

  if not exists (select 1 from public.gravata_contribuicoes where casamento_id = v_wed) then
    insert into public.gravata_contribuicoes (casamento_id, nome_convidado, valor, mensagem, status) values
      (v_wed, 'Lucas & Bia', 100, 'Para o primeiro drink na lua de mel! Parabéns ao casal!', 'confirmado');
  end if;
end;
$$;
