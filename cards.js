/* Card do campeão · Report Semanal Conquest
   Modelo do Gabriel ("Layout Report Semanal (estudos).ai"): o card é um SVG com as coordenadas do .ai.
   Usa esc(), ddmm() e infoLoja() do app.js. As peças comuns (degradês e recortes) ficam no index.html. */
'use strict';
const DIAS_TITULO = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
/* ---------- Nome do comandante (mesma regra dos slides do report) ---------- */
const SEP_PARTNER = /\s(?:&|\+|and)\s/;
function primeiroNome(carta) { // o que vem antes da vírgula; sem vírgula, antes de " the " / " of "
  const c = carta.trim();
  if (c.includes(',')) return c.split(',')[0].trim();
  const m = c.match(/^(.+?)\s(?:the|of)\s/i);
  return m ? m[1] : c;
}
function nomeCmd(cmd, duplo) {
  const frente = cmd.split('//')[0].trim(); // duas faces: só a da frente
  if (!duplo) return frente;
  return frente.split(SEP_PARTNER).slice(0, 2).map(primeiroNome).join(' & '); // partners: primeiros nomes com "&"
}

/* ---------- Artes (Scryfall) ---------- */
const CACHE_ARTE = 'conquest-artes-v1';
const cacheArte = JSON.parse(localStorage.getItem(CACHE_ARTE) || '{}');
let fila = Promise.resolve();
function scryfall(url) { // uma requisição por vez, com intervalo (regra de uso do Scryfall)
  const p = fila.then(() => fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null));
  fila = p.then(() => new Promise((ok) => setTimeout(ok, 110)));
  return p;
}
function arteDoCard(j) {
  if (!j) return null;
  const face = j.image_uris ? j : (j.card_faces || [])[0];
  if (!face || !face.image_uris) return null;
  return { url: face.image_uris.art_crop, artista: face.artist || j.artist || '' };
}
async function buscarCarta(nome) {
  const api = 'https://api.scryfall.com/cards/';
  let j = await scryfall(api + 'named?exact=' + encodeURIComponent(nome));
  if (!j) j = await scryfall(api + 'named?fuzzy=' + encodeURIComponent(nome));
  if (!j) {
    const r = await scryfall(api + 'search?order=released&q=' + encodeURIComponent(`name:"${nome}" is:commander`));
    j = r && r.data && r.data[0];
  }
  return arteDoCard(j);
}
// artes em alta preparadas pelo "_ferramentas\Preparar artes.ps1" (pasta Artes MTG / mtgpics); o Scryfall fica de reserva
let ARTES_LOCAIS = {};
async function artesDoComandante(cmd) {
  if (!cmd) return []; // comandante não informado na planilha
  const loc = ARTES_LOCAIS[cmd];
  if (loc && loc.length) return loc.map((a) => ({ url: a.arquivo, artista: a.artista || '', w: a.w, h: a.h, foco: a.foco, zoom: a.zoom, zoomM: a.zoomM }));
  if (cacheArte[cmd]) return cacheArte[cmd];
  const frente = cmd.split('//')[0].trim();
  let artes;
  const unica = await scryfall('https://api.scryfall.com/cards/named?exact=' + encodeURIComponent(frente));
  if (unica) artes = [arteDoCard(unica)];
  else if (SEP_PARTNER.test(frente)) artes = await Promise.all(frente.split(SEP_PARTNER).slice(0, 2).map((p) => buscarCarta(p.trim())));
  else artes = [await buscarCarta(frente)];
  artes = artes.filter(Boolean);
  if (artes.length) { cacheArte[cmd] = artes; localStorage.setItem(CACHE_ARTE, JSON.stringify(cacheArte)); }
  return artes;
}

/* ---------- Card (SVG com as coordenadas do .ai: 1370 x 462, origem no canto da moldura) ---------- */
const VERDE = '#43ff6b', PAINEL = '#2b2b2e';
const L_CMD = 650;          // largura máxima do nome do comandante (até o traço diagonal)
const L_PLAYER = 500;       // largura máxima do nome do player (até o botão)
const L_LOJA = 390;         // loja + cidade, até o ícone de players
// selo da data: centro vertical = centro da pílula do dia; folga igual dos dois lados
const SELO = { cy: 83.73, h: 46, y: 83.73 - 23, fonte: 27.47, logoW: 29, logoH: 33.2, folga: 15, gap: 7 };

// Quebra do nome (regra dos slides): o nome próprio (até a vírgula) sozinho na 1ª linha, o resto na 2ª.
// Partners: 1º comandante em cima, "& 2º" embaixo.
function linhasCmd(nome, duplo) {
  const n = nome.toUpperCase();
  if (duplo) { const [a, b] = n.split(' & '); return b ? [a, '& ' + b] : [a]; }
  const i = n.indexOf(',');
  if (i > 0 && i < n.length - 1) return [n.slice(0, i + 1), n.slice(i + 1).trim()];
  return [n];
}

// O modelo verde antigo foi removido (fica na cópia 'Site Report - versão 1'); só o modelo azul é usado.
function cardSVG(e) { return cardSVGNovo(e); }

