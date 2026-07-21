const fs = require('fs');
const path = require('path');

const providerDir = path.join(__dirname, '..', 'src', 'app', 'provider');

function replaceColorsInFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  
  // Replace all color variants
  let newContent = content
    .replace(/\bblue-/g, 'emerald-')
    .replace(/\bindigo-/g, 'emerald-')
    .replace(/\bpurple-/g, 'emerald-');

  if (content !== newContent) {
    fs.writeFileSync(filePath, newContent, 'utf8');
    console.log(`Updated ${filePath}`);
  }
}

function walkDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      walkDir(fullPath);
    } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) {
      replaceColorsInFile(fullPath);
    }
  }
}

walkDir(providerDir);
console.log('Color replacement complete!');
