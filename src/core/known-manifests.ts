/**
 * The project manifests Priozar recognizes, across stacks. Discovery and
 * bootstrap share this list so a project is found the same way everywhere.
 */

/** File names that mark a project of some stack. */
export const MANIFEST_NAMES: readonly string[] = [
  "package.json",
  "deno.json",
  "deno.jsonc",
  "pyproject.toml",
  "requirements.txt",
  "Pipfile",
  "setup.py",
  "Cargo.toml",
  "go.mod",
  "pom.xml",
  "build.gradle",
  "build.gradle.kts",
  "settings.gradle",
  "settings.gradle.kts",
  "Gemfile",
  "composer.json",
  "mix.exs",
  "pubspec.yaml",
  "Package.swift",
  "Podfile",
];

/** Extensions of project files, such as `App.csproj`. */
export const MANIFEST_EXTENSIONS: readonly string[] = [
  ".sln",
  ".csproj",
  ".fsproj",
  ".vbproj",
  ".xcodeproj",
];

export function isManifestName(name: string): boolean {
  return (
    MANIFEST_NAMES.includes(name) ||
    MANIFEST_EXTENSIONS.some((extension) => name.endsWith(extension))
  );
}
