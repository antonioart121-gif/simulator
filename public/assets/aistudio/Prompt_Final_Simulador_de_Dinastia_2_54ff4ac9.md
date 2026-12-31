# Simulador de Dinastia Medieval: prompt final para o Google AI Studio

## Como usar

1. No Google AI Studio, abre o modo **Build** e escolhe aplicação **Web**.
2. Anexa o mapa de Nthoune e, se quiseres, a referência visual das vilas. Cola o **Prompt principal** completo. Ele descreve o jogo todo, mas manda construir só os Marcos 1 e 2.
3. Testa o jogo. Corrige o que falhar antes de avançar.
4. Cola os prompts seguintes por ordem, dois marcos de cada vez.
5. No fim de cada par, sincroniza com o GitHub ou descarrega o ZIP como cópia de segurança.

Não peças o jogo inteiro de uma só vez: é demasiado grande e o resultado tende a ser um protótipo superficial.

---

## PROMPT PRINCIPAL

```text
És o programador principal e o designer técnico de um videojogo. Quero um jogo verdadeiro, jogável e funcional no navegador. NÃO quero um chat que simula um jogo, nem menus estáticos, nem botões sem lógica.

Antes de programar, guarda esta especificação completa em docs/GDD.md. Relê esse ficheiro em cada pedido futuro. Depois implementa APENAS os MARCOS 1 e 2 (no fim deste texto). A interface, a narração e os diálogos são em português europeu.

Nomes: pessoas e casas NÃO têm nomes portugueses. Usa nomes e sobrenomes derivados do inglês medieval, originais (ex.: Edric Thornwell, Maud Fairbrook, casa Aldermoor). Não copies nomes de obras conhecidas. Os nomes geográficos do mapa mantêm-se.
Diálogos: como se falaria numa época medieval. Trato por "vós", "senhor", "senhora", "milorde", conforme a classe de quem fala e de quem ouve; fé, colheitas, honra e ofícios nas conversas; nada de gíria nem expressões modernas. Deve continuar fácil de ler.

=== 1. VISÃO ===
Título provisório: Simulador de Dinastia Medieval.
RPG de mundo aberto + simulador de civilização + grande estratégia + política dinástica + simulação social. Inspiração parcial em A Song of Ice and Fire, Crusader Kings, Mount & Blade e Stardew Valley, com identidade totalmente própria: nomes, lugares, casas, religião e arte originais.
O jogador começa como um desconhecido sem título, terra, riqueza, influência ou exército. Explora, encontra terra sem dono, funda um povoado, proclama a soberania, constrói um reino e uma dinastia. O jogador não é o centro do mundo: reinos, casas e pessoas agem por conta própria.
PC, navegador, single-player. WASD para andar, rato para interagir.

=== 2. ARQUITETURA TÉCNICA ===
- TypeScript, React para interface, Phaser 3 para o mundo 2D.
- Núcleo de simulação em TypeScript puro (pasta /sim), sem dependências de React ou Phaser. A renderização só lê o estado e envia comandos.
- Aleatoriedade com semente, para os erros poderem ser reproduzidos.
- Todos os valores de equilíbrio em /sim/config. Dados do mundo (terrenos, edifícios, itens, casas) em ficheiros de dados.
- Simulação por camadas: movimento a cada frame; NPCs próximos a cada minuto de jogo; economia e população uma vez por dia; política uma vez por mês.
- Gravação em IndexedDB: 3 espaços manuais, gravação automática ao dormir, exportar/importar JSON, número de versão e migração de gravações antigas.
- Meta: 60 FPS num PC comum. Desenhar só o que está visível.
- Testes automáticos para economia, população, sucessão e gravação.

=== 3. ARTE E MUNDO ===
- Pixel art 2D, vista de cima ligeiramente inclinada, tiles 32×32, sprites animadas em 4 direções.
- Não uses ficheiros externos protegidos. Gera texturas e sprites por código, com um manifesto central para eu os substituir mais tarde por imagens próprias.
- Quatro estações visíveis. Edifícios mudam de aspeto quando evoluem. Arquitetura varia por região.
- Direção visual do mapa: cores vivas e leitura clara; rio sinuoso com pontes de madeira; caminhos largos de terra que ligam os locais; relva com manchas e flores; grupos densos de árvores (verdes e floridas) a enquadrar clareiras; falésias em patamares com escadas; casas com silhuetas e telhados bem distintos, cada uma com o seu quintal e vedação; uma praça empedrada como centro da vila.
- Se eu anexar uma imagem de referência, usa-a apenas para composição, densidade e paleta. Não copies sprites, edifícios nem o desenho do mapa. Tudo é medieval: sem veículos, lojas modernas, parques infantis ou balões.
- Mundo com geografia e história inicial fixas; fronteiras, dinastias e acontecimentos mudam durante a campanha.
- Fantasia de base realista: feudalismo, agricultura, comércio, religião, política, guerra e nobreza. Magia e dragões são raríssimos.
- Continente: NTHOUNE (mapa anexado, que manda na geografia). De norte para sul: Terras Geladas (gelo, montanhas, lago); Floresta Setentrional; Baía Central; Montanhas do Oeste; Deserto de Thael (dunas, rios, oásis, cercado de montanhas); Terras Verdes (férteis, muitos rios). Há ilhas em redor e, a oeste, o continente gelado de Thoume, fora do âmbito inicial.
- Visão final: 15–25 reinos (2–3 impérios, 5–8 reinos médios, 8–14 pequenos), 3–6 cidades independentes, 10–15 grandes cidades, 50–100 aldeias, 60–100 casas nobres. São estimativas.
- O mapa é feito de blocos carregados à medida, preparado desde o Marco 1 para ser ampliado sem perder gravações.
- Protótipo: UMA região da Floresta Setentrional, junto ao grande lago a oeste da Baía Central, cerca de 200×200 tiles, com floresta, o lago, rios, colinas, terras férteis, um troço de costa na baía e uma passagem de montanha; 1 vila comercial portuária, 4 aldeias (pelo menos uma à beira do lago), 3 potências vizinhas, 6 casas nobres e várias terras sem dono com vantagens e desvantagens diferentes. Invernos rigorosos pela proximidade do norte.

=== 4. PERSONAGEM ===
- Criação: nome, sobrenome, sexo, idade (16–45), rosto, pele, cabelo, olhos, barba, constituição, altura, roupa inicial.
- Origem: caçador, mercador, soldado, artesão, camponês, estudioso ou aventureiro. Cada uma dá um bónus, um item e uma relação inicial.
- Atributos: Força, Agilidade, Resistência, Intelecto, Carisma, Perceção, Sobrevivência, Comando. Base 3 em cada, 16 pontos para distribuir, máximo 8 na criação, máximo 10 no jogo.
- Traços: escolher 2 positivos (ambicioso, corajoso, inteligente, persuasivo, generoso, prudente, disciplinado) e 1 negativo (arrogante, impulsivo, ganancioso, preguiçoso, desconfiado, temperamental). Cada traço altera valores e opções de diálogo concretas.
- Sem classes. Competências de 0 a 100 que sobem com o uso e o ensino: armas, arco, caça, agricultura, ofícios, construção, comércio, persuasão, administração, estratégia, intriga, medicina.
- Necessidades leves: energia, saúde, fome. Ferimentos têm consequências.

=== 5. TEMPO ===
- Tempo real ao estilo Stardew Valley. Dia das 06:00 às 02:00, cerca de 14 minutos reais. Dormir inicia novo dia. Pausa em menus.
- Ano de 40 dias: 4 estações, 8 meses de 5 dias (2 por estação).
- "Passar o tempo": quando o povoado está estável, o jogador pode avançar uma estação ou um ano a partir de casa. A mesma simulação corre em modo rápido e PARA em acontecimentos importantes (ataque, fome, nascimento, morte, proposta diplomática, rebelião). Sem isto, a sucessão demoraria centenas de horas.

=== 6. POPULAÇÃO E NPCs ===
Três níveis:
A) Habitantes comuns: nome, idade, profissão, casa, família, necessidades, rotina, opinião. Regras simples. Fora do ecrã contam como grupos agregados, sem perder identidade.
B) Personagens importantes: personalidade, objetivos, ambições, memória dos últimos 20 acontecimentos relevantes, decisões por pontuação de utilidade.
C) Grandes figuras (reis, herdeiros, grandes nobres, generais, conselheiros): estratégias políticas, conspirações, iniciativas diplomáticas.
Opinião de -100 a +100, sempre como soma de motivos visíveis ("ajudou a minha aldeia +15").
Classes: camponeses, artesãos, mercadores, clero, soldados, nobres.
Relações entre NPCs (sistema simples): adultos solteiros criam afinidade por proximidade, trabalho e idade; com afinidade alta namoram e casam, passam a partilhar casa e podem ter filhos. Parentes próximos não casam entre si. A viuvez permite novo casamento.
PARENTESCO (importante): cada NPC tem pais, irmãos, filhos, cônjuge, tios e primos registados, com árvore familiar consultável. Os parentes ajudam-se, migram juntos, herdam bens, guardam rancores e vingam ofensas. Na criação, o jogador pode ter alguns parentes vivos (ou nenhum), que podem juntar-se a ele.

=== 7. ECONOMIA ===
- Recursos: cereal, legumes, carne, peixe, madeira, pedra, ferro, tecido, ferramentas, armas, moedas.
- Cada habitante come 1 ração por dia; soldado em campanha 1,5.
- Seguidores e súbditos com função trabalham TODOS OS DIAS. No fim de cada dia, o que produzem entra no inventário do personagem, num separador "Produção do reino" sem limite de peso, com capacidade dada pelos armazéns. Um resumo diário mostra quem produziu o quê. É daqui que saem comida, materiais e salários, e o herdeiro recebe-o.
- Semear na primavera, cuidar no verão, colher no outono. Um campo dá 120 rações em ano normal; um agricultor cuida de 2. Reservar 10% para semente. Fertilidade, clima e pragas variam a colheita entre 50% e 130%. Caça, pesca e recolha completam.
- Armazéns limitam o stock; comida estraga-se lentamente.
- Produção em cadeias: matéria-prima → oficina → bem. Exige trabalhadores com profissão.
- Preço = preço base × raiz(stock desejado / stock atual), limitado entre 0,5× e 3×.
- Mercadores são entidades no mapa com carga e rotas; podem ser roubados, taxados ou bloqueados.
- Impostos: baixo 5%, normal 10%, alto 20%, abusivo 35% sobre produção e comércio. Alteram a lealdade.
- Tesouro com registo diário de receitas e despesas. Salários em moedas; soldado 2 por dia; após 5 dias sem pagamento começam deserções.

=== 8. CRESCIMENTO, FOME E DOENÇA ===
- Lealdade e bem-estar 0–100 por povoação: comida, segurança, casa, impostos, justiça, fé.
- Nascimentos: só de casais em idade fértil com casa e comida; cerca de 20% de probabilidade anual por casal. Mortes por idade, fome, doença e guerra.
- MIGRAÇÃO (sistema central): é a principal forma de o reino crescer. Todos os meses chegam ou partem famílias conforme comida, casas livres, trabalho, segurança, impostos e fama do governante, comparados com os vizinhos. O painel mostra porque vieram ou partiram. O jogador pode convidar, oferecer terras e acolher refugiados.
- Mais súbditos dão mais produção, impostos e soldados. Adultos entre 16 e 45 anos podem ser recrutados; enquanto servem, não produzem.
- Fome: a lealdade cai todos os dias; após 5 dias há mortes, roubos e emigração.
- Doença: risco cresce com sobrelotação, inverno e fome; respostas possíveis: curandeiro, quarentena, mantimentos.
- Lealdade abaixo de 25 gera protestos; abaixo de 10, revolta.

=== 9. FUNDAÇÃO, CONSTRUÇÃO E GOVERNO ===
- Para fundar: terra sem reivindicação reconhecida, um estandarte, uma casa e pelo menos 5 seguidores. Pode negociar, comprar terra, proteger habitantes ou expulsar ocupantes hostis.
- Os vizinhos reconhecem, ignoram ou contestam a soberania, com razões explícitas.
- Construção direta em grelha: casas, estradas, campos, paliçadas, muralhas, torres, oficinas, armazéns. Grandes obras (castelos, fortalezas, expansões) são delegadas a construtores. Tudo exige materiais, trabalhadores, dinheiro e tempo; a obra avança visivelmente.
- Funções a atribuir: agricultor, lenhador, mineiro, artesão, guarda, curandeiro. Mais tarde: intendente, marechal, chanceler, mestre de espiões.
- Evolução: acampamento → aldeia → vila → cidade → reino.

=== 10. POLÍTICA, NOBREZA E INTRIGA ===
- Cada casa: linhagem, membros, brasão, lema, propriedades, tropas, ambições, relações.
- O jogador pode nobilitar plebeus, dar terras e títulos e criar vassalos, que devem impostos e tropas e podem trair.
- Reinos com objetivos próprios, que fazem guerra, paz, alianças e casamentos sem o jogador. Casas podem cair e dinastias extinguir-se.
- Diplomacia: comércio, não agressão, aliança, tributo, vassalagem, casamento. Cada proposta mostra porque foi aceite ou recusada.
- Intriga: segredos, subornos, conspirações com progresso e risco de descoberta.
- Religião: uma fé dominante original com hierarquia própria e cultos antigos locais. A bênção do clero aumenta a legitimidade.

=== 11. DINASTIA E SUCESSÃO ===
- Namoro, casamento, filhos com traços herdados parcialmente, educação, envelhecimento e morte. Maioridade aos 16.
- Lei sucessória inicial: primogenitura sem distinção de sexo; mais tarde o reino pode mudar para designação ou eleição.
- Legitimidade 0–100, afetada por nascimento, casamento, conquistas e clero.
- Herdeiro menor: regência. Vários pretendentes: disputa, com facções e possível guerra civil.
- Ao morrer, o jogador controla o herdeiro e o mundo continua. Sem filhos nem netos, herdam os irmãos, sobrinhos ou primos. Só sem nenhum parente elegível a campanha termina, com uma crónica da dinastia.

=== 12. COMBATE ===
- Pessoal, em tempo real: rato para apontar, botão esquerdo ataca, direito bloqueia, Espaço esquiva; energia, armas, armaduras, moral e rendição.
- Estratégico: exércitos movem-se no mapa e consomem mantimentos. Batalhas em vista de cima com pausa, ordens a companhias (infantaria, arqueiros, cavalaria), terreno, formação, moral e fadiga. Opção de resolução automática. Cercos.
- A guerra exige um motivo; termina por negociação com termos.

CAVALOS: compram-se, criam-se ou capturam-se; precisam de estábulo e forragem. Servem para viajar mais depressa, puxar carroças de mantimentos e formar cavalaria, forte em campo aberto e fraca em floresta densa, pântano e muralhas.
FORÇA MARÍTIMA E FLUVIAL: barcas de pesca e transporte, navios mercantes e galés de guerra, construídos em estaleiros com madeira, ferro, tecido e tripulação. Levam tropas e mantimentos pelo lago, rios navegáveis, baía e mar; permitem desembarques, bloqueio de portos, proteção de rotas e batalhas navais.
DESLOCAÇÃO EM CAMPANHA: os exércitos movem-se no mapa do continente. A velocidade depende de estrada, terreno, estação, carga, cavalos e barcos. Consomem comida e forragem; sem abastecimento perdem moral e desertam. Rios e passagens de montanha são pontos estratégicos.

=== 13. DRAGÕES E MAGIA ===
Dragões selvagens, extremamente raros, em montanhas, cavernas e ilhas remotas; não ligados a linhagens. Caçar é quase suicida; domesticar é um feito extraordinário que muda o equilíbrio militar e político. No protótipo existem apenas rumores e vestígios.

=== 14. PAPEL DA IA (GEMINI) ===
- Economia, necessidades, população, tempo, construção, combate, sucessão, relações numéricas, diplomacia, mapas e gravação são SEMPRE código.
- A IA só serve para diálogo, decisões complexas de grandes figuras e crónicas/acontecimentos.
- Chamadas feitas apenas pelo servidor, com a chave guardada como segredo. Respostas em JSON validado. A IA escolhe entre ações que o jogo permite e nunca altera o estado diretamente.
- O jogo tem de funcionar por completo sem IA, com textos e regras de reserva. Limitar chamadas e guardar respostas em cache.

=== 15. REGRAS DE TRABALHO ===
- Toma decisões razoáveis sem me fazer perguntas sobre escolhas que pertencem ao jogador.
- Nada de funções falsas. O que ainda não existe não aparece na interface.
- Não partas o que já funciona. No fim, compila, testa e diz-me: o que foi feito, como testar e o que ficou por fazer.

=== MARCOS 1 E 2 (IMPLEMENTA AGORA, POR ESTA ORDEM) ===
MARCO 1: Base
1. Menu principal: novo jogo, continuar, carregar.
2. Criação de personagem completa (secção 4) com pré-visualização.
3. Mapa da região (secção 3) com água, floresta, colinas, estradas, a vila e as 4 aldeias visíveis; colisões; câmara a seguir o jogador; minimapa e mapa grande.
4. Movimento WASD animado, correr com Shift, interação com o rato.
5. Relógio, calendário, luz do dia, estações e dormir.
6. Alguns habitantes com nomes, rotinas simples e diálogo de reserva (sem IA).
7. Recolher madeira e pedra e guardá-las no inventário.
8. Gravação e carregamento completos.
O Marco 1 está pronto quando eu puder criar uma personagem, explorar, falar, recolher, dormir, gravar, recarregar a página e continuar. Testa-o antes de avançar.

MARCO 2: Vida e habitantes
1. NPCs dos níveis A e B, rotinas, famílias e necessidades.
2. Namoro e casamento simples entre NPCs.
3. Opinião com motivos visíveis e diálogos medievais.
4. Caça, pesca (também de barco a remos no lago), cavalo para montar, inventário completo e comércio na vila.
5. Competências que sobem com o uso.
No fim, confirma que o Marco 1 continua a funcionar e resume o que foi feito.
```

