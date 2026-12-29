import { Link } from "react-router-dom";
import { PRIVACY_CONTACT_PLACEHOLDER } from "../../utils/fase5";
import { LegalLayout } from "./LegalLayout";

export function TermsPage() {
  return (
    <LegalLayout title="Termos de Uso">
      <p>
        Estes termos explicam as regras para usar o Nosso Sim, uma plataforma gratuita para criar sites de casamento e
        organizar o planejamento. Ao criar uma conta, você declara que leu e concorda com estes termos e com a{" "}
        <Link to="/privacidade" className="underline">Política de Privacidade</Link>.
      </p>

      <h2>1. O serviço</h2>
      <p>
        O Nosso Sim permite criar um site de casamento, receber confirmações de presença e recados, divulgar lista de
        presentes por PIX, organizar convidados, checklist e orçamento, entre outros recursos. O serviço é oferecido
        gratuitamente e pode mudar, ser suspenso ou encerrado, com aviso quando possível.
      </p>

      <h2>2. Conta</h2>
      <ul>
        <li>Você deve informar dados verdadeiros e manter sua senha em segurança.</li>
        <li>Você é responsável pelo que acontece na sua conta e pelas pessoas que convidar para a equipe.</li>
        <li>É necessário ter 18 anos ou mais, ou autorização dos responsáveis.</li>
      </ul>

      <h2>3. Conteúdo publicado</h2>
      <ul>
        <li>O casal é responsável pelo conteúdo que publica e pelos dados de convidados que cadastra, devendo ter autorização para usá-los.</li>
        <li>Não é permitido publicar conteúdo ilegal, ofensivo, discriminatório, que exponha dados pessoais de terceiros sem autorização ou que viole direitos autorais.</li>
        <li>Qualquer pessoa pode denunciar conteúdo pelo botão “Denunciar”. A moderação pode ocultar sites, recados, fotos, fornecedores e avaliações que violem estes termos.</li>
      </ul>

      <h2>4. Presentes e PIX</h2>
      <p>
        Os presentes são pagos diretamente pelos convidados à chave PIX informada pelo casal. O Nosso Sim não recebe,
        intermedeia nem confere pagamentos; a confirmação de recebimento é feita manualmente pelo casal.
      </p>

      <h2>5. Uso aceitável</h2>
      <p>
        Não é permitido tentar acessar dados de outros casais, enviar spam, automatizar cadastros, sobrecarregar o
        serviço ou usar a plataforma para golpes.
      </p>

      <h2>6. Disponibilidade e limites</h2>
      <p>
        Por usar serviços gratuitos, pode haver limites de espaço, pausas por inatividade ou indisponibilidades.
        Recomendamos que o casal exporte periodicamente seus dados pelo painel.
      </p>

      <h2>7. Exclusão</h2>
      <p>
        Você pode excluir sua conta e os dados do casamento a qualquer momento em{" "}
        <Link to="/painel/conta" className="underline">Conta &amp; Privacidade</Link>. A exclusão é definitiva.
      </p>

      <h2>8. Contato</h2>
      <p>Contato: <strong>{PRIVACY_CONTACT_PLACEHOLDER}</strong>.</p>
    </LegalLayout>
  );
}
