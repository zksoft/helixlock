// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
contract HelixLock {
    struct VestLock { address beneficiary; uint256 amount; uint256 releaseAt; bool claimed; string note; address creator; }
    VestLock[] public locks;
    mapping(address => uint256[]) public myLocks;
    mapping(address => uint256[]) public mySent;
    function createLock(address beneficiary, uint256 releaseAt, string calldata note) external payable returns (uint256) {
        require(msg.value > 0, "no ETH");
        uint256 id = locks.length;
        locks.push(VestLock(beneficiary, msg.value, releaseAt, false, note, msg.sender));
        myLocks[beneficiary].push(id); mySent[msg.sender].push(id);
        return id;
    }
    function claim(uint256 id) external {
        VestLock storage l = locks[id];
        require(msg.sender == l.beneficiary, "not beneficiary");
        require(!l.claimed, "claimed"); require(block.timestamp >= l.releaseAt, "locked");
        l.claimed = true; payable(msg.sender).transfer(l.amount);
    }
    function getLock(uint256 id) external view returns (VestLock memory) { return locks[id]; }
    function getMyLocks(address user) external view returns (uint256[] memory) { return myLocks[user]; }
    function getMySent(address user) external view returns (uint256[] memory) { return mySent[user]; }
    function totalLocks() external view returns (uint256) { return locks.length; }
}