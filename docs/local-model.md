# Local inference on Linux x86-64

This is the CPU setup used during development. Allow about 5 GB of disk for tools and the model, plus space for browser traces. The development machine had four CPU cores and 16 GiB RAM. Keep this checkout and its run directories private while running. The server has no credentials, so keep it on loopback. Use a dedicated machine or trusted local users.

From the repository root, install Tirion from the [official distribution](https://www.tirioncode.com/docs/). These commands isolate both the install and the settings. Inspect the installer before running it.

```bash
mkdir -p .local/{home,bin,llama}
export TIRION_HOME="$PWD/.local/home/.tirion"
export TIRION_OFFLINE=1
export PATH="$PWD/.local/bin:$PATH"
mkdir -p "$TIRION_HOME/config"
cp -n config/tirion-local.toml "$TIRION_HOME/config/user-settings.toml"
curl -fLsS https://raw.githubusercontent.com/tirioncode/tirion/main/install.sh -o .local/install.sh
less .local/install.sh
HOME="$PWD/.local/home" TIRION_INSTALL_DIR="$PWD/.local/bin" sh .local/install.sh --no-app --no-shell-update --version 0.6.0.998
tirion config validate
```

Download the pinned [llama.cpp](https://github.com/ggml-org/llama.cpp/releases/tag/b13642) build and [Qwen3.5-4B GGUF](https://huggingface.co/unsloth/Qwen3.5-4B-GGUF). These third-party downloads have their own licenses. They are outside the repository. Verify the checksums before use.

```bash
(
  set -e
  cd .local
  curl -fLsS https://github.com/ggml-org/llama.cpp/releases/download/b13642/llama-b13642-bin-ubuntu-x64.tar.gz -o llama.tar.gz
  echo '2facaca94bc20f10f734bfdc1d27b031cb1f9b1f7d07b996392d109edcd4e36a  llama.tar.gz' | sha256sum -c -
  tar xzf llama.tar.gz --strip-components=1 -C llama
  curl -fLsS https://huggingface.co/unsloth/Qwen3.5-4B-GGUF/resolve/main/Qwen3.5-4B-Q4_K_M.gguf -o qwen.gguf
  echo '00fe7986ff5f6b463e62455821146049db6f9313603938a70800d1fb69ef11a4  qwen.gguf' | sha256sum -c -
)
```

Run the following command in its own terminal from the project root and leave it running.

```bash
.local/llama/llama-server -m .local/qwen.gguf -a qwen3.5-4b \
  --host 127.0.0.1 --port 9931 -c 32768 -np 1 -t 4 -tb 4 \
  --reasoning off --temp 0.18 --cache-ram 2304 --metrics
```

In the terminal used to start FlakeShift, repeat the three export commands above. Check that the model endpoint and offline mode both show OK.

```bash
curl -fsS http://127.0.0.1:9931/health
tirion doctor --only network
```

A cold Tirion request may take several minutes. Avoid loading the server with other clients during the unattended run.
