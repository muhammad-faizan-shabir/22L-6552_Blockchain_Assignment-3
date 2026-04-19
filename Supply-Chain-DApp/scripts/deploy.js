const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("  Supply Chain DApp — Muhammad Faizan Shabir");
  console.log("  Deploying: muhammad_faizan_shabir.sol");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();

  console.log(`\n📡 Network      : ${network.name} (chainId: ${network.chainId})`);
  console.log(`👤 Deployer     : ${deployer.address}`);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`💰 Balance      : ${ethers.formatEther(balance)} MATIC\n`);

  if (balance === 0n) {
    throw new Error("Deployer has no MATIC. Get test MATIC from https://faucet.polygon.technology");
  }

  console.log("🚀 Deploying muhammad_faizan_shabir contract...");
  const SupplyChain = await ethers.getContractFactory("muhammad_faizan_shabir");
  const supplyChain = await SupplyChain.deploy();
  await supplyChain.waitForDeployment();

  const contractAddress = await supplyChain.getAddress();
  console.log(`✅ Contract deployed at: ${contractAddress}`);

  const deploymentInfo = {
    network: network.name,
    chainId: network.chainId.toString(),
    contractAddress,
    deployerAddress: deployer.address,
    deployedAt: new Date().toISOString(),
    contractName: "muhammad_faizan_shabir",
  };

  fs.writeFileSync(
    path.join(__dirname, "../deployment.json"),
    JSON.stringify(deploymentInfo, null, 2)
  );

  // Copy ABI + deployment info to frontend/src/utils/
  const frontendUtilsDir = path.join(__dirname, "../frontend/src/utils");
  if (fs.existsSync(frontendUtilsDir)) {
    // Save deployment info
    fs.writeFileSync(
      path.join(frontendUtilsDir, "deployment.json"),
      JSON.stringify(deploymentInfo, null, 2)
    );

    // Save ABI
    const artifactPath = path.join(
      __dirname,
      "../artifacts/contracts/muhammad_faizan_shabir.sol/muhammad_faizan_shabir.json"
    );
    if (fs.existsSync(artifactPath)) {
      const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
      fs.writeFileSync(
        path.join(frontendUtilsDir, "abi.json"),
        JSON.stringify(artifact.abi, null, 2)
      );
      console.log("📁 ABI + deployment info saved to frontend/src/utils/");
    }
  }

  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log(`  ✅ Deployment complete!`);
  console.log(`  Contract Address: ${contractAddress}`);
  console.log(`  Explorer: https://amoy.polygonscan.com/address/${contractAddress}`);
  console.log(`\n  ⚠️  IMPORTANT: Copy the contract address above and`);
  console.log(`  paste it into frontend/.env as VITE_CONTRACT_ADDRESS`);
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error.message);
    process.exit(1);
  });