// Modelo azul: bordas azuis, VDE mais para dentro, card mais estreito
// e a arte inteira vira o link da decklist, com a etiqueta DECKLIST no canto da foto.
const AZUL = '#2e47ff', VERMELHO = '#ff0036';
const L_CMD_NOVO = 550;     // até a linha branca, que agora fica mais à esquerda
const L_PLAYER_NOVO = 580;  // até a etiqueta E
// Selo "capa da semana": a etiqueta DECKLIST girada 180° para o canto de cima da moldura.
// yt/yb = borda de cima/de baixo do selo; a largura acompanha o texto (ver ajustar()).
// O texto é girado -9,2°, a média das duas bordas (o DECKLIST usa -8°, mas a caixa dele é curta).
const CAPA_GEO = {
  yt: (x) => 79.42 - 0.1555 * (x - 8.35),
  yb: (x) => 108.83 - 0.1675 * (x - 8.33),
};
function cardSVGNovo(e) {
  const loja = infoLoja(e.loja);
  const dia = DIAS_TITULO[new Date(e.data + 'T12:00:00').getDay()];
  const s = e.saldo || { v: '–', d: '–', e: '–' };
  const tag = (pts, cor) => `<polygon points="${pts}" fill="${cor}"/>`;
  // campeões do Conquest Showdown: contornos e caixas no vermelho da marca (o mesmo da etiqueta D)
  const showdown = loja.nome === 'Conquest Showdown';
  const COR = showdown ? VERMELHO : AZUL;
  // capa do report no Instagram: só a moldura da arte e a etiqueta DECKLIST ficam douradas
  const MOLDURA = e.capa ? 'url(#g-ouro)' : COR;
  const TXT_ETQ = e.capa ? PAINEL : '#fff';
  const seloCapa = (dy) => !e.capa ? '' : `
        <g class="selo-capa"${dy ? ` transform="translate(0 ${dy}) translate(8.34 94) scale(0.88) translate(-8.34 -94)"` : ''}>
          <polygon class="botao" points="8.35,79.42 160,55.84 147,85.97 8.33,108.83" fill="url(#g-ouro)"/>
          <polygon transform="translate(25 91.4) rotate(-9.2)" fill="${PAINEL}" points="0,-9.5 2.29,-3.16 9.03,-2.94 3.71,1.21 5.58,7.69 0,3.9 -5.58,7.69 -3.71,1.21 -9.03,-2.94 -2.29,-3.16"/>
          <text transform="matrix(19.56 -3.158 2.631 16.3 40 ${(CAPA_GEO.yb(40) - 9.3).toFixed(2)})" font-size="1" font-weight="600" fill="${PAINEL}">CAPA DA SEMANA!</text>
        </g>`;
  const selo = `
      <rect class="botao selo-caixa" x="905.7" y="${SELO.y}" width="140" height="${SELO.h}" rx="14" fill="url(#g-selo)" stroke="${COR}" stroke-width="3"/>
      <image class="selo-logo" href="assets/icones/manasync.svg" x="920" y="${SELO.cy - SELO.logoH / 2}" width="${SELO.logoW}" height="${SELO.logoH}"/>
      <text class="selo-data" x="960" y="${SELO.cy + 0.36 * SELO.fonte}" font-size="${SELO.fonte}" font-weight="500" fill="#fff">${ddmm(e.data)}</text>`;
  const etiqueta = (txt) => `
      <g class="etiqueta">
        <polygon class="botao" points="351.13,388.27 364.52,358.23 485.47,337.97 485.45,367.38" fill="${MOLDURA}"/>
        <text transform="matrix(19.6222 -2.7427 2.2861 16.3522 373.08 375.59)" font-size="1" font-weight="600" fill="${TXT_ETQ}">${txt}</text>
      </g>`;
  const arte = `
      <g class="so-unica">
        <polygon points="489.49,7.4 4.31,75.79 4.31,439.4 489.49,371.01" fill="${MOLDURA}"/>
        <g clip-path="url(#clip-unica)"><rect x="8.74" y="12.5" width="476.31" height="421.8" fill="#1a1a1c"/>
          <image class="arte a0" x="8.74" y="12.5" width="476.31" height="421.8" preserveAspectRatio="xMidYMid slice"><title></title></image></g>${seloCapa(0)}
      </g>
      <g class="so-duplo">
        <polygon points="243.87,16.92 4.3,50.69 4.3,414.3 248.64,379.86" fill="${MOLDURA}"/>
        <g clip-path="url(#clip-p1)"><rect x="8.74" y="22" width="235.41" height="387.2" fill="#1a1a1c"/>
          <image class="arte a1" x="8.74" y="22" width="235.41" height="387.2" preserveAspectRatio="xMidYMid slice"><title></title></image></g>
        <polygon points="489.48,7.4 235,43.27 239.78,406.2 489.48,371" fill="${MOLDURA}"/>
        <g clip-path="url(#clip-p2)"><rect x="239.5" y="12.5" width="245.54" height="388.61" fill="#1a1a1c"/>
          <image class="arte a2" x="239.5" y="12.5" width="245.54" height="388.61" preserveAspectRatio="xMidYMid slice"><title></title></image></g>${seloCapa(-25.1)}
      </g>`;
  return `
  <svg class="card novo" viewBox="-60 0 1390 462" data-cmd="${esc(e.comandante)}" role="group" aria-label="${esc(`${e.player}, campeão de ${dia} com ${e.comandante}`)}">
    <polygon points="490.29,375.8 -56.5,453.01 490.29,390.58" fill="${showdown ? PAINEL : VERDE}"/>
    <polygon points="1328,336.1 428.76,336.1 309.44,83.72 1208.68,83.72" fill="url(#g-painel)" stroke="${COR}" stroke-width="3.194"/>

    ${e.deck ? `<a class="link-arte" href="${esc(e.deck)}" target="_blank" rel="noopener"><title>Abrir a decklist</title>${arte}${etiqueta('DECKLIST')}</a>`
             : `<g class="sem-lista">${arte}<g><title>Decklist ainda não cadastrada</title>${etiqueta('SEM LISTA')}</g></g>`}

    <rect class="pilula" x="521.14" y="64.79" width="526.5" height="37.87" rx="15.99" fill="${COR}"/>
    <text class="dia" x="550.76" y="92.73" font-size="30.544" font-weight="600" fill="#fff">Campeão de ${dia}</text>
    <g class="selo">
      ${e.evento ? `<a href="${esc(e.evento)}" target="_blank" rel="noopener"><title>Ver o torneio no ManaSync</title>${selo}</a>` : selo}
    </g>

    <image href="assets/icones/local.svg" x="553.98" y="125.5" width="32.43" height="32.43"/>
    <text class="loja" x="595.34" y="152.55" font-size="28.18" fill="#fff"><tspan font-weight="600">${esc(loja.nome)}</tspan><tspan font-weight="300">${loja.cidade ? ', ' + esc(loja.cidade) : ''}</tspan></text>
    <image href="assets/icones/players.svg" x="996.95" y="125.5" width="32.65" height="32.65"/>
    <text transform="translate(1034.72 150.14) skewX(-8.19)" font-size="27.895" font-weight="600" fill="#fff">${e.players ?? '?'} PLAYERS</text>

    <text class="cmd" x="552.22" y="210.65" font-size="44.12" font-weight="600" fill="#fff"></text>
    <text class="player" x="552.22" y="301.6" font-size="40.49" font-weight="300" fill="#fff">${esc(e.player)}</text>

    ${tag('1218.13,215.43 1133.91,215.43 1117.69,185.33 1201.91,185.33', VERDE)}
    ${tag('1239.31,254.07 1155.09,254.07 1138.87,223.97 1223.09,223.97', VERMELHO)}
    ${tag('1259.89,292.71 1175.67,292.71 1159.45,262.61 1243.67,262.61', AZUL)}
    <polygon points="1175.97,292.71 1113.21,176.27 1185.42,185.33 1236.08,292.71" fill="url(#g-vde)"/>
    <path d="M1112.81,176.27 C1135.61,217.11 1160.52,263.3 1182.09,304.8 C1159.28,263.97 1134.38,217.77 1112.81,176.27 Z" fill="#fff"/>
    <g font-size="23.38">
      <text x="1140.15" y="207.23" fill="${PAINEL}"><tspan font-weight="700" letter-spacing="5.1">V:</tspan><tspan x="1184.35" font-weight="400">${s.v}</tspan></text>
      <text x="1159.45" y="245.88" fill="#fff"><tspan font-weight="700" letter-spacing="5.1">D:</tspan><tspan x="1203.05" font-weight="400">${s.d}</tspan></text>
      <text x="1182.05" y="284.53" fill="#fff"><tspan font-weight="700" letter-spacing="5.1">E:</tspan><tspan x="1223.05" font-weight="400">${s.e}</tspan></text>
    </g>
  </svg>`;
}

// ---------- Card do celular (modelo em pé, última arte da prancheta do .ai) ----------
// Coordenadas da tela = (x do .ai − 110, 1710 − y do .ai). A moldura contorna o card inteiro
// (arte em cima, painel embaixo), com uma cópia deslocada atrás como sombra.
const MOBILE = '(max-width: 640px)';
const M = {
  cmdX: 236.93, cmdY: 1013.78, cmdF: 72.64,
  limCmd: 915,      // até a linha branca do V-D-E
  limPlayer: 1000,  // até a etiqueta D
  limLoja: 985,     // até a etiqueta E
  // pílula do dia + selo da data (mesma lógica do card grande, medidas do modelo do celular)
  diaX: 231.02, pilX: 182.25, seloX: 815.44, seloY: 806.46, seloH: 88.78, cy: 850.85,
  fonte: 45.22, logoW: 55.99, logoH: 64.01, folga: 20.04, gap: 8.9, sobra: 34.48,
};
// selo "capa da semana" no canto de cima, à esquerda: espelho da etiqueta DECKLIST (mesma altura,
// mesma inclinação das bordas e do texto)
const CAPA_M = { yt: (x) => 243.52 - 0.1246 * (x - 188.98), yb: (x) => 301.42 - 0.1246 * (x - 188.98) };
// 5º número: altura (y) onde o rosto deve ficar. A borda de cima é inclinada, então o meio do que
// aparece da arte fica mais abaixo do que o meio da caixa (medido no centro de cada arte).
const CAIXAS_M = { '.a0': [188.98, 78.03, 1328.52, 769.91, 504.6], '.a1': [188.98, 161.82, 660.26, 686.12, 525.6], '.a2': [857.24, 78.03, 660.26, 769.91, 483.7] };

