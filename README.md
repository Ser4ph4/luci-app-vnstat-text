# luci-app-vnstat-text

Dashboard moderna e leve de tráfego de rede usando vnStat para OpenWrt/LuCI.

## Dependências
- `vnstat`
- `luci-base`

## Instalação

### Via feed
```bash
echo "src-git vnstattext https://github.com/SEU_USER/luci-app-vnstat-text.git" >> feeds.conf.default
./scripts/feeds update vnstattext
./scripts/feeds install luci-app-vnstat-text
make menuconfig   # selecione o pacote
make package/luci-app-vnstat-text/compile
