// Onda 3D — conteúdo piloto dos módulos interativos de treinamento.
// PLANO-ONDA3 §3.4; DECISOES-ONDA2 §29 Q10; decisão da Marci (09/12/2026):
// planilhas E treinamentos, os dois juntos. Sem certificado na v1 (Q10).
// Base ampliada — Implementação B (§58): módulos 4 (APPCC na prática) e
// 5 (Certificações — panorama), conteúdo próprio a partir das fichas da
// frente 1 (FSSC 22000 V6.0, BRCGS, IFS, SQF, BAP, GFSI; Codex CXC
// 1-1969 rev. 2023 e CAC/GL 69-2008) — sem reproduzir texto dos esquemas
// privados e sem afirmar que o sistema certifica nada: o sistema prepara
// e evidencia; a certificação é de organismo acreditado.
//
// Conteúdo PRÓPRIO, escrito com as palavras da equipe a partir de:
// - material do curso de BPF da RT (14–15/12/2026, Pescados Balbinotti),
//   condensado — slides em ~/workspace/your_files/slides-bpf-pescado/;
// - normas já conferidas no sistema: Portaria MAPA nº 368/1997, RDC
//   Anvisa nº 216/2004, Portaria SDA/MAPA nº 1.712/2026, RIISPOA
//   (Decreto nº 9.013/2017, art. 74), RDC Anvisa nº 429/2020, IN Anvisa
//   nº 75/2020, RDC Anvisa nº 727/2022 e Lei nº 10.674/2003
//   (ver dadosRotulagem.ts e DECISOES-ONDA2 §38).
// §67: módulo 8 (Ovos e leite — classificação, parâmetros e meta ×
// lei), a partir das fotos de prova/caderno lidas página a página e
// conferidas na legislação vigente (Portaria SDA/MAPA 1.179/2024,
// IN MAPA 76/2018, 56/2007 c/ 18/2017, 50/2013); correções retroativas
// de validade nos módulos 6–7. Regra da Marci: anotação de aula só
// entra depois de verificada quanto à validade atual.
// §66: módulos 6 (Inspeção e destinos) e 7 (Leite — qualidade,
// ordenha e fraudes), conteúdo próprio a partir das anotações de aula
// da RT (graduação IFFar, pasta "aulas" do Drive dela); nenhum limite
// ou artigo afirmado sem conferência oficial — o texto remete ao
// RIISPOA e à legislação do leite vigentes.
// §77b: módulo 14 (reextração dos 150 arquivos não baixados da pós;
// quarentena normativa e consulta pública nunca como vigente).
// §77: módulos 9–13 (DTA/zoonoses e vigilância; biosseguridade e
// Salmonella em granjas; bem-estar no transporte e no abate; mastite,
// ordenha e leite cru; gestão, liderança e extensão para a RT), a
// partir da leitura integral da pós da RT (10 disciplinas) e das
// sínteses das frentes A–D da onda — conteúdo próprio, nenhum texto
// de material de curso reproduzido. Norma citada só quando conferida
// nos relatórios das frentes (com o status que eles trazem) ou já
// presente nos módulos 1–8; na dúvida, o texto remete à norma vigente
// sem afirmar número. Em especial: a Portaria SDA/MAPA nº 1.280/2025
// é consulta pública, não norma vigente, e os parâmetros do leite
// são só os já usados no módulo 8 (IN MAPA nº 76/2018).
// Nenhum dado real de cliente. Nenhum material de terceiros copiado.
// Nenhuma norma, número ou prazo inventado: quando um detalhe não foi
// conferido na fonte oficial, o texto diz isso ou não o afirma.

import type { Treinamento } from '../types/domain';

