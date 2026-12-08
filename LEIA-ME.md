# Site do Report Semanal · Conquest Brasil

Site simples (HTML, CSS e JavaScript, sem nada para instalar) que mostra os campeões de cada semana, os rankings da temporada, o histórico com busca e as edições do Conquest Showdown. Os dados vêm da planilha "Report Semanal Conquest: Decklists". As artes vêm do Scryfall e trazem o crédito do artista.

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | estrutura da página |
| `estilo.css` | visual (cores, fontes, cards) |
| `app.js` | interatividade. No topo ficam a lista de **lojas** (nome e cidade) e os **apelidos** (mesmo player com nomes diferentes) |
| `dados.json` | os dados da planilha, gerados pelo script |
| `assets/` | logos |
| `_ferramentas/Atualizar dados.ps1` | baixa a planilha e gera o `dados.json` (por enquanto só 2026; a aba de 2025 com datas erradas é ignorada) |
| `_ferramentas/Preparar artes.ps1` | pega a arte de cada comandante na pasta **Artes MTG** (se faltar ou for pequena, baixa do **mtgpics** e salva lá com o nome oficial), faz uma cópia leve em `artes/` e gera o `artes.json`. Sem arte local, o site usa a do Scryfall |
| `artes/`, `artes.json` | artes dos comandantes usadas no site (cópias leves; comandante repetido reaproveita a que já existe) |
| `_ferramentas/enquadramento.json` | enquadramento de cada arte, como nos slides: `foco` [x, y] = ponto do rosto (0 a 1) e `zoom`. Opcional: `zoomM`, um zoom só para o card do celular (a arte lá é mais larga e corta mais em altura; use 1 quando o rosto for grande e ficar cortado). Arte nova sem entrada fica centralizada: acrescentar aqui e rodar o `Preparar artes.ps1` de novo |
| `cards.js` | desenho do card do campeão (modelo novo, em SVG), quebra do nome do comandante e enquadramento das artes. Telas de até 640 px usam o card em pé do celular (`cardSVGMobile`). O card do Conquest Showdown (`cardSVGShowdown`, 2ª prancheta do .ai) é o mesmo no computador e no celular |
| `fontes/` | Clash Display e Gobold Extras 2 (copiadas de `#Materiais\Fontes`) |
| `_ferramentas/Servidor local.ps1` | abre o site em http://localhost:8080 para testar no PC |

## Atualizar toda semana

1. Depois de rodar o Apps Script da planilha, clicar com o botão direito em `_ferramentas\Atualizar dados.ps1` › **Executar com o PowerShell**.
2. Rodar `_ferramentas\Preparar artes.ps1` do mesmo jeito (só busca o que ainda não tem).
3. Artes novas sem entrada no `enquadramento.json` ficam centralizadas: marcar o rosto (`foco`/`zoom`, conferindo também o recorte do celular) e rodar o `Preparar artes.ps1` de novo.
4. Se a semana tiver capa no Instagram, acrescentar a linha na lista `CAPAS` do `app.js`.
5. Conferir no servidor local (`Servidor local.ps1`) e fazer um commit na pasta `Site Report` (git que vem no GitHub Desktop: `%LOCALAPPDATA%\GitHubDesktop\app-*\resources\app\git\cmd\git.exe`).
6. No GitHub Desktop, clicar em **Push origin**. Em 1 a 2 minutos o site atualiza.

## Showdown: seasons e fundo

- A seção do Showdown tem um seletor de season (igual ao das semanas). Para começar uma season nova, escrever **SEASON 2** (ou TEMPORADA 2) numa linha da coluna E da aba do Showdown, acima da primeira edição dela; as edições abaixo dessa linha entram na Season 2. Também vale uma aba nova com "Season 2" no nome. Sem nada disso, tudo é Season 1.
- O fundo preto da seção mostra sempre a arte do **último campeão** do Showdown (P&B, 10% e granulado), sozinho, sem precisar mexer em nada. Partners e Backgrounds: só uma arte no fundo, a do primeiro nome (nos Backgrounds, a criatura).
- No card do Showdown, o "&" dos partners fica sempre em Clash Regular.

## Onde está publicado

**GitHub Pages:** repositório público `gaboozera/reportconquestbrasil` (Settings › Pages › branch `main`, pasta `/ (root)`). Site: https://gaboozera.github.io/reportconquestbrasil/

A pasta `_ferramentas/` não vai para o GitHub (está no `.gitignore`).

## Links diretos para uma semana

`.../?semana=2026-11-22` abre direto na semana que começa em 22/11.
