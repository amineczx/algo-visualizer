package com.amine.algovisualizer.auth;

import com.amine.algovisualizer.common.exception.ForbiddenException;

public class AccountDisabledException extends ForbiddenException {

    public AccountDisabledException() {
        super("This account has been disabled");
    }
}
