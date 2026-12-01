const healthRepository = require('../repositories/health.repository');

async function getHealth() {
  return healthRepository.getHealth();
}

module.exports = { getHealth };
