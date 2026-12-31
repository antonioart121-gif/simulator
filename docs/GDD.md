# Simulador de Dinastia Medieval — Documento de Design (GDD)

> Especificação completa preservada como fonte de verdade para todos os marcos futuros.
> Interface, narração e diálogos em **português europeu**.
> Nomes de pessoas e casas: derivados do inglês medieval, originais (ex.: Edric Thornwell, Maud Fairbrook, casa Aldermoor). Nomes geográficos do mapa mantêm-se.
> Diálogos: tom medieval ("vós", "senhor", "senhora", "milorde"), fé, colheitas, honra e ofícios; sem gíria nem expressões modernas.

---

## 1. Visão
Título provisório: **Simulador de Dinastia Medieval**.
RPG de mundo aberto + simulador de civilização + grande estratégia + política dinástica + simulação social. Inspiração parcial em A Song of Ice and Fire, Crusader Kings, Mount & Blade e Stardew Valley, com identidade totalmente própria: nomes, lugares, casas, religião e arte originais.
O jogador começa como um desconhecido sem título, terra, riqueza, influência ou exército. Explora, encontra terra sem dono, funda um povoado, proclama a soberania, constrói um reino e uma dinastia. O jogador não é o centro do mundo: reinos, casas e pessoas agem por conta própria.
PC, navegador, single-player. WASD para andar, rato para interagir.

## 2. Arquitetura Técnica
- TypeScript, React para interface, Phaser 3 para o mundo 2D.
- Núcleo de simulação em TypeScript puro (pasta `/sim`), sem dependências de React ou Phaser. A renderização só lê o estado e envia comandos.
- Aleatoriedade com semente (`Mulberry32`), para os erros poderem ser reproduzidos.
- Todos os valores de equilíbrio em `/sim/config`. Dados do mundo (terrenos, edifícios, itens, casas) em ficheiros de dados (`/sim/data`).
- Simulação por camadas:
  - Movimento a cada frame;
  - NPCs próximos a cada minuto de jogo;
  - Economia e população uma vez por dia;
  - Política uma vez por mês.
- Gravação em IndexedDB: 3 espaços manuais, gravação automática ao dormir, exportar/importar JSON, número de versão e migração de gravações antigas.
- Meta: 60 FPS num PC comum. Desenhar só o que está visível (culling / chunks).
- Testes automáticos para economia, população, sucessão, competências, relações e gravação (`node:test`).

## 3. Arte e Mundo
- Pixel art 2D, vista de cima ligeiramente inclinada, tiles 32×32, sprites animadas em 4 direções.
- Sem ficheiros externos protegidos. Texturas e sprites gerados por código, com um manifesto central (`/src/game/assets/manifest.ts`) para futura substituição por imagens próprias.
- Quatro estações visíveis (Primavera, Verão, Outono, Inverno). Edifícios mudam de aspeto quando evoluem. Arquitetura varia por região.
- Direção visual do mapa: cores vivas e leitura clara; rio sinuoso com pontes de madeira; caminhos largos de terra que ligam os locais; relva com manchas e flores; grupos densos de árvores (verdes e floridas) a enquadrar clareiras; falésias em patamares com escadas; casas com silhuetas e telhados bem distintos, cada uma com o seu quintal e vedação; uma praça empedrada como centro da vila.
- Tudo é medieval: sem veículos, lojas modernas, parques infantis ou balões.
- Mundo com geografia e história inicial fixas; fronteiras, dinastias e acontecimentos mudam durante a campanha.
- Fantasia de base realista: feudalismo, agricultura, comércio, religião, política, guerra e nobreza. Magia e dragões são raríssimos.
- Continente: **NTHOUNE** (mapa de referência). De norte para sul: Terras Geladas (gelo, montanhas, lago); Floresta Setentrional; Baía Central; Montanhas do Oeste; Deserto de Thael (dunas, rios, oásis, cercado de montanhas); Terras Verdes (férteis, muitos rios). Ilhas em redor e continente gelado de Thoume a oeste.
- Mapa feito de blocos (chunks de 25×25 tiles) carregados à medida, preparado desde o Marco 1 para ampliação sem perder gravações.
- Protótipo: UMA região da Floresta Setentrional, junto ao grande lago a oeste da Baía Central (~200×200 tiles), com floresta, o lago, rios, colinas, terras férteis, um troço de costa na baía e uma passagem de montanha; 1 vila comercial portuária, 4 aldeias (pelo menos uma à beira do lago), 3 potências vizinhas, 6 casas nobres e várias terras sem dono com vantagens e desvantagens diferentes. Invernos rigorosos.

