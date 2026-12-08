# luci-app-vnstat-text

Painel de tráfego de rede para o LuCI (OpenWrt) baseado no [vnStat](https://humdi.net/vnstat/).
Mostra consumo da hora, do dia, do mês e acumulado, com visual integrado ao tema
[Argon](https://github.com/jerrykuku/luci-theme-argon) (claro, escuro ou automático) e
fallbacks para funcionar em outros temas.

![Painel](docs/screenshot.png)

> Ajuste o caminho da imagem acima para o print que está em `docs/`.

## Recursos

- Cartões de **Esta hora**, **Hoje**, **Este mês** e **Total acumulado**, com download e upload separados.
- **Distribuição** acumulada entre download e upload, razão upload ÷ download e **média diária**.
- **Projeção do mês** e comparação com o mês anterior (ignora meses parciais).
- **Pico de velocidade** das últimas horas, maior dia do histórico e gráfico das últimas 24 horas.
- Consumo dos **últimos 7 dias** e ranking dos **5 dias de maior tráfego**.
- Abas por interface, no cabeçalho, ao lado do botão Atualizar.
- Rodapé com tamanho do banco, caminho do arquivo e **data de início do monitoramento**.
- Cabeçalho com a hora da consulta e a hora até a qual os dados do banco valem (**dados até**).
- Atualização automática a cada 60 s; se a consulta falhar, os dados antigos ficam na tela com o aviso
  **sem resposta desde HH:MM**.
- Só leitura: o painel executa `vnstat --json` e lê o tamanho do banco, nunca grava nada na flash.

## Requisitos

- OpenWrt com LuCI (testado no 25.12) e o pacote `vnstat2` instalado e com o `vnstatd` rodando.
- Pelo menos uma interface cadastrada no vnStat (por exemplo, a WAN).
- Navegador atual. Em navegadores sem `color-mix()` o painel usa cores fixas de reserva.

## Estrutura

```
htdocs/   -> arquivos estáticos do LuCI (view overview.js)
root/     -> menu.d (entrada de menu) e acl.d (permissões do rpcd)
docs/     -> imagens e documentação
Makefile  -> empacotamento pelo SDK do OpenWrt
```

## Instalação manual

Na raiz do projeto, enviando por ssh (ajuste o IP do roteador):

```bash
tar -C htdocs -cf - . | ssh root@192.168.1.1 'tar -C /www -xf -'
tar -C root   -cf - . | ssh root@192.168.1.1 'tar -C / -xf -'
ssh root@192.168.1.1 '/etc/init.d/rpcd reload; rm -f /tmp/luci-indexcache*'
```

Depois, atualize a página do LuCI com Ctrl+F5.

Para atualizar só o painel, sem mexer em menu e permissões, basta enviar o `overview.js`:

```bash
tar -C htdocs -cf - luci-static/resources/view/vnstat-text/overview.js \
  | ssh root@192.168.1.1 'tar -C /www -xf -'
```

Para manter a instalação depois de um `sysupgrade`, acrescente os arquivos ao `/etc/sysupgrade.conf`.

## Configuração do vnStat (recomendada)

Em `/etc/vnstat.conf`:

- `DatabaseDir "/etc/vnstat"`: o padrão do OpenWrt pode deixar o banco em `/var/lib/vnstat`,
  que fica na RAM e **é apagado a cada reinicialização**. Coloque o banco em um diretório
  persistente e faça backups periódicos.
- `SaveInterval`: define de quanto em quanto tempo o `vnstatd` grava o banco. Valores maiores
  poupam a flash, mas os números do painel ficam atrasados até esse intervalo (o cabeçalho
  mostra até que horas os dados valem) e, num desligamento sem aviso, esse intervalo de tráfego se perde.
- `DailyDays`, `MonthlyMonths` e `YearlyYears` com `-1` guardam o histórico sem limite.

Cadastre a interface a monitorar, por exemplo:

```bash
vnstat --add -i eth1
/etc/init.d/vnstat restart
```

## Solução de problemas

| Sintoma | O que verificar |
|---|---|
| "Não foi possível obter os dados do vnStat" | `vnstat2` instalado, `vnstatd` ativo e permissões em `acl.d` aplicadas (`rpcd reload`) |
| Rodapé com "indisponível" para o banco | O `rpcd` não tem permissão de leitura no arquivo; confira o `acl.d` e o `DatabaseDir` |
| Mudanças não aparecem | Ctrl+F5 e, se preciso, `rm -f /tmp/luci-indexcache*` no roteador |
| Aviso "sem resposta desde …" | A consulta ao vnStat falhou; os dados exibidos são da última consulta bem-sucedida |
| "Monitorando desde" indisponível | A versão do vnStat não informa o campo `created` no JSON |