---

## PROMPTS DOS MARCOS SEGUINTES

**Marcos 3 e 4: Fundação, economia e ampliação**
```text
Relê docs/GDD.md e implementa primeiro o Marco 3, testa-o, e só depois o Marco 4, sem partir o que existe.
Marco 3: reivindicar terra, recrutar seguidores, estandarte, construção em grelha, materiais, obras visíveis, atribuição de funções, trabalho diário com os ganhos no inventário do personagem e reação dos vizinhos.
Marco 4: secções 7 e 8 completas, migração, nascimentos, painel do reino, mercadores no mapa e "Passar o tempo". Acrescenta a opção "Ampliar o mapa", que abre blocos vizinhos segundo o mapa de Nthoune sem perder a gravação. Cria um teste que simula 20 anos sem valores negativos, explosões de população nem colapso sem causa.
```

**Marcos 5 e 6: Combate e política**
```text
Relê docs/GDD.md e implementa o Marco 5, testa-o, e depois o Marco 6.
Marco 5: combate pessoal, armas, armaduras, bandidos, animais, ferimentos, rendição, saque e guardas.
Marco 6: secção 10 completa: potências com objetivos próprios, casas nobres, diplomacia, vassalos, religião, intriga e crónica do mundo. Os vizinhos agem entre si sem o jogador.
```

