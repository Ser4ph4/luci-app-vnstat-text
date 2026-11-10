include $(TOPDIR)/rules.mk

LUCI_TITLE:=LuCI vnStat Text Dashboard
LUCI_DESCRIPTION:=Modern and lightweight network traffic dashboard using vnStat
LUCI_DEPENDS:=+vnstat +luci-base
LUCI_PKGARCH:=all

PKG_LICENSE:=Apache-2.0
PKG_MAINTAINER:=Ser4ph4

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
