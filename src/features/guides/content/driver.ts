import { GUIDE_PAGES } from "../constants";
import type { GuideTeam } from "../types";

/** Guide of the driver app team: the console plays the backoffice, the payments and the customer. */
export const DRIVER_GUIDE: GuideTeam = {
  id: "driver",
  label: "Equipa do motorista",
  app: "App do motorista",
  recipes: [
    {
      id: "driver-approval",
      title: "Aprovar o motorista e o veículo",
      when: "O motorista não fica online enquanto o KYC, os documentos e o veículo não estiverem aprovados.",
      steps: [
        { text: "Na app, submete o KYC, os documentos e o veículo." },
        {
          text: "Em Aprovações, no separador «KYC de motoristas», usa «Procurar motorista» para encontrar a conta e aprova ou recusa cada verificação.",
          link: GUIDE_PAGES.driverKyc,
        },
        {
          text: "Um BI que já existe noutra conta pede a «Justificação (BI repetido)» antes de aprovar. Os documentos que o backend sinaliza aparecem em «Documentos sinalizados para revisão manual».",
        },
        {
          text: "No separador «Veículos», aprova o veículo, ou recusa-o com o motivo: o veículo recusado continua por verificar.",
          link: GUIDE_PAGES.vehicles,
        },
        {
          text: "Em Utilizadores, o cartão «Motorista» da conta diz o que ainda falta.",
          link: GUIDE_PAGES.users,
        },
      ],
    },
    {
      id: "customer-on-the-other-side",
      title: "Ter um cliente que cria fretes",
      when: "Queres receber ofertas na app e fazer uma entrega completa.",
      steps: [
        {
          text: "Em Personas, cria uma persona do tipo cliente, com «Saldo inicial (Kz)» suficiente para pagar o frete.",
          link: GUIDE_PAGES.personas,
        },
        {
          text: "No Cliente simulado, escolhe a persona em «Persona de cliente» e carrega em «Usar».",
          link: GUIDE_PAGES.customerSimulator,
        },
        {
          text: "Em «Motorista alvo», escreve o telefone, o email ou o ID do teu motorista e carrega em «Procurar motorista»: a consola mostra o estado, a posição e se tem um veículo verificado.",
        },
        {
          text: "Em «Criar frete como cliente», confere a recolha (perto do motorista), a entrega, a carga e o destinatário, e carrega em «Cotar e criar frete».",
        },
        {
          text: "Com o motorista online, a oferta chega à app. Em «Frete em curso» segues o «Estado» e vês o «Código de entrega» que a app pede na entrega.",
        },
        {
          text: "Depois da entrega, carrega em «Confirmar receção» e avalia o motorista em «Avaliação do motorista». O «Chat com o motorista» escreve como o cliente.",
        },
      ],
    },
    {
      id: "withdrawal",
      title: "Concluir um levantamento",
      when: "O motorista pediu um levantamento e quer vê-lo concluído ou falhado.",
      steps: [
        { text: "Na app, pede o levantamento." },
        {
          text: "Em Aprovações, no separador «Levantamentos», aprova-o ou recusa-o com o motivo.",
          link: GUIDE_PAGES.withdrawals,
        },
        {
          text: "Em Pagamentos, em «Por referência ou ID», escreve o «ID do levantamento» e carrega em «Concluir transferência» ou em «Falhar transferência».",
          link: GUIDE_PAGES.payments,
        },
        { text: "O saldo e os últimos levantamentos da conta ficam em «Por conta»." },
        {
          text: "Os limites de levantamento de cada tipo de carteira estão em Configurações, no separador «Limites de carteira».",
          link: GUIDE_PAGES.walletLimits,
        },
      ],
    },
    {
      id: "support",
      title: "Responder no suporte",
      when: "O motorista abriu uma conversa de suporte na app.",
      steps: [
        {
          text: "Abre Suporte: as conversas novas e as mensagens chegam sozinhas enquanto a página mostra «Em direto».",
          link: GUIDE_PAGES.support,
        },
        {
          text: "Abre a conversa, escreve a «Resposta» e carrega em «Enviar resposta». Com «Encerrar a conversa depois de enviar», o botão passa a «Enviar e encerrar».",
        },
        { text: "A resposta chega à app do motorista, como se viesse da equipa de suporte." },
        {
          text: "Para testar o lado do motorista sem a app, o Motorista simulado tem o painel «Suporte», com «Escrever ao suporte».",
          link: GUIDE_PAGES.driverSimulator,
        },
      ],
    },
    {
      id: "incidents",
      title: "Ver um incidente relatado",
      when: "O motorista relatou um incidente na viagem e queres confirmar o que chegou ao backend.",
      steps: [
        {
          text: "Abre Incidentes e filtra por «Estado», «Gravidade» ou «Emergência».",
          link: GUIDE_PAGES.incidents,
        },
        {
          text: "O detalhe mostra «O que o motorista relatou», o local, a gravidade e o frete.",
        },
        {
          text: "É só para consulta: assumir ou resolver um incidente ainda não tem rota no backend.",
        },
      ],
    },
  ],
};
