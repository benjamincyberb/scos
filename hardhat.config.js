/* global ethers task */
require('@nomicfoundation/hardhat-toolbox');
require('@nomicfoundation/hardhat-ledger');
const { RPC_PROVIDER, ETHERSCAN_KEY, ADMIN_PRIVATE_KEY, ADMIN_LEDGER_ADDRESS, TEST_BLOCK_NUMBER } = process.env;

if (!RPC_PROVIDER) {
  throw new Error('Please set RPC_PROVIDER in environment');
}

if (!ADMIN_PRIVATE_KEY && !ADMIN_LEDGER_ADDRESS) {
  throw new Error('Please set ADMIN_PRIVATE_KEY or ADMIN_LEDGER_ADDRESS in environment');
}

const config = {
  networks: {},
  mocha: {
    timeout: 90000, // timeout in milliseconds
  },
  solidity: '0.8.24',
  settings: {
    optimizer: {
      enabled: true,
      runs: 200,
    },
  },
};

if (ETHERSCAN_KEY) {
  config.etherscan = { apiKey: ETHERSCAN_KEY };
}

if (ADMIN_PRIVATE_KEY) {
  if (!TEST_BLOCK_NUMBER) {
    throw new Error('Please set TEST_BLOCK_NUMBER in environment for testing with hardhat network fork');
  }

  config.networks.hardhat = {
    chainId: 1337,
    forking: {
      url: RPC_PROVIDER,
      accounts: [ADMIN_PRIVATE_KEY],
      blockNumber: Number(TEST_BLOCK_NUMBER),
    },
  };
  config.networks.sepolia = {
    url: RPC_PROVIDER,
    accounts: [ADMIN_PRIVATE_KEY],
  };
  config.networks.reddio = {
    url: RPC_PROVIDER,
    accounts: [ADMIN_PRIVATE_KEY],
  };
}

if (ADMIN_LEDGER_ADDRESS) {
  config.networks.staging_ledger = {
    url: RPC_PROVIDER,
    ledgerAccounts: [ADMIN_LEDGER_ADDRESS],
  };
}

module.exports = config;
