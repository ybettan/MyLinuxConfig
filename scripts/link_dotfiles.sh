#!/bin/bash

source scripts/print_summary.sh

links=()
failedLinks=()

links+=("bashrc")
links+=("bash_profile")
links+=("aliases")
links+=("nvim")
links+=("tmux.conf")
links+=("launchers")
links+=("gitconfig")
links+=("ssh.config")
links+=("taskrc")
links+=("bugwarriorrc")
links+=("logid.cfg")
links+=("claude")
links+=("opencode")
[[ $os == "Darwin" ]] && links+=("alacritty.yml")

for l in ${links[*]}; do

    if [[ $l == "ssh.config" ]]; then
        mkdir -p ~/.ssh
        ln -s -f $(pwd)/dotfiles/$l ~/.ssh/config && echo "linked dotfile .$l" || failedLinks+=($l)
    elif [[ $l == "nvim" ]]; then
        mkdir -p ~/.config
        ln -s -f -n $(pwd)/dotfiles/$l ~/.config/nvim && echo "linked dotfile .$l" || failedLinks+=($l)
    elif [[ $l == "claude" ]]; then
        mkdir -p ~/.claude
        ln -s -f $(pwd)/dotfiles/claude/statusline.sh ~/.claude/statusline.sh && echo "linked dotfile claude/statusline.sh" || failedLinks+=($l)
        ln -s -f $(pwd)/dotfiles/claude/settings.json ~/.claude/settings.json && echo "linked dotfile claude/settings.json" || failedLinks+=($l)
    elif [[ $l == "opencode" ]]; then
        mkdir -p ~/.config/opencode/opencode ~/.config/opencode-enmaas/opencode
        ln -s -f "$(pwd)/dotfiles/opencode/opencode.json" \
            ~/.config/opencode/opencode/opencode.json \
            && echo "linked dotfile opencode/opencode.json to ~/.config/opencode/opencode" || failedLinks+=($l)
        ln -s -f "$(pwd)/dotfiles/opencode/enmaas.opencode.json" \
            ~/.config/opencode-enmaas/opencode/opencode.json \
            && echo "linked dotfile opencode/enmaas.opencode.json to ~/.config/opencode-enmaas/opencode" || failedLinks+=($l)
        for opencode_home in ~/.config/opencode/opencode ~/.config/opencode-enmaas/opencode; do
            ln -s -f "$(pwd)/dotfiles/opencode/cli.json" "$opencode_home/cli.json" \
                && echo "linked dotfile opencode/cli.json to $opencode_home" || failedLinks+=($l)
            # ln treats a real directory as a target directory and would nest
            # the link inside it, so require a one-time manual move first.
            if [[ -d $opencode_home/plugins && ! -L $opencode_home/plugins ]]; then
                echo "move $opencode_home/plugins aside once, then rerun make link" >&2
                failedLinks+=($l)
                continue
            fi
            ln -s -f -n "$(pwd)/dotfiles/opencode/plugins" "$opencode_home/plugins" \
                && echo "linked dotfile opencode/plugins to $opencode_home" || failedLinks+=($l)
        done
    elif [[ $l == "logid.cfg" ]]; then
        sudo ln -s -f $(pwd)/dotfiles/logid.cfg /etc/logid.cfg
    else
        ln -s -f $(pwd)/dotfiles/$l ~/.$l && echo "linked dotfile .$l" || failedLinks+=($l)
    fi
done

# without this sometimes ssh command doesn't work
chmod 600 ~/.ssh/config

# macOS terminal source .bash_profile and linux terminal source .bashrc, so
# this solution covers both cases since this .bash_profile sources .bashrc
echo source ~/.bash_profile...
source ~/.bash_profile

print_summary "dotfiles" ${failedLinks[*]}