function cardSVGMobile(e) {
  const loja = infoLoja(e.loja);
  const dia = DIAS_TITULO[new Date(e.data + 'T12:00:00').getDay()];
  const s = e.saldo || { v: '–', d: '–', e: '–' };
  const tag = (pts, cor) => `<polygon points="${pts}" fill="${cor}"/>`;
  const showdown = loja.nome === 'Conquest Showdown';
  const COR = showdown ? VERMELHO : AZUL;
  const MOLDURA = e.capa ? 'url(#g-ouro-m)' : COR;
  const TXT_ETQ = e.capa ? PAINEL : '#fff';
  const seloCapa = !e.capa ? '' : `
      <g class="selo-capa">
        <polygon class="botao" points="188.98,243.52 640,187.32 588.66,245.22 188.98,301.42" fill="url(#g-ouro-m)"/>
        <polygon transform="translate(222 ${(CAPA_M.yt(222) + 29).toFixed(2)}) rotate(-7.33) scale(1.95)" fill="${PAINEL}" points="0,-9.5 2.29,-3.16 9.03,-2.94 3.71,1.21 5.58,7.69 0,3.9 -5.58,7.69 -3.71,1.21 -9.03,-2.94 -2.29,-3.16"/>
        <text transform="matrix(37.7962 -4.8637 4.0544 31.4973 254 ${(CAPA_M.yb(254) - 16.4).toFixed(2)})" font-size="1" font-weight="600" fill="${PAINEL}">CAPA DA SEMANA!</text>
      </g>`;
  const selo = `
      <rect class="botao selo-caixa" x="${M.seloX}" y="${M.seloY}" width="268.15" height="${M.seloH}" rx="24.56" fill="url(#g-selo)" stroke="${COR}" stroke-width="4.94" filter="url(#sombra-selo)"/>
      <image class="selo-logo" href="assets/icones/manasync.svg" x="835.48" y="${(M.cy - M.logoH / 2).toFixed(2)}" width="${M.logoW}" height="${M.logoH}"/>
      <text class="selo-data" x="900.36" y="${(M.cy + 0.36 * M.fonte).toFixed(2)}" font-size="${M.fonte}" font-weight="500" fill="#fff">${ddmm(e.data)}</text>`;
  const etiqueta = (txt) => `
      <g class="etiqueta">
        <polygon class="botao" points="1214.03,115 1519.35,77.1 1519.36,134.76 1265.37,166.55" fill="${MOLDURA}"/>
        <text transform="matrix(37.7962 -4.8637 4.0544 31.4973 1290.97 146.99)" font-size="1" font-weight="600" fill="${TXT_ETQ}">${txt}</text>
      </g>`;
  const arte = `
      <g class="so-unica">
        <g clip-path="url(#clip-m)"><image class="arte a0" x="188.98" y="78.03" width="1328.52" height="769.91" preserveAspectRatio="xMidYMid slice"><title></title></image></g>
      </g>
      <g class="so-duplo">
        <polygon points="849.24,161.82 857.24,160.82 857.24,847.94 849.24,847.94" fill="${MOLDURA}"/>
        <g clip-path="url(#clip-m1)"><image class="arte a1" x="188.98" y="161.82" width="660.26" height="686.12" preserveAspectRatio="xMidYMid slice"><title></title></image></g>
        <g clip-path="url(#clip-m2)"><image class="arte a2" x="857.24" y="78.03" width="660.26" height="769.91" preserveAspectRatio="xMidYMid slice"><title></title></image></g>
      </g>`;
  return `
  <svg class="card novo mobile" viewBox="176 0 1368 1578" data-cmd="${esc(e.comandante)}" role="group" aria-label="${esc(`${e.player}, campeão de ${dia} com ${e.comandante}`)}">
    <polygon points="1526.13,6.37 18.64,237.28 1526.13,47.62" fill="${showdown ? PAINEL : VERDE}"/>
    <polygon points="1539.41,1365.42 210.89,1573.63 210.89,295.07 1539.41,128.51" fill="${COR}"/>
    <polygon points="184.98,241.25 1521.5,73.68 1521.5,1338.54 184.98,1548.01" fill="url(#g-painel-m)"/>

    ${e.deck ? `<a class="link-arte" href="${esc(e.deck)}" target="_blank" rel="noopener"><title>Abrir a decklist</title>${arte}${etiqueta('DECKLIST')}</a>`
             : `<g class="sem-lista">${arte}<g><title>Decklist ainda não cadastrada</title>${etiqueta('SEM LISTA')}</g></g>`}
    <path fill-rule="evenodd" fill="${MOLDURA}" d="M180.98,237.72 L1525.5,69.15 L1525.5,1341.97 L180.98,1552.68 Z M188.98,244.78 L188.98,1543.33 L1517.5,1335.12 L1517.5,78.22 Z"/>
    ${seloCapa}

    <rect class="pilula" x="${M.pilX}" y="819.67" width="866.87" height="62.35" rx="31.17" fill="${COR}"/>
    <text class="dia" x="${M.diaX}" y="865.67" font-size="50.29" font-weight="600" fill="#fff">Campeão de ${dia}</text>
    <g class="selo">
      ${e.evento ? `<a href="${esc(e.evento)}" target="_blank" rel="noopener"><title>Ver o torneio no ManaSync</title>${selo}</a>` : selo}
    </g>

    <text class="cmd" x="${M.cmdX}" y="${M.cmdY}" font-size="${M.cmdF}" font-weight="600" fill="#fff"></text>
    <text class="player" x="236.93" y="1163.49" font-size="66.66" font-weight="300" fill="#fff">${esc(e.player)}</text>

    <image href="assets/icones/local.svg" x="239.83" y="1243.77" width="56.81" height="56.81"/>
    <text class="loja" x="312.29" y="1291.01" font-size="49.37" fill="#fff"><tspan font-weight="600">${esc(loja.nome)}</tspan><tspan font-weight="300">${loja.cidade ? ', ' + esc(loja.cidade) : ''}</tspan></text>
    <image href="assets/icones/players.svg" x="239.99" y="1334.43" width="57.2" height="57.2"/>
    <text transform="translate(306.16 1377.56) skewX(-8.19)" font-size="48.87" font-weight="600" fill="#fff">${e.players ?? '?'} PLAYERS</text>

    ${tag('1455.71,1049.67 1220.23,1049.67 1174.86,965.5 1410.34,965.5', VERDE)}
    ${tag('1514.94,1157.7 1279.46,1157.7 1234.09,1073.53 1469.57,1073.53', VERMELHO)}
    ${tag('1572.48,1265.74 1337,1265.74 1291.64,1181.56 1527.11,1181.56', AZUL)}
    <polygon points="1337.83,1265.74 1174.86,965.5 1364.25,965.5 1505.91,1265.74" fill="url(#g-vde-m)"/>
    <path d="M1161.21,940.16 C1224.98,1054.35 1294.62,1183.5 1354.93,1299.56 C1291.14,1185.38 1221.53,1056.21 1161.21,940.16 Z" fill="#fff"/>
    <g font-size="65.37">
      <text x="1237.71" y="1026.97" fill="${PAINEL}"><tspan font-weight="700" letter-spacing="14.38">V:</tspan><tspan x="1361.39" font-weight="400">${s.v}</tspan></text>
      <text x="1291.64" y="1135.03" fill="#fff"><tspan font-weight="700" letter-spacing="14.38">D:</tspan><tspan x="1413.56" font-weight="400">${s.d}</tspan></text>
      <text x="1354.92" y="1243.02" fill="#fff"><tspan font-weight="700" letter-spacing="14.38">E:</tspan><tspan x="1469.45" font-weight="400">${s.e}</tspan></text>
    </g>
  </svg>`;
}

