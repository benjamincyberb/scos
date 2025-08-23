const { readArtifactAbi } = require('./libraries/utils.js');
let { ERC20_TOKEN, ERC20_TAAPL } = process.env;
console.log("ERC20_TOKEN___", ERC20_TOKEN, ERC20_TAAPL);
//let DIAMOND_ADDRESS = ERC20_TOKEN;
let DIAMOND_ADDRESS = ERC20_TAAPL;

// nusd: 0xc54E9A7D35a9a8101af66108755a4b216C198a7E

async function main() {
  const signer = (await ethers.getSigners())[0];
  console.log("signer___", signer);
  const inquirer = (await import('inquirer')).default;

  const tokenDistributorAbi = await readArtifactAbi('NUSD');
  
  const countFunctions = (abi) => abi.filter((item) => item.type === 'function').length;

  const facetChoices = [
    { name: `NUSDToken (${countFunctions(tokenDistributorAbi)} functions)`, value: tokenDistributorAbi },
  ];

  const { selectedFacet } = await inquirer.prompt([
    {
      type: 'list',
      name: 'selectedFacet',
      message: 'Select the contract to interact with:',
      choices: facetChoices,
    },
  ]);

  const abi = selectedFacet;
  const contractAddress = DIAMOND_ADDRESS;

  if (!contractAddress) {
    console.error(`Contract address not found in environment variables`);
    process.exit(1);
  }

  const contract = new ethers.Contract(contractAddress, abi, ethers.provider);

  const viewFunctions = abi.filter((item) => item.type === 'function' && item.stateMutability === 'view');
  const executeFunctions = abi.filter((item) => item.type === 'function' && item.stateMutability !== 'view');

  const functionTypes = [];
  if (viewFunctions.length > 0) {
    functionTypes.push({ name: `View functions (${viewFunctions.length})`, value: 'view' });
  }
  if (executeFunctions.length > 0) {
    functionTypes.push({ name: `Execute functions (${executeFunctions.length})`, value: 'execute' });
  }

  if (functionTypes.length === 0) {
    console.error(`No callable functions found in the selected contract`);
    process.exit(1);
  }

  const { functionType } = await inquirer.prompt([
    {
      type: 'list',
      name: 'functionType',
      message: 'Select the type of function to call:',
      choices: functionTypes,
    },
  ]);

  const functionChoices = abi
    .filter(
      (item) =>
        item.type === 'function' &&
        (functionType === 'view' ? item.stateMutability === 'view' : item.stateMutability !== 'view'),
    )
    .map((item) => ({
      name: `${item.name} (${item.inputs.map((input) => input.type).join(', ')})`,
      value: item,
    }));

  const { selectedFunction } = await inquirer.prompt([
    {
      type: 'list',
      name: 'selectedFunction',
      message: 'Select the function to execute:',
      choices: functionChoices,
    },
  ]);

  const selectedFunctionAbi = selectedFunction;
  let args = [];

  for (let input of selectedFunctionAbi.inputs) {
    const answer = await inquirer.prompt([
      {
        type: 'input',
        name: input.name,
        message: `Enter ${input.name} (${input.type}):`,
        validate: (value) => {
          if (!value) return 'This parameter cannot be empty';
          return true;
        },
      },
    ]);

    let value = answer[input.name];
    if (input.type === 'address') {
    } else if (input.type === 'uint256' || input.type === 'uint') {
      value = BigInt(value).toString();
    } else if (input.type.includes('[]')) {
      value = JSON.parse(value).map((v) => {
        if (input.type === 'address[]') {
          return v;
        } else if (input.type === 'uint256[]' || input.type === 'uint[]') {
          return ethers.BigNumber.from(v);
        }
        return v;
      });
    }
    args.push(value);
  }


  console.log(`Function to be called: ${selectedFunctionAbi.name}`);
  if (args.length > 0) {
    console.log(`Arguments: ${JSON.stringify(args)}`);
  }

  if (functionType === 'view') {
    try {
      const result = await contract[selectedFunctionAbi.name](...args);
      console.log('Call result:', result);
    } catch (error) {
      console.error('Call failed:', error);
    }
  } else {
    const signer = (await ethers.getSigners())[0];
    const contractWithSigner = contract.connect(signer);

    const { confirmation } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirmation',
        message: `Confirm execution of ${selectedFunctionAbi.name}?`,
        default: false,
      },
    ]);

    if (confirmation) {
      try {
        const gasPrice = ((await ethers.provider.getFeeData()).gasPrice * 11n) / 10n;
        const gasParams = {
          gasLimit: 1500000,
          maxFeePerGas: gasPrice,
        };

        const tx = await contractWithSigner[selectedFunctionAbi.name](...args);
        console.log('Transaction sent, waiting for confirmation...');
        await tx.wait();
        console.log('Transaction confirmed:', tx);
        console.log('Transaction hash:', tx.hash);
      } catch (error) {
        console.error('Transaction failed:', error);
      }
    } else {
      console.log('Transaction canceled');
    }
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
