const fs = require('fs');
const path = require('path');

const root = __dirname;

// Strictly verified dead files & directories ONLY.
// Active files (e.g., components/Button.tsx, components/Input.tsx, constants/coaching/examFormatter.ts)
// and upcoming modules (skills, knowNext, tuition, TuitionManager) are explicitly preserved.
const targetsToDelete = [
  // Web Admin (relicus-admin) unused shadcn UI & dead components/screens/styles
  'relicus-admin/src/app/components/ui',
  'relicus-admin/src/app/components/Button.tsx',
  'relicus-admin/src/app/components/Card.tsx',
  'relicus-admin/src/app/components/GradientCard.tsx',
  'relicus-admin/src/app/components/Input.tsx',
  'relicus-admin/src/app/components/figma',
  'relicus-admin/src/app/layouts/RootLayout.tsx',
  'relicus-admin/src/app/screens/EntranceCoaching.tsx',
  'relicus-admin/src/app/screens/SkillEnhancement.tsx',
  'relicus-admin/src/app/screens/EntranceCoaching.legacy.tsx',
  'relicus-admin/default_shadcn_theme.css',
  'relicus-admin/src/styles/globals.css',
  'relicus-admin/src/imports',
  'relicus-admin/vite-email-plugin.ts',

  // Root dead coaching constants (keep constants/coaching/examFormatter.ts!)
  'constants/coaching/examCategories.ts',
  'constants/coaching/examInfo.ts',
  'constants/coaching/exams.ts',
  'constants/coaching/storageKeys.ts',
  'constants/coaching/tabs.ts',
  'constants/coaching/ui.ts',

  // Root dead utilities, 0-byte placeholders, and one-time migration scripts
  'lib/retry.ts',
  'java',
  'mvn',
  'mvnw.cmd',
  'fix.cjs',
  'fix-exams.js',
  'migrate.js',
  'migrate.cjs',

  // Unused assets (2 in assets/, 25 in assets/home/)
  'assets/splash.jpeg',
  'assets/Relicus Logo Files (1).original.png',
  'assets/home/books.jpg',
  'assets/home/growth.jpg',
  'assets/home/armchair.jpg',
  'assets/home/header_bg.jpg',
  'assets/home/lightbulb.jpg',
  'assets/home/meditation.jpg',
  'assets/home/real_books.png',
  'assets/home/header_real.png',
  'assets/home/real_growth.png',
  'assets/home/header_scenic.png',
  'assets/home/illust_skills.png',
  'assets/home/real_armchair.png',
  'assets/home/real_lightbulb.png',
  'assets/home/illust_coaching.png',
  'assets/home/illust_knownext.png',
  'assets/home/card_skills_full.png',
  'assets/home/illust_meditation.png',
  'assets/home/card_coaching_full.png',
  'assets/home/card_knownext_full.png',
  'assets/home/header_moon_script.png',
  'assets/home/header_scenic_moon.png',
  'assets/home/illust_counselling.png',
  'assets/home/card_counselling_full.png',
  'assets/home/banner_meditation_full.png',
  'assets/home/meditating_girl_foliage.png',
];

function getSizeRecursive(targetPath) {
  const stat = fs.statSync(targetPath);
  if (!stat.isDirectory()) return stat.size;
  let total = 0;
  for (const entry of fs.readdirSync(targetPath)) {
    total += getSizeRecursive(path.join(targetPath, entry));
  }
  return total;
}

console.log('Starting verified safe dead-code cleanup...');
let deletedCount = 0;
let freedBytes = 0;

for (const relativePath of targetsToDelete) {
  const fullPath = path.join(root, relativePath);
  if (!fs.existsSync(fullPath)) {
    console.log(`Skipped (not found): ${relativePath}`);
    continue;
  }
  try {
    const size = getSizeRecursive(fullPath);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      fs.rmSync(fullPath, { recursive: true, force: true });
      console.log(`Deleted directory: ${relativePath}`);
    } else {
      fs.unlinkSync(fullPath);
      console.log(`Deleted file: ${relativePath}`);
    }
    deletedCount += 1;
    freedBytes += size;
  } catch (err) {
    console.error(`Failed to delete ${relativePath}: ${err.message}`);
  }
}

console.log(`Cleanup complete! Removed ${deletedCount} targets (${(freedBytes / (1024 * 1024)).toFixed(2)} MB freed).`);