function ajustarMobile(card) {
  const dia = card.querySelector('.dia');
  const fim = M.diaX + dia.getComputedTextLength();
  const x = Math.max(M.seloX, fim + 40);
  const tw = card.querySelector('.selo-data').getComputedTextLength();
  const w = M.folga * 2 + M.logoW + M.gap + tw;
  const caixa = card.querySelector('.selo-caixa');
  caixa.setAttribute('x', x); caixa.setAttribute('width', w);
  card.querySelector('.selo-logo').setAttribute('x', x + M.folga);
  card.querySelector('.selo-data').setAttribute('x', x + M.folga + M.logoW + M.gap);
  card.querySelector('.pilula').setAttribute('width', x + w - M.sobra - M.pilX);
  // selo da capa: ponta direita inclinada como a da etiqueta DECKLIST (51,34 de recuo na altura toda)
  const capa = card.querySelector('.selo-capa');
  if (capa) {
    const fimC = 254 + capa.querySelector('text').getComputedTextLength() * 37.7962 + 24, { yt, yb } = CAPA_M;
    capa.querySelector('.botao').setAttribute('points',
      `188.98,${yt(188.98)} ${(fimC + 51.34).toFixed(2)},${yt(fimC + 51.34).toFixed(2)} ${fimC.toFixed(2)},${yb(fimC).toFixed(2)} 188.98,${yb(188.98)}`);
  }
  caber(card.querySelector('.loja'), M.limLoja, 49.37, 32);
  caber(card.querySelector('.player'), M.limPlayer, 66.66, 44);
  escreverCmd(card, card.dataset.nome || nomeCmd(card.dataset.cmd, false), card.classList.contains('duplo'));
}

// diminui a fonte de um <text> até caber na largura
function caber(t, largura, base, minimo) {
  t.setAttribute('font-size', base);
  let f = base;
  while (t.getComputedTextLength() > largura && f > minimo) { f -= 0.5; t.setAttribute('font-size', f); }
}

function escreverCmd(card, nome, duplo) {
  const t = card.querySelector('.cmd');
  let linhas = linhasCmd(nome, duplo);
  const mob = card.classList.contains('mobile');
  const lim = mob ? M.limCmd : card.classList.contains('novo') ? L_CMD_NOVO : L_CMD;
  const f0 = mob ? M.cmdF : 44.12, x0 = mob ? M.cmdX : 552.22;
  t.setAttribute('font-size', f0);
  const medir = (txt) => { t.textContent = txt; return t.getComputedTextLength(); };
  // nome sem vírgula que não cabe numa linha: quebra entre palavras
  if (linhas.length === 1 && medir(linhas[0]) > lim) {
    const p = linhas[0].split(' '); let a = [];
    while (p.length > 1 && medir([...a, p[0]].join(' ')) <= lim) a.push(p.shift());
    linhas = [a.join(' ') || p.shift(), p.join(' ')];
  }
  // se alguma linha passar da largura, a fonte diminui (as duas linhas juntas)
  const maior = Math.max(...linhas.map(medir));
  const f = maior > lim ? Math.max(f0 * 0.68, f0 * lim / maior) : f0;
  t.setAttribute('font-size', f);
  // celular: nome de uma linha só desce uma linha, para ficar junto do nome do player
  if (mob) t.setAttribute('y', (M.cmdY + (linhas.length === 1 ? 0.973 * f : 0)).toFixed(2));
  t.innerHTML = linhas.map((l, i) => `<tspan x="${x0}" ${i ? `dy="${(0.973 * f).toFixed(2)}"` : ''}>${esc(l)}</tspan>`).join('');
}

function ajustar(card) {
  if (card.classList.contains('mobile')) return ajustarMobile(card);
  // pílula do dia: se o texto for longo, o selo da data anda para a direita
  const dia = card.querySelector('.dia');
  const fim = 550.76 + dia.getComputedTextLength();
  const x = Math.max(905.7, fim + 18);
  const tw = card.querySelector('.selo-data').getComputedTextLength();
  const w = SELO.folga * 2 + SELO.logoW + SELO.gap + tw;
  const caixa = card.querySelector('.selo-caixa');
  caixa.setAttribute('x', x); caixa.setAttribute('width', w);
  card.querySelector('.selo-logo').setAttribute('x', x + SELO.folga);
  card.querySelector('.selo-data').setAttribute('x', x + SELO.folga + SELO.logoW + SELO.gap);
  card.querySelector('.pilula').setAttribute('width', x + w - 21 - 521.14); // a pílula termina por baixo do selo
  // selo da capa: a ponta direita fica a 12 de folga depois do texto (o texto escondido mede 0, por isso o maior)
  const capas = card.querySelectorAll('.selo-capa');
  if (capas.length) {
    const w = Math.max(...[...capas].map((g) => g.querySelector('text').getComputedTextLength())) * 19.56;
    const fim = 40 + w + 12, { yt, yb } = CAPA_GEO;
    const pts = `8.35,${yt(8.35)} ${(fim + 13.4).toFixed(2)},${yt(fim + 13.4).toFixed(2)} ${fim.toFixed(2)},${yb(fim).toFixed(2)} 8.33,${yb(8.33)}`;
    capas.forEach((g) => g.querySelector('.botao').setAttribute('points', pts));
  }
  caber(card.querySelector('.loja'), L_LOJA, 28.18, 18);
  caber(card.querySelector('.player'), card.classList.contains('novo') ? L_PLAYER_NOVO : L_PLAYER, 40.49, 26);
  escreverCmd(card, card.dataset.nome || nomeCmd(card.dataset.cmd, false), card.classList.contains('duplo'));
}

// Enquadramento (igual aos slides do report): "foco" = ponto da arte (0 a 1) que vai para o centro
// da moldura, normalmente o rosto; "zoom" aproxima. A arte sempre cobre a moldura inteira.
const CAIXAS = { '.a0': [8.74, 12.5, 476.31, 421.8], '.a1': [8.74, 22, 235.41, 387.2], '.a2': [239.5, 12.5, 245.54, 388.61] };
function enquadrar(img, [bx, by, bw, bh, cy], a) {
  if (!a.w || !a.h) return; // arte sem medidas (reserva do Scryfall): fica centralizada
  const [fx, fy] = a.foco || [0.5, 0.5];
  // No celular (caixa com "cy") a arte é larga e corta mais em altura: rosto grande que não cabe
  // ganha um zoom próprio ("zoomM" no enquadramento.json).
  const s = Math.max(bw / a.w, bh / a.h) * ((cy ? a.zoomM : null) ?? a.zoom ?? 1);
  const w = a.w * s, h = a.h * s;
  const x = Math.min(bx, Math.max(bx + bw - w, bx + bw / 2 - fx * w));
  const y = Math.min(by, Math.max(by + bh - h, (cy ?? by + bh / 2) - fy * h));
  img.setAttribute('x', x.toFixed(1)); img.setAttribute('y', y.toFixed(1));
  img.setAttribute('width', w.toFixed(1)); img.setAttribute('height', h.toFixed(1));
  img.setAttribute('preserveAspectRatio', 'none');
}

