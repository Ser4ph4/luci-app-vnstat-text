include $(TOPDIR)/rules.mk

LUCI_TITLE:=LuCI vnStat Text-only view
LUCI_DEPENDS:=+vnstat
LUCI_PKGARCH:=all

PKG_NAME:=luci-app-vnstat-text
PKG_VERSION:=1.0
PKG_RELEASE:=1

include $(TOPDIR)/feeds/luci/luci.mk

# signature