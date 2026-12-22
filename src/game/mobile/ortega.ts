import { CIPHER_TEXT, DOAKES_WINDOWS, DOCS, LOCATION_NAMES, type DocId } from "../data";
import { ORTEGA_DIALOGUE } from "../ortegaDialogues";
import { ask, askText, dialogue, read, type MobileChapter, type MobileStep } from "./types";

const doc = (id: DocId, requires: string[] = [], body?: string, stepId: string = id): MobileStep =>
  read("document", stepId, DOCS[id].title, body ?? DOCS[id].body, { requires });

// Questions, options and outcomes follow the fourteen puzzles of the website's chapter (Game.tsx).
const PUZZLES = [
  "sangue",
  "relatorio",
  "hora",
  "contradicao",
  "janela",
  "fechadura",
  "luva",
  "vestigio",
  "cifra",
  "rede",
  "reacao",
  "lamina",
  "caderno",
  "segredo",
];

export const ORTEGA_CHAPTER: MobileChapter = {
  id: "ortega",
  index: "Capítulo 01 · Miami",
  title: "Turno da Noite",
  detail: "O arquivo Ortega e os registros de Homicídios.",
  stages: [
    {
      id: "lab",
      title: LOCATION_NAMES.lab,
      subtitle: "23:00 · Miami Metro",
      steps: [
        read(
          "story",
          "abertura",
          "Mais um turno da noite",
          "23:00 — Mais um turno da noite. O caso Ortega foi arquivado rápido demais. O Passageiro Sombrio não gosta disso.\n\nLucía Ortega, 34 anos, foi encontrada no banheiro do apartamento 4B, em Little Havana. Há três pessoas ligadas à noite do crime: Carlos Ruiz, o ex-namorado; Marco Tellez, o vizinho; e Teresa Vidal, bartender do Tropicana.\n\nLeia os registros do laboratório antes de tirar qualquer conclusão.",
        ),
        doc("legista", ["abertura"]),
        doc("tabela", ["abertura"]),
        doc("microscopio", ["abertura"]),
        ask(
          "sangue",
          "O caminho do sangue",
          "Sangue em movimento deixa gotas alongadas. Quanto mais devagar a vítima anda, mais redondas elas ficam. Quando ela para, sobra uma poça. Toque nos locais na ordem do caminho da vítima.",
          [
            { id: "banheiro", label: "Banheiro — poça redonda, sem cauda" },
            {
              id: "porta",
              label: "Porta de entrada — gotas muito alongadas, cauda apontando para a cozinha",
            },
            { id: "corredor", label: "Corredor — gotas quase redondas, cauda curta" },
            { id: "cozinha", label: "Cozinha — gotas levemente alongadas" },
          ],
          ["porta", "cozinha", "corredor", "banheiro"],
          {
            kind: "order",
            requires: ["microscopio"],
            hint: "Comece pelas gotas mais alongadas e termine onde há uma poça.",
            success:
              "A vítima foi atacada na porta, cambaleou pela cozinha e pelo corredor e caiu no banheiro. Alguém ajeitou a cena depois. E no verso de uma das fotos tem algo escrito.",
          },
        ),
        doc("versoFoto", ["sangue"]),
        ask(
          "relatorio",
          "O campo rasurado",
          "O relatório tem um campo alterado à caneta. Qual informação deve ser tratada como suspeita antes de cruzar os números com a tabela?",
          [
            { id: "vitima", label: "A identidade da vítima" },
            { id: "hora", label: "A hora estimada da morte" },
            { id: "local", label: "O local do apartamento" },
            { id: "evidencia", label: "O tipo de evidência fotografada" },
          ],
          ["hora"],
          {
            requires: ["legista"],
            hint: "Procure no formulário o campo que foi alterado à caneta.",
            success:
              "A rasura está na hora estimada da morte. O campo não deve ser aceito sozinho: agora a temperatura precisa ser comparada com a tabela do laboratório.",
          },
        ),
        ask(
          "hora",
          "A hora real da morte",
          "Cruze o relatório do legista com a tabela. Quando Lucía Ortega morreu de verdade?",
          [
            { id: "a", label: "Por volta de 20:30" },
            { id: "b", label: "Por volta de 22:30" },
            {
              id: "c",
              label: "01:00, como está no relatório",
              feedback: "Você aceita a hora rasurada. Algo te incomoda; você recalcula.",
            },
            { id: "d", label: "Por volta de 02:15" },
          ],
          ["b"],
          {
            requires: ["relatorio", "tabela"],
            hint: "A leitura foi feita às 03:00. Descubra quantos graus o corpo perdeu desde 37,0 °C e use a perda média de 1,5 °C por hora.",
            success:
              "37 menos 30,4 dá 6,6 graus, e a 1,5 por hora são umas 4h20. Ela morreu por volta de 22:30. Alguém mudou a hora do relatório para 01:00, um horário em que Ruiz já tinha álibi no bar.",
          },
        ),
      ],
    },
    {
      id: "corredor",
      title: LOCATION_NAMES.corredor,
      subtitle: "Depoimentos e registros",
      steps: [
        doc("depRuiz", ["hora"]),
        doc("depTellez", ["hora"]),
        doc("depTeresa", ["hora"]),
        doc("detencao", ["hora"]),
        doc("ponto", ["hora"]),
        doc("fichas", ["hora"]),
        dialogue("conversa-ortega", ORTEGA_DIALOGUE, ["depRuiz", "depTellez", "depTeresa"]),
        ask(
          "contradicao-quem",
          "Quem mentiu?",
          "Compare cada depoimento com a hora real da morte. Quem afirma estar em um lugar incompatível com os registros?",
          [
            { id: "ruiz", label: "Carlos Ruiz" },
            {
              id: "tellez",
              label: "Marco Tellez",
              feedback: "O ponto do porto mostra que ele não saiu de lá.",
            },
            { id: "teresa", label: "Teresa Vidal" },
          ],
          ["ruiz"],
          {
            requires: ["depRuiz", "depTellez", "depTeresa", "detencao", "ponto"],
            hint: "A pessoa que diz estar no bar desde as 21h precisa ser confrontada com um registro oficial da delegacia.",
            success: "Ruiz diz que estava no bar desde as 21h. Falta o documento que prova o contrário.",
          },
        ),
        ask(
          "contradicao",
          "A prova da mentira",
          "Qual documento transforma o depoimento de Ruiz em uma contradição verificável?",
          [
            { id: "detencao", label: "Livro de detenção" },
            { id: "ponto", label: "Ponto eletrônico do porto" },
            { id: "fichas", label: "Fichas dos envolvidos" },
            { id: "legista", label: "Relatório do legista" },
          ],
          ["detencao"],
          {
            requires: ["contradicao-quem"],
            hint: "Procure um documento com entrada e liberação de Carlos Ruiz.",
            success:
              "Ruiz disse que estava no bar desde as 21h, mas às 21h estava preso aqui. Foi liberado às 22:05, a dez minutos do 4B, e o crime foi às 22:30. Teresa confirma que ele chegou ao bar depois das 23h, molhado.",
          },
        ),
      ],
    },
    {
      id: "evidencias",
      title: LOCATION_NAMES.evidencias,
      subtitle: "O armário 17",
      steps: [
        doc("registro", ["versoFoto"]),
        doc("masuka", ["versoFoto"]),
        ask(
          "janela",
          "A janela de Doakes",
          "Arrombar um armário de evidências com Doakes na sala é suicídio. Quando você volta?",
          [
            {
              id: "now",
              label: "Agora mesmo",
              feedback:
                'Você mal toca na fechadura e ouve passos. Doakes: "Perdeu alguma coisa, Morgan?"',
            },
            ...DOAKES_WINDOWS.map((window, index) => ({
              id: String(index),
              label: `Na janela ${window.label}`,
            })),
          ],
          DOAKES_WINDOWS.map((_, index) => String(index)),
          {
            requires: ["registro"],
            hint: "Leia o registro de rondas e espere uma saída para o café.",
            success: "Doakes sai para o café, como sempre. A sala está vazia.",
          },
        ),
        askText(
          "fechadura",
          "A fechadura de quatro pinos",
          "Defina a altura dos quatro pinos, em ordem. Digite os quatro algarismos.",
          ["5432"],
          {
            requires: ["janela", "masuka"],
            hint: "A anotação de Masuka diz que os pinos descem sem repetir, somam 14 e começam pelo mais alto.",
            success: "Clique. O armário 17 abre.",
          },
        ),
        doc(
          "bilhete",
          ["fechadura"],
          `Um bilhete dobrado, escrito em letras de fôrma:\n\n${CIPHER_TEXT}\n\nCada letra foi deslocada por um número.`,
        ),
        ask(
          "luva",
          "A luva sem etiqueta",
          "Luva de couro tamanho M. Sangue seco tipo O−. Saco plástico sem etiqueta, com um recibo do porto dentro, no nome de Marco Tellez. O que isso significa?",
          [
            {
              id: "tellez",
              label: "É prova contra Tellez: o recibo é dele",
              feedback:
                "Você quase leva a luva para Debra. Aí lembra das mãos de Tellez. Alguma coisa está errada.",
            },
            {
              id: "plantada",
              label: "Foi plantada para incriminar Tellez: ele usa GG, e ele estava no porto",
            },
            {
              id: "teresa",
              label: "É de Teresa: ela estava perto da cena",
              feedback: "Teresa não tem ligação com o armário. Você descarta a ideia.",
            },
          ],
          ["plantada"],
          {
            requires: ["fechadura", "fichas", "ponto"],
            hint: "Compare o tamanho da luva com as fichas e confira se o recibo combina com o ponto eletrônico do porto.",
            success:
              "O tamanho M serve em Ruiz, não em Tellez, e o ponto do porto inocenta o vizinho. Alguém quis um culpado pronto, e esse alguém conhecia os dois.",
          },
        ),
        ask(
          "vestigio",
          "Três pistas na mesma luva",
          "A luva traz três pistas diferentes. Escolha a leitura que respeita o tamanho, o sangue e o recibo sem transformar uma coincidência em certeza.",
          [
            { id: "recibo", label: "O recibo basta para provar que Tellez usou a luva" },
            {
              id: "cruzar",
              label:
                "Tamanho M aproxima a luva de Ruiz, mas o sangue O− é da vítima e o recibo não identifica quem tocou nela",
            },
            { id: "teresa", label: "A luva pertence a Teresa porque ela trabalhava à noite" },
          ],
          ["cruzar"],
          {
            requires: ["luva"],
            hint: "Tamanho, tipo sanguíneo e recibo respondem a perguntas diferentes.",
            success:
              "Você separa fato de suposição: tamanho, sangue e recibo precisam ser cruzados com fichas e ponto do porto antes de apontar um culpado.",
          },
        ),
        doc("amostraLuva", ["vestigio"]),
        ask(
          "lamina",
          "A lâmina nº 18",
          "A lâmina foi preparada do punho interno da luva encontrada no armário 17. Compare o laudo com as fichas sanguíneas e com o padrão de transferência descrito.",
          [
            {
              id: "ruiz",
              label:
                "O− e O+: a mistura liga a luva a Lucía e Ruiz, mas outras provas são necessárias.",
            },
            { id: "victim", label: "Apenas O−: a luva esteve com a vítima e exclui os suspeitos." },
            { id: "teresa", label: "O sangue prova sozinho que Teresa plantou a luva." },
          ],
          ["ruiz"],
          {
            requires: ["amostraLuva"],
            hint: "O O− é compatível com Lucía; o microtraço O+ é compatível com Ruiz.",
            success:
              "A amostra contém sangue O− de Lucía e um microtraço O+ compatível com Ruiz. A transferência na costura reforça a ligação dele com a luva, mas não determina quando ocorreu o contato nem prova autoria.",
          },
        ),
      ],
    },
    {
      id: "apartamento",
      title: LOCATION_NAMES.apartamento,
      subtitle: "Onde ninguém observa",
      steps: [
        doc("codigo", ["hora"]),
        doc("estojoFacas", ["hora"]),
        askText(
          "cifra",
          "O bilhete cifrado",
          "Assassinos metódicos usam datas que importam para eles. Qual número desloca as letras do bilhete?",
          ["7"],
          {
            requires: ["bilhete", "legista"],
            hint: "Procure nos documentos a data que o caso chama de primeiro crime. O dia dessa data é a chave.",
            success:
              'Chave 7: o dia do primeiro crime. "ARMAZÉM NOVE DAS DOCAS DE DODGE ISLAND." É onde ele guarda o que sobra.',
          },
        ),
        doc("rede", ["contradicao", "cifra"], undefined, "mapa-rede"),
        ask(
          "rede",
          "Nomes, endereços e horários",
          "Uma coincidência só é uma pista quando nomes, endereços e horários apontam para o mesmo lugar. Qual cadeia é coerente?",
          [
            { id: "ruiz", label: "Ruiz — apartamento 4B — 22:30 — armazém 9" },
            { id: "tellez", label: "Tellez — bar Tropicana — 01:00 — apartamento 4B" },
            { id: "teresa", label: "Teresa — Porto de Miami — 22:05 — armazém 17" },
          ],
          ["ruiz"],
          {
            requires: ["mapa-rede"],
            hint: "Siga uma única pessoa pelos três eixos: nome, endereço e horário.",
            success:
              "O caminho de Ruiz cruza o apartamento 4B, o horário adulterado e o armazém 9. A história não termina no relatório: alguém guardou algo nas docas.",
          },
        ),
        doc("reacao", ["rede"], undefined, "bilhete-reacao"),
        ask(
          "reacao",
          "O culpado reagiu",
          "A mensagem deixada na bancada é uma tentativa de fazer você abandonar a cadeia de provas. O que você faz?",
          [
            {
              id: "armadilha",
              label: "Aceitar a mensagem e acusar Tellez imediatamente",
              feedback: "A mensagem era exatamente o que o culpado queria que você fizesse.",
            },
            {
              id: "preservar",
              label: "Registrar a reação, preservar a cópia restante e continuar com as provas",
            },
            {
              id: "descartar",
              label: "Descartar todos os documentos e começar o caso de novo",
              feedback: "A mensagem era exatamente o que o culpado queria que você fizesse.",
            },
          ],
          ["preservar"],
          {
            requires: ["bilhete-reacao"],
            success:
              "A reação confirma que o caso chegou a alguém com acesso e medo de ser descoberto. Você não troca uma cadeia de provas por uma mensagem anônima.",
          },
        ),
        ask(
          "caderno",
          "A ordem de trabalho de Harry",
          "Harry não ensinou apenas regras; ensinou uma ordem de trabalho. Qual sequência evita uma acusação precipitada?",
          [
            { id: "certa", label: "Observar → confirmar → reunir prova → decidir" },
            {
              id: "atalho",
              label: "Escolher um suspeito → procurar uma prova → ignorar contradições",
            },
            { id: "reacao", label: "Acusar → observar a reação → ajustar a história depois" },
          ],
          ["certa"],
          {
            requires: ["codigo"],
            success:
              "O caderno reorganiza a noite: primeiro observe, depois confirme, reúna a prova e só então decida. O Código continua sendo um método, não um palpite.",
          },
        ),
        doc("compartimento", ["caderno"]),
        ask(
          "segredo",
          "O compartimento oculto",
          "O Código exige prova e nenhuma ponta solta. Qual detalhe do compartimento explica a camisa molhada?",
          [
            { id: "foto", label: "A fotografia foi escondida atrás do filtro" },
            { id: "recibo", label: "O recibo marca 22:18, antes da hora real da morte" },
            { id: "laminas", label: "A caixa de lâminas prova que Tellez esteve no apartamento" },
          ],
          ["recibo"],
          {
            requires: ["compartimento"],
            hint: "Compare o horário do recibo com a morte às 22:30.",
            success:
              "O recibo coloca Ruiz perto do apartamento às 22:18, antes da morte real. A pista não veio da polícia: veio de um esconderijo dentro da própria casa de Dexter.",
          },
        ),
      ],
    },
    {
      id: "acusacao",
      title: "A mesa de Dexter",
      subtitle: "Certeza absoluta, ou nada",
      steps: [
        ask(
          "acusar",
          "Quem vai para a sua mesa?",
          "Harry diria: certeza absoluta, ou nada. A acusação deve sobreviver às provas independentes e explicar a luva plantada.",
          [
            { id: "ruiz", label: "Carlos Ruiz" },
            {
              id: "tellez",
              label: "Marco Tellez",
              feedback:
                "Um inocente na mesa. Tellez estava no porto a noite toda; o ponto e a câmera provavam isso. A luva foi plantada.",
            },
            {
              id: "teresa",
              label: "Teresa Vidal",
              feedback:
                "A testemunha errada. Teresa só contou o que viu. Acusá-la não faz sentido nenhum.",
            },
          ],
          ["ruiz"],
          {
            requires: PUZZLES,
            success:
              "O Código foi respeitado. Ruiz mentiu sobre a noite, lavou o sangue antes de chegar ao bar e plantou a luva para incriminar Tellez. No armazém nove das docas, você encontra o resto. Esta noite, o Passageiro Sombrio come. E ninguém inocente paga por isso.",
          },
        ),
        read(
          "testimony",
          "confissao",
          "Depoimento final · Ruiz",
          "“Eu precisava que todos suspeitassem de Tellez. A luva plantada desviaria os olhos da polícia do armazém nove. Você juntou as peças.”",
          { audio: "/audio/dexter/ortega/ruiz-confession.mp3", requires: ["acusar"] },
        ),
      ],
    },
  ],
};