async function carregarArte(card) {
  const cmd = card.dataset.cmd;
  const artes = await artesDoComandante(cmd);
  const duplo = artes.length >= 2;
  card.classList.toggle('duplo', duplo);
  card.dataset.nome = nomeCmd(cmd, duplo);
  escreverCmd(card, card.dataset.nome, duplo);
  const alvos = duplo ? ['.a1', '.a2'] : ['.a0'];
  alvos.forEach((sel, i) => {
    const a = artes[i]; if (!a) return;
    const img = card.querySelector(sel);
    img.querySelector('title').textContent = 'Arte: ' + a.artista;
    enquadrar(img, (card.classList.contains('mobile') ? CAIXAS_M : CAIXAS)[sel], a);
    img.addEventListener('load', () => img.classList.add('ok'), { once: true });
    img.setAttribute('href', a.url);
  });
}

// No celular entra o card em pé; ao virar a tela ou mudar a largura, os cards são montados de novo.
let ULTIMA_MONTAGEM = null;
const MQ_MOBILE = window.matchMedia(MOBILE);
MQ_MOBILE.addEventListener('change', () => { if (ULTIMA_MONTAGEM) montar(...ULTIMA_MONTAGEM); });
function montar(alvo, eventos, novo = false) {
  ULTIMA_MONTAGEM = [alvo, eventos, novo];
  const desenhar = novo && MQ_MOBILE.matches ? cardSVGMobile : (e) => cardSVG(e, novo);
  alvo.innerHTML = eventos.length ? eventos.map(desenhar).join('') : '<div class="vazio">Nenhum evento.</div>';
  alvo.querySelectorAll('.card').forEach((c) => { ajustar(c); carregarArte(c); });
}

/* ---------- Card do Conquest Showdown ----------
   Modelo do Gabriel (2ª prancheta do .ai, o card de baixo), o mesmo no computador e no celular.
   O card inteiro leva à decklist; só o botão LINK DO TORNEIO leva ao evento.
   Coordenadas do .ai com X = x - 370.31 e Y = 1407.11 - y (o card começa em 0,0).
   Fontes como no .ai: edição Semibold, players Medium, nome do vencedor Gobold Extras 2,
   comandante Semibold + Regular, V-D-E Medium (letras) e Regular (números), LINK DO TORNEIO Regular. */