export const TREINAMENTOS_PILOTO: Treinamento[] = [
  {
    id: 'treinamento-bpf-pratica',
    titulo: 'BPF na prática',
    descricao:
      'Boas Práticas de Fabricação para quem trabalha com pescado: higiene, instalações, higienização, cadeia do frio, recepção, rastreabilidade e registros. Conteúdo condensado do curso de BPF da RT (14–15/12/2026).',
    ordem: 1,
    ativo: true,
    licoes: [
      {
        id: 'bpf-01-o-que-e-bpf',
        titulo: 'O que é BPF e por que importa',
        ordem: 1,
        paragrafos: [
          'BPF são as Boas Práticas de Fabricação: o conjunto de regras de higiene, instalações, processo e controle que mantém o alimento seguro do recebimento à expedição.',
          'O pescado estraga depressa. Ele tem muita água disponível e pH perto do neutro, um ambiente ideal para bactérias. As enzimas do próprio peixe continuam ativas depois da captura e amolecem a carne, e a gordura insaturada oxida com facilidade, trazendo ranço, odor e sabor alterados.',
          'Três tipos de perigo podem contaminar o pescado. Os biológicos: Salmonella, Listeria, Vibrio, Staphylococcus e o parasita Anisakis, que chegam por mãos, água, gelo, vísceras e pescado cru mal conservado. Os químicos: histamina, sanitizante mal enxaguado e resíduo em equipamento. Os físicos: espinha, vidro, metal, plástico e adornos pessoais.',
          'Quando a BPF falha, quem adoece é o consumidor. A salmonelose e a infecção por Vibrio causam diarreia, febre, dor abdominal e vômito. A histamina provoca vermelhidão, coceira e dor de cabeça em minutos — e nem o cozimento a destrói, porque ela se forma quando o pescado fica fora do frio por muito tempo.',
          'A Listeria é grave em gestantes, idosos e pessoas com a imunidade baixa, e cresce até no frio — o programa oficial de controle (IN MAPA nº 9/2009) é para produto de origem animal pronto para o consumo sob SIF, não para pescado cru. O Anisakis, parasita do pescado cru, só é inativado pelo congelamento correto.',
          'A BPF garante segurança, qualidade e prazo de validade, acesso à inspeção e ao mercado regular, e menos perda por reprovação, devolução e desperdício. A base legal do dia a dia depende da jurisdição do estabelecimento (SIF/SISBI, SIE, SIM/municipal ou vigilância sanitária): regra de SIF/RIISPOA não se impõe a SIM/municipal sem SISBI — a RT declara a jurisdição e a norma aplicável no POP [confirmar].',
        ],
      },
      {
        id: 'bpf-02-higiene-do-manipulador',
        titulo: 'Higiene do manipulador',
        ordem: 2,
        paragrafos: [
          'A higiene de quem manipula vem antes de tudo: as mãos são a principal via de contaminação do alimento. A RDC Anvisa nº 216/2004 trata da saúde e da higiene dos manipuladores.',
          'Lave as mãos ao entrar na produção, ao trocar de tarefa ou de lote, após usar o sanitário, mexer no lixo ou na limpeza, tocar o rosto ou o cabelo, tossir, espirrar, comer ou manusear dinheiro.',
          'Lavar as mãos tem técnica e leva cerca de um minuto: molhe mãos e antebraços e aplique sabão bactericida; esfregue palmas, dorso, entre os dedos e sob as unhas; enxágue em água corrente e seque com papel descartável; aplique antisséptico quando o POP da unidade exigir.',
          'O uniforme é completo e limpo: touca cobrindo cabelo e orelhas, jaleco, bota e luva trocada entre tarefas. Unha curta e sem esmalte, sem relógio, brinco, anel ou celular na produção. Celular no bolso, chiclete e unha postiça são proibidos na área de manipulação.',
          'Com ferida, diarreia, febre, vômito ou gripe forte, a pessoa não manipula: avisa e muda de função. Exames e atestado precisam estar em dia, e a ferida, quando houver, deve estar protegida.',
        ],
      },
      {
        id: 'bpf-03-instalacoes-e-fluxo',
        titulo: 'Instalações e fluxo',
        ordem: 3,
        paragrafos: [
          'O fluxo da unidade anda para frente e nunca volta: recepção e seleção, lavagem e evisceração na área suja, filetagem na área limpa, embalagem e identificação do lote, câmara de resfriamento ou congelamento e expedição em veículo limpo e frio.',
          'Não há contrafluxo: produto, pessoas e resíduos não andam no sentido contrário. A área suja fica separada da limpa, com passagem definida entre elas, e o resíduo sai por rota própria, sem passar pelo produto pronto.',
          'Quem está na área suja não entra na limpa sem higienizar as mãos e trocar o uniforme.',
          'Pisos, paredes e mesas são lisos, impermeáveis, sem rachadura e fáceis de lavar e desinfetar. O piso tem caimento para o ralo sifonado, e mesas e utensílios são de inox. Madeira não entra na manipulação: absorve e não higieniza.',
          'A lâmpada sobre a área de manipulação é protegida contra quebra. Portas têm vedação e fechamento, e a cortina de ar ou de tiras fica íntegra. Nenhuma tubulação pode pingar sobre mesa, produto ou embalagem.',
          'Só entra água potável no processo, na lavagem e na fabricação do gelo. A caixa d’água é higienizada no prazo do POP, com registro e análise, e o gelo é fabricado, transportado e guardado sem contato com o piso.',
          'O vestiário e o sanitário ficam fora da produção, com armário individual. Na entrada há barreira sanitária: lavatório, sabão, papel e pedilúvio quando exigido. Objetos pessoais ficam no vestiário, nunca no bolso do uniforme.',
          'O controle de pragas é integrado: telas, ralos e portas vedados, armadilhas monitoradas e mapa atualizado. Nenhum animal doméstico entra na unidade, em nenhum setor.',
        ],
      },
      {
        id: 'bpf-04-higienizacao',
        titulo: 'Higienização',
        ordem: 4,
        paragrafos: [
          'Higienizar é uma sequência: remover os resíduos e desmontar o que o POP manda desmontar; pré-enxaguar com água potável para soltar a sujeira grossa; aplicar detergente e friccionar com fibra própria para alimento, sem palha de aço; enxaguar por completo, porque resíduo de detergente também contamina; sanitizar na concentração e no tempo do rótulo e deixar secar ao ar.',
          'A limpeza acontece no início do turno, entre lotes, ao final e sempre que houver contaminação. Limpar primeiro, desinfetar depois — na diluição e no tempo do rótulo.',
          'Os erros que anulam a limpeza: diluir no olho, misturar produtos ou usar pote sem rótulo; usar um pano só para mesa, mão e equipamento; guardar produto químico junto de embalagem e alimento; limpar sem EPI e sem registrar quem fez e quem conferiu.',
          'Os produtos de limpeza ficam identificados e guardados longe do alimento. A limpeza é registrada: quem fez, quando fez e quem conferiu.',
          'A lixeira tem tampa e pedal, e o saco é trocado com frequência. O resíduo sai da área limpa por rota e horário que não cruzam o produto, e não fica resto no piso, no ralo ou atrás do equipamento.',
        ],
      },
      {
        id: 'bpf-05-cadeia-do-frio',
        titulo: 'Cadeia do frio',
        ordem: 5,
        paragrafos: [
          'A cadeia do frio tem número, e a Portaria SDA/MAPA nº 1.712/2026 é citada como novo padrão do peixe congelado — texto integral a conferir antes de afirmar.',
          'O congelamento só se conclui com -18 °C ou menos no centro térmico do produto, e é nessa temperatura que ele se conserva. O glaciamento — a camada de gelo de proteção — é de no máximo 12% sobre o peso líquido declarado, e o gelo não conta no peso.',
          'No congelamento rápido, o produto deve atravessar a zona de -0,5 °C a -5 °C em menos de 2 horas.',
          'Para descongelar, a água vai até 18 °C, com variação transitória até 20 °C. Depois do descongelamento, o músculo é mantido entre -2 °C e 4 °C. Descongelou, não recongela.',
          'O filé com aditivos pode incorporar solução de no máximo 5% da massa do filé. Resfriado, ele se conserva entre 0 °C e 4 °C, sempre no gelo.',
          'As temperaturas de câmara e de produto são medidas e registradas nos horários do autocontrole. Quebrou o frio, avisa o responsável técnico na hora.',
        ],
      },
      {
        id: 'bpf-06-recepcao-e-armazenamento',
        titulo: 'Recepção e armazenamento',
        ordem: 6,
        paragrafos: [
          'Na recepção, pescado sem origem não entra: a procedência precisa estar comprovada por documento do órgão competente. Sem documento, não entra.',
          'A avaliação sensorial é completa: olho brilhante, guelra vermelho-viva, odor fresco, carne firme e escamas aderidas. Gelo e temperatura são conferidos na chegada, com termômetro limpo e calibrado.',
          'Tudo é registrado por lote: fornecedor, espécie, quantidade, temperatura e decisão. Reprovou, não segue: odor ruim ou carne mole é devolvido ou segregado e identificado.',
          'Na câmara, o produto fica sobre estrado, afastado de parede e teto, nunca no piso. O cru fica separado do pronto, e cada lote é identificado e datado. A porta fica fechada: abre-se só para entrar, sair e conferir.',
          'A embalagem é própria para alimento, limpa e guardada em local seco, com fechamento completo, sem furo e sem reutilização. O rótulo é legível, com lote, validade e temperatura de conservação.',
          'O rodízio segue o PVPS — primeiro que vence, primeiro que sai: a validade manda. Antes de separar cada pedido, conferem-se validade e aspecto. Produto vencido ou avariado é segregado, identificado e comunicado ao RT.',
          'Na expedição, o veículo é limpo, pré-resfriado e exclusivo para alimento. Carrega-se por último o que sai primeiro, sem quebrar o frio, e a temperatura é conferida na saída, com registro de lote e destino.',
        ],
      },
      {
        id: 'bpf-07-rastreabilidade-e-recall',
        titulo: 'Rastreabilidade e recall',
        ordem: 7,
        paragrafos: [
          'Rastreabilidade é saber de onde veio e para onde foi cada lote. Um lote tem uma história completa: origem (fornecedor, documento, espécie e data de recebimento), processo (data, responsáveis, temperaturas e higienizações) e destino (cliente, quantidade, data e veículo de cada saída).',
          'O código de lote é o mesmo no produto, no rótulo e na planilha. É ele que liga as três pontas da história.',
          'O teste prático é simples: escolhendo qualquer lote no estoque, a unidade precisa contar a história dele em minutos — da chegada do pescado à entrega ao cliente.',
          'Se um lote precisar voltar — o recall — os passos são: identificar e segregar o lote suspeito na hora; avisar o responsável técnico e o serviço de inspeção; localizar os clientes pelo registro e recolher o produto; registrar causa, destino final e ação corretiva.',
          'A RDC Anvisa nº 216/2004 inclui o recolhimento de produtos entre os POPs escritos da unidade.',
        ],
      },
      {
        id: 'bpf-08-registros',
        titulo: 'Registros',
        ordem: 8,
        paragrafos: [
          'Sem registro, é como se não tivesse feito. Os registros diários cobrem temperatura de câmara e de produto nos horários definidos, recepção, limpeza, pragas e calibração de termômetros.',
          'Os registros são preenchidos na hora e assinados — nunca de memória no fim do dia. Uma não conformidade gera ação corretiva registrada, não improviso.',
          'Os POPs são o passo a passo escrito de cada tarefa crítica: higienização de instalações e equipamentos; controle da potabilidade da água; higiene e saúde dos manipuladores; manejo de resíduos; manutenção e calibração; controle integrado de pragas; seleção de matéria-prima e fornecedores; recolhimento de produtos. Cada POP tem responsável, frequência, monitoramento e ação corretiva.',
          'O treinamento só vale com presença, conteúdo e prática. Treina-se na admissão, antes de começar na produção; na reciclagem periódica definida pela unidade; e quando mudar processo, produto, equipamento ou legislação.',
          'Fica registrado: lista de presença assinada, com data, carga horária e instrutor, e o conteúdo programático arquivado junto dos certificados. Dúvida e não conformidade viram novo treinamento, não punição.',
          'O papel de cada um: o responsável técnico orienta e verifica, o encarregado acompanha a rotina e cada manipulador executa e registra a sua parte.',
        ],
      },
    ],
  },
  {
    id: 'treinamento-rotulagem-pratica',
    titulo: 'Rotulagem na prática',
    descricao:
      'O que precisa estar no rótulo e por quê: tabela nutricional, lupa frontal, alergênicos, glúten, lactose e porções. Base: RDC Anvisa nº 429/2020, IN Anvisa nº 75/2020, RDC Anvisa nº 727/2022 e Lei nº 10.674/2003, já conferidas no sistema.',
    ordem: 2,
    ativo: true,
    licoes: [
      {
        id: 'rot-01-tabela-nutricional',
        titulo: 'Tabela nutricional',
        ordem: 1,
        paragrafos: [
          'A tabela de informação nutricional segue a RDC Anvisa nº 429/2020 e a IN Anvisa nº 75/2020. Ela declara, por 100 g ou 100 ml e por porção: valor energético, carboidratos, açúcares totais, açúcares adicionados, proteínas, gorduras totais, gorduras saturadas, gorduras trans, fibra alimentar e sódio.',
          'O %VD é o percentual do valor diário de referência que uma porção cobre. Os valores diários da IN 75/2020 (Anexo II) são, por exemplo, 2.000 kcal de energia, 50 g de proteínas, 65 g de gorduras totais, 20 g de gorduras saturadas e 2.000 mg de sódio.',
          'Os valores declarados seguem as regras de arredondamento do Anexo III da IN 75/2020, e o %VD é calculado sobre as quantidades arredondadas da porção. A energia declarada vem do cálculo indireto, com os fatores do Anexo XXII aplicados sobre os nutrientes arredondados.',
          'Quando a quantidade de um nutriente é não significativa, nos limites do Anexo IV da IN 75/2020, ela é declarada como zero. Nesses casos o rótulo traz a declaração simplificada: “Não contém quantidades significativas de...”, com os nomes dos nutrientes.',
          'A tabela traz a nota de rodapé obrigatória sobre o %VD, e o espaço entre número e unidade é obrigatório nos títulos (“100 g”, “50 g”). Nada no rótulo é aprovado sem revisão da RT.',
        ],
      },
      {
        id: 'rot-02-lupa-frontal',
        titulo: 'Lupa frontal',
        ordem: 2,
        paragrafos: [
          'A rotulagem nutricional frontal — a lupa — avisa quando o alimento tem alto teor de açúcares adicionados, gorduras saturadas ou sódio. As regras são da RDC Anvisa nº 429/2020 (arts. 18 e 19) e da IN Anvisa nº 75/2020 (Anexos XV e XVI).',
          'Os limites do Anexo XV, por 100 g de alimento sólido, são: açúcares adicionados 15 g, gorduras saturadas 6 g e sódio 600 mg. Para alimentos líquidos, por 100 ml: açúcares adicionados 7,5 g, gorduras saturadas 3 g e sódio 300 mg.',
          'Quando um nutriente atinge o limite, a lupa traz o selo correspondente: “ALTO EM AÇÚCAR ADICIONADO”, “ALTO EM GORDURA SATURADA” ou “ALTO EM SÓDIO”. Os limites são aplicados sobre os valores reais por 100 g ou 100 ml, não sobre os valores arredondados da tabela.',
          'Nem todo alimento pode trazer a lupa: o Anexo XVI lista os casos em que a rotulagem frontal é vedada. Mesmo com um nutriente acima do limite, se o alimento estiver na lista de vedação, a lupa não pode ser veiculada.',
        ],
      },
      {
        id: 'rot-03-alergenicos',
        titulo: 'Alergênicos',
        ordem: 3,
        paragrafos: [
          'A RDC Anvisa nº 727/2022 traz, no Anexo III, a lista de 18 alimentos alergênicos — entre eles trigo, centeio, cevada e aveia, crustáceos, ovos, peixes, amendoim, soja, leites e as castanhas e nozes listadas no anexo.',
          'A declaração usa frases exatas, definidas nos arts. 13 a 15 da RDC 727/2022: “ALÉRGICOS: CONTÉM...”, “ALÉRGICOS: CONTÉM DERIVADOS DE...” ou “ALÉRGICOS: PODE CONTER...”, conforme o caso.',
          'A lista de ingredientes vem em ordem decrescente de quantidade, e os aditivos são declarados com função e número INS. O rótulo também traz a denominação de venda, o conteúdo líquido, a identificação de origem e o lote.',
          'Para carne crua suína e de aves, a RDC 727/2022 (art. 34 e Anexo IV) exige instruções obrigatórias de preparo, uso e conservação no rótulo.',
        ],
      },
      {
        id: 'rot-04-gluten-e-lactose',
        titulo: 'Glúten e lactose',
        ordem: 4,
        paragrafos: [
          'A Lei nº 10.674/2003 exige que todo alimento industrializado traga, no rótulo, “CONTÉM GLÚTEN” ou “NÃO CONTÉM GLÚTEN”. Não há meio-termo: a informação é obrigatória nos dois casos.',
          'A lactose tem regra própria na RDC Anvisa nº 727/2022 (art. 18): quando o alimento tem mais de 100 mg de lactose por 100 g ou 100 ml, tal como exposto à venda, o rótulo traz “CONTÉM LACTOSE”.',
          'Abaixo desse limiar, o alimento pode ser declarado sem lactose, conforme as regras da mesma resolução. O teor de lactose vem da composição do produto — nunca de estimativa sem fonte.',
          'Glúten e lactose são informações diferentes e independem uma da outra: um produto pode conter glúten e não conter lactose, ou o contrário. As duas declarações convivem no mesmo rótulo.',
        ],
      },
      {
        id: 'rot-05-porcoes',
        titulo: 'Porções',
        ordem: 5,
        paragrafos: [
          'A porção é a quantidade do alimento que se consome de uma vez, e ela vem da tabela oficial: o Anexo V da IN Anvisa nº 75/2020 traz as porções de referência por grupo de alimentos, com a medida caseira correspondente.',
          'Para carnes e ovos (Grupo V), a porção de referência da linguiça e da salsicha, de todos os tipos, é 50 g. A tabela nutricional declara os valores por 100 g e por essa porção de 50 g.',
          'Quando o alimento não está na tabela oficial, a porção pode ser definida manualmente, com aviso de que ela é manual e não vem do Anexo V. A porção manual precisa ser coerente com o modo de consumo do produto.',
          'O número de porções da embalagem vem do Anexo VI da IN 75/2020: é o conteúdo líquido dividido pela porção, com a regra de arredondamento do anexo. A RT revisa a porção antes de qualquer rótulo sair.',
        ],
      },
    ],
  },
  {
    id: 'treinamento-pacs-autocontrole',
    titulo: 'PACs e autocontrole',
    descricao:
      'Programas de autocontrole na indústria de alimentos: o que são os PACs, os POPs da RDC Anvisa nº 216/2004 e como funcionam monitoramento, verificação e ação corretiva. Base: RIISPOA (Decreto nº 9.013/2017, art. 74).',
    ordem: 3,
    ativo: true,
    licoes: [
      {
        id: 'pac-01-o-que-e-autocontrole',
        titulo: 'O que é o autocontrole',
        ordem: 1,
        paragrafos: [
          'O autocontrole é o conjunto de programas que o próprio estabelecimento mantém para garantir a segurança do alimento — BPF, POPs e APPCC aplicados, monitorados e verificados. O RIISPOA (Decreto nº 9.013/2017, art. 74) é a base dessa exigência para produtos de origem animal.',
          'A ideia central é simples: não basta fazer certo, é preciso provar que foi feito certo. Por isso cada programa tem responsável, frequência, monitoramento e registro.',
          'Os PACs — Procedimentos Padrão de Autocontrole — são os procedimentos escritos do estabelecimento: cada um tem objetivo, escopo, responsável, frequência de monitoramento e de verificação, e prazo de arquivamento dos registros.',
          'A BPF é a base de tudo; os POPs detalham as tarefas críticas; o APPCC identifica os pontos críticos de controle do processo. Nem todo estabelecimento precisa de APPCC — isso depende do que o serviço de inspeção exige para o caso.',
        ],
      },
      {
        id: 'pac-02-pops',
        titulo: 'Os POPs',
        ordem: 2,
        paragrafos: [
          'Os POPs — Procedimentos Operacionais Padronizados — são o passo a passo escrito de cada tarefa crítica. A RDC Anvisa nº 216/2004 é a referência para os POPs escritos.',
          'São oito os POPs de base: higienização de instalações e equipamentos; controle da potabilidade da água; higiene e saúde dos manipuladores; manejo de resíduos; manutenção e calibração; controle integrado de pragas; seleção de matéria-prima e fornecedores; recolhimento de produtos.',
          'Um POP bom é um POP cumprido e registrado: cada um diz o que fazer, com o quê, como e quando, quem é o responsável, com que frequência é monitorado e qual é a ação corretiva quando algo sai do padrão.',
          'Os POPs vivem junto dos PACs no manual da unidade. Quando muda o processo, o produto, o equipamento ou a legislação, o POP é revisado — e a revisão é registrada, com data e versão.',
        ],
      },
      {
        id: 'pac-03-monitoramento-e-acao-corretiva',
        titulo: 'Monitoramento, verificação e ação corretiva',
        ordem: 3,
        paragrafos: [
          'Monitorar é conferir, na frequência definida, se o procedimento está sendo cumprido: temperatura da câmara nos horários do autocontrole, cloro da água, higienização entre lotes. Quem monitora registra na hora e assina.',
          'Verificar é conferir se o monitoramento está funcionando: revisar os registros, calibrar o termômetro, auditar o procedimento. A verificação tem periodicidade própria, diferente da do monitoramento.',
          'Quando algo sai do padrão, nasce uma não conformidade — e ela gera ação corretiva registrada, não improviso. A ação corretiva diz o que foi feito, quem fez, quando fez e se resolveu.',
          'Os registros do autocontrole ficam arquivados por no mínimo um ano, conforme o padrão dos PACs da unidade. Sem registro, é como se não tivesse feito — e sem ação corretiva registrada, a não conformidade continua aberta.',
        ],
      },
    ],
  },
  {
    id: 'treinamento-appcc-pratica',
    titulo: 'APPCC na prática',
    descricao:
      'Análise de Perigos e Pontos Críticos de Controle, passo a passo: perigos, PCCs e árvore de decisão, limites críticos, monitoramento, ações corretivas, validação e verificação. Referência: Codex Alimentarius CXC 1-1969 (Princípios Gerais de Higiene dos Alimentos, rev. 2023) e guia CAC/GL 69-2008, de validação de medidas de controle.',
    ordem: 4,
    ativo: true,
    licoes: [
      {
        id: 'appcc-01-perigos',
        titulo: 'Perigos: o que pode dar errado',
        ordem: 1,
        paragrafos: [
          'O APPCC começa pela análise de perigos: listar tudo o que pode tornar o alimento inseguro em cada etapa do processo, da recepção da matéria-prima à expedição.',
          'Os perigos são de três tipos. Os biológicos: bactérias como Salmonella, Listeria e Staphylococcus, vírus, parasitas como o Anisakis e toxinas produzidas por microrganismos. Os químicos: histamina, resíduos de sanitizante, resíduos de medicamentos veterinários e contaminantes. Os físicos: fragmentos de metal, vidro, plástico, espinha e objetos pessoais.',
          'Para cada perigo, a análise pergunta duas coisas: qual é a probabilidade de ele aparecer naquela etapa e qual é a gravidade se aparecer. Um perigo provável e grave exige medida de controle; um perigo improvável ou de consequência leve pode ser controlado só pelas boas práticas.',
          'A análise é feita por uma equipe que conhece o processo — produção, qualidade e responsabilidade técnica juntas — e sobre um fluxograma do processo conferido no chão de fábrica, não só no papel.',
          'O APPCC segue os 12 passos do Codex Alimentarius (CXC 1-1969, Princípios Gerais de Higiene dos Alimentos, revisão 2023): cinco passos preliminares — equipe, descrição do produto, uso pretendido, fluxograma e confirmação do fluxograma — e os sete princípios, do perigo à documentação.',
          'No Brasil, a Portaria MAPA nº 142/2021 revogou a antiga Portaria nº 46/1998, e o Codex passou a ser a referência atual para o plano APPCC. O plano é um documento vivo: muda quando muda o processo, o produto, o equipamento ou a legislação.',
        ],
      },
      {
        id: 'appcc-02-pccs-arvore-decisao',
        titulo: 'PCCs e a árvore de decisão',
        ordem: 2,
        paragrafos: [
          'Nem todo perigo vira ponto crítico de controle. O PCC é a etapa em que dá para aplicar um controle — e que é essencial para prevenir, eliminar ou reduzir o perigo a um nível aceitável. Se a etapa não é essencial, ou se o perigo já é controlado por outro programa, ela não é um PCC.',
          'Para decidir, usa-se a árvore de decisão: uma sequência de perguntas sobre cada perigo em cada etapa. Existe medida de controle para esse perigo nesta etapa? A etapa foi feita para eliminar ou reduzir o perigo? O perigo pode aparecer — ou aumentar — até um nível inaceitável nesta etapa? Uma etapa posterior elimina o perigo?',
          'As respostas levam a um dos dois resultados: a etapa é um PCC, ou não é. A árvore não decide sozinha: a equipe registra as perguntas, as respostas e o motivo de cada decisão, para que qualquer pessoa consiga refazer o raciocínio depois.',
          'Um exemplo clássico é o congelamento do pescado: a etapa de congelamento pode ser um PCC para parasitas, quando o tempo e a temperatura do congelamento são o que inativa o perigo. Já a recepção da matéria-prima, com conferência de documento e temperatura, costuma ser controlada pelos programas de pré-requisitos, sem virar PCC.',
          'O plano APPCC registra, para cada PCC, o perigo controlado, a medida de controle, o limite crítico, o monitoramento, a ação corretiva e quem é o responsável. Sem esse registro, o PCC existe só na cabeça de quem montou o plano.',
        ],
      },
      {
        id: 'appcc-03-limites-criticos',
        titulo: 'Limites críticos',
        ordem: 3,
        paragrafos: [
          'O limite crítico é o valor que separa o aceitável do inaceitável em um PCC: a temperatura, o tempo, o pH, o teor de cloro ou outro parâmetro que precisa ser atingido para o perigo ficar sob controle.',
          'O limite crítico precisa ser mensurável e baseado em evidência — dado científico, norma, manual técnico ou validação feita na própria unidade. Um limite inventado, sem fonte, não protege ninguém e não se sustenta numa auditoria.',
          'Um exemplo é a temperatura de conservação do peixe congelado: o congelamento só se conclui com -18 °C ou menos no centro térmico do produto, referência histórica da IN 21/2017; a Portaria 1.712/2026 segue a conferir no DOU integral — não concluir conformidade só por este número. — e isso dispara a ação corretiva.',
          'Limite crítico não é o mesmo que limite operacional. O limite operacional fica um pouco antes do crítico — é a margem de segurança que dá tempo de agir antes de o produto sair do padrão. Trabalhar sempre no limite crítico é trabalhar sem margem.',
          'Cada limite crítico tem uma justificativa registrada no plano: de onde veio o número e por que ele controla aquele perigo. Quando a justificativa muda — nova norma, novo estudo, novo equipamento — o limite é revisado.',
        ],
      },
      {
        id: 'appcc-04-monitoramento',
        titulo: 'Monitoramento',
        ordem: 4,
        paragrafos: [
          'Monitorar é medir o PCC na frequência definida e registrar o resultado na hora. O monitoramento responde a quatro perguntas: o quê medir, como medir, quando medir e quem mede.',
          'A medição precisa ser rápida o bastante para agir antes de o produto sair do controle. Medir a temperatura da câmara uma vez por dia não protege um produto que passa o dia inteiro fora do frio: a frequência tem que acompanhar o risco.',
          'Quem monitora usa instrumento calibrado — termômetro, medidor de cloro, relógio — e registra o valor, a hora e a assinatura. O registro é feito no momento da medição, nunca de memória no fim do dia.',
          'O monitoramento pode ser contínuo, como um registrador de temperatura, ou por amostragem, como a conferência de temperatura de cada lote na recepção. O plano diz qual é o caso em cada PCC e por quê.',
          'Quando o monitoramento mostra um desvio do limite crítico, o produto daquela batelada fica segregado até a decisão: é a ação corretiva que entra em cena, e é ela que decide o destino do lote.',
        ],
      },
      {
        id: 'appcc-05-acoes-corretivas',
        titulo: 'Ações corretivas',
        ordem: 5,
        paragrafos: [
          'A ação corretiva é o que se faz quando o monitoramento mostra que o PCC saiu do limite crítico. Ela tem duas partes: resolver o produto afetado e resolver a causa, para o desvio não se repetir.',
          'Sobre o produto, as decisões possíveis são segregar e avaliar o lote, reprocessar quando for seguro, destinar para outro uso quando a legislação permitir, ou descartar. A decisão é registrada, com quem decidiu e com base em quê.',
          'Sobre a causa, a pergunta é sempre “por que aconteceu”: termômetro descalibrado, câmara sobrecarregada, porta aberta, treinamento vencido. A causa é registrada e a correção é verificada depois — se o problema voltou, a ação não resolveu.',
          'A ação corretiva é registrada no mesmo documento do monitoramento: data, hora, PCC, desvio observado, produto afetado, o que foi feito e quem fez. Sem esse registro, a não conformidade continua aberta.',
          'Um desvio repetido no mesmo PCC é um sinal de que o plano precisa ser revisto — e não só de que a equipe errou. Pode ser o limite, a frequência de monitoramento ou a própria medida de controle que não cabe mais naquele processo.',
        ],
      },
      {
        id: 'appcc-06-validacao-verificacao',
        titulo: 'Validação e verificação',
        ordem: 6,
        paragrafos: [
          'Validação e verificação são duas coisas diferentes, e o APPCC exige as duas. Validar é provar, antes de o plano entrar em vigor, que a medida de controle funciona: que aquele tempo e aquela temperatura realmente controlam aquele perigo.',
          'Verificar é conferir, depois que o plano já está rodando, se ele continua sendo cumprido e funcionando: revisar os registros de monitoramento, calibrar os instrumentos, auditar o procedimento e revisar o plano quando algo muda.',
          'O guia CAC/GL 69-2008, do Codex Alimentarius, é a referência para a validação de medidas de controle de segurança de alimentos. Ele distingue o papel de quem valida — a indústria, que prova que a medida funciona nas condições dela — do papel da autoridade, que avalia se a validação é suficiente.',
          'A validação usa evidência: literatura científica, dados do fabricante do equipamento, testes na própria unidade ou histórico de resultados. A evidência é guardada junto do plano, como justificativa do limite crítico e da medida de controle.',
          'A verificação tem rotina própria: revisão periódica dos registros, auditoria interna do plano, revisão quando muda processo, produto, equipamento, fornecedor ou legislação, e revalidação quando a mudança afeta a medida de controle.',
          'O sétimo princípio do APPCC fecha o ciclo: documentação e registros. O plano, os monitoramentos, as ações corretivas, as validações e as verificações ficam arquivados pelo prazo definido pela unidade — sem registro, é como se não tivesse sido feito.',
        ],
      },
    ],
  },
  {
    id: 'treinamento-certificacoes-panorama',
    titulo: 'Certificações — panorama',
    descricao:
      'Panorama comparativo dos principais esquemas privados de certificação de segurança de alimentos — FSSC 22000, BRCGS, IFS, SQF, BAP e GFSI — em palavras próprias: o que cada um é, para quem serve e o que exige do estabelecimento em linhas gerais. O sistema prepara e evidencia a conformidade; a certificação é feita por organismo acreditado, nunca pelo sistema.',
    ordem: 5,
    ativo: true,
    licoes: [
      {
        id: 'cert-01-o-que-e-certificacao',
        titulo: 'O que é uma certificação',
        ordem: 1,
        paragrafos: [
          'Uma certificação de segurança de alimentos é um atestado de terceira parte: um organismo independente verifica se o estabelecimento cumpre os requisitos de um esquema — um conjunto de regras publicado por uma entidade — e emite um certificado válido por um período.',
          'A certificação é voluntária e contratual: ninguém é obrigado por lei a se certificar, mas clientes, varejistas e importadores podem exigir o certificado como condição para comprar. É uma exigência de mercado, não uma exigência da inspeção oficial.',
          'Certificação não substitui a inspeção oficial e não dispensa a legislação. Um estabelecimento certificado continua sujeito ao SIM, ao SIE ou ao SIF, às normas do MAPA e da Anvisa e a todas as obrigações sanitárias.',
          'A GFSI — Global Food Safety Initiative — não é um esquema de certificação, e sim uma iniciativa que avalia e reconhece esquemas: quando um esquema é reconhecido pela GFSI, ele funciona como um passaporte aceito por grandes varejistas e indústrias no mundo todo.',
          'Os esquemas mais citados no mercado são o FSSC 22000, o BRCGS Food Safety, o IFS Food, o SQF e o BAP. Eles têm origens e focos diferentes, mas todos pedem a mesma base: pré-requisitos organizados, APPCC funcionando e registros que provem isso.',
          'O papel deste sistema é preparar e evidenciar: organizar os PACs, o APPCC, o checklist e os registros de modo que, na hora da auditoria, a evidência esteja pronta. O sistema não certifica nada — a certificação é do organismo acreditado.',
        ],
      },
      {
        id: 'cert-02-fssc-22000',
        titulo: 'FSSC 22000',
        ordem: 2,
        paragrafos: [
          'O FSSC 22000 é um esquema de certificação de terceira parte, reconhecido pela GFSI, construído sobre um sistema de gestão da segurança de alimentos nos moldes da ISO 22000.',
          'Ele combina três camadas: o sistema de gestão da segurança de alimentos, os programas de pré-requisitos próprios do setor e requisitos adicionais definidos pelo próprio esquema. As três camadas precisam estar juntas — uma sem a outra não sustenta a certificação.',
          'A versão mencionada no material da pós é a V6.0. As versões recentes incorporam temas como cultura de segurança de alimentos, prevenção de fraude e a contribuição das organizações para os Objetivos de Desenvolvimento Sustentável (ODS).',
          'O esquema tem governança própria: regras de auditoria, de certificação e de uso da marca. O certificado é emitido por um organismo de certificação acreditado, após auditoria no estabelecimento.',
          'Na prática, o FSSC 22000 é exigido por indústrias e grandes compradores, sobretudo para exportação e para mercados exigentes da Europa e da América do Norte. Um dos valores apontados é reduzir auditorias repetidas de clientes diferentes.',
          'Para se preparar, o estabelecimento precisa do que o sistema já organiza: PACs documentados e monitorados, APPCC com PCCs, limites e registros, auditoria interna e análise crítica. O que falta é a camada de esquema: vincular cada PAC e cada PCC ao requisito correspondente, em palavras próprias, sem copiar o texto do esquema.',
        ],
      },
      {
        id: 'cert-03-brcgs',
        titulo: 'BRCGS Food Safety',
        ordem: 3,
        paragrafos: [
          'O BRCGS Food Safety é um padrão privado de segurança, qualidade e operação para organizações que fabricam alimentos, avaliado por terceira parte. Ele é mais um padrão auditável de fábrica do que um sistema de gestão.',
          'A estrutura do padrão é organizada por grandes blocos funcionais: compromisso da direção, plano de segurança de alimentos e APPCC, qualidade, instalações, controle de produto, controle de processo e pessoal.',
          'O BRCGS é uma exigência típica de varejistas, especialmente no Reino Unido e na Europa, e de clientes que compram marca própria. Quem vende para essas redes costuma encontrar o BRCGS como condição de fornecimento.',
          'As auditorias do BRCGS graduam as não conformidades por criticidade — crítica, maior e menor — e cada nível tem prazo de correção. Essa lógica de gradação é a mesma que o sistema já usa nas auditorias internas, com correção de não conformidades e plano de ação.',
          'Para se preparar, o foco é o chão de fábrica: instalações e fluxo, higienização, controle de processo, controle de produto e registros que provem que o padrão é cumprido todos os dias, não só no dia da auditoria.',
          'Como os demais esquemas, o texto do BRCGS é um documento privado sob direitos autorais e não está reproduzido aqui: a preparação descreve cada item de verificação com as próprias palavras da RT, sem numerar cláusulas nem copiar requisitos.',
        ],
      },
      {
        id: 'cert-04-ifs',
        titulo: 'IFS Food',
        ordem: 4,
        paragrafos: [
          'O IFS Food — International Featured Standards — é um esquema privado de certificação de segurança e qualidade de alimentos e do processo de produção, reconhecido pela GFSI.',
          'Ele é voltado sobretudo a fornecedores de varejistas, com origem franco-alemã: é o esquema tipicamente exigido por redes de varejo europeias para os seus fornecedores de marca própria.',
          'Na prática, o IFS funciona como terceira via de reconhecimento internacional ao lado do FSSC 22000 e do BRCGS: um fornecedor que atende a um deles costuma ter a base — pré-requisitos, APPCC, registros e auditoria interna — que os outros também pedem.',
          'A preparação para o IFS segue a mesma estrutura dos demais esquemas: cadastro do esquema com nome, versão e validade do certificado, matriz de conformidade por requisito e checklist de prontidão, com evidência vinculada a cada item.',
          'Como o IFS é exigido por varejistas, vale registrar no sistema quando um cliente exige IFS: as não conformidades de auditoria desse cliente passam a ser acompanhadas com o esquema identificado.',
          'Não há versão numerada do IFS citada no material da pós: se a RT quiser registrar a versão corrente, deve conferi-la no site oficial do IFS, não neste material.',
        ],
      },
      {
        id: 'cert-05-sqf-bap',
        titulo: 'SQF e BAP',
        ordem: 5,
        paragrafos: [
          'O SQF — Safe Quality Food — é um programa internacional de segurança de alimentos com um sistema de gestão rigoroso em toda a cadeia. Ele é reconhecido pela GFSI e muito presente em mercados das Américas e da Oceania.',
          'O SQF tem um foco forte em gestão da cadeia: além da segurança do produto na fábrica, ele olha para fornecedores, rastreabilidade e controle de processo ao longo da cadeia de produção.',
          'O BAP — Best Aquaculture Practices — é a certificação de boas práticas na aquicultura. Ela cobre a cadeia do pescado cultivado, da produção ao processamento.',
          'O BAP é diretamente relevante para clientes de pescado e aquicultura: um entreposto que processa pescado cultivado pode encontrar o BAP como exigência de compradores, sobretudo de exportação.',
          'Tanto o SQF quanto o BAP seguem o mesmo tratamento dos demais esquemas no sistema: cadastro genérico de esquema, matriz de conformidade e checklist de prontidão, sempre com as palavras da RT e sem reprodução dos textos dos esquemas.',
          'A escolha do esquema depende do cliente e do mercado de destino: quem vende para varejo europeu encontra IFS ou BRCGS; quem exporta para a América do Norte encontra SQF e FSSC; quem trabalha com pescado cultivado encontra o BAP. A base preparatória é a mesma.',
        ],
      },
      {
        id: 'cert-06-como-se-preparar',
        titulo: 'Como se preparar: o caminho comum',
        ordem: 6,
        paragrafos: [
          'Todos os esquemas pedem a mesma base, e ela já existe neste sistema: programas de pré-requisitos organizados (os PACs), APPCC com perigos, PCCs, limites críticos e registros, checklist documental em dia e auditoria interna com correção de não conformidades.',
          'O primeiro passo da preparação é escolher o esquema a partir do cliente: perguntar qual esquema o comprador exige, para qual mercado e com qual prazo. Preparar-se para um esquema que ninguém pediu é trabalho sem destino.',
          'O segundo passo é a matriz de conformidade: para cada requisito do esquema, registrar se o estabelecimento está conforme, não conforme ou se o requisito não se aplica — sempre com a evidência vinculada, seja um PAC, um registro de monitoramento ou um documento do acervo.',
          'O terceiro passo é o plano de ação: cada não conformidade vira ação corretiva com responsável e prazo, como o sistema já faz nas visitas e nas exigências. A auditoria externa avalia o que está pronto, não o que está prometido.',
          'O quarto passo é a auditoria interna antes da externa: uma simulação com os mesmos critérios, para encontrar as lacunas com tempo de corrigir. O relatório da auditoria interna informa se o estabelecimento está pronto, parcialmente pronto ou ainda não pronto para a certificação externa.',
          'Por fim, a decisão sobre o esquema e a versão vigente é da RT, conferida no site oficial de cada esquema. O sistema guarda o cadastro — nome, versão, organismo certificador e validade do certificado — e alerta quando a versão muda, para a matriz ser revisada.',
        ],
      },
    ],
  },
  {
    id: 'treinamento-inspecao-destinos',
    titulo: 'Inspeção e destinos — a lógica prática',
    descricao:
      'Como a inspeção ante e post-mortem decide o destino de uma carcaça: a árvore de decisão por extensão da lesão e repercussão no organismo, os macetes de leitura de lesão e o que muda entre espécies. Conteúdo próprio a partir das anotações de aula da RT (graduação IFFar); o critério oficial de cada caso é o do RIISPOA vigente, conferido no artigo antes de decidir.',
    ordem: 6,
    ativo: true,
    licoes: [
      {
        id: 'insp-01-arvore-decisao',
        titulo: 'A árvore de decisão dos destinos',
        ordem: 1,
        paragrafos: [
          'O destino de uma carcaça não é decorado caso a caso: ele segue uma lógica única em todas as espécies. A primeira pergunta é a extensão da lesão; a segunda, se ela repercutiu no organismo.',
          'Lesão localizada, sem repercussão: em regra remove-se e condena-se a área atingida e libera-se o restante da carcaça — é o caso do abscesso único bem delimitado. Mas há afecções com destino próprio que fogem da regra geral: na cisticercose bovina, por exemplo, infecção leve ou moderada não libera direto, vai a tratamento condicional pelo frio ou calor (RIISPOA art. 185, redação de 2020). A exceção mora no artigo da afecção.',
          'Lesões múltiplas ou extensas, mas sem repercussão geral: o aproveitamento é condicional — a carcaça só vai ao consumo depois de um tratamento que elimine o risco, como calor, frio, salga ou conserva, conforme o caso.',
          'Quadro sistêmico — febre, caquexia, septicemia, icterícia: condenação total. Quando o organismo inteiro está comprometido, não há tratamento que devolva a carcaça ao consumo.',
          'A linfa conta a história da repercussão: linfonodos alterados em várias regiões indicam que o processo se espalhou, mesmo quando a lesão visível parece pequena. Por isso a inspeção post-mortem examina linfonodos, vísceras e carcaça em conjunto, nas linhas de inspeção e no departamento de inspeção final.',
          'O critério numérico de cada afecção — quantas lesões, em quais locais, qual tratamento — é o do RIISPOA vigente para a espécie. A árvore de decisão organiza o raciocínio; o artigo decide o caso. Antes de destinar, conferir o texto oficial atualizado.',
        ],
      },
      {
        id: 'insp-02-macetes-lesao',
        titulo: 'Macetes de leitura de lesão',
        ordem: 2,
        paragrafos: [
          'Icterícia condena, gordura amarela libera. A icterícia tinge tecidos e mucosas de amarelo por pigmento biliar e indica doença hepática ou hemólise — quadro sistêmico. A gordura amarela de origem nutricional ou racial é só a cor do depósito de gordura, sem doença por trás.',
          'Alteração cadavérica não é lesão: depois da morte, o corpo muda sozinho — rigidez, manchas de hipóstase, autólise. Confundir mudança pós-morte com doença leva a condenar o que estava são ou a liberar o que estava doente.',
          'A descrição macroscópica padronizada é o que sustenta o laudo: distribuição, cor, forma, tamanho, consistência, peso, som, líquido e odor. Descrever antes de diagnosticar evita o erro de nomear a doença pela primeira impressão.',
          'Coágulo não é trombo e melanose não é melanoma: o coágulo se forma depois da morte e se solta; o trombo se forma em vida e adere à parede do vaso. A melanose é pigmento benigno em tecidos; o melanoma é tumor. O diferencial muda o destino.',
          'Abscesso, granuloma e necrose contam tempos diferentes da doença: o abscesso é coleção de pus delimitada; o granuloma é reação crônica organizada, típica de tuberculose; a necrose é tecido morto. O tempo da lesão ajuda a ler a repercussão.',
          'Na dúvida entre liberar e condenar, o caminho é o departamento de inspeção final e o registro da causa: destino sem fundamento registrado não se sustenta numa auditoria nem numa revisão.',
        ],
      },
      {
        id: 'insp-03-ante-mortem',
        titulo: 'Ante-mortem e pré-abate',
        ordem: 3,
        paragrafos: [
          'A inspeção ante-mortem lê o animal vivo: comportamento, locomoção, respiração, secreções, condição corporal e sinais de doença. Animal suspeito é segregado para observação ou abate em separado, nunca misturado ao lote são.',
          'Descanso e jejum antes do abate não são burocracia: repõem o glicogênio muscular, e é o glicogênio que vira ácido lático depois da morte e derruba o pH da carne. Sem glicogênio, o pH final fica alto e a carne sai escura, firme e seca — o defeito DFD.',
          'A dieta hídrica nas pocilgas de matança reduz dejetos, refluxo, vômito e contaminação da carcaça, além de repor glicogênio. Água à vontade e jejum de ração andam juntos no manejo pré-abate.',
          'Manejo calmo é qualidade: zona de fuga e ponto de balanço explicam como mover o animal sem grito e sem choque desnecessário. Estresse agudo antes do abate, sobretudo em suínos, produz carne pálida, mole e exsudativa — o defeito PSE.',
          'O banho de aspersão antes do abate limpa a pele e reduz a carga de contaminação que a esfola ou a depilação arrastaria para a carcaça. Higiene do abate começa no animal vivo.',
          'Animal febril, caquético ou com sinais sistêmicos não entra na linha normal: o destino dele é decidido na ante-mortem, com registro. Deixar para decidir na carcaça é perder a informação que só o animal vivo mostra.',
        ],
      },
      {
        id: 'insp-04-rigor-qualidade',
        titulo: 'Rigor, pH e qualidade da carne',
        ordem: 4,
        paragrafos: [
          'Carne é músculo que passou pelo rigor mortis. Depois da morte, sem ATP para relaxar, as fibras travam; com o tempo, as enzimas amolecem a estrutura e a carne fica macia. Abater, resfriar e desossar respeitando esse relógio é o que separa carne macia de carne dura.',
          'O pH final é o número que resume o pré-abate: glicogênio suficiente derruba o pH e conserva a carne; glicogênio gasto no estresse mantém o pH alto, encurta a vida de prateleira e escurece o corte.',
          'Encurtamento pelo frio: resfriar rápido demais o músculo ainda em pré-rigor, com pH alto, contrai a fibra de forma irreversível e endurece a carne. Encurtamento pelo calor faz o mesmo no extremo oposto. A curva de resfriamento é uma decisão de qualidade, não só de segurança.',
          'A cor também conta: a mioglobina vermelha vira metamioglobina marrom com o tempo e o oxigênio. Carne marrom na gôndola é, antes de tudo, carne velha ou mal armazenada — o consumidor lê isso sem saber o nome.',
          'Salga conserva por osmose: o sal puxa a água do tecido e baixa a água disponível para os microrganismos. Nitrito e nitrato, nas doses da legislação, fixam a cor rosada dos embutidos e inibem o Clostridium botulinum — dose acima do permitido vira perigo químico.',
          'A cadeia do frio fecha o ciclo: câmara, transporte e gôndola na temperatura certa, sem interrupção. Cada quebra de frio consome vida de prateleira que nenhum retorno ao frio devolve.',
        ],
      },
    ],
  },
  {
    id: 'treinamento-leite-qualidade-fraudes',
    titulo: 'Leite — qualidade, ordenha e fraudes',
    descricao:
      'Do úbere ao tanque: ordem e higiene de ordenha, mastite e contagem de células somáticas, os testes de plataforma e as três famílias de fraude do leite com o teste que denuncia cada uma. Conteúdo próprio a partir das anotações de aula da RT (graduação IFFar); parâmetros oficiais são os da legislação vigente do leite, conferidos antes de cobrar.',
    ordem: 7,
    ativo: true,
    licoes: [
      {
        id: 'leite-01-ordenha',
        titulo: 'Ordenha: ordem e higiene',
        ordem: 1,
        paragrafos: [
          'Tamanho do úbere não é documento: produção e qualidade vêm de genética, nutrição, saúde da glândula e rotina — não do volume que o olho vê.',
          'A ordem de ordenha protege o rebanho: primeiro as vacas sadias e de primeira lactação, por último as com mastite ou em tratamento. Ordenhar a doente antes espalha o agente contagioso pelas teteiras e pelas mãos.',
          'Alimentar depois da ordenha, não antes: o esfíncter do teto fica aberto um tempo após a ordenha, e a vaca que deita logo em seguida expõe o canal à cama contaminada. Comida no cocho mantém a vaca em pé até o esfíncter fechar.',
          'Mastite contagiosa se transmite na ordenha — de vaca para vaca, pela teteira e pela mão. Mastite ambiental vem do ambiente entre ordenhas — cama, barro, água. Cada uma pede um controle diferente: higiene de ordenha para a primeira, ambiente seco e limpo para a segunda.',
          'O teste da caneca de fundo preto e o CMT leem a mastite antes do tanque: grumos e gel denunciam a inflamação clínica e subclínica. Leite de quarto mastítico não vai para o tanque — vai para o descarte registrado.',
          'Pré e pós-dipping, secagem com papel descartável e manutenção do equipamento de ordenha completam a rotina. Ordenha bem feita é o primeiro programa de autocontrole do leite.',
        ],
      },
      {
        id: 'leite-02-ccs-cbt',
        titulo: 'CCS, CBT e o que eles medem',
        ordem: 2,
        paragrafos: [
          'CCS — contagem de células somáticas — mede a inflamação do úbere: célula somática alta é mastite subclínica no rebanho, mesmo sem nenhum sinal visível no leite.',
          'CBT — contagem bacteriana total — mede a higiene do processo: ordenha, resfriamento e limpeza do equipamento. CCS alta fala da vaca; CBT alta fala da rotina.',
          'Os dois indicadores são acompanhados em média geométrica ao longo dos meses, não em coleta isolada: um mês ruim não condena e um mês bom não absolve. A tendência é o que o RT lê.',
          'Resfriamento rápido depois da ordenha segura a CBT: leite morno parado é incubadora. Tanque de expansão funcionando e coleta no prazo fazem parte do controle, não são detalhe logístico.',
          'Antibiótico no leite quebra duas coisas ao mesmo tempo: a fermentação dos derivados — tempo, coagulação e pH do queijo e do iogurte — e a segurança do consumidor. Registro de tratamento, período de carência e descarte do leite andam juntos, com o tanque bloqueado até liberar.',
          'Os limites oficiais de CCS, CBT e composição do leite cru são os da legislação vigente do leite. Antes de cobrar um número do produtor ou do laticínio, conferir o parâmetro e a média exigidos no texto oficial atualizado.',
        ],
      },
      {
        id: 'leite-03-fraudes',
        titulo: 'As três famílias de fraude',
        ordem: 3,
        paragrafos: [
          'Fraude no leite se organiza em três famílias, e cada uma tem um motivo e um teste que a denuncia. Quem conhece a família sabe qual teste pedir.',
          'Conservadoras ou inibidoras — como o formol — tentam segurar o leite que já está deteriorando, inibindo os microrganismos. O leite parece bom porque a fraude esconde o estrago, não porque ele esteja bom.',
          'Redutoras de acidez — como o bicarbonato — neutralizam a acidez do leite azedo para ele passar no teste de plataforma. A acidez some do papel, mas o leite continua deteriorado.',
          'Reconstituintes de densidade — como o amido — devolvem o peso que a água adicionada tirou. Água no leite dilui sólidos e derruba a densidade; o reconstituinte tenta disfarçar a diluição.',
          'Os testes de plataforma leem cada família: o alizarol mostra estabilidade e acidez pela cor; a crioscopia denuncia água adicionada pelo ponto de congelamento; a densidade lê a diluição. Nenhum teste sozinho fecha o diagnóstico — o conjunto é que acusa.',
          'Fraude é caso de qualidade e de saúde pública ao mesmo tempo: conservante tóxico no leite é perigo químico, e leite mascarado esconde carga microbiana. Detectada a suspeita, o lote é segregado e a confirmação é laboratorial, com registro.',
        ],
      },
      {
        id: 'leite-04-pasteurizacao',
        titulo: 'Pasteurização e tratamentos térmicos',
        ordem: 4,
        paragrafos: [
          'A pasteurização consolidou-se no leite como barreira contra a tuberculose, a brucelose e outros patógenos do leite cru: tratar o leite pelo calor para matar os agentes que o leite cru transmitia. Esse continua sendo o seu sentido sanitário, antes de qualquer sentido comercial.',
          'Os tratamentos se distinguem pelo binômio tempo e temperatura: lento e longo, rápido e curto, ou ultra-alta temperatura por segundos. Cada binômio tem um produto, uma embalagem e uma vida de prateleira próprios.',
          'Dois marcadores enzimáticos contam se o tratamento foi feito: a fosfatase alcalina é destruída na pasteurização — se ela aparece ativa, o leite não foi pasteurizado ou foi contaminado depois. A peroxidase só cai em tratamento mais severo e marca a esterilização.',
          'Leite fermentado não é iogurte só porque fermentou: a denominação de venda segue a legislação do produto, e produto com soro adicionado não se chama iogurte. Nome no rótulo é identidade legal, não apelido comercial.',
          'Tratamento térmico não conserta leite ruim: toxina estafilocócica já formada resiste ao calor, e leite com antibiótico continua com antibiótico depois de pasteurizado. O calor resolve o microrganismo vivo, não a história do leite.',
          'Depois do tratamento, a cadeia do frio e a higiene de envase decidem a vida útil. Pasteurizar bem e armazenar mal entrega o mesmo risco que não pasteurizar.',
        ],
      },
    ],
  },
  {
    id: 'treinamento-ovos-leite-parametros',
    titulo: 'Ovos e leite — classificação, parâmetros e meta × lei',
    descricao:
      'O que a foto de prova e o caderno da RT ensinaram, conferido na legislação vigente (§67): classificação de ovos por peso e categoria, parâmetros do leite cru e a diferença entre meta de gestão e limite legal. Números conferidos nas normas citadas em cada lição; antes de cobrar, conferir o texto oficial atualizado.',
    ordem: 8,
    ativo: true,
    licoes: [
      {
        id: 'ovos-01-classificacao',
        titulo: 'Ovos: peso, categoria e destinação',
        ordem: 1,
        paragrafos: [
          'Ovo se classifica por peso e por categoria, e as duas coisas decidem o destino. Na regra vigente (Portaria SDA/MAPA nº 1.179/2024): jumbo a partir de 68 g, extra de 58 a 67,99 g, grande de 48 a 57,99 g e médio de 38 a 47,99 g.',
          'Categoria A é a de venda direta ao consumidor; categoria B só vai para industrialização. Ovo jumbo não é ovo proibido: é a maior faixa de peso da categoria A.',
          'A ovoscopia lê o interior sem quebrar a casca: câmara de ar, gema, manchas e trincas. Pequenas manchas sanguíneas destinam o ovo à categoria B; manchas grandes ou numerosas e sinais de deterioração tiram o ovo do uso alimentar.',
          'No recebimento, peso fora da faixa declarada e categoria incompatível com o destino são não conformidade de rotulagem e de processo — registram-se, segregam-se e tratam-se com o fornecedor, não se resolvem na prateleira.',
        ],
      },
      {
        id: 'leite-05-parametros-in76',
        titulo: 'Leite cru: os parâmetros da IN 76/2018',
        ordem: 2,
        paragrafos: [
          'O leite cru refrigerado tem parâmetro legal próprio (IN MAPA nº 76/2018): contagem padrão em placas de até 300.000 UFC/mL e contagem de células somáticas de até 500.000 CS/mL, acompanhadas em média geométrica trimestral — não em coleta isolada.',
          'O leite tipo A é mais exigente: 10.000 UFC/mL e 400.000 CS/mL. Composição mínima também é lei: proteína e lactose têm piso no art. 5º da mesma instrução normativa.',
          'Os testes de plataforma leem o leite na chegada: o alizarol vermelho-tijolo é o leite normal; amarelo indica leite ácido e violeta, leite alcalino. Inverter amarelo e violeta é o erro clássico — e muda a decisão sobre o tanque.',
          'Parâmetro legal se cobra com a norma na mão: número, média e período de apuração conferidos no texto oficial vigente antes de autuar, bonificar ou penalizar o produtor.',
        ],
      },
      {
        id: 'leite-06-meta-x-lei',
        titulo: 'Meta de gestão não é limite legal',
        ordem: 3,
        paragrafos: [
          'CCS de 200 mil células/mL é meta de qualidade e limiar de mastite subclínica individual — não é o limite legal do tanque, que é 500 mil em média geométrica trimestral. Cobrar a meta como se fosse lei gera conflito com o produtor e não se sustenta.',
          'O painel de qualidade do leite precisa de dois semáforos separados: o legal (passa ou não passa na IN 76/2018) e o de gestão (tendência de CCS, CPP e composição rumo à meta). Um mês fora da meta pede plano de ação; fora da lei pede destino do leite.',
          'O mesmo cuidado vale para outros indicadores da propriedade, como o nitrogênio ureico do leite (NUL), lido em mg/dL e interpretado conforme a dieta: indicador de manejo não vira limite de laudo sem norma que o fixe.',
          'RT que separa meta de lei ganha duas coisas: credibilidade na cobrança e um plano de melhoria que o produtor entende — primeiro cumprir a lei, depois perseguir a meta.',
        ],
      },
      {
        id: 'ovos-02-agua-granja',
        titulo: 'Água e biosseguridade na origem',
        ordem: 4,
        paragrafos: [
          'Qualidade de ovo e de frango começa na água da granja: a norma de registro de estabelecimentos avícolas exige cloro residual mínimo de 3 ppm na água de bebida (IN MAPA nº 56/2007, com a IN nº 18/2017) ou tratamento alternativo comprovado, com análises microbiológicas.',
          'Na auditoria de fornecedor, o registro de monitoramento da água — cloro medido, data, responsável — vale tanto quanto o laudo: é ele que mostra que o controle existe todos os dias, não só no dia da coleta.',
          'Biosseguridade de origem também é programa oficial: granjas de reprodutores suínos certificadas (GRSC/PNSS) e o controle de brucelose e tuberculose (PNCEBT) são referências de qualificação de fornecedor — detalhes de cada programa só se cobram com o texto consolidado conferido.',
          'Doença de notificação tem grupo e prazo próprios na IN MAPA nº 50/2013: suspeita de aftosa, raiva, doença de Aujeszky e peste suína clássica é notificação imediata. Saber o grupo certo é o que separa o RT que orienta do que só repete o slide antigo.',
        ],
      },
    ],
  },
  {
    id: 'treinamento-dta-zoonoses-vigilancia',
    titulo: 'DTA, zoonoses e vigilância — saúde única na prática',
    descricao:
      'Doenças transmitidas por alimentos e água, zoonoses alimentares, agentes e reservatórios, investigação de surto e o papel da RT: preservar amostra e lote, não diagnosticar, comunicar a vigilância e avaliar recall. Conteúdo próprio a partir da leitura da pós (§77, frente A); norma citada só quando conferida nos relatórios da onda.',
    ordem: 9,
    ativo: true,
    licoes: [
      {
        id: 'dta-01-o-que-e-dta-zoonose',
        titulo: 'O que é DTA, o que é zoonose alimentar',
        ordem: 1,
        paragrafos: [
          'DTA é doença transmitida por alimento ou água contaminados — hoje também se fala em DTHA, incluindo a água no nome. Não é sinônimo de “comida estragada”: o alimento pode estar com aspecto, cheiro e sabor normais e ainda assim carregar o agente. Deterioração e contaminação são coisas diferentes, e é a contaminação que adoece.',
          'Zoonose é doença que circula entre animais e pessoas. Zoonose alimentar é a que chega à pessoa pelo alimento de origem animal — carne, leite, ovo, pescado — ou pela água e pelo ambiente contaminados a partir de animais. Nem toda DTA é zoonose: há agente que vem da mão do manipulador ou da água, sem animal no meio do caminho.',
          'Três ideias não se confundem. Segurança alimentar é acesso a comida suficiente. Inocuidade é o alimento não fazer mal — é o campo da RT. Defesa alimentar é proteger o alimento de adulteração intencional. Misturar os três termos enfraquece o relatório e a conversa com o cliente.',
          'Surto é quando dois ou mais casos se ligam à mesma fonte — mesmo alimento, mesmo local, mesmo evento. Um caso só já conta como surto quando a doença é rara ou grave, como o botulismo. Essa definição importa porque é ela que dispara a investigação: caso isolado comum se trata; casos ligados se investigam.',
          'Saúde única é a leitura de conjunto: saúde da pessoa, do animal e do ambiente são um sistema só. No Brasil, o tema tem até dia nacional e comitê interinstitucional próprios (Lei nº 14.792/2024 e Decreto nº 12.007/2024). Para a RT, saúde única não é slogan: é lembrar que a granja, a água, a praga e o manipulador fazem parte do mesmo risco que o produto final.',
        ],
      },
      {
        id: 'dta-02-agentes-e-reservatorios',
        titulo: 'Agentes prioritários e onde eles moram',
        ordem: 2,
        paragrafos: [
          'Cada agente tem um reservatório — o lugar onde ele vive e de onde sai para contaminar. Conhecer o reservatório diz onde controlar: não adianta reforçar a higienização da mesa se o agente entra todo dia pela água ou pela matéria-prima.',
          'Salmonella e Campylobacter moram no intestino de aves, suínos e bovinos e chegam à carcaça, ao ovo e ao leite pela contaminação fecal no abate, na ordenha e na manipulação. O controle mora na origem — biosseguridade e higiene de abate — e na cozinha: cocção completa e nada de contaminação cruzada entre cru e pronto.',
          'Listeria mora no ambiente úmido e frio: ralo, fresta de equipamento, câmara. Cresce devagar mesmo refrigerada e é grave para gestantes, idosos e pessoas imunocomprometidas. O controle é higienização que alcança o esconderijo, monitoramento ambiental e respeito ao prazo de validade — produto pronto para consumo é o alvo clássico.',
          'Staphylococcus aureus mora na pele e no nariz das pessoas; a toxina que ele produz no alimento mal conservado resiste ao calor. Shigella, vírus da hepatite A e norovírus chegam sobretudo pela mão de manipulador doente ou pela água contaminada — por isso manipulador com diarreia ou vômito não manipula, sem exceção.',
          'Brucelose e tuberculose bovina são zoonoses do leite cru e do contato com o animal doente: o controle é rebanho acompanhado em programa oficial e leite pasteurizado. Parasitas como Toxoplasma e os do pescado cru pedem cocção ou congelamento correto. Água contaminada traz ainda Giardia e Cryptosporidium, que resistem a desinfetante mal aplicado.',
          'A pergunta prática diante de qualquer agente é sempre a mesma: onde ele mora, como ele viaja até o alimento e qual barreira corta essa viagem. Quem responde às três sabe onde colocar o controle — e onde ele não adianta.',
        ],
      },
      {
        id: 'dta-03-surto-papel-da-rt',
        titulo: 'Suspeita de surto: o papel da RT',
        ordem: 3,
        paragrafos: [
          'Reclamação de doença depois de comer o produto do cliente não é assunto de balcão: é ocorrência sanitária. A primeira atitude é registrar o relato como ele foi feito — quem, quando, o que comeu, qual lote, quantas pessoas, quais sintomas relatados — sem transformar relato em diagnóstico.',
          'A RT não diagnostica pessoa. Diagnóstico é do serviço de saúde, e a investigação do surto é da vigilância epidemiológica e sanitária. O papel da RT é outro: preservar a evidência, conter o risco e comunicar quem investiga. Quem tenta “resolver sozinho” destrói a prova e atrasa a investigação.',
          'Preservar significa segregar e identificar o lote suspeito que ainda estiver no estoque, guardar amostra retida e embalagem quando houver, e não descartar sobra, registro nem nota. Amostra jogada fora e lote misturado são a investigação encerrada antes de começar.',
          'Comunicar significa avisar a vigilância sanitária e o serviço de inspeção do estabelecimento assim que a suspeita se sustenta — vários casos ligados, doença grave ou produto ainda em circulação. A comunicação é fato, risco e ação: o que se sabe, o que ainda não se sabe e o que já foi contido. Especulação não entra.',
          'Em paralelo, avalia-se o recolhimento: onde o lote foi, quanto ainda está no mercado e se o risco justifica recall. A decisão segue a norma de recolhimento vigente e é registrada — lote, destino, quantidade recolhida e destino final. Recall bem feito é rastreabilidade funcionando, não confissão de culpa.',
          'Do lado do animal, doença de notificação obrigatória segue a IN MAPA nº 50/2013: as categorias mais graves são de notificação imediata ao serviço veterinário oficial, em até 24 horas. Suspeita em animal do fornecedor também se comunica — não se espera a confirmação para avisar.',
        ],
      },
      {
        id: 'dta-04-agua-pragas-ambiente',
        titulo: 'Água, pragas e ambiente: as vias esquecidas',
        ordem: 4,
        paragrafos: [
          'Água é ingrediente, mesmo quando não aparece na receita: lava o alimento, faz o gelo, enxágua o equipamento. Água fora do padrão contamina tudo o que toca, todos os dias, sem deixar sinal visível. Por isso potabilidade é programa de autocontrole, não laudo guardado na gaveta.',
          'O padrão de potabilidade é o da Portaria GM/MS nº 888/2021: entre outros parâmetros, cloro residual livre mínimo de 0,2 mg/L, com valor máximo permitido de 5 mg/L, e ausência de Escherichia coli em 100 mL. Número cobrado do cliente é número conferido no texto vigente — manual antigo de vigilância da água não serve de régua.',
          'Praga é vetor: mosca, barata e roedor carregam agente do lixo, do esgoto e do entorno para dentro da área de manipulação. Controle integrado é vedação, tela, ralo protegido, resíduo bem manejado e armadilha monitorada com mapa e tendência — não é só aplicação de produto quando o bicho aparece.',
          'O entorno conta: resíduo e carcaça mal destinados atraem animal silvestre e doméstico para perto do estabelecimento, e enchente ou falta de água mudam o risco de um dia para o outro. Depois de evento extremo, a rotina é reavaliar água, estoque atingido e higienização antes de retomar a produção.',
          'Leptospirose é o exemplo clássico da via ambiental: urina de roedor, água e lama contaminadas. Ela não vem do alimento em si, mas do ambiente onde o alimento e as pessoas estão. Controlar roedor e água parada é, também, prevenir zoonose.',
        ],
      },
      {
        id: 'dta-05-amr-uso-racional',
        titulo: 'Resistência antimicrobiana e uso racional',
        ordem: 5,
        paragrafos: [
          'Resistência antimicrobiana — AMR, na sigla em inglês — é quando o microrganismo deixa de responder ao medicamento que antes o controlava. Cada uso desnecessário de antimicrobiano seleciona os resistentes: sobra quem o remédio não mata, e é esse que se multiplica e viaja pelo alimento, pela água e pelo ambiente.',
          'O problema é de saúde única: antimicrobiano usado no animal, na pessoa e descartado no ambiente pressiona o mesmo conjunto de microrganismos. Por isso o Brasil tem plano próprio para a agropecuária, o PAN-BR AGRO, em sua segunda etapa. A RT não precisa decorar o plano; precisa aplicar a lógica dele no cliente.',
          'Uso racional tem regras simples: antimicrobiano só com indicação e prescrição do médico-veterinário, na dose e no tempo prescritos, com registro de animal ou lote tratado e respeito ao período de carência antes de o leite ou a carne irem para o consumo. Carência é da bula do produto — ninguém encurta por conta própria.',
          'Antimicrobiano não compensa biosseguridade fraca nem higiene mal feita. Granja ou indústria que precisa tratar o tempo todo tem um problema de manejo, água, ambiente ou processo — e é esse problema que a RT aponta, em vez de normalizar o tratamento contínuo.',
          'Resíduo de medicamento no alimento e resistência são dois lados da mesma moeda: um é o remédio que sobrou no produto, o outro é o microrganismo que aprendeu a resistir. Registro de tratamento, carência cumprida e destino correto do leite ou do animal em tratamento protegem dos dois.',
        ],
      },
    ],
  },
  {
    id: 'treinamento-biosseguridade-salmonella-granjas',
    titulo: 'Biosseguridade e Salmonella em granjas de aves e suínos',
    descricao:
      'Barreiras e fluxo, água, ração, roedores e mortalidade, Salmonella na reprodução, no corte e na carcaça, vacinação, monitoramento e notificação, antimicrobianos proibidos e carência, e como auditar uma granja. Conteúdo próprio a partir da leitura da pós (§77, frente B); normas citadas com o status conferido nos relatórios da onda.',
    ordem: 10,
    ativo: true,
    licoes: [
      {
        id: 'bio-01-barreiras-e-fluxo',
        titulo: 'Barreiras e fluxo: quem entra, quem não entra',
        ordem: 1,
        paragrafos: [
          'Biosseguridade é o conjunto de barreiras que impede o agente de entrar na granja e, se entrar, de se espalhar. Não é um produto nem uma placa na porteira: é fluxo desenhado — de pessoas, veículos, animais, ração, equipamentos e resíduos — com regra para cada cruzamento.',
          'A barreira externa separa o mundo de fora do plantel: cerca e portão controlados, entrada única registrada, veículo que não entra sem necessidade e, quando entra, passa por limpeza e desinfecção. Visita só com motivo, registro e vestimenta da granja; quem esteve em outra granja ou com animal doente cumpre o vazio sanitário definido no plano antes de entrar.',
          'A barreira interna separa os lotes entre si: trabalhar do animal mais novo e sadio para o mais velho ou doente, não misturar lotes de idades diferentes, equipamento dedicado ou higienizado entre galpões e área hospitalar para o animal doente, longe do sadio.',
          'Limpeza e desinfecção entre lotes têm sequência e tempo: retirar cama e resíduo, lavar, desinfetar na concentração e no tempo do rótulo e respeitar o vazio sanitário antes de alojar o lote novo. Desinfetante sobre sujeira é dinheiro jogado fora — matéria orgânica inativa a maioria dos produtos.',
          'O plano de biosseguridade é documento vivo: responsável nomeado, regra escrita, registro de entrada, de limpeza e de ocorrência. Na auditoria, plano bonito sem registro vale pouco; o que prova a barreira é a rotina registrada, não a intenção declarada.',
          'Para estabelecimentos avícolas, o registro e os requisitos mínimos de biosseguridade têm base na IN MAPA nº 56/2007 e alterações. O detalhe exigido de cada categoria se confere no texto vigente antes de cobrar — requisito de matriz não é requisito de corte.',
        ],
      },
      {
        id: 'bio-02-agua-racao-roedores-mortalidade',
        titulo: 'Água, ração, roedores e mortalidade',
        ordem: 2,
        paragrafos: [
          'Água de bebida é via de entrada e de disseminação: fonte protegida, caixa fechada e higienizada, tratamento quando exigido e monitoramento registrado. Na norma de registro de estabelecimentos avícolas, a água de bebida pede cloro residual mínimo de 3 ppm ou tratamento alternativo comprovado, com análises microbiológicas (IN MAPA nº 56/2007, com a IN nº 18/2017).',
          'Ração também viaja: ingrediente contaminado, silo aberto a praga e caminhão que rodou várias granjas carregam agente de um lugar para outro. Origem conhecida, silo fechado e limpo, e fábrica de ração tratada como parte da biosseguridade — não como fornecedor qualquer.',
          'Roedor é reservatório e transporte ao mesmo tempo: come a ração, contamina com urina e fezes e carrega agente entre galpões. Controle é vedação de fresta, retirada de abrigo e de alimento exposto, armadilha ou isca monitorada com mapa e registro de consumo — índice subindo é não conformidade, não paisagem.',
          'Ave silvestre e inseto fazem o mesmo serviço por via aérea: tela íntegra, ração e água sem acesso de silvestre e resíduo que não atrai mosca. Entorno limpo, sem mato encostado no galpão e sem poça permanente, fecha o cerco.',
          'Mortalidade tem destino definido e diário: coleta frequente, compostagem bem conduzida ou outro destino previsto no plano, longe do plantel e sem atrair praga e animal silvestre. Carcaça esquecida no galpão ou jogada no entorno é fonte de agente e de problema com a vizinhança e com a inspeção.',
          'Cama reutilizada ou mal manejada concentra agente de um lote para o outro. O manejo da cama — umidade, tratamento entre lotes quando adotado e destino final — faz parte do plano e do registro, com a mesma seriedade da vacinação.',
        ],
      },
      {
        id: 'bio-03-salmonella-reproducao-corte-carcaca',
        titulo: 'Salmonella: reprodução, corte e carcaça são controles diferentes',
        ordem: 3,
        paragrafos: [
          'Salmonella não é um problema só. Os sorotipos de importância para a saúde pública, como Enteritidis e Typhimurium, são os que adoecem quem come; os de importância para a saúde animal, como Gallinarum e Pullorum, adoecem a ave. Saber qual sorotipo se procura diz qual controle faz sentido.',
          'A via de entrada clássica é vertical: matriz contaminada, ovo fértil, pinto já nascendo com o agente. Somam-se ração, ambiente, vetor e lote anterior mal limpo. Por isso o controle começa antes do galpão de corte — começa na reprodução e no incubatório.',
          'Na reprodução, o controle oficial é de certificação: estabelecimentos de reprodução são acompanhados e certificados quanto às salmoneloses, na base da IN SDA nº 78/2003 e alterações. Cobrar de granja de corte o certificado de matriz — ou o contrário — é erro de auditoria.',
          'No frango de corte e no abate sob inspeção federal, o controle é de monitoramento de lotes, na base da IN SDA nº 20/2016 e alterações: coleta antes do abate, resultado que acompanha o lote e decisão de abate conforme o achado. Lote positivo não é lote condenado automaticamente; é lote com destino e cuidado definidos na norma.',
          'Na carcaça, o controle é microbiológico de processo: em abatedouros sob inspeção federal, a IN SDA nº 60/2018 trata do controle microbiológico de carcaças suínas e bovinas, incluindo Salmonella. O resultado da carcaça lê a higiene do abate — e aponta de volta para a granja quando o problema se repete.',
          'Em suínos, o raciocínio é o mesmo: animal portador sem sintoma elimina o agente, o estresse do transporte e da espera aumenta a eliminação e a contaminação cruzada no abate faz o resto. Biosseguridade, jejum e manejo pré-abate e higiene de abate são elos da mesma corrente.',
        ],
      },
      {
        id: 'bio-04-vacinacao-monitoramento-notificacao',
        titulo: 'Vacinação, monitoramento e notificação',
        ordem: 4,
        paragrafos: [
          'Vacina é uma barreira entre várias, não substituto das outras. Programa vacinal faz sentido quando combina com a finalidade do plantel — matriz, postura, corte — e com o desafio da região, e só funciona com cadeia do frio respeitada, água de qualidade na aplicação e animal em condição de responder.',
          'O que a auditoria confere não é o esquema decorado: é o registro rastreável por lote — vacina, data, via, responsável — e a coerência entre programa, desafio e resultado. Registro vacinal falho transforma vacina aplicada em vacina não comprovada.',
          'Monitoramento é procurar o agente antes que ele apareça no produto: amostras de cama, suabes de ambiente, fundo de caixa de transporte de pintos, órgãos de aves mortas, conforme o programa de cada categoria. Amostra mal colhida, mal conservada ou mal identificada invalida o resultado — coleta e envio são competência, não favor.',
          'Resultado de monitoramento pede decisão registrada: lote isolado, reforço de limpeza, investigação de origem, ajuste de programa. Monitorar sem agir é só produzir papel; a tendência ao longo dos lotes é o que mostra se o controle funciona.',
          'Doença de notificação obrigatória não espera confirmação: a IN MAPA nº 50/2013 lista as doenças e os prazos, com notificação imediata, em até 24 horas, para as categorias mais graves — influenza aviária e doença de Newcastle estão nesse grupo. Suspeita se notifica ao serviço veterinário oficial e o plantel se isola enquanto se aguarda orientação.',
          'Mortalidade fora do padrão, queda de postura ou de consumo e sinal nervoso ou respiratório em várias aves são gatilhos de investigação, não de espera. Quem notifica cedo protege o próprio plantel e o da região; quem esconde, espalha.',
        ],
      },
      {
        id: 'bio-05-antimicrobianos-e-auditoria',
        titulo: 'Antimicrobianos proibidos, carência e auditoria de granja',
        ordem: 5,
        paragrafos: [
          'Antimicrobiano em granja tem três usos que não se misturam: tratar animal doente, prevenir em situação definida e promover crescimento. O terceiro uso vem sendo proibido no Brasil para vários princípios ativos, em etapas — a colistina como melhorador foi proibida em 2016 e tilosina, lincomicina e tiamulina em 2020, e há portarias mais recentes reservando antimicrobianos importantes para a medicina humana.',
          'A lista de proibidos muda e tem prazo de adequação: antes de afirmar que um produto está proibido ou liberado, conferir a lista oficial vigente do MAPA e o texto da portaria correspondente. Nome de princípio ativo decorado de curso antigo não é fonte — a conferência é parte do trabalho da RT e do auditor.',
          'Uso terapêutico continua permitido e necessário, com prescrição do médico-veterinário, registro de lote tratado, dose, duração e período de carência cumprido antes do abate ou da coleta de ovos. Animal ou ovo em carência não vai para o consumo, sem exceção negociável.',
          'Auditar granja é conferir barreira com evidência: plano de biosseguridade, registro de entrada de pessoas e veículos, monitoramento de água, mapa de roedores, destino de mortalidade, registro vacinal e de tratamentos, resultados de monitoramento de Salmonella e destino dado a cada achado. Achado sem evidência é opinião; evidência sem achado registrado é visita perdida.',
          'A não conformidade se gradua pelo risco de introdução e disseminação do agente, não pela facilidade de corrigir. Porta sem vedação em galpão de matriz pesa mais que pintura descascada em escritório — e o plano de ação segue essa ordem, com responsável e prazo para cada item.',
          'Fecha a auditoria a conversa de devolutiva: o que está conforme, o que precisa corrigir e em que ordem, e o que será conferido na próxima visita. Auditoria que só entrega lista de defeitos não muda a granja; auditoria que prioriza e acompanha, muda.',
        ],
      },
    ],
  },
  {
    id: 'treinamento-bem-estar-transporte-abate',
    titulo: 'Bem-estar animal no transporte e no abate',
    descricao:
      'Indicadores baseados no animal, manejo pré-abate, transporte, insensibilização e sinais de inconsciência, registros e não conformidades. Conteúdo próprio a partir da leitura da pós (§77, frente B); nenhum parâmetro legal é afirmado sem fonte conferida — a Portaria nº 1.280/2025 é consulta pública, não norma vigente.',
    ordem: 11,
    ativo: true,
    licoes: [
      {
        id: 'bea-01-indicadores-no-animal',
        titulo: 'Bem-estar se mede no animal',
        ordem: 1,
        paragrafos: [
          'Bem-estar animal não se avalia pela intenção de quem cria, e sim pelo estado do animal. A pergunta certa não é “a instalação é boa?”, e sim “como o animal está nela?” — comportamento, saúde, lesão e mortalidade respondem.',
          'Indicador baseado no animal é o que se lê no corpo e no comportamento: escore de locomoção, lesão de pele e de casco, condição corporal, sujeira, respiração ofegante, vocalização, medo de pessoa, animal caído ou que não levanta. Indicador de ambiente e de manejo — espaço, cama, ventilação, rotina — explica o porquê do que o animal mostra.',
          'Os dois tipos andam juntos: só ambiente vira checklist de obra; só animal, sem causa, vira constatação sem correção. A avaliação registra indicador, limite aceito no plano da unidade e ação corretiva quando o limite estoura — sem limite e sem ação, medir é só anotar.',
          'Estresse não é abstração: tem fisiologia, altera comportamento e aparece na carne como defeito de qualidade — carne escura de animal exausto, carne pálida e exsudativa de suíno estressado no pré-abate. Bem-estar e qualidade do produto são o mesmo manejo visto de dois lados.',
          'Para granjas suínas comerciais, as boas práticas e o bem-estar têm norma própria vigente, a IN MAPA nº 113/2020, com prazos progressivos de adequação. Prazo específico só se cobra conferido no texto vigente — decorar data de slide é como se cobra errado.',
        ],
      },
      {
        id: 'bea-02-manejo-pre-abate',
        titulo: 'Manejo pré-abate: do curral à espera',
        ordem: 2,
        paragrafos: [
          'O pré-abate começa na granja: jejum de ração no tempo definido para a espécie, água disponível, apanha e embarque calmos. Jejune curto demais contamina a carcaça; longo demais esgota o animal e derruba a qualidade da carne.',
          'Mover animal é técnica: zona de fuga e ponto de balanço explicam por que o animal anda para onde anda. Grito, choque repetido e pancada não aceleram o fluxo — geram animal machucado, caído e com medo, e lesão que depois aparece como condenação e perda.',
          'Animal inapto não viaja: caído, fraturado, em trabalho de parto, muito doente ou incapaz de se manter em pé não é embarcado para abate comum. A decisão sobre o animal inapto é registrada e segue a norma vigente e a orientação do serviço oficial — nunca o empurrão para dentro do caminhão.',
          'Na chegada ao abatedouro, desembarque sem pressa e sem queda, inspeção ante-mortem e espera em local com água, sombra ou ventilação conforme a espécie e o tempo de espera. Misturar lotes estranhos na espera gera briga e lesão, sobretudo em suínos.',
          'Descanso e dieta hídrica antes do abate repõem o glicogênio muscular e reduzem contaminação: é bem-estar e é qualidade de carne ao mesmo tempo. Espera mal conduzida desfaz, em horas, o cuidado de meses de criação.',
          'O manejo pré-abate e o abate humanitário têm norma vigente própria, a Portaria SDA/MAPA nº 365/2021, com alterações posteriores. O detalhe exigido de cada espécie e etapa se confere no texto consolidado antes de virar não conformidade.',
        ],
      },
      {
        id: 'bea-03-transporte',
        titulo: 'Transporte: a etapa mais subestimada',
        ordem: 3,
        paragrafos: [
          'Transporte concentra risco: embarque, densidade, ventilação, temperatura, tempo de viagem, qualidade da estrada e desembarque. Animal que sai bem da granja pode chegar machucado, exausto ou morto se qualquer elo falhar — e mortalidade no transporte é indicador, não fatalidade.',
          'O veículo de transporte de animais de produção tem requisitos próprios de construção e uso, tratados na Resolução CONTRAN nº 791/2020. Piso antiderrapante, ventilação, divisórias e estado de conservação não são detalhe de frota: são condição de bem-estar e de segurança da carga viva.',
          'Densidade e tempo de viagem têm limite que depende de espécie, categoria, distância e clima. Número de lotação ou de horas só se afirma com a norma vigente e o plano da operação na mão — parâmetro de manual antigo ou de outro país não vira exigência por repetição.',
          'Atenção a um erro comum: a Portaria SDA/MAPA nº 1.280/2025, sobre bem-estar no transporte, é minuta em consulta pública — não é norma vigente e não fundamenta não conformidade. Ela serve para acompanhar para onde a regra caminha; cobrar como lei o que ainda é proposta é erro técnico e jurídico.',
          'Registro de transporte fecha o ciclo: origem, lote, horário de embarque e chegada, mortalidade e lesão na chegada, ocorrências no caminho. Sem registro, o problema do transporte nunca volta para quem pode corrigi-lo — granja, transportador ou abatedouro.',
        ],
      },
      {
        id: 'bea-04-insensibilizacao',
        titulo: 'Insensibilização e sinais de inconsciência',
        ordem: 4,
        paragrafos: [
          'Insensibilizar é tornar o animal inconsciente e insensível à dor antes da sangria, e manter esse estado até a morte. Método, equipamento e parâmetro são os definidos para cada espécie na norma vigente de abate humanitário — a Portaria SDA/MAPA nº 365/2021 e suas alterações — e no plano de autocontrole do estabelecimento.',
          'Equipamento de insensibilização tem manutenção e reserva: aparelho que falha sem substituto à mão vira animal consciente na sangria. Calibração, limpeza e teste de funcionamento fazem parte da rotina registrada, não do improviso do dia.',
          'Inconsciência se confere no animal, sinal a sinal: ausência de reflexo de córnea e de piscar, ausência de respiração rítmica, mandíbula relaxada e língua solta, ausência de vocalização e de tentativa de se levantar. Um sinal de consciência presente é ordem de reinsensibilizar imediatamente, antes de qualquer outra etapa.',
          'O tempo entre insensibilização e sangria importa: demorar devolve consciência ao animal. Fluxo da linha, treinamento de quem insensibiliza e de quem sangra e monitoramento registrado dos sinais são o que separa o abate humanitário do abate apenas rápido.',
          'Quem trabalha na insensibilização precisa de treinamento específico e reciclagem, com registro. É a função de maior responsabilidade ética da planta — e a que menos aceita rotatividade sem preparo.',
        ],
      },
      {
        id: 'bea-05-registros-e-nc',
        titulo: 'Registros e não conformidades de bem-estar',
        ordem: 5,
        paragrafos: [
          'Bem-estar sem registro é discurso. Os registros mínimos da operação contam a história: mortalidade e lesão no transporte e na espera, animais inaptos e destino dado, monitoramento da insensibilização e dos sinais de inconsciência, manutenção do equipamento e treinamento da equipe.',
          'Não conformidade de bem-estar se trata como qualquer outra: descreve-se o fato observado no animal ou na operação, gradua-se pela gravidade, define-se ação corretiva com responsável e prazo e verifica-se se resolveu. Animal consciente na sangria e animal inapto embarcado são gravidade máxima, com correção imediata.',
          'Indicador repetido é sistema falando: lesão de embarque toda semana é rampa, equipe ou horário; mortalidade de transporte em dia quente é densidade, ventilação ou rota. Tratar cada ocorrência como acidente isolado é perder a causa que se repete.',
          'Esquema privado de bem-estar, quando o cliente contrata um, vale na versão vigente do dono do esquema — requisito de esquema não se copia de memória nem se mistura com a norma oficial. A auditoria separa o que é lei, o que é contrato e o que é boa prática recomendada.',
          'Na dúvida sobre um parâmetro — densidade, tempo, método — a conduta é conferir a norma vigente consolidada e registrar a fonte da decisão. Bem-estar cobrado com número inventado perde credibilidade; cobrado com fonte, vira melhoria real para o animal e para a operação.',
        ],
      },
    ],
  },
  {
    id: 'treinamento-mastite-ordenha-leite-cru',
    titulo: 'Mastite, ordenha e qualidade do leite cru',
    descricao:
      'Mastite contagiosa e ambiental, rotina de ordenha, CCS e CPP em média geométrica, tratamento, carência e destino do leite, com as IN MAPA nº 76/2018 e nº 77/2018 como referência vigente. Conteúdo próprio a partir da leitura da pós (§77, frente C); parâmetros citados são só os já usados no módulo de ovos e leite.',
    ordem: 12,
    ativo: true,
    licoes: [
      {
        id: 'mast-01-contagiosa-x-ambiental',
        titulo: 'Mastite contagiosa × ambiental: diagnósticos diferentes',
        ordem: 1,
        paragrafos: [
          'Mastite é inflamação da glândula mamária, quase sempre por infecção. Ela aparece de dois jeitos: clínica, com grumo, leite alterado, quarto inchado ou vaca doente; e subclínica, sem sinal visível no leite, mas com célula somática alta e produção caindo. A subclínica é a que mais custa, porque trabalha escondida.',
          'A contagiosa se transmite de vaca para vaca, principalmente na ordenha — pela teteira, pela mão do ordenhador, pelo pano compartilhado. Agentes clássicos são Staphylococcus aureus e Streptococcus agalactiae. O controle mora na ordenha: higiene, ordem de ordenha, segregação das infectadas e decisão sobre vaca crônica.',
          'A ambiental vem do ambiente entre ordenhas: cama úmida e suja, barro, água parada, teto sujo na hora de ordenhar. Coliformes e Streptococcus uberis são exemplos típicos. O controle mora fora da sala de ordenha: cama seca, ambiente limpo e pré-dipping bem feito.',
          'Confundir as duas é gastar no lugar errado: trocar o produto de pré-dipping não resolve contagiosa que viaja na teteira, e segregar vaca não resolve ambiental que nasce na cama. A cultura microbiológica do leite do quarto é o exame que diz qual agente — e, portanto, qual estratégia.',
          'Diagnóstico se faz em camadas: caneca de fundo escuro todo dia lê a clínica; CMT tria a subclínica na fazenda; CCS individual e do tanque monitora o rebanho; cultura decide tratamento e secagem. Nenhum teste isolado fecha conduta — o conjunto, repetido no tempo, é que orienta.',
        ],
      },
      {
        id: 'mast-02-rotina-de-ordenha',
        titulo: 'Rotina de ordenha que protege o leite',
        ordem: 2,
        paragrafos: [
          'Ordenha boa é rotina igual todo dia, na mesma ordem: conduzir as vacas com calma, testar os primeiros jatos na caneca de fundo escuro, pré-dipping com tempo de contato, secagem com papel individual, colocação da unidade sem entrada de ar, retirada no momento certo e pós-dipping cobrindo o teto.',
          'A ordem de ordenha protege o rebanho: primeiro as sadias e de primeira lactação, por último as com mastite ou em tratamento — ou unidade separada para elas. Ordenhar a doente antes espalha o agente contagioso pelas teteiras e pelas mãos para o rebanho inteiro.',
          'Depois da ordenha, comida no cocho: o esfíncter do teto fica aberto um tempo, e a vaca que deita logo em seguida expõe o canal à cama. Manter a vaca em pé comendo até o esfíncter fechar é uma das medidas mais baratas contra mastite ambiental.',
          'Equipamento mal regulado machuca teto e ordenha mal: vácuo, pulsação, teteira gasta e manutenção vencida viram lesão de ponta de teto e leite residual — porta aberta para infecção. Manutenção programada e troca de teteira no prazo do fabricante fazem parte do controle de mastite.',
          'Higiene do equipamento e resfriamento rápido decidem a contagem bacteriana do leite: é na ordenha e no tanque que a CPP nasce ou morre. Leite morno parado é incubadora; tanque funcionando e coleta no prazo são parte do programa de qualidade, não logística.',
          'Leite de quarto mastítico ou de vaca em tratamento não vai para o tanque: vai para descarte registrado, em recipiente identificado. Misturar “só um pouco” contamina o tanque inteiro e transforma problema de uma vaca em problema do rebanho e do laticínio.',
        ],
      },
      {
        id: 'mast-03-ccs-cpp-media-geometrica',
        titulo: 'CCS, CPP e a média geométrica',
        ordem: 3,
        paragrafos: [
          'CCS — contagem de células somáticas — mede inflamação do úbere: célula alta é mastite subclínica no rebanho, mesmo sem sinal no leite. CPP — contagem padrão em placas, a antiga CBT — mede higiene do processo: ordenha, equipamento e resfriamento. CCS alta fala da vaca; CPP alta fala da rotina.',
          'Os parâmetros legais do leite cru refrigerado são os da IN MAPA nº 76/2018: CPP de até 300.000 UFC/mL e CCS de até 500.000 CS/mL, acompanhadas em média geométrica trimestral. O leite tipo A é mais exigente: 10.000 UFC/mL e 400.000 CS/mL. Número cobrado é número conferido no texto vigente.',
          'Média geométrica trimestral significa que um mês ruim não condena e um mês bom não absolve: o que vale é a tendência do trimestre. Para a RT, isso muda a conversa com o produtor — não se reage a uma coleta isolada, reage-se à curva subindo.',
          'Meta de gestão não é limite legal: CCS de 200 mil células/mL é meta de qualidade e limiar de mastite subclínica individual, não o limite do tanque. Painel bom tem dois semáforos — o legal, que decide o destino do leite, e o de gestão, que orienta o plano de melhoria.',
          'CCS alta também derruba o rendimento industrial: menos caseína útil, pior coagulação, queijo rendendo menos. Qualidade do leite cru não é só sanidade — é dinheiro do produtor e do laticínio, e é assim que a conversa sobre mastite ganha atenção de quem paga a conta.',
        ],
      },
      {
        id: 'mast-04-tratamento-carencia-destino',
        titulo: 'Tratamento, carência e destino do leite',
        ordem: 4,
        paragrafos: [
          'Tratar mastite é decisão veterinária, com agente conhecido quando possível: cultura antes do tratamento evita antibiótico no escuro e constrói o histórico que orienta a próxima decisão. Tratamento repetido sem cultura e sem registro é seleção de resistência e de vaca crônica.',
          'Todo tratamento gera três registros inseparáveis: animal e quarto tratados, produto, dose e datas; período de carência da bula; e data de liberação do leite. Sem esse trio, ninguém sabe quando o leite volta ao tanque — e leite em carência no tanque é resíduo de medicamento no alimento.',
          'Durante o tratamento e a carência, o leite é descartado com destino registrado e a vaca é identificada de forma visível para qualquer ordenhador — marca, lista na sala de ordenha, ordem de ordenha por último. Sistema que depende da memória de uma pessoa falha no primeiro dia de folga dela.',
          'A secagem é o momento estratégico do controle: terapia de vaca seca clássica, em todos os quartos, ou seletiva, guiada por CCS histórica, histórico clínico e cultura. A tendência atual é seletiva em rebanho de CCS baixa e bem registrado, por uso racional de antimicrobiano; em rebanho de CCS alta e sem registro confiável, seletiva vira risco.',
          'Vaca crônica, com mastite que volta sempre e CCS permanentemente alta, é fonte de agente contagioso e de célula somática para o tanque. Segregação definitiva ou descarte do animal, decidido com número na mão, protege o rebanho — manter a crônica ordenhando junto é decisão também, só que com custo escondido.',
          'Resíduo de antibiótico no leite quebra a fermentação dos derivados e a segurança do consumidor ao mesmo tempo. Por isso a recepção do leite cru inclui análise de resíduos: tanque reprovado volta para a origem do problema, que quase sempre é registro e carência mal cumpridos.',
        ],
      },
      {
        id: 'mast-05-in76-in77-referencia',
        titulo: 'IN 76/2018 e IN 77/2018: a referência vigente',
        ordem: 5,
        paragrafos: [
          'Duas instruções normativas organizam o leite cru no Brasil: a IN MAPA nº 76/2018, de identidade e qualidade do leite cru refrigerado, pasteurizado e tipo A; e a IN MAPA nº 77/2018, de produção, acondicionamento, conservação, transporte e recepção do leite cru, incluindo boas práticas agropecuárias e plano de qualificação de fornecedores.',
          'Material antigo de curso pode citar a IN nº 62/2011: ela foi revogada pela IN nº 77/2018. Parâmetro, prazo ou exigência vindos de norma revogada não se cobram de produtor nem de laticínio — conferência de vigência vem antes da cobrança, sempre.',
          'O plano de qualificação de fornecedores é onde a RT do laticínio trabalha a origem: visita à propriedade, boas práticas de ordenha, água, medicamentos e carência, registros e plano de ação para quem está fora do padrão. Leite bom não se faz na recepção; na recepção ele só se confere.',
          'Na recepção, o conjunto de conferências lê a história do tanque: temperatura, testes de plataforma como o alizarol, acidez, volume e fornecedor identificado. Resultado fora do padrão gera decisão registrada sobre aquele leite e comunicação ao fornecedor — não ajuste silencioso na plataforma.',
          'Fornecedor reincidente fora do padrão pede plano de ação na propriedade, com prazo e acompanhamento, conforme a norma vigente. Interrupção de coleta e outras consequências seguem o texto consolidado da IN nº 77/2018 conferido artigo a artigo — consequência legal não se afirma de memória.',
          'A regra que fecha o módulo: parâmetro legal se cobra com a norma na mão, meta de gestão se persegue com plano, e os dois nunca se misturam na mesma frase para o produtor.',
        ],
      },
    ],
  },
  {
    id: 'treinamento-gestao-lideranca-extensao-rt',
    titulo: 'Gestão, liderança e extensão para a RT consultora',
    descricao:
      'Visita consultiva e escuta, reunião e feedback, treinamento da equipe do cliente com andragogia, priorização GUT, plano 5W2H e PDCA, indicadores da consultoria e riscos do estabelecimento. Conteúdo próprio a partir da leitura do MBA (§77, frente D).',
    ordem: 13,
    ativo: true,
    licoes: [
      {
        id: 'gest-01-visita-consultiva-escuta',
        titulo: 'Visita consultiva: escutar antes de corrigir',
        ordem: 1,
        paragrafos: [
          'A RT consultora entra num estabelecimento onde o dono é, ao mesmo tempo, proprietário, gestor e manipulador — e onde ela não tem autoridade hierárquica nenhuma. O que move esse cliente não é cargo: é confiança construída visita a visita.',
          'O método vem da extensão rural participativa: em vez do modelo clássico, em que o técnico detém o conhecimento e o produtor só recebe, o modelo contemporâneo coloca a consultora como mediadora — diálogo, decisão conjunta e valorização da experiência de quem vive aquela rotina todos os dias.',
          'Escuta ativa é técnica, não simpatia: presença, não interromper, pergunta aberta, parafrasear o que foi dito para confirmar entendimento. Quem escuta descobre por que a não conformidade existe — falta de gente, de dinheiro, de entendimento ou de prioridade — e cada causa pede uma correção diferente.',
          'Diagnóstico conjunto fecha a visita: o que foi visto, o que é risco sanitário imediato, o que é melhoria programável e o que o cliente consegue fazer primeiro. Lista de defeitos sem ordem e sem conversa vira papel guardado; plano combinado vira ação.',
          'Uma distinção protege o posicionamento: assistência técnica e extensão rural pública, da Lei nº 12.188/2010, é política para agricultura familiar, com beneficiário e gratuidade definidos. O serviço da RT é consultoria privada — o método participativo transfere inteiro, o enquadramento jurídico não.',
          'Liderança, nesse contexto, é influenciar pessoas para um objetivo comum sem mandar em ninguém. Estilo participativo e situacional — adaptar direção e apoio à maturidade da pessoa naquela tarefa — é o que funciona sem cargo; o tom direto e imediato fica reservado ao risco sanitário iminente.',
        ],
      },
      {
        id: 'gest-02-reuniao-e-feedback',
        titulo: 'Reunião e feedback que mudam comportamento',
        ordem: 2,
        paragrafos: [
          'Reunião boa tem pauta curta, hora de começar e de terminar e ata com decisão, responsável e prazo. Reunião sem ata é conversa; conversa sem responsável é desejo. O registro da reunião é o que permite cobrar na visita seguinte sem depender da memória de ninguém.',
          'Feedback eficaz fala do comportamento, não da pessoa: descreve o fato observado, o efeito dele no produto ou no risco e combina a conduta esperada da próxima vez. “A higienização das mãos não foi feita na troca de lote” corrige; “você é relaxado” só cria defesa.',
          'Assertividade é o meio-termo entre passivo e agressivo: direto e respeitoso, em linguagem de “eu observo” e “nós combinamos”, sem generalizar e sem trazer o passado inteiro para a conversa. Quem recebe feedback também tem técnica: ouvir sem interromper, confirmar entendimento e combinar o próximo passo.',
          'Feedforward troca o foco: em vez de dissecar o erro passado, pede-se sugestão para a próxima vez — “como fazemos para a troca de lote não pular a higienização?”. Pergunta específica e tom positivo geram solução de quem executa, que é quem vai sustentar a mudança.',
          'Conflito se trata separando pessoa de problema: interesses de cada lado na mesa, opções de ganho mútuo e critério objetivo para decidir — norma, risco, custo. Mediação não é vencer a discussão; é sair dela com decisão que os dois lados cumprem.',
          'Reclamação de cliente segue o mesmo roteiro: ouvir sem interromper, demonstrar compreensão, assumir a responsabilidade institucional, apresentar plano de ação e acompanhar até resolver. Culpar o cliente ou ignorar a reclamação são os dois erros que transformam problema pequeno em perda de contrato.',
        ],
      },
      {
        id: 'gest-03-treinamento-equipe-andragogia',
        titulo: 'Treinar a equipe do cliente: andragogia na prática',
        ordem: 3,
        paragrafos: [
          'Adulto aprende diferente de criança: constrói a partir da experiência que já tem, precisa que o tema faça sentido e resolva um problema real, quer objetivo claro e aplicação imediata. Isso é andragogia — e é o desenho de todo treinamento de manipulador que funciona.',
          'Treinamento começa pelo diagnóstico: o que a equipe já sabe, onde o processo falha e qual comportamento precisa mudar. Treinar BPF genérica para quem já domina BPF e falha no registro é gastar a hora de treinamento no lugar errado.',
          'A aula boa alterna explicação curta, exemplo concreto daquela unidade e prática supervisionada: demonstrar a higienização das mãos, fazer junto, observar fazendo sozinho. Metodologia ativa não é dinâmica de grupo decorativa; é o aluno executando a tarefa real com correção na hora.',
          'Objetivo de treinamento é mensurável: ao final, cada participante executa o procedimento, preenche o registro e sabe o que fazer quando algo sai do padrão. Presença assinada comprova que a pessoa estava lá; avaliação de eficácia — observação posterior na rotina — comprova que aprendeu.',
          'Matriz de competência organiza quem sabe o quê: tarefa crítica por pessoa treinada, data, reciclagem prevista. Quando só uma pessoa sabe executar e registrar uma tarefa crítica, o processo depende da pessoa — e processo que depende de pessoa é risco, não processo.',
          'Integração de funcionário novo é a fase de maior retorno: apresentar a unidade, o fluxo, as regras de higiene e o porquê de cada uma antes do primeiro turno sozinho. Quem entra sem integração aprende o atalho errado com o colega e o atalho vira cultura.',
        ],
      },
      {
        id: 'gest-04-gut-5w2h-pdca',
        titulo: 'Priorizar com GUT, planejar com 5W2H, melhorar com PDCA',
        ordem: 4,
        paragrafos: [
          'Cliente com vinte não conformidades não corrige vinte coisas ao mesmo tempo. A matriz GUT prioriza: cada problema recebe nota de Gravidade, Urgência e Tendência — o quanto piora se nada for feito — e o produto das três ordena a fila. Risco sanitário grave e crescente vai primeiro; item cosmético espera.',
          'Priorizado o problema, o plano de ação usa o 5W2H: o quê será feito, por quê, onde, quando, quem faz, como faz e quanto custa. Plano sem responsável, sem prazo ou sem custo estimado é intenção — e intenção não fecha não conformidade.',
          'O PDCA dá o ciclo: Planejar com problema bem definido, causa raiz investigada — os cinco porquês e o diagrama de causa e efeito por método, máquina, material, mão de obra, meio ambiente e medição — e objetivo claro; Fazer em escala pequena, como piloto; Checar comparando antes e depois com dado; Agir padronizando o que funcionou em POP e treinando a equipe.',
          'Começar por problema pequeno e bem delimitado é estratégia, não timidez: vitória rápida e medida convence o cliente de que o método funciona e financia, em confiança, o problema maior seguinte. Projeto que tenta resolver a unidade inteira de uma vez costuma não resolver nada por completo.',
          'Causa raiz separa sintoma de origem: registro de temperatura em branco pode ser termômetro quebrado, horário impossível, falta de responsável ou falta de entendimento do porquê. Cada causa tem uma ação corretiva diferente — e cobrar assinatura sem tratar a causa só produz registro preenchido de memória.',
          'Fecha o ciclo a verificação de eficácia: depois do prazo, conferir se o problema voltou. Voltou, a ação não resolveu e o ciclo recomeça com causa nova; não voltou, o padrão novo entra no POP e na rotina de monitoramento.',
        ],
      },
      {
        id: 'gest-05-indicadores-e-riscos',
        titulo: 'Indicadores da consultoria e riscos do estabelecimento',
        ordem: 5,
        paragrafos: [
          'Indicador é medida quantitativa de um processo; KPI é o indicador ligado ao objetivo. Para a consultoria, os indicadores contam duas histórias: a do cliente — não conformidades abertas e vencidas, reincidência, treinamentos em dia, registros completos — e a da própria consultoria — horas por cliente, prazo de entrega, receita recorrente e custo de deslocamento.',
          'Indicador bom tem fonte, periodicidade e meta definidos, e cabe num painel que se lê em minutos. Painel com quarenta números ninguém lê; meia dúzia de indicadores certos, revisados todo mês, orienta decisão. Meta de indicador é definida pela consultora com o cliente — meta de exemplo de slide não é norma nem promessa.',
          'Risco do estabelecimento se mapeia por famílias: produção e biológico — clima, praga, doença, água; mercado e preço; financeiro e crédito; logístico; regulatório — norma nova, licença, inspeção; ambiental; pessoas e sucessão. Dentro e fora da porteira, cada família tem um instrumento de tratamento.',
          'Tratar risco é escolher entre evitar, reduzir, transferir ou aceitar — com monitoramento e revisão periódica. Seguro rural e instrumentos como Proagro e subvenção ao prêmio existem para transferir parte do risco de produção; percentual, limite e cultura coberta mudam a cada ano agrícola e se conferem na fonte oficial antes de orientar o cliente.',
          'Risco de integridade também entra no mapa da consultora e da auditora: conflito de interesse, presente e benefício, vazamento de informação do cliente e decisão sem registro. Regra clara antes da situação — o que se aceita, o que se recusa e o que se registra — protege a profissional e o trabalho.',
          'Sucessão familiar atravessa agroindústria e cooperativa: família, propriedade e gestão se sobrepõem, e herdeiro não é automaticamente gestor. A consultora que percebe o tema cedo ajuda a separar papéis e profissionalizar a gestão — conversa delicada, feita com escuta e sem tomar partido.',
        ],
      },
    ],
  },
  {
    id: 'treinamento-reextracao-pos-pratica',
    titulo: 'Da pós para a prática: PAC pequeno porte, defesa, granja e bem-estar medido',
    descricao:
      'Síntese da reextração §77b dos arquivos da pós: autocontrole proporcional ao pequeno porte, recebimento e defesa de auto de infração, dossiê GRSC e antimicrobianos por lote, e como medir bem-estar sem inventar limite.',
    ordem: 14,
    ativo: true,
    licoes: [
      {
        id: 'posb-01-pac-pequeno-porte',
        titulo: 'PAC proporcional: quatro blocos que cobrem os elementos',
        ordem: 1,
        paragrafos: [
          'Pequeno estabelecimento não precisa de quinze pastas para ter autocontrole: precisa dos mesmos elementos organizados em quatro blocos — estrutura e instalações; higiene e conduta; processo e produto; verificação, rastreabilidade e recall. Agrupar é simplificar a forma, nunca dispensar o elemento.',
          'Cada bloco tem ficha-modelo curta: o que se faz, quem faz, com que frequência, onde registra e o que acontece no desvio. Ficha que ninguém preenche é pior que ficha curta preenchida todo dia.',
          'O modo simplificado se declara no cliente e se revisa quando ele cresce: porte, volume e risco mudaram, o programa acompanha. Simplificação é proporcionalidade documentada, não informalidade.',
        ],
      },
      {
        id: 'posb-02-auto-infracao',
        titulo: 'Chegou um auto de infração: receber, analisar, defender',
        ordem: 2,
        paragrafos: [
          'No dia do recebimento: conferir órgão, fundamento, fato, prazo impresso e canal de protocolo; escanear tudo; registrar quem recebeu e quando. Ciência de recebimento não é confissão do fato.',
          'Prazo de defesa é o do auto e da norma daquele órgão — MAPA, vigilância e SIM/SIE têm ritos próprios. Conferir na fonte oficial e criar alerta na metade do prazo, nunca confiar na memória.',
          'A defesa junta fato, norma vigente na data do fato e evidência numerada; corrigir o problema de imediato, com registro, demonstra controle e não confessa a infração. Roteiro completo no modelo defesa-auto-infracao.',
        ],
      },
      {
        id: 'posb-03-grsc-antimicrobianos',
        titulo: 'Granja certificada e antimicrobiano por lote',
        ordem: 3,
        paragrafos: [
          'A certificação GRSC (Portaria SDA/MAPA nº 1.358/2025, vigente no monitor) se sustenta em evidência organizada: biosseguridade, água com laudo válido, contingência, vacinação e indicadores. O sistema registra e alerta vencimento; quem certifica é o serviço oficial.',
          'Antimicrobiano se registra por lote: produto, princípio ativo, motivo, responsável, início/fim e carência, com data de liberação calculada. Registro não é prescrição: dose e indicação são do médico-veterinário responsável pelo lote.',
          'Uso como melhorador de desempenho de substâncias proibidas é infração, não manejo: a lista vigente se confere na fonte oficial antes de orientar o cliente, porque ela muda por portaria.',
        ],
      },
      {
        id: 'posb-04-medir-bem-estar',
        titulo: 'Medir bem-estar sem inventar limite',
        ordem: 4,
        paragrafos: [
          'Indicador de bem-estar bom é observável e repetível: claudicação e pododermatite por amostragem, uso do enriquecimento, distância de fuga, comportamento na ordenha, microambiente da maternidade em vários pontos.',
          'Cada indicador declara tipo de limiar: legal (com norma e fonte), boa prática ou alerta interno. Número de artigo científico ou de esquema privado nunca vira limite legal na cobrança ao cliente.',
          'Cortisol isolado não conclui bem-estar, e sensor sem validação no local é dado, não evidência. Medir serve para decidir manejo, não para enfeitar relatório.',
          'Consulta pública não é norma vigente: a Portaria SDA/MAPA nº 1.280/2025 se acompanha no monitor e nunca fundamenta não conformidade enquanto não vigorar.',
        ],
      },
      {
        id: 'posb-05-ler-norma-sem-armadilha',
        titulo: 'Ler norma e material de curso sem cair em armadilha',
        ordem: 5,
        paragrafos: [
          'Material de curso envelhece: alegação nutricional ancorada em resolução revogada, manual estadual citando norma antiga e erro de digitação de lei aparecem em apostila boa. Afirmação de apostila só vira fato com fonte oficial e data.',
          'Antes de usar um número: qual norma, qual artigo, está vigente, vale para esta jurisdição e este porte? Sem as quatro respostas, o número fica em quarentena — registrado como a conferir, nunca cobrado.',
          'Estrutura de manual antigo pode ser aproveitada; parâmetro antigo, não. Separar o esqueleto do conteúdo é o que permite aprender com material velho sem propagar regra morta.',
        ],
      },
    ],
  },
];
