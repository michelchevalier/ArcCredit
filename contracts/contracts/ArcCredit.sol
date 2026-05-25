// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ArcCredit {
    struct CreditLine {
        address borrower;
        address lender;
        uint256 limit;
        uint256 used;
        uint256 interestBps; // basis points per day
        bool active;
        uint256 createdAt;
    }

    struct Repayment {
        uint256 lineId;
        address borrower;
        uint256 amount;
        uint256 timestamp;
    }

    CreditLine[] public lines;
    Repayment[] public repayments;
    mapping(address => uint256[]) private myLines;
    mapping(address => uint256[]) private myLent;

    function openLine(address borrower, uint256 interestBps) external payable returns (uint256) {
        require(msg.value > 0, "Deposit required");
        require(borrower != msg.sender, "Self line");
        uint256 id = lines.length;
        lines.push(CreditLine(borrower, msg.sender, msg.value, 0, interestBps, true, block.timestamp));
        myLines[borrower].push(id);
        myLent[msg.sender].push(id);
        return id;
    }

    function draw(uint256 lineId, uint256 amount) external {
        CreditLine storage l = lines[lineId];
        require(l.borrower == msg.sender, "Not borrower");
        require(l.active, "Not active");
        require(l.used + amount <= l.limit, "Exceeds limit");
        l.used += amount;
        payable(msg.sender).transfer(amount);
    }

    function repay(uint256 lineId) external payable {
        CreditLine storage l = lines[lineId];
        require(l.borrower == msg.sender, "Not borrower");
        require(msg.value > 0, "Amount required");
        uint256 payment = msg.value > l.used ? l.used : msg.value;
        l.used -= payment;
        repayments.push(Repayment(lineId, msg.sender, msg.value, block.timestamp));
        payable(l.lender).transfer(msg.value);
    }

    function close(uint256 lineId) external {
        CreditLine storage l = lines[lineId];
        require(l.lender == msg.sender, "Not lender");
        require(l.used == 0, "Outstanding balance");
        l.active = false;
        payable(msg.sender).transfer(l.limit);
    }

    function getLine(uint256 id) external view returns (CreditLine memory) { return lines[id]; }
    function getMyLines() external view returns (uint256[] memory) { return myLines[msg.sender]; }
    function getMyLent() external view returns (uint256[] memory) { return myLent[msg.sender]; }
    function totalLines() external view returns (uint256) { return lines.length; }
}