const SD = {
  edX: 37.23, edF: 63.9153, edLetra: -1.28, edFolga: 51.8, etqInclina: 42.68,
  nomeX: 56.33, nomeY: [1029.02, 1163.66], nomeF: 112.7588, nomeLim1: 1000,
  cmdR: 1102.7, cmdY: [1113.66, 1165.63], cmdF: 49.4959, cmdLim: 600,
};
const CAIXAS_SD = { '.a0': [10, 10, 1140.55, 1140.55, 480], '.a1': [10, 10, 565.27, 1140.55, 480], '.a2': [585.27, 10, 565.28, 1140.55, 480] };
const ICONE_SD = ['M0 0L2.17 0C2.171 -0 2.172 -0.001 2.174 -0.001L7.596 -3.441C7.597 -3.441 7.597 -3.441 7.597 -3.442L12.208 -8.413C12.209 -8.413 12.209 -8.414 12.21 -8.414L13.55 -9.188C13.551 -9.189 13.551 -9.19 13.552 -9.19L16.536 -14.234C16.536 -14.236 16.536 -14.238 16.536 -14.24L16.066 -15.389C16.066 -15.39 16.066 -15.391 16.065 -15.392L16.537 -18.997C16.537 -19 16.54 -19.002 16.542 -19.003L19.862 -19.682C19.863 -19.683 19.865 -19.684 19.866 -19.684L21.356 -21.854C21.356 -21.856 21.356 -21.858 21.356 -21.86L19.45 -26.298C19.449 -26.299 19.448 -26.3 19.447 -26.301L16.861 -27.773C16.86 -27.775 16.859 -27.776 16.858 -27.777L14.856 -34.429L14.855 -34.431L10.887 -40.366C10.886 -40.366 10.886 -40.367 10.885 -40.367L5.065 -45.225C5.064 -45.226 5.064 -45.226 5.063 -45.226L0.795 -47.077C0.793 -47.077 0.791 -47.077 0.789 -47.077L-4.443 -44.111C-4.444 -44.11 -4.444 -44.11 -4.444 -44.11L-8.942 -39.876L-8.943 -39.875L-13.384 -33.296C-13.384 -33.296 -13.385 -33.295 -13.385 -33.294L-14.65 -27.778C-14.652 -27.776 -14.653 -27.775 -14.654 -27.773L-16.956 -26.697C-16.957 -26.697 -16.957 -26.696 -16.958 -26.696L-19.205 -24.335C-19.205 -24.334 -19.206 -24.332 -19.206 -24.331L-19.206 -20.542C-19.206 -20.54 -19.205 -20.539 -19.204 -20.537L-17.81 -19.287C-17.808 -19.286 -17.807 -19.286 -17.805 -19.285L-14.94 -19.285C-14.937 -19.285 -14.934 -19.283 -14.934 -19.28L-14.292 -15.392C-14.292 -15.391 -14.292 -15.39 -14.292 -15.389L-14.65 -14.239C-14.65 -14.238 -14.65 -14.236 -14.65 -14.235L-12.195 -9.191C-12.194 -9.19 -12.192 -9.189 -12.191 -9.188L-10.589 -8.736C-10.588 -8.735 -10.587 -8.734 -10.586 -8.734L-6.41 -3.801C-6.41 -3.801 -6.409 -3.8 -6.409 -3.8L-0.003 -0.001C-0.002 -0.001 -0.001 -0 0 0', 'M0 0L0 3.82C0 3.823 0.003 3.826 0.007 3.826L3.828 3.826C3.831 3.826 3.834 3.823 3.834 3.82L3.834 0C3.834 -0.004 3.831 -0.007 3.828 -0.007L0.007 -0.007C0.003 -0.007 0 -0.004 0 0M7.448 -13.502C6.849 -13.314 6.479 -12.706 6.479 -12.078L6.479 -9.918C6.479 -9.29 6.849 -8.683 7.448 -8.495C8.435 -8.185 9.342 -8.913 9.342 -9.853L9.342 -12.143C9.342 -13.083 8.435 -13.811 7.448 -13.502M-4.534 -13.501C-5.133 -13.313 -5.502 -12.706 -5.502 -12.078L-5.502 -9.918C-5.502 -9.29 -5.133 -8.683 -4.534 -8.495C-3.547 -8.185 -2.64 -8.913 -2.64 -9.853L-2.64 -12.143C-2.64 -13.083 -3.547 -13.812 -4.534 -13.501M1.827 -17.445L1.834 -17.445L2.591 -17.877C6.308 -20.001 8.492 -19.845 9.609 -19.461L9.615 -19.459L9.621 -19.457C9.416 -19.238 9.247 -19.006 9.106 -18.776C8.846 -18.353 8.663 -17.907 8.523 -17.567L8.503 -17.517C8.36 -17.169 8.25 -16.9 8.109 -16.64C7.856 -16.171 7.506 -15.733 6.707 -15.372C5.839 -14.98 4.372 -14.651 1.83 -14.651C-0.517 -14.651 -1.892 -14.976 -2.728 -15.365C-3.509 -15.728 -3.904 -16.186 -4.215 -16.702C-4.37 -16.958 -4.497 -17.217 -4.652 -17.533C-4.673 -17.576 -4.695 -17.619 -4.717 -17.664C-4.89 -18.014 -5.108 -18.448 -5.399 -18.859C-5.553 -19.077 -5.724 -19.283 -5.915 -19.473C-4.787 -19.848 -2.611 -19.98 1.069 -17.877ZM-1.361 3.268L-1.361 0.441L-1.361 -0.948L-1.361 -0.961C-1.361 -1.173 -1.189 -1.345 -0.978 -1.345L4.774 -1.345C4.985 -1.345 5.157 -1.173 5.157 -0.961L5.157 -0.957L5.16 -0.957L5.157 4.801L5.157 4.801L5.157 4.803L5.157 4.805L5.157 4.81L5.156 4.81C5.145 5.011 4.978 5.171 4.774 5.171L-0.978 5.171C-1.182 5.171 -1.349 5.011 -1.36 4.81L-1.361 4.81ZM-11.758 -6.68C-11.992 -7.702 -12.116 -8.767 -12.116 -9.86C-12.116 -11.073 -11.964 -12.248 -11.679 -13.368L-11.646 -13.5L-11.636 -13.634C-11.635 -13.639 -11.635 -13.643 -11.635 -13.648C-11.634 -13.652 -11.634 -13.657 -11.633 -13.661C-10.997 -18.435 -8.151 -22.701 -5.014 -25.819C-3.456 -27.367 -1.866 -28.592 -0.522 -29.419C0.151 -29.833 0.741 -30.134 1.219 -30.328C1.729 -30.534 1.996 -30.57 2.06 -30.57C2.123 -30.57 2.39 -30.534 2.899 -30.328C3.377 -30.135 3.967 -29.833 4.639 -29.42C5.983 -28.594 7.571 -27.371 9.128 -25.824C12.264 -22.709 15.111 -18.447 15.75 -13.676L15.763 -13.582L15.788 -13.489C16.093 -12.332 16.256 -11.116 16.256 -9.86C16.256 -8.735 16.125 -7.641 15.877 -6.592C15.671 -6.669 15.447 -6.711 15.213 -6.711L14.242 -6.711C14.243 -6.738 14.243 -6.766 14.243 -6.793L14.243 -13.303C14.243 -15 12.867 -16.376 11.17 -16.376L9.686 -16.376C9.767 -16.557 9.841 -16.737 9.913 -16.915C10.18 -17.567 10.428 -18.174 10.952 -18.609C11.295 -18.894 11.756 -19.106 12.418 -19.208C12.42 -19.208 12.423 -19.207 12.422 -19.209C12.408 -19.232 12.017 -19.887 11.105 -20.444C9.614 -21.356 6.732 -22.007 1.834 -19.21L1.827 -19.21C-3.067 -22.005 -5.949 -21.357 -7.441 -20.446C-8.355 -19.888 -8.748 -19.232 -8.761 -19.209C-8.762 -19.207 -8.759 -19.208 -8.757 -19.208C-8.11 -19.108 -7.639 -18.903 -7.274 -18.628C-6.679 -18.179 -6.365 -17.541 -6.029 -16.858L-6.029 -16.858L-6.029 -16.857C-5.951 -16.699 -5.872 -16.537 -5.788 -16.376L-7.413 -16.376C-9.111 -16.376 -10.487 -14.999 -10.487 -13.302L-10.487 -6.793C-10.487 -6.766 -10.486 -6.738 -10.486 -6.711L-11.416 -6.711C-11.533 -6.711 -11.647 -6.7 -11.758 -6.68M-11.241 0.451C-10.777 1.43 -10.235 2.371 -9.639 3.265C-9.638 3.266 -9.636 3.267 -9.634 3.268L-2.901 3.268C-2.898 3.268 -2.895 3.265 -2.895 3.261L-2.895 0.448C-2.895 0.444 -2.898 0.441 -2.901 0.441L-11.235 0.441C-11.24 0.441 -11.243 0.446 -11.241 0.451M11.292 4.801C11.297 4.801 11.301 4.808 11.297 4.812C10.563 5.752 9.777 6.628 8.972 7.428C7.414 8.977 5.825 10.201 4.48 11.028C3.808 11.442 3.217 11.743 2.739 11.937C2.229 12.143 1.962 12.179 1.898 12.179C1.835 12.179 1.567 12.143 1.058 11.937C0.58 11.743 -0.011 11.442 -0.684 11.028C-2.028 10.201 -3.617 8.977 -5.175 7.428C-5.98 6.628 -6.766 5.752 -7.5 4.812C-7.504 4.808 -7.501 4.801 -7.495 4.801L-2.901 4.801C-2.897 4.801 -2.895 4.804 -2.895 4.807C-2.884 5.857 -2.03 6.704 -0.978 6.704L4.774 6.704C5.826 6.704 6.68 5.857 6.69 4.807C6.69 4.804 6.693 4.801 6.696 4.801ZM13.361 3.265C13.956 2.371 14.498 1.43 14.963 0.451C14.965 0.446 14.961 0.441 14.957 0.441L6.697 0.441C6.693 0.441 6.69 0.444 6.69 0.448L6.69 3.261C6.69 3.265 6.693 3.268 6.697 3.268L13.355 3.268C13.357 3.267 13.359 3.266 13.361 3.265M-10.815 -0.948C-10.817 -0.948 -10.82 -0.95 -10.821 -0.953C-11.284 -2.165 -11.621 -3.429 -11.794 -4.73C-11.828 -4.98 -11.638 -5.177 -11.416 -5.177L15.213 -5.177C15.435 -5.177 15.624 -4.98 15.591 -4.73C15.418 -3.429 15.08 -2.165 14.618 -0.953C14.617 -0.95 14.614 -0.948 14.611 -0.948L6.697 -0.948C6.693 -0.948 6.69 -0.951 6.69 -0.955C6.69 -2.017 5.83 -2.878 4.767 -2.878L-0.972 -2.878C-2.034 -2.878 -2.895 -2.017 -2.895 -0.955C-2.895 -0.951 -2.898 -0.948 -2.901 -0.948ZM-12.452 -0.947C-12.524 -0.933 -12.592 -0.909 -12.655 -0.876C-12.973 -0.711 -13.148 -0.331 -13.033 0.037C-13.025 0.063 -13.016 0.089 -13.005 0.116C-12.422 1.529 -11.688 2.866 -10.861 4.109L-10.86 4.112C-10.717 4.326 -10.526 4.498 -10.307 4.616C-10.086 4.736 -9.837 4.801 -9.579 4.801L-9.422 4.801C-5.547 10.234 -0.011 13.712 1.898 13.712C3.807 13.712 9.342 10.235 13.216 4.804C13.218 4.802 13.22 4.801 13.222 4.801L13.38 4.801C13.887 4.801 14.368 4.557 14.649 4.135C15.483 2.884 16.223 1.539 16.81 0.116C16.883 -0.063 16.885 -0.247 16.834 -0.411C16.775 -0.609 16.638 -0.779 16.452 -0.876C16.389 -0.909 16.321 -0.933 16.248 -0.947C16.65 -2.098 16.947 -3.294 17.111 -4.527C17.142 -4.757 17.131 -4.982 17.085 -5.195C17.147 -5.395 17.206 -5.597 17.26 -5.8C17.297 -5.79 17.334 -5.78 17.371 -5.77C18.772 -5.409 20.292 -5.479 21.044 -6.372C22.193 -7.736 21.143 -10.539 19.809 -11.905C19.715 -12.002 19.619 -12.091 19.523 -12.172C19.224 -12.424 18.894 -12.616 18.549 -12.751C18.203 -12.885 17.842 -12.961 17.48 -12.98C17.418 -13.283 17.349 -13.583 17.27 -13.88L17.27 -13.88C15.868 -24.333 4.913 -32.103 2.06 -32.103C-0.795 -32.103 -11.761 -24.325 -13.153 -13.863C-13.154 -13.854 -13.156 -13.844 -13.157 -13.834C-13.16 -13.805 -13.163 -13.776 -13.165 -13.747C-13.23 -13.494 -13.288 -13.238 -13.34 -12.98C-14.186 -13.025 -15.049 -12.76 -15.748 -12.172C-15.931 -12.018 -16.111 -11.835 -16.283 -11.63C-16.746 -11.079 -17.156 -10.367 -17.427 -9.626C-17.863 -8.431 -17.934 -7.16 -17.269 -6.372C-17.076 -6.143 -16.833 -5.968 -16.555 -5.841C-15.942 -5.561 -15.157 -5.51 -14.36 -5.619C-14.25 -5.634 -14.139 -5.653 -14.029 -5.673C-13.796 -5.718 -13.564 -5.775 -13.337 -5.843C-13.273 -5.862 -13.21 -5.882 -13.147 -5.902C-13.13 -5.838 -13.114 -5.775 -13.096 -5.711C-13.277 -5.38 -13.363 -4.992 -13.321 -4.586C-13.319 -4.566 -13.317 -4.547 -13.314 -4.527C-13.301 -4.427 -13.287 -4.327 -13.272 -4.227C-13.275 -4.252 -13.279 -4.277 -13.283 -4.302C-13.114 -3.148 -12.828 -2.027 -12.452 -0.947M-12.34 3.917C-12.99 2.855 -13.575 1.731 -14.061 0.551C-14.086 0.491 -14.107 0.431 -14.126 0.37C-14.32 -0.261 -14.172 -0.907 -13.797 -1.381C-13.797 -1.383 -13.796 -1.385 -13.796 -1.386C-14.088 -2.353 -14.311 -3.351 -14.447 -4.377C-14.451 -4.404 -14.454 -4.431 -14.457 -4.458C-14.823 -4.421 -15.19 -4.413 -15.55 -4.44C-16.458 -4.509 -17.456 -4.821 -18.143 -5.636C-19.147 -6.828 -18.994 -8.477 -18.607 -9.702C-18.204 -10.981 -17.41 -12.266 -16.484 -13.046C-15.831 -13.595 -15.069 -13.933 -14.283 -14.064C-14.281 -14.064 -14.279 -14.067 -14.278 -14.069C-13.523 -19.616 -10.263 -24.375 -6.901 -27.716C-5.206 -29.4 -3.456 -30.755 -1.925 -31.697C-1.16 -32.168 -0.434 -32.544 0.214 -32.807C0.839 -33.06 1.484 -33.245 2.06 -33.245C2.635 -33.245 3.279 -33.061 3.904 -32.808C4.552 -32.545 5.277 -32.169 6.042 -31.699C7.572 -30.758 9.321 -29.404 11.015 -27.722C14.391 -24.368 17.665 -19.586 18.406 -14.01C18.413 -14.001 18.419 -13.995 18.426 -13.987C19.081 -13.821 19.709 -13.509 20.259 -13.046C21.185 -12.266 21.978 -10.981 22.382 -9.702C22.768 -8.477 22.922 -6.828 21.917 -5.636C21.281 -4.88 20.376 -4.558 19.53 -4.46C19.112 -4.411 18.681 -4.414 18.253 -4.456C18.25 -4.429 18.247 -4.403 18.244 -4.377C18.107 -3.351 17.885 -2.353 17.593 -1.386C17.593 -1.384 17.593 -1.383 17.594 -1.381C17.744 -1.191 17.857 -0.974 17.927 -0.743C18.053 -0.335 18.044 0.12 17.866 0.551C17.379 1.731 16.795 2.856 16.144 3.917C15.784 4.505 15.298 5.006 14.71 5.366L13.825 5.908C11.876 8.533 9.575 10.687 7.498 12.214C6.401 13.021 5.349 13.664 4.426 14.112C3.544 14.539 2.646 14.855 1.898 14.855C1.151 14.855 0.252 14.539 -0.629 14.112C-1.553 13.664 -2.604 13.021 -3.701 12.214C-5.779 10.687 -8.08 8.532 -10.03 5.907L-10.906 5.367C-11.494 5.006 -11.979 4.505 -12.34 3.917'];
const medidor = document.createElement('canvas').getContext('2d');
function medirTxt(txt, peso, tam, familia = 'Clash Display') { medidor.font = `${peso} ${tam}px "${familia}"`; return medidor.measureText(txt).width; }

