const fs = require('fs');
const path = require('path');

// Small JSON persistence layer: settings, queue and library live in the user data folder.
class Store {
  constructor(file, defaults) {
    this.file = file;
    this.data = JSON.parse(JSON.stringify(defaults));
    try {
      const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
      this.data = {
        ...this.data,
        ...raw,
        settings: { ...this.data.settings, ...(raw.settings || {}) },
      };
    } catch {
      /* first run: keep defaults */
    }
  }

  save() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmp, this.file);
  }
}

module.exports = Store;
