import { GUIDE_PAGES } from "../constants";
import type { GuideRecipe } from "../types";

/** What each page of the menu solves, keyed by its navigation key. */
export const CONSOLE_PAGE_HELP: Readonly<Record<string, string>> = {
  overview: "Estado das quatro APIs e da sessão admin: o primeiro sítio a ver quando algo falha.",
  outbox:
    "SMS e emails das últimas 24 horas, com os códigos de registo, login, recuperação e entrega.",
  users: "Encontra uma conta e mostra o que a bloqueia, com a página que resolve cada pendente.",
  personas: "Contas de teste que a consola usa para fazer de cliente ou de motorista.",
  approvals: "Filas de KYC, veículos, empresas e levantamentos, para aprovar ou recusar.",
  payments: "Confirma ou falha carregamentos e conclui ou falha transferências de levantamento.",
  "account-recovery": "Envia o código de recuperação para o número novo de um cliente.",
  "driver-simulator": "A consola faz de motorista: aceita o frete e leva-o até à entrega.",
  "customer-simulator": "A consola faz de cliente: cria um frete perto de um motorista e segue-o.",
  freights: "Lista e detalhe dos fretes, com histórico, pagamentos, código de entrega e chat.",
  support: "Conversas de suporte das apps, em direto, para responder como a equipa de suporte.",
  disputes: "Tickets abertos depois da entrega, para passar a em análise ou resolver.",
  incidents: "Incidentes que os motoristas relatam durante as viagens, só para consulta.",
  settings: "Parâmetros operacionais, comissão, limites de carteira e catálogos que as apps leem.",
};

/** Tasks both teams do; each guide shows them after its own recipes. */
export const COMMON_RECIPES: readonly GuideRecipe[] = [
  {
    id: "read-code",
    title: "Ler um código de SMS ou email",
    when: "O código de registo, login, recuperação ou entrega não chega ao telemóvel.",
    steps: [
      { text: "Na app, pede o código (registo, login ou recuperação da palavra-passe)." },
      {
        text: "Abre a Caixa de saída, escolhe «SMS» ou «Email», escreve o número ou o email no filtro e carrega em «Filtrar».",
        link: GUIDE_PAGES.outbox,
      },
      {
        text: "Usa o botão de copiar ao lado do código e escreve-o na app. As mensagens novas ficam destacadas até carregares em «Marcar como vistas».",
      },
    ],
  },
  {
    id: "blocked-account",
    title: "Ver porque uma conta está parada",
    when: "A app diz que falta alguma coisa e não sabes o quê.",
    steps: [
      {
        text: "Abre Utilizadores e procura pelo telefone, email ou ID da conta.",
        link: GUIDE_PAGES.users,
      },
      {
        text: "Na conta, «Estado da conta», «Verificações de identidade», «Carteira», «Motorista» e «Empresas» mostram o que está pendente.",
      },
      {
        text: "Cada pendente tem o botão da página que o resolve, por exemplo «Abrir a fila», «Ver o código» ou «Simular pagamento».",
      },
    ],
  },
  {
    id: "follow-freight",
    title: "Acompanhar um frete",
    when: "Queres ver em que estado está um frete e o que cada app já fez.",
    steps: [
      {
        text: "Abre Fretes e escolhe o «Estado» para filtrar a lista, ou escreve o código de seguimento (TP-…) e carrega em «Abrir frete».",
        link: GUIDE_PAGES.freights,
      },
      {
        text: "O detalhe mostra o «Histórico de estados», os «Pagamentos», o «Código de entrega» e o «Chat» do frete.",
      },
      { text: "Atualiza a página para ver os passos que as apps entretanto deram." },
    ],
  },
  {
    id: "settings",
    title: "Mudar uma configuração ou um catálogo",
    when: "A app depende de um parâmetro, de uma tarifa, de um tipo de carga ou de um cupão.",
    steps: [
      {
        text: "Abre Configurações e escolhe o separador: «Parâmetros operacionais», «Comissão», «Limites de carteira» ou «Catálogos».",
        link: GUIDE_PAGES.settings,
      },
      {
        text: "Nos parâmetros, só os campos que alteras vão ao backend quando carregas em «Gravar alterações». A origem de cada valor diz se foi gravado na consola, se vem do .env da API ou se é o valor por omissão.",
      },
      {
        text: "Em «Catálogos» crias e editas tipos de veículo, de carga, de envio e de documento, os documentos exigidos e os cupões. Os níveis de serviço são só de leitura.",
        link: GUIDE_PAGES.catalogs,
      },
      {
        text: "Cada gravação aplica-se logo a toda a hml: combina com a outra equipa antes de mudar o que ela também usa.",
      },
    ],
  },
];