function cardSVGShowdown(s) {
  const sd = s.saldo || { v: '–', d: '–', e: '–' };
  const lnk = (url, dentro, cls = '') => (url ? `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener">${dentro}</a>` : `<g class="${cls}">${dentro}</g>`);
  const img = (sel, clip) => `<image class="arte ${sel.slice(1)}" clip-path="url(#${clip})" preserveAspectRatio="xMidYMid slice" x="10" y="10" width="1140.55" height="1140.55"><title></title></image>`;
  return `<svg class="card sd-card" viewBox="0 0 1176 1356" role="img" aria-label="${esc(s.edicao + 'ª edição: ' + s.player + ' com ' + s.comandante)}" data-cmd="${esc(s.comandante)}">
    <polygon points="1175.54,233.77 986.78,45 35,45 35,1355.55 1175.54,1355.55" fill="${VERMELHO}"/>
    <polygon points="5,1325.55 5,5 963.85,5 1155.55,196.7 1155.55,1325.55" fill="${PAINEL}"/>
    <path fill="${VERMELHO}" fill-rule="evenodd" d="M0,0 L965.92,0 L968.85,2.93 L1157.62,191.7 L1160.54,194.63 L1160.55,1330.55 L0,1330.55 Z M10,10 L10,1320.55 L1150.55,1320.55 L1150.54,198.77 L961.78,10 Z"/>
    ${lnk(s.deck, `<g class="so-unica">${img('.a0', 'clip-sd')}</g>
      <g class="so-duplo">${img('.a1', 'clip-sd1')}${img('.a2', 'clip-sd2')}<rect x="575.27" y="10" width="10" height="1140.55" fill="${VERMELHO}"/></g>
    <polygon points="10,10 961.78,10 1150.55,198.77 1150.55,1320.55 10,1320.55" fill="url(#g-sd)"/>
    <polygon class="sd-etq" points="378.32,129.77 3.83,129.77 3.83,3.77 421,3.77" fill="${VERMELHO}"/>
    <text class="sd-ed" transform="translate(37.23 74.13) skewX(-10.385)" font-size="${SD.edF}" font-weight="600" letter-spacing="${SD.edLetra}" fill="#fff">${s.edicao}ª EDIÇÃO</text>
    <text transform="translate(40.8 114.17) skewX(-8.19)" font-size="34.2989" font-weight="500" fill="${PAINEL}">${s.players ?? '?'} PLAYERS</text>
    <text class="sd-nome" font-size="${SD.nomeF}" fill="#fff" style="font-family:'Gobold Extras 2',sans-serif"></text>
    <text class="sd-cmd" font-size="${SD.cmdF}" fill="#fff" text-anchor="end"></text>
    <g class="vde">
      <!-- caixas com contorno de 2,9 (0,9 do .ai + 2, pedido do Gabriel), crescendo para dentro -->
      <path fill="${VERMELHO}" fill-rule="evenodd" d="M700.3,1212 h111.79 v51.14 h-111.79 Z M703.2,1214.9 v45.34 h105.99 v-45.34 Z M843.23,1212 h111.79 v51.14 h-111.79 Z M846.13,1214.9 v45.34 h105.99 v-45.34 Z M990.35,1212 h111.79 v51.14 h-111.79 Z M993.25,1214.9 v45.34 h105.99 v-45.34 Z"/>
      <!-- texto 2 pt menor que no .ai, letras em Medium, centrado em cada caixa -->
      <g font-size="38.8044" fill="#fff" text-anchor="middle">
        <text x="756.2" y="1251.2"><tspan font-weight="500">V: </tspan><tspan font-weight="400">${sd.v}</tspan></text>
        <text x="899.13" y="1251.2"><tspan font-weight="500">D: </tspan><tspan font-weight="400">${sd.d}</tspan></text>
        <text x="1046.25" y="1251.2"><tspan font-weight="500">E: </tspan><tspan font-weight="400">${sd.e}</tspan></text>
      </g>
    </g>
    <polygon points="1150.55,1277.27 10,1321.55 1150.55,1321.55" fill="${VERMELHO}"/>`, 'link-arte')}
    ${lnk(s.evento, `<rect class="botao" x="56.33" y="1195.27" width="402.86" height="81" fill="url(#g-sd-link)"/>
      <path transform="translate(108.21 1212.63) scale(1 -1)" fill="#001919" d="${ICONE_SD[0]}"/>
      <path transform="translate(106.89 1226.57) scale(1 -1)" fill="#e5ffff" fill-rule="evenodd" d="${ICONE_SD[1]}"/>
      <text x="146.35" y="1245.58" font-size="33.981" font-weight="400" fill="#fff">LINK DO TORNEIO</text>`, 'btn-torneio')}
  </svg>`;
}

