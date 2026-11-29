const fs = require('fs');
const path = require('path');

const fileMapIndexPath = path.join(__dirname, '../node_modules/@expo/metro-file-map/build/index.js');
const crawlerPath = path.join(__dirname, '../node_modules/@expo/metro-file-map/build/crawlers/node/index.js');

try {
  if (fs.existsSync(fileMapIndexPath)) {
    let content = fs.readFileSync(fileMapIndexPath, 'utf8');
    if (!content.includes("err.code === 'EINVAL'")) {
      content = content.replace(
        "fileMetadata[_constants.default.SYMLINK] = (0, _normalizePathSeparatorsToPosix.default)(this.#pathUtils.resolveSymlinkToNormal(normalPath, symlinkTarget));\n            });",
        "fileMetadata[_constants.default.SYMLINK] = (0, _normalizePathSeparatorsToPosix.default)(this.#pathUtils.resolveSymlinkToNormal(normalPath, symlinkTarget));\n            }).catch((err) => {\n                if (err.code === 'EINVAL') {\n                    fileMetadata[_constants.default.SYMLINK] = 0;\n                    return;\n                }\n                throw err;\n            });"
      );
      content = content.replace(
        "['ENOENT', 'EACCESS']",
        "['ENOENT', 'EACCESS', 'EINVAL']"
      );
      fs.writeFileSync(fileMapIndexPath, content, 'utf8');
      console.log('[patch-metro] Successfully patched @expo/metro-file-map/build/index.js');
    }
  }

  if (fs.existsSync(crawlerPath)) {
    let content = fs.readFileSync(crawlerPath, 'utf8');
    if (content.includes("isSymbolicLink ? 1 : 0")) {
      content = content.replace("isSymbolicLink ? 1 : 0", "stat.isSymbolicLink() ? 1 : 0");
      fs.writeFileSync(crawlerPath, content, 'utf8');
      console.log('[patch-metro] Successfully patched @expo/metro-file-map/build/crawlers/node/index.js');
    }
  }
} catch (err) {
  console.warn('[patch-metro] Notice:', err.message);
}