## 4. Personagem
- Criação: nome, sobrenome, sexo, idade (16–45), rosto, pele, cabelo, olhos, barba, constituição, altura, roupa inicial.
- Origem: caçador, mercador, soldado, artesão, camponês, estudioso ou aventureiro. Cada uma dá bónus, item inicial e relação inicial.
- Atributos: Força, Agilidade, Resistência, Intelecto, Carisma, Perceção, Sobrevivência, Comando. Base 3 em cada, 16 pontos para distribuir, máximo 8 na criação, máximo 10 no jogo.
- Traços: escolher 2 positivos (ambicioso, corajoso, inteligente, persuasivo, generoso, prudente, disciplinado) e 1 negativo (arrogante, impulsivo, ganancioso, preguiçoso, desconfiado, temperamental). Cada traço altera valores e opções de diálogo concretas.
- Sem classes. Competências de 0 a 100 que sobem com o uso e o ensino: armas, arco, caça, agricultura, ofícios, construção, comércio, persuasão, administração, estratégia, intriga, medicina, pesca (parte de caça/pesca integrada conforme Marco 2).
- Necessidades leves: energia, saúde, fome. Ferimentos têm consequências.

## 5. Tempo
- Tempo real ao estilo Stardew Valley. Dia das 06:00 às 02:00, cerca de 14 minutos reais (~1.68s por minuto de jogo? 1200 minutos de jogo / 840 segundos = 1.43 minutos de jogo por segundo real). Dormir inicia novo dia. Pausa em menus.
- Ano de 40 dias: 4 estações, 8 meses de 5 dias (2 por estação).
- "Passar o tempo" (Marco 4): avançar estação ou ano em modo rápido parando em eventos importantes.

## 6. População e NPCs
- Três níveis:
  - A) Habitantes comuns: nome, idade, profissão, casa, família, necessidades, rotina, opinião.
  - B) Personagens importantes: personalidade, objetivos, ambições, memória dos últimos 20 acontecimentos relevantes, decisões por pontuação de utilidade.
  - C) Grandes figuras (Marco 6): reis, herdeiros, grandes nobres, generais, conselheiros.
- Opinião de -100 a +100, sempre como soma de motivos visíveis (ex.: "Ajudou a minha aldeia +15").
- Classes: camponeses, artesãos, mercadores, clero, soldados, nobres.
- Relações entre NPCs: adultos solteiros criam afinidade por proximidade, trabalho e idade; com afinidade alta namoram e casam, partilham casa e podem ter filhos. Parentes próximos não casam entre si. Viuvez permite novo casamento.
- Parentesco: pais, irmãos, filhos, cônjuge, tios e primos registados, árvore familiar consultável. Na criação, jogador pode ter alguns parentes vivos ou nenhum.

## 7. Economia
- Recursos: cereal, legumes, carne, peixe, madeira, pedra, ferro, tecido, ferramentas, armas, moedas.
- Consumo: 1 ração/dia por habitante; soldado em campanha 1,5.
- Produção diária entra em "Produção do reino" (Marco 3/4).
- Sementeira primavera, cultivo verão, colheita outono. Campo: 120 rações/ano normal; 10% semente; fertilidade/clima/pragas 50%–130%.
- Preço = preço base × raiz(stock desejado / stock atual), limitado entre 0,5× e 3×.
- Mercadores, impostos (5%, 10%, 20%, 35%), tesouro e salários.

## 8. Crescimento, Fome e Doença
- Lealdade e bem-estar 0–100 por povoação.
- Nascimentos (~20%/ano por casal fértil com casa e comida).
- Migração mensal conforme condições comparadas com vizinhos.
- Fome, doença, protestos (<25), revolta (<10).

## 9. Fundação, Construção e Governo
- Fundação: terra sem dono, estandarte, casa, >=5 seguidores.
- Construção em grelha, funções, evolução: acampamento → aldeia → vila → cidade → reino.

## 10. Política, Nobreza e Intriga
- Casas com linhagem, brasão, lema, propriedades, tropas, ambições, relações.
- Diplomacia, vassalos, intriga, religião original.

## 11. Dinastia e Sucessão
- Casamento, filhos com traços herdados, maioridade 16.
- Primogenitura sem distinção de sexo; regência; disputas; sucessão contínua até extinção.

## 12. Combate, Cavalos, Navios e Campanha
- Pessoal em tempo real; estratégico em vista de cima com pausa.
- Cavalos para montar, carroças e cavalaria.
- Barcas e navios em lago, rios e baía.

## 13. Dragões e Magia
- Extremamente raros; no protótipo apenas rumores e vestígios.

## 14. Papel da IA (Gemini)
- Simulação SEMPRE em código. IA só para diálogo, decisões complexas e crónicas (Marco 9).
- Jogo funciona totalmente sem IA.

## 15. Marcos
- **Marco 1 (Base)**: Menu principal, criação de personagem com pré-visualização, mapa regional 200×200 (1 vila portuária + 4 aldeias + lago + rios + costa + passagem montanha), colisões, câmara, minimapa, mapa grande, WASD/Shift/rato, relógio/calendário/luz/estações/dormir, NPCs com rotinas e diálogo de reserva, recolha de madeira e pedra, gravação/carregamento IndexedDB completos.
- **Marco 2 (Vida e habitantes)**: NPCs níveis A e B, rotinas, famílias e necessidades; namoro e casamento simples entre NPCs; opinião com motivos visíveis e diálogos medievais; caça, pesca (incluindo de barco a remos no lago), cavalo para montar, inventário completo e comércio na vila; competências que sobem com o uso.
- **Marcos 3–10**: Reservados para prompts futuros (não incluir funções falsas ou botões mortos na UI).
