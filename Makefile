OS=$(shell uname -s)

all: install-packages configure

link: link-dotfiles link-acfiles link-ai

validate-os:
	OS=${OS} ./scripts/validate_os.sh

install-packages: validate-os link-dotfiles link-acfiles link-ai
	OS=${OS} ./scripts/install_packages.sh

link-dotfiles:
	./scripts/link_dotfiles.sh

link-acfiles:
	./scripts/link_acfiles.sh

.PHONY: link-ai
link-ai:
	./scripts/link_ai.sh

enable-ssh: validate-os
	OS=${OS} ./scripts/enable_ssh.sh

configure: validate-os
	OS=${OS} ./scripts/configure.sh
