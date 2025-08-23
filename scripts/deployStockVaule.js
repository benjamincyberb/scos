async function deployTokenContract() {
    const gasPrice = (await ethers.provider.getFeeData()).gasPrice;
  
    const deployGasParams = {
      gasLimit: 4200000,
      maxFeePerGas: gasPrice,
    };
  
    let tokenContract;
    const TokenContractAddress = await ethers.getContractFactory('Vault');
    
    tokenContract = await TokenContractAddress.deploy(
      "0xAcC564D527307e8a3d82E33Ff1e2d5C63B8A5ab5",
      "0x36a15F8d63742eAAbF9EBb32a8551Db13d6A3167",
      deployGasParams
    );
    console.log('tokenContract:', tokenContract.deploymentTransaction().hash);
    await tokenContract.waitForDeployment();
    console.log(`tokenContract deployed: ${tokenContract.target}`);
    return tokenContract;
  }
  
  // We recommend this pattern to be able to use async/await everywhere
  // and properly handle errors.
  if (require.main === module) {
    deployTokenContract()
      .then(() => process.exit(0))
      .catch((error) => {
        console.error(error);
        process.exit(1);
      });
  }
  // 0xbe9B0f9eC92c39205862d76F97f01eC021ceD7Fc
  exports.deployTokenContract = deployTokenContract;
  