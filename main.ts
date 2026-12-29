import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const ROOT_DIR = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const SCORER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyDirectory(sourceDir: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  if (!existsSync(sourceDir)) return;
  cpSync(sourceDir, targetDir, { recursive: true, force: true });
}

function summarizeDirectory(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  const visit = (current: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const fullPath = join(current, entry.name);
      const stat = lstatSync(fullPath);
      if (stat.isDirectory()) {
        visit(fullPath);
      } else if (stat.isFile()) {
        files += 1;
        bytes += stat.size;
      }
    }
  };
  if (existsSync(dir)) visit(dir);
  return { files, bytes };
}

function run(): void {
  const gameSource = join(ROOT_DIR, 'game');
  const shotsSource = join(ROOT_DIR, 'screenshots');
  const gameTarget = join(OUTPUT_DIR, 'game');
  const shotsTarget = join(OUTPUT_DIR, 'screenshots');

  mkdirSync(OUTPUT_DIR, { recursive: true });
  copyDirectory(gameSource, gameTarget);
  copyDirectory(shotsSource, shotsTarget);

  try {
    const dossierJson = buildDossier(OUTPUT_DIR, SCORER_CAPS);
    writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossierJson);
    const gameStats = summarizeDirectory(gameTarget);
    const shotStats = summarizeDirectory(shotsTarget);
    console.log(
      `[granite-and-ice] wrote dossier (${Buffer.byteLength(dossierJson)} bytes), ` +
        `game (${gameStats.files} files, ${gameStats.bytes} bytes), ` +
        `screenshots (${shotStats.files} files, ${shotStats.bytes} bytes)`,
    );
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`[granite-and-ice] dossier rejected: ${error.message}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

run();
