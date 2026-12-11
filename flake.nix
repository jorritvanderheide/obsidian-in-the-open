{
  description = "In the Open Obsidian plugin";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs =
    {
      self,
      nixpkgs,
      flake-utils,
      ...
    }:
    flake-utils.lib.eachDefaultSystem (
      system:
      let
        pkgs = import nixpkgs { inherit system; };
        package = builtins.fromJSON (builtins.readFile ./package.json);

        # The pandoc the core's tests pin, 3.13, the same build: the post
        # tests here run through it, and citeproc's output differs from one
        # pandoc to the next. On Linux, where CI runs.
        native =
          {
            x86_64-linux = {
              arch = "amd64";
              hash = "sha256-OKozsyWivJakw5QJYxIS21VwL1ZCULzb6tGAs79kY4k=";
            };
            aarch64-linux = {
              arch = "arm64";
              hash = "sha256-IeHUugm9CzNFkNIEWA/U9mKbIb5KtqMrJsyYmC6eDGg=";
            };
          }
          .${system} or (throw "The pinned pandoc is pandoc's Linux build; ${system} has none here.");
        pandoc = pkgs.stdenvNoCC.mkDerivation {
          pname = "pandoc";
          version = "3.13";
          src = pkgs.fetchurl {
            url = "https://github.com/jgm/pandoc/releases/download/3.13/pandoc-3.13-linux-${native.arch}.tar.gz";
            inherit (native) hash;
          };
          installPhase = ''
            mkdir -p $out/bin
            cp bin/pandoc $out/bin/
          '';
        };
      in
      {
        packages.default = pkgs.buildNpmPackage {
          # Both from package.json, so a rename or a release cannot leave them behind.
          pname = package.name;
          inherit (package) version;
          src = ./.;
          # Update with: nix run nixpkgs#prefetch-npm-deps -- package-lock.json
          npmDepsHash = "sha256-wILP2dqk0XOFS1FWgZk690Rv3qcpO5TZXSR6utxJAc0=";
          nodejs = pkgs.nodejs_24;
          # The lint and the tests run with the build, so nix flake check is the
          # whole check.
          doCheck = true;
          nativeCheckInputs = [ pandoc ];
          checkPhase = ''
            runHook preCheck
            npm run lint
            npm test
            runHook postCheck
          '';
          # npm writes to its cache while it installs the core, a git dependency.
          makeCacheWritable = true;
          installPhase = ''
            mkdir -p $out
            cp main.js manifest.json styles.css $out/
          '';
        };

        # CI runs nix flake check, which builds this, so npmDepsHash can't fall
        # behind package-lock.json unnoticed. The core's own checks run in the
        # core, before the version this plugin pins is tagged; the post tests
        # here run against the same pandoc.
        checks.default = self.packages.${system}.default;

        devShells.default = pkgs.mkShell {
          buildInputs = [
            pkgs.nodejs_24
            pandoc
          ];
        };
      }
    );
}
