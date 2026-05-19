#!/usr/bin/env bash
set -euo pipefail

platform=$(uname -ms)

Color_Off=''
Red=''
Green=''
Dim=''
Bold_White=''
Bold_Green=''

if [[ -t 1 ]]; then
  Color_Off='\033[0m'
  Red='\033[0;31m'
  Green='\033[0;32m'
  Dim='\033[0;2m'
  Bold_White='\033[1m'
  Bold_Green='\033[1;32m'
fi

error() {
  echo -e "${Red}error${Color_Off}:" "$@" >&2
  exit 1
}

info() {
	echo -e "${Dim}$*${Color_Off}"
}

info_bold() {
	echo -e "${Bold_White}$*${Color_Off}"
}

success() {
	echo -e "${Green}$*${Color_Off}"
}

tildify() {
  if [[ $1 = "$HOME"/* ]]; then
    echo "${1/$HOME\//\~/}"
  else
    echo "$1"
  fi
}

command -v curl >/dev/null || error 'curl is required to install agy-agent'

if [[ $# -gt 1 ]]; then
  error 'Too many arguments. Pass at most one release tag, for example: v0.1.0'
fi

case $platform in
'Darwin x86_64')
  target=darwin-x64
  ;;
'Darwin arm64')
  target=darwin-arm64
  ;;
'Linux aarch64' | 'Linux arm64')
  target=linux-arm64
  ;;
'Linux x86_64')
  target=linux-x64-baseline
  ;;
'MINGW64'*'ARM64'* | 'MINGW64'*'aarch64'*)
  target=windows-arm64
  ;;
'MINGW64'*)
  target=windows-x64-baseline
  ;;
*)
  error "Unsupported platform: $platform"
  ;;
esac

if [[ $target = darwin-x64 ]]; then
  if [[ $(sysctl -n sysctl.proc_translated 2>/dev/null || true) = 1 ]]; then
    target=darwin-arm64
    info "Your shell is running in Rosetta 2. Downloading agy-agent for $target instead."
  fi
fi

archive_ext=tar.gz
exe_name=agy-agent
if [[ $target = windows-* ]]; then
  archive_ext=zip
  exe_name=agy-agent.exe
  command -v unzip >/dev/null || error 'unzip is required to install agy-agent on Windows'
else
  command -v tar >/dev/null || error 'tar is required to install agy-agent'
fi

GITHUB=${GITHUB-"https://github.com"}
github_repo=${AGY_AGENT_REPO:-"mgpai22/agy-orchestrator"}
repo_url="$GITHUB/$github_repo"

if [[ $# = 0 ]]; then
  download_url="$repo_url/releases/latest/download/agy-agent-$target.$archive_ext"
else
  download_url="$repo_url/releases/download/$1/agy-agent-$target.$archive_ext"
fi

install_env=AGY_AGENT_INSTALL
install_dir=${!install_env:-"$HOME/.agy-agent"}
bin_dir="$install_dir/bin"
exe="$bin_dir/$exe_name"
tmp_dir=$(mktemp -d)

cleanup() {
  rm -rf "$tmp_dir"
}
trap cleanup EXIT

mkdir -p "$bin_dir" || error "Failed to create install directory \"$bin_dir\""

archive="$tmp_dir/agy-agent.$archive_ext"
curl --fail --location --progress-bar --output "$archive" "$download_url" ||
  error "Failed to download agy-agent from \"$download_url\""

if [[ $archive_ext = zip ]]; then
  unzip -oqd "$tmp_dir" "$archive" || error 'Failed to extract agy-agent'
else
  tar -xzf "$archive" -C "$tmp_dir" || error 'Failed to extract agy-agent'
fi

mv "$tmp_dir/$exe_name" "$exe" || error 'Failed to move agy-agent to destination'
chmod +x "$exe" || error 'Failed to set executable permissions'

success "agy-agent was installed successfully to ${Bold_Green}$(tildify "$exe")${Color_Off}"

if command -v agy-agent >/dev/null; then
  echo "Run 'agy-agent --help' to get started."
  exit
fi

quoted_install_dir=\"${install_dir//\"/\\\"}\"
if [[ $quoted_install_dir = \"$HOME/* ]]; then
  quoted_install_dir=${quoted_install_dir/$HOME\//\$HOME/}
fi

bin_env="\$$install_env/bin"
tilde_bin_dir=$(tildify "$bin_dir")
refresh_command=''

echo
case $(basename "${SHELL:-}") in
fish)
  commands=(
    "set --export $install_env $quoted_install_dir"
    "fish_add_path $bin_env"
  )
  fish_config="$HOME/.config/fish/config.fish"
  if [[ -w $fish_config ]]; then
    {
      echo
      echo '# agy-agent'
      printf '%s\n' "${commands[@]}"
    } >>"$fish_config"
    info "Added \"$tilde_bin_dir\" to PATH in \"$(tildify "$fish_config")\""
    refresh_command="source $(tildify "$fish_config")"
  else
    echo "Manually add the directory to PATH in your fish config:"
    for command in "${commands[@]}"; do
      info_bold "  $command"
    done
  fi
  ;;
zsh)
  commands=(
    "export $install_env=$quoted_install_dir"
    "export PATH=\"$bin_env:\$PATH\""
  )
  zsh_config="$HOME/.zshrc"
  if [[ -w $zsh_config ]]; then
    {
      echo
      echo '# agy-agent'
      printf '%s\n' "${commands[@]}"
    } >>"$zsh_config"
    info "Added \"$tilde_bin_dir\" to PATH in \"$(tildify "$zsh_config")\""
    refresh_command="exec $SHELL"
  else
    echo "Manually add the directory to PATH in your zsh config:"
    for command in "${commands[@]}"; do
      info_bold "  $command"
    done
  fi
  ;;
bash)
  commands=(
    "export $install_env=$quoted_install_dir"
    "export PATH=\"$bin_env:\$PATH\""
  )
  bash_configs=("$HOME/.bash_profile" "$HOME/.bashrc")
  set_manually=true
  for bash_config in "${bash_configs[@]}"; do
    if [[ -w $bash_config ]]; then
      {
        echo
        echo '# agy-agent'
        printf '%s\n' "${commands[@]}"
      } >>"$bash_config"
      info "Added \"$tilde_bin_dir\" to PATH in \"$(tildify "$bash_config")\""
      refresh_command="source $(tildify "$bash_config")"
      set_manually=false
      break
    fi
  done
  if [[ $set_manually = true ]]; then
    echo "Manually add the directory to PATH in your shell config:"
    for command in "${commands[@]}"; do
      info_bold "  $command"
    done
  fi
  ;;
*)
  echo 'Manually add the directory to PATH in your shell config:'
  info_bold "  export $install_env=$quoted_install_dir"
  info_bold "  export PATH=\"$bin_env:\$PATH\""
  ;;
esac

echo
info "To get started, run:"
echo
if [[ $refresh_command ]]; then
  info_bold "  $refresh_command"
fi
info_bold "  agy-agent --help"
