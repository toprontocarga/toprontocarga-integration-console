import { GUIDE_PAGES } from "../constants";
import type { GuideTeam } from "../types";

/** Guide of the customer app team: the console plays the backoffice, the payments and the driver. */
export const CUSTOMER_GUIDE: GuideTeam = {
  id: "customer",
  label: "Equipa do cliente",
  app: "App do cliente",
  recipes: [
    {
      id: "customer-kyc",
      title: "Aprovar o KYC do cliente",
      when: "A conta precisa do KYC aprovado para continuar.",
      steps: [
        { text: "Na app, submete o KYC (documento e selfie)." },
        {
          text: "Abre Aprovações, no separador «KYC de clientes».",
          link: GUIDE_PAGES.customerKyc,
        },
        {
          text: "Confere as fotos e carrega em «Aprovar». «Recusar» pede primeiro o motivo.",
        },
        { text: "A app vê a decisão logo a seguir: a consola usa a mesma rota do backoffice." },
        {
          text: "Uma conta de empresa é aprovada no separador «Empresas».",
          link: GUIDE_PAGES.companies,
        },
      ],
    },
    {
      id: "top-up",
      title: "Carregar a carteira",
      when: "Precisas de saldo para pagar fretes.",
      steps: [
        {
          text: "Na app, pede um carregamento e anota a referência de pagamento que a app mostra.",
        },
        {
          text: "Abre Pagamentos e, em «Por referência ou ID», escreve a referência em «Referência de pagamento».",
          link: GUIDE_PAGES.payments,
        },
        {
          text: "Carrega em «Confirmar pagamento» para creditar o saldo, ou em «Marcar como falhado» para testar o erro.",
        },
        { text: "Em «Por conta» vês o saldo e os últimos carregamentos da conta." },
      ],
    },
    {
      id: "driver-on-the-other-side",
      title: "Ter um motorista do outro lado",
      when: "Queres ver o teu frete aceite, o motorista a andar no mapa e a entrega feita.",
      steps: [
        {
          text: "Em Personas, cria uma persona do tipo motorista, com o tipo de veículo do frete e uma posição perto da recolha, e carrega em «Criar persona».",
          link: GUIDE_PAGES.personas,
        },
        {
          text: "No Motorista simulado, escolhe a persona em «Persona de motorista», carrega em «Usar» e depois em «Ficar online». «Definir posição» muda o sítio onde o motorista está.",
          link: GUIDE_PAGES.driverSimulator,
        },
        {
          text: "Na app, cria o frete. A oferta aparece em «Ofertas de frete», que se atualiza a cada 5 segundos: carrega em «Aceitar».",
        },
        {
          text: "Segue as «Etapas da viagem»: «Ir para a recolha», «Registar a chegada», «Prova de recolha», «Iniciar viagem» e «Entregar com código».",
        },
        {
          text: "«Conduzir até à recolha» e «Conduzir até à entrega» enviam o GPS a partir deste separador, e a app vê o motorista a andar. Mantém o separador aberto durante o trajeto.",
        },
        {
          text: "Nos fretes pesados, o destinatário recebe o código de entrega por SMS: copia-o da Caixa de saída para «Código de entrega» e carrega em «Entregar».",
          link: GUIDE_PAGES.outbox,
        },
        {
          text: "Sem tempo para conduzir? Em «Bot no backend», «Pôr o bot a conduzir» faz a viagem sozinho e «Parar o bot» interrompe-a.",
        },
      ],
    },
    {
      id: "account-recovery",
      title: "Recuperar a conta de um cliente",
      when: "O cliente perdeu o número e a app manda-o pedir ajuda ao suporte.",
      steps: [
        {
          text: "Abre Recuperação de conta e procura pelo telefone antigo, email ou ID do cliente.",
          link: GUIDE_PAGES.accountRecovery,
        },
        {
          text: "Preenche o «Número do BI», «Como foi confirmada a identidade» e o «Número novo», e carrega em «Enviar código ao número novo».",
        },
        {
          text: "O código chega à Caixa de saída, para o número novo, e a app usa-o para concluir a recuperação.",
          link: GUIDE_PAGES.outbox,
        },
      ],
    },
    {
      id: "disputes",
      title: "Tratar uma disputa",
      when: "O cliente abriu uma disputa na app depois da entrega.",
      steps: [
        { text: "Abre Disputas e o ticket do cliente.", link: GUIDE_PAGES.disputes },
        {
          text: "Em «Mudar o estado do ticket», escolhe o «Novo estado». «Passar a em análise» só muda o estado; para resolver, escreve a «Decisão tomada» e carrega em «Resolver o ticket».",
        },
        { text: "O backend avisa o cliente de cada mudança, e a app mostra o estado novo." },
      ],
    },
  ],
};
