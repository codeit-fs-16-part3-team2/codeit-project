function write(level, event, details) {
  const entry = JSON.stringify({ level, event, ...details });
  console[level](entry);
}

function warn(event, details = {}) {
  write('warn', event, details);
}

function error(event, details = {}) {
  write('error', event, details);
}

module.exports = { warn, error };