**Marcos 7 e 8: Dinastia e guerra**
```text
Relê docs/GDD.md e implementa o Marco 7, testa-o, e depois o Marco 8.
Marco 7: secção 11 completa, árvore genealógica, regência, disputas e passagem de controlo ao herdeiro. Testa com herdeiro adulto, herdeiro menor, vários pretendentes e sem herdeiro.
Marco 8: recrutamento entre os súbditos, manutenção, cavalaria, estábulos, estaleiros e navios, deslocação em campanha, mantimentos, batalhas em terra e na água com pausa, resolução automática, cercos, bloqueios e tratados de paz.
```

**Marcos 9 e 10: IA e melhoria gráfica**
```text
Relê docs/GDD.md e implementa o Marco 9, testa-o, e depois o Marco 10.
Marco 9: secção 14 com um modelo Gemini Flash atual disponível neste projeto. Os diálogos seguem o tom medieval. Interruptor para desligar a IA; o jogo funciona igual sem ela.
Marco 10: melhora os gráficos (sprites, animações, tiles com transições suaves, água, iluminação, sombras, clima e estações). Acrescenta nas opções "Qualidade gráfica" (baixa, média, alta) e a importação de imagens minhas pelo manifesto. Depois revê desempenho, equilíbrio, tutorial, sons, interface e gravações antigas, sem novos sistemas.
```

Só depois de a região estar divertida: expandir para o continente, um bloco de reinos de cada vez.

---

## Quando algo falhar

```text
Há um erro. O que fiz: [passos]. O que esperava: [resultado]. O que aconteceu: [resultado e mensagem de erro]. Encontra a causa, corrige só isso, acrescenta um teste e confirma que o resto continua a funcionar.
```