// textos que mudam de tamanho: etiqueta da edição, nome do vencedor (1 ou 2 linhas) e comandante
function ajustarSD(card) {
  const s = card.__sd;
  // etiqueta da edição: o canto direito acompanha o fim do texto, com a mesma folga do modelo
  const ed = card.querySelector('.sd-ed').textContent;
  const fimEd = SD.edX + medirTxt(ed, 600, SD.edF) + SD.edLetra * ed.length + SD.edFolga;
  const dir = Math.max(fimEd, 300);
  card.querySelector('.sd-etq').setAttribute('points', `${(dir - SD.etqInclina).toFixed(2)},129.77 3.83,129.77 3.83,3.77 ${dir.toFixed(2)},3.77`);

  // comandante: até a vírgula em Semibold, o resto em Regular; partners: os dois primeiros nomes
  const frente = String(s.comandante).split('//')[0].trim();
  let l1 = '', l2 = '', p2 = 400;
  const partes = frente.split(SEP_PARTNER);
  if (partes.length >= 2) { l1 = primeiroNome(partes[0]) + ' &'; l2 = primeiroNome(partes[1]); p2 = 600; }
  else if (frente.includes(',')) { const i = frente.indexOf(','); l1 = frente.slice(0, i + 1); l2 = frente.slice(i + 1).trim(); }
  else { l2 = frente; p2 = 600; }
  const larg = (f) => Math.max(l1 ? medirTxt(l1, 600, f) : 0, medirTxt(l2, p2, f));
  let fc = SD.cmdF;
  while (larg(fc) > SD.cmdLim && fc > SD.cmdF * 0.7) fc -= 0.5;
  const tc = card.querySelector('.sd-cmd');
  tc.setAttribute('font-size', fc);
  // partners: o "&" sempre em Clash Regular
  const l1html = l1.endsWith(' &') ? `${esc(l1.slice(0, -2))}<tspan font-weight="400"> &amp;</tspan>` : esc(l1);
  tc.innerHTML = (l1 ? `<tspan x="${SD.cmdR}" y="${SD.cmdY[0]}" font-weight="600">${l1html}</tspan>` : '')
    + `<tspan x="${SD.cmdR}" y="${SD.cmdY[1]}" font-weight="${p2}">${esc(l2)}</tspan>`;
  const iniCmd = SD.cmdR - larg(fc);

  // vencedor: uma palavra fica numa linha (embaixo); mais de uma, divide em duas linhas equilibradas
  const pal = String(s.player).toUpperCase().split(/\s+/).filter(Boolean);
  const mg = (t, f) => medirTxt(t, 400, f, 'Gobold Extras 2');
  let linhas = [pal.join(' ')];
  if (pal.length > 1) {
    let melhor = null;
    for (let k = 1; k < pal.length; k++) {
      const a = pal.slice(0, k).join(' '), b = pal.slice(k).join(' ');
      const pior = Math.max(mg(a, SD.nomeF), mg(b, SD.nomeF));
      if (!melhor || pior < melhor.pior) melhor = { pior, linhas: [a, b] };
    }
    linhas = melhor.linhas;
  }
  const lim2 = iniCmd - 40 - SD.nomeX;
  const cabe = (f) => (linhas.length === 2 ? mg(linhas[0], f) <= SD.nomeLim1 && mg(linhas[1], f) <= lim2 : mg(linhas[0], f) <= lim2);
  let fn = SD.nomeF;
  while (!cabe(fn) && fn > SD.nomeF * 0.55) fn -= 1;
  const tn = card.querySelector('.sd-nome');
  tn.setAttribute('font-size', fn);
  const ys = linhas.length === 2 ? SD.nomeY : [SD.nomeY[1]];
  tn.innerHTML = linhas.map((t, i) => `<tspan x="${SD.nomeX}" y="${ys[i]}">${esc(t)}</tspan>`).join('');
}

async function carregarArteSD(card) {
  const artes = await artesDoComandante(card.dataset.cmd);
  const duplo = artes.length >= 2;
  card.classList.toggle('duplo', duplo);
  (duplo ? ['.a1', '.a2'] : ['.a0']).forEach((sel, i) => {
    const a = artes[i]; if (!a) return;
    const img = card.querySelector(sel);
    img.querySelector('title').textContent = 'Arte: ' + a.artista;
    enquadrar(img, CAIXAS_SD[sel], a);
    img.addEventListener('load', () => img.classList.add('ok'), { once: true });
    img.setAttribute('href', a.url);
  });
}

// monta os cards do Showdown; as artes carregam quando o card chega perto da tela
function montarShowdown(alvo, lista) {
  alvo.innerHTML = lista.map(cardSVGShowdown).join('');
  const cards = [...alvo.querySelectorAll('.sd-card')];
  cards.forEach((c, i) => { c.__sd = lista[i]; });
  const ajustarTodos = () => cards.forEach(ajustarSD);
  ajustarTodos();
  document.fonts.ready.then(ajustarTodos); // mede de novo quando as fontes terminarem de carregar
  const obs = new IntersectionObserver((itens) => {
    for (const it of itens) if (it.isIntersecting) { obs.unobserve(it.target); carregarArteSD(it.target); }
  }, { rootMargin: '300px' });
  cards.forEach((c) => obs.observe(c));
}

