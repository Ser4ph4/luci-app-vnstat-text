#!/bin/bash

# Define o nome do container (usa 'openwrt' por padrão se não for informado)
CONTAINER_NAME="${1:-openwrt}"

echo "--> Copiando arquivos do pacote para o container '$CONTAINER_NAME'..."

# 1. Copia arquivos de backend (ACL e Menu)
docker cp root/. "$CONTAINER_NAME":/

# 2. Copia a view em JavaScript para o diretório do servidor web do LuCI
docker cp htdocs/luci-static/resources/view/vnstat-text "$CONTAINER_NAME":/www/luci-static/resources/view/

echo "--> Reiniciando serviços e limpando o cache do LuCI..."
docker exec "$CONTAINER_NAME" sh -c "
    /etc/init.d/rpcd restart
    /etc/init.d/vnstat start 2>/dev/null
    rm -rf /tmp/luci-indexcache /tmp/luci-modulecache/*
"

echo "--> Pronto! Atualize o seu navegador em http://localhost:8080/cgi-bin/luci/"
