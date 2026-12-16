# Taxa de entrega

App pra pizzaria calcular a taxa de entrega dos pedidos que chegam por mensagem no WhatsApp.

O atendente cola a mensagem do cliente do jeito que chegou. O app acha o endereço no meio do texto, calcula os km da rota de carro até a pizzaria e mostra:

- a taxa de entrega, pelas faixas de km ou pelo valor por km que a pizzaria escolher;
- se o endereço está fora da área de entrega;
- o total com o valor do pedido;
- a resposta pronta pra copiar e mandar pro cliente.

Ele entende endereço escrito no meio do pedido, CEP com número, link de localização do WhatsApp/Google Maps e coordenadas. Complemento (apto, bloco, casa) e referência ("perto do mercado") aparecem separados. Se o pino cair no lugar errado, é só tocar no ponto certo do mapa ou arrastar o pino do cliente.

## Como usar

1. Abra o link do app no celular ou no PC.
2. Na primeira vez, preencha os **Ajustes**: endereço da pizzaria, cidade e preços da entrega.
3. Cole a mensagem do cliente. Colou, calculou.
4. Toque em **Copiar resposta** e cole no WhatsApp.

**Instalar como app:** no Android/Chrome, use o botão *Instalar* no topo (ou menu ⋮ → *Instalar app*). No iPhone, abra no Safari → *Compartilhar* → *Adicionar à Tela de Início*.

**Outro celular com os mesmos ajustes:** em Ajustes, toque em *Copiar link com os ajustes* e abra esse link no outro aparelho.

## Como funciona

É uma página só (HTML + JavaScript), sem servidor e sem conta. Os ajustes ficam salvos no próprio aparelho.

Serviços gratuitos usados:

- Mapa: OpenStreetMap
- Busca de endereço: Photon (komoot) e Nominatim, com base no OpenStreetMap
- Rotas: OSRM
- CEP: ViaCEP

Como a base é o OpenStreetMap, alguns números de casa podem não estar no mapa. Nesses casos o app avisa e coloca o pino na rua; basta arrastar o pino se a rua for comprida.

## Arquivos

- `index.html`: o app (tela e lógica)
- `parser.js`: leitura da mensagem e cálculo da taxa
- `manifest.webmanifest`, `sw.js`, `icon.svg`: deixam instalar como app
