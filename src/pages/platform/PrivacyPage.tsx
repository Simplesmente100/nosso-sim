import { Link } from "react-router-dom";
import { PRIVACY_CONTACT_PLACEHOLDER } from "../../utils/fase5";
import { LegalLayout } from "./LegalLayout";

export function PrivacyPage() {
  return (
    <LegalLayout title="Política de Privacidade">
      <p>
        O Nosso Sim é uma plataforma gratuita onde casais criam o site do seu casamento e organizam o planejamento.
        Esta política explica, de forma simples, quais dados pessoais tratamos, para quê e quais são os seus direitos,
        conforme a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018 — LGPD).
      </p>

      <h2>1. Quem é responsável pelos dados</h2>
      <p>
        Para os dados de cadastro dos casais e o funcionamento da plataforma, o responsável é o mantenedor do Nosso Sim.
        Para os dados de convidados inseridos em um site de casamento (confirmações de presença, recados, fotos,
        lista de convidados), o casal decide como usá-los e o Nosso Sim os guarda e processa para prestar o serviço ao casal.
      </p>
      <p>Contato para assuntos de privacidade: <strong>{PRIVACY_CONTACT_PLACEHOLDER}</strong>.</p>

      <h2>2. Dados que tratamos</h2>
      <ul>
        <li><strong>Cadastro do casal:</strong> nome, e-mail, senha (guardada de forma criptografada pelo serviço de autenticação) e data de aceite dos termos.</li>
        <li><strong>Site do casamento:</strong> nomes dos noivos, data, locais, textos, fotos, chave PIX e nome do recebedor informados pelo casal.</li>
        <li><strong>Convidados:</strong> nome, contato (telefone ou e-mail), resposta de presença, acompanhantes, observações, recados, fotos enviadas ao álbum e registros de presentes/PIX informados.</li>
        <li><strong>Planejamento:</strong> checklist, orçamento e lista de convidados cadastrados pelo casal.</li>
        <li><strong>Equipe:</strong> e-mail e nome de pessoas convidadas pelo casal para administrar o site (por exemplo, assessoria).</li>
        <li><strong>Fornecedores e avaliações:</strong> dados publicados por usuários no guia de fornecedores.</li>
        <li><strong>Denúncias:</strong> motivo, detalhes e contato opcional de quem denunciou.</li>
        <li><strong>Dados técnicos:</strong> contagem de visitas por página e dia (sem identificar a pessoa) e, para proteção contra spam, um código derivado do endereço IP (hash), sem guardar o IP em si.</li>
      </ul>

      <h2>3. Para que usamos os dados</h2>
      <ul>
        <li>Criar e manter a conta e o site do casamento.</li>
        <li>Permitir que convidados confirmem presença, deixem recados, enviem fotos e informem presentes.</li>
        <li>Enviar e-mails necessários à conta, como confirmação de cadastro e recuperação de senha.</li>
        <li>Proteger a plataforma contra spam, abuso e fraudes.</li>
        <li>Analisar denúncias e moderar conteúdo.</li>
      </ul>
      <p>Não vendemos dados pessoais e não usamos cookies de publicidade.</p>

      <h2>4. Bases legais</h2>
      <p>
        Tratamos os dados para executar o serviço solicitado pelo casal, com base no consentimento dado no cadastro,
        no legítimo interesse de manter a plataforma segura e no cumprimento de obrigações legais, quando houver.
      </p>

      <h2>5. Onde os dados ficam</h2>
      <p>
        Os dados e arquivos ficam no Supabase, em servidores nos Estados Unidos (região us-east-2). O site é hospedado
        pela Netlify. Essa transferência internacional ocorre para viabilizar o serviço gratuito e é feita com
        provedores que adotam medidas de segurança. O site também carrega fontes do Google Fonts e pode exibir mapas
        (OpenStreetMap), vídeos (YouTube/Vimeo) e músicas (Spotify), que podem receber dados técnicos do navegador.
      </p>

      <h2>6. Armazenamento no navegador</h2>
      <p>
        Usamos o armazenamento local do navegador (localStorage) para manter a sessão de login, lembrar preferências
        (como o site desbloqueado por senha) e permitir o funcionamento do aplicativo instalável. Não usamos cookies de rastreamento.
      </p>

      <h2>7. Por quanto tempo guardamos</h2>
      <p>
        Os dados ficam guardados enquanto a conta do casal existir. O casal pode exportar e excluir seus dados a qualquer
        momento. O prazo de retenção após o casamento ainda será definido: <strong>[prazo de retenção a definir]</strong>.
      </p>

      <h2>8. Seus direitos</h2>
      <ul>
        <li>Confirmar se tratamos seus dados e acessá-los.</li>
        <li>Corrigir dados incompletos ou desatualizados (o casal pode editar tudo no painel).</li>
        <li>Exportar os dados do casamento em JSON e CSV, em <Link to="/painel/exportar" className="underline">Exportar &amp; Recordação</Link>.</li>
        <li>Excluir a conta e todos os dados do casamento, em <Link to="/painel/conta" className="underline">Conta &amp; Privacidade</Link>.</li>
        <li>Revogar o consentimento e pedir informações sobre compartilhamento.</li>
      </ul>
      <p>
        Convidados que quiserem corrigir ou remover seus dados podem falar primeiro com o casal ou usar o contato de
        privacidade acima. Pedidos serão respondidos nos prazos da LGPD.
      </p>

      <h2>9. Segurança</h2>
      <p>
        Usamos conexão criptografada (HTTPS), regras de acesso por casal no banco de dados, limites contra spam e
        proteção opcional por senha nos sites. Nenhum sistema é totalmente imune, mas trabalhamos para reduzir riscos.
      </p>

      <h2>10. Alterações</h2>
      <p>Esta política pode ser atualizada. A data da versão aparece no topo da página.</p>
    </LegalLayout>
  );
}
