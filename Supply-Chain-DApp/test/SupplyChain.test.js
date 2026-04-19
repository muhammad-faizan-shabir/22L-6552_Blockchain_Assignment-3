const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("muhammad_faizan_shabir — Supply Chain Contract", function () {
  let supplyChain;
  let owner, distributor, retailer, customer, stranger;

  const Role = { None: 0, Manufacturer: 1, Distributor: 2, Retailer: 3, Customer: 4 };
  const Status = { Manufactured: 0, InTransit: 1, AtDistributor: 2, AtRetailer: 3, Delivered: 4 };

  beforeEach(async () => {
    [owner, distributor, retailer, customer, stranger] = await ethers.getSigners();
    const SC = await ethers.getContractFactory("muhammad_faizan_shabir");
    supplyChain = await SC.deploy();
    await supplyChain.waitForDeployment();

    await supplyChain.registerParticipant(distributor.address, Role.Distributor, "Test Distributor");
    await supplyChain.registerParticipant(retailer.address, Role.Retailer, "Test Retailer");
    await supplyChain.registerParticipant(customer.address, Role.Customer, "Test Customer");
  });

  describe("Deployment", () => {
    it("Should set the deployer as contract owner", async () => {
      expect(await supplyChain.contractOwner()).to.equal(owner.address);
    });
    it("Should register deployer as Manufacturer", async () => {
      const [role] = await supplyChain.getMyRole();
      expect(role).to.equal(Role.Manufacturer);
    });
    it("Should start with zero products", async () => {
      expect(await supplyChain.getProductCount()).to.equal(0);
    });
  });

  describe("Participant Registration", () => {
    it("Owner can register a participant", async () => {
      const [role, name, registered] = await supplyChain.getParticipant(distributor.address);
      expect(registered).to.be.true;
      expect(role).to.equal(Role.Distributor);
    });
    it("Non-owner cannot register a participant", async () => {
      await expect(
        supplyChain.connect(stranger).registerParticipant(stranger.address, Role.Retailer, "X")
      ).to.be.revertedWith("Only contract owner can call this");
    });
    it("Participant can self-register", async () => {
      await supplyChain.connect(stranger).selfRegister(Role.Customer, "Self");
      const [, , registered] = await supplyChain.getParticipant(stranger.address);
      expect(registered).to.be.true;
    });
  });

  describe("Product Registration", () => {
    it("Manufacturer can register a product", async () => {
      await supplyChain.registerProduct("Widget A", "A test widget");
      expect(await supplyChain.getProductCount()).to.equal(1);
    });
    it("Non-manufacturer cannot register a product", async () => {
      await expect(
        supplyChain.connect(distributor).registerProduct("Widget B", "Unauthorized")
      ).to.be.revertedWith("Only manufacturers can call this");
    });
    it("Product has correct initial state", async () => {
      await supplyChain.registerProduct("Widget A", "A test widget");
      const [id, name, , currentOwner, status] = await supplyChain.getProduct(1);
      expect(id).to.equal(1);
      expect(name).to.equal("Widget A");
      expect(currentOwner).to.equal(owner.address);
      expect(status).to.equal(Status.Manufactured);
    });
  });

  describe("Product Transfer", () => {
    beforeEach(async () => {
      await supplyChain.registerProduct("Laptop X1", "High-end laptop");
    });
    it("Owner can transfer to distributor", async () => {
      await supplyChain.transferProduct(1, distributor.address, "To distributor");
      const [, , , currentOwner, status] = await supplyChain.getProduct(1);
      expect(currentOwner).to.equal(distributor.address);
      expect(status).to.equal(Status.AtDistributor);
    });
    it("Distributor can transfer to retailer", async () => {
      await supplyChain.transferProduct(1, distributor.address, "Step 1");
      await supplyChain.connect(distributor).transferProduct(1, retailer.address, "Step 2");
      const [, , , currentOwner, status] = await supplyChain.getProduct(1);
      expect(currentOwner).to.equal(retailer.address);
      expect(status).to.equal(Status.AtRetailer);
    });
    it("Non-owner cannot transfer product", async () => {
      await expect(
        supplyChain.connect(distributor).transferProduct(1, retailer.address, "Unauthorized")
      ).to.be.revertedWith("You are not the current owner of this product");
    });
    it("Cannot transfer to unregistered participant", async () => {
      await expect(
        supplyChain.transferProduct(1, stranger.address, "To stranger")
      ).to.be.revertedWith("Recipient must be a registered participant");
    });
  });

  describe("Product History", () => {
    it("History is recorded on registration", async () => {
      await supplyChain.registerProduct("Phone Y2", "Smartphone");
      const history = await supplyChain.getProductHistory(1);
      expect(history.length).to.equal(1);
      expect(history[0].status).to.equal(Status.Manufactured);
    });
    it("History grows with each transfer", async () => {
      await supplyChain.registerProduct("Phone Y2", "Smartphone");
      await supplyChain.transferProduct(1, distributor.address, "T1");
      await supplyChain.connect(distributor).transferProduct(1, retailer.address, "T2");
      await supplyChain.connect(retailer).transferProduct(1, customer.address, "T3");
      await supplyChain.connect(customer).markDelivered(1);
      const history = await supplyChain.getProductHistory(1);
      expect(history.length).to.equal(5);
    });
  });

  describe("Mark Delivered", () => {
    it("Customer can mark product as delivered", async () => {
      await supplyChain.registerProduct("Tablet Z", "Tablet");
      await supplyChain.transferProduct(1, distributor.address, "1");
      await supplyChain.connect(distributor).transferProduct(1, retailer.address, "2");
      await supplyChain.connect(retailer).transferProduct(1, customer.address, "3");
      await supplyChain.connect(customer).markDelivered(1);
      const [, , , , status] = await supplyChain.getProduct(1);
      expect(status).to.equal(Status.Delivered);
    });
    it("Non-customer cannot mark as delivered", async () => {
      await supplyChain.registerProduct("Tablet Z", "Tablet");
      await supplyChain.transferProduct(1, distributor.address, "1");
      await expect(
        supplyChain.connect(distributor).markDelivered(1)
      ).to.be.revertedWith("Only customers can mark as delivered");
    });
  });
});
