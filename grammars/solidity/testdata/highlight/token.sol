// SPDX-License-Identifier: MIT
// <- comment
pragma solidity ^0.8.20;
// <- keyword.directive
//     ^ module
//              ^ string.special

import {IERC20} from "./IERC20.sol";
// <- keyword.import
//              ^ keyword.import
//                   ^ string

/// @title A token
// <- comment.documentation
contract Token is ERC20, Ownable {
// <- keyword.type
//       ^ type
//             ^ keyword
//                ^ type
    mapping(address => uint256) public balances;
    // <- keyword.type
    //      ^ type.builtin
    //              ^ operator
    //                          ^ keyword.modifier
    //                                 ^ variable
    address payable owner;
    // <- type.builtin
    //      ^ keyword.modifier
    uint256 constant FEE = 1 ether;
    //                     ^ number
    //                       ^ type.builtin
    bytes32 h = hex"00ff";
    //          ^ string
    string s = unicode"Hi";
    //         ^ string
    event Transfer(address indexed from, uint256 value);
    // <- keyword.type
    //    ^ type
    //                     ^ keyword.modifier
    //                                           ^ variable.parameter

    modifier onlyOwner() {
    // <- keyword.function
    //       ^ function
        require(msg.sender == owner, "not owner");
        // <- function.builtin
        //      ^ variable.builtin
        //          ^ variable.member
        _;
    }

    function transfer(address to, uint256 amount) external returns (bool ok) {
    // <- keyword.function
    //       ^ function
    //                        ^ variable.parameter
    //                                            ^ keyword.modifier
    //                                                     ^ keyword
    //                                                                   ^ variable.parameter
        if (block.timestamp < 2 days) revert Unauthorized(msg.sender);
        // <- keyword.conditional
        //                              ^ function.builtin
        //                                     ^ type
        emit Transfer(msg.sender, amount);
        // <- keyword
        //   ^ type
        assembly {
        // <- keyword
            let x := add(1, 0x20)
            // <- keyword
            //    ^ operator
            //       ^ function.call
        }
        return true;
        // <- keyword.return
        //     ^ boolean
    }
}
