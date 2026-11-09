# luci-app-vnstat-text

Dashboard moderna e leve de tráfego de rede usando **vnStat** para OpenWrt / LuCI.

![Screenshot](docs/screenshot.png)  <!-- opcional -->

## Características

- Visual dark moderno (estilo Dracula)
- Cards de Esta hora / Hoje / Este mês / Total
- Distribuição RX/TX com gráfico
- Últimos 7 dias
- Ranking dos dias de maior tráfego
- Auto-refresh
- Muito leve (ideal para roteadores como Flint 2, MT798x, etc)

## Dependências

- `vnstat`
- `luci-base`

## Instalação

### Via feed (recomendado)

Adicione no `feeds.conf.default` do seu buildroot:

```bash
src-git vnstattext https://github.com/Ser4ph4/luci-app-vnstat-text.git
