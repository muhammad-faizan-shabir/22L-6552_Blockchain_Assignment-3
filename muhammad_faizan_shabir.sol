// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title muhammad_faizan_shabir
 * @dev Supply Chain Management Smart Contract
 * @author Muhammad Faizan Shabir
 * @notice Deployed on Polygon Amoy Testnet via Hardhat
 *
 * Flow:
 *   Manufacturer registers product  → Manufactured
 *   Manufacturer transfers          → InTransit
 *   Distributor confirms receipt    → AtDistributor
 *   Distributor transfers           → InTransit
 *   Retailer confirms receipt       → AtRetailer
 *   Retailer transfers              → InTransit
 *   Customer confirms receipt       → Delivered
 */
contract muhammad_faizan_shabir {

    // ─── Enums ────────────────────────────────────────────────────────────────

    enum Role { None, Manufacturer, Distributor, Retailer, Customer }

    enum ProductStatus {
        Manufactured,   // 0 - just registered
        InTransit,      // 1 - transferred, awaiting recipient confirmation
        AtDistributor,  // 2 - confirmed by distributor
        AtRetailer,     // 3 - confirmed by retailer
        Delivered       // 4 - confirmed by customer
    }

    // ─── Structs ──────────────────────────────────────────────────────────────

    struct Product {
        uint256 id;
        string name;
        string description;
        address currentOwner;
        ProductStatus status;
        uint256 createdAt;
        bool exists;
    }

    struct HistoryEntry {
        address from;
        address to;
        ProductStatus status;
        uint256 timestamp;
        string note;
    }

    struct Participant {
        address addr;
        Role role;
        string name;
        bool registered;
    }

    // ─── State ────────────────────────────────────────────────────────────────

    uint256 public productCounter;
    mapping(uint256 => Product) public products;
    mapping(uint256 => HistoryEntry[]) public productHistory;
    mapping(address => Participant) public participants;
    uint256[] public allProductIds;

    // ─── Events ───────────────────────────────────────────────────────────────

    event ParticipantRegistered(address indexed participant, Role role, string name);
    event ProductRegistered(uint256 indexed productId, string name, address indexed manufacturer);
    event ProductTransferred(uint256 indexed productId, address indexed from, address indexed to, ProductStatus newStatus);
    event ProductReceiptConfirmed(uint256 indexed productId, address indexed by, ProductStatus newStatus);

    // ─── Modifiers ────────────────────────────────────────────────────────────

    modifier onlyRegistered() {
        require(participants[msg.sender].registered, "You must be a registered participant");
        _;
    }

    modifier onlyManufacturer() {
        require(participants[msg.sender].role == Role.Manufacturer, "Only a Manufacturer can perform this action");
        _;
    }

    modifier productExists(uint256 _productId) {
        require(products[_productId].exists, "Product does not exist");
        _;
    }

    modifier onlyCurrentOwner(uint256 _productId) {
        require(products[_productId].currentOwner == msg.sender, "You are not the current owner of this product");
        _;
    }

    // ─── Participant Management ───────────────────────────────────────────────

    /**
     * @notice Anyone can self-register. No admin privilege.
     */
    function selfRegister(Role _role, string memory _name) external {
        require(_role != Role.None, "Invalid role selected");
        require(bytes(_name).length > 0, "Name cannot be empty");
        require(!participants[msg.sender].registered, "You are already registered");

        participants[msg.sender] = Participant({
            addr: msg.sender,
            role: _role,
            name: _name,
            registered: true
        });

        emit ParticipantRegistered(msg.sender, _role, _name);
    }

    // ─── Product Management ───────────────────────────────────────────────────

    /**
     * @notice Register a new product. Manufacturer only.
     */
    function registerProduct(string memory _name, string memory _description)
        external onlyRegistered onlyManufacturer returns (uint256)
    {
        require(bytes(_name).length > 0, "Product name cannot be empty");

        productCounter++;
        uint256 newId = productCounter;

        products[newId] = Product({
            id: newId,
            name: _name,
            description: _description,
            currentOwner: msg.sender,
            status: ProductStatus.Manufactured,
            createdAt: block.timestamp,
            exists: true
        });

        allProductIds.push(newId);

        productHistory[newId].push(HistoryEntry({
            from: address(0),
            to: msg.sender,
            status: ProductStatus.Manufactured,
            timestamp: block.timestamp,
            note: "Product manufactured and registered on blockchain"
        }));

        emit ProductRegistered(newId, _name, msg.sender);
        return newId;
    }

    /**
     * @notice Transfer product to next participant. Sets status to InTransit.
     *
     * Strict flow enforced:
     *   Manufacturer  → Distributor only
     *   Distributor   → Retailer only
     *   Retailer      → Customer only
     *   Customer      → cannot transfer
     */
    function transferProduct(uint256 _productId, address _to, string memory _note)
        external onlyRegistered productExists(_productId) onlyCurrentOwner(_productId)
    {
        require(participants[_to].registered, "Recipient is not a registered participant");
        require(_to != msg.sender, "Cannot transfer to yourself");
        require(products[_productId].status != ProductStatus.InTransit,
            "Product is already in transit - recipient must confirm receipt first");
        require(products[_productId].status != ProductStatus.Delivered,
            "Product has already been delivered");

        Role senderRole    = participants[msg.sender].role;
        Role recipientRole = participants[_to].role;

        // Enforce strict supply chain flow
        if (senderRole == Role.Manufacturer) {
            require(recipientRole == Role.Distributor,
                "Invalid flow: Manufacturer can only transfer to a Distributor");
        } else if (senderRole == Role.Distributor) {
            require(recipientRole == Role.Retailer,
                "Invalid flow: Distributor can only transfer to a Retailer");
        } else if (senderRole == Role.Retailer) {
            require(recipientRole == Role.Customer,
                "Invalid flow: Retailer can only transfer to a Customer");
        } else {
            revert("Invalid flow: Customers cannot transfer products");
        }

        address previousOwner = products[_productId].currentOwner;
        products[_productId].currentOwner = _to;
        products[_productId].status = ProductStatus.InTransit;

        productHistory[_productId].push(HistoryEntry({
            from: previousOwner,
            to: _to,
            status: ProductStatus.InTransit,
            timestamp: block.timestamp,
            note: _note
        }));

        emit ProductTransferred(_productId, previousOwner, _to, ProductStatus.InTransit);
    }

    /**
     * @notice Recipient confirms they have received the product.
     *         Updates status based on their role:
     *           Distributor → AtDistributor
     *           Retailer    → AtRetailer
     *           Customer    → Delivered
     */
    function confirmReceipt(uint256 _productId)
        external onlyRegistered productExists(_productId) onlyCurrentOwner(_productId)
    {
        require(products[_productId].status == ProductStatus.InTransit,
            "Product is not in transit - nothing to confirm");

        Role role = participants[msg.sender].role;
        require(role != Role.Manufacturer,
            "Manufacturers cannot confirm receipt");

        ProductStatus newStatus;
        string memory note;

        if (role == Role.Distributor) {
            newStatus = ProductStatus.AtDistributor;
            note = "Product received and confirmed by Distributor";
        } else if (role == Role.Retailer) {
            newStatus = ProductStatus.AtRetailer;
            note = "Product received and confirmed by Retailer";
        } else if (role == Role.Customer) {
            newStatus = ProductStatus.Delivered;
            note = "Product received and confirmed by Customer - delivery complete";
        } else {
            revert("Unknown role");
        }

        products[_productId].status = newStatus;

        productHistory[_productId].push(HistoryEntry({
            from: msg.sender,
            to: msg.sender,
            status: newStatus,
            timestamp: block.timestamp,
            note: note
        }));

        emit ProductReceiptConfirmed(_productId, msg.sender, newStatus);
    }

    // ─── View Functions ───────────────────────────────────────────────────────

    function getProduct(uint256 _productId) external view productExists(_productId)
        returns (uint256 id, string memory name, string memory description, address currentOwner, ProductStatus status, uint256 createdAt)
    {
        Product memory p = products[_productId];
        return (p.id, p.name, p.description, p.currentOwner, p.status, p.createdAt);
    }

    function getProductHistory(uint256 _productId) external view productExists(_productId)
        returns (HistoryEntry[] memory)
    {
        return productHistory[_productId];
    }

    function getAllProductIds() external view returns (uint256[] memory) {
        return allProductIds;
    }

    function getMyRole() external view returns (Role, string memory) {
        Participant memory p = participants[msg.sender];
        return (p.role, p.name);
    }

    function getParticipant(address _addr) external view
        returns (Role role, string memory name, bool registered)
    {
        Participant memory p = participants[_addr];
        return (p.role, p.name, p.registered);
    }

    function getProductCount() external view returns (uint256) {
        return productCounter;
    }
}
