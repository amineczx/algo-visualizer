package com.amine.algovisualizer.auth;

import com.amine.algovisualizer.common.exception.UnauthorizedException;

/**
 * A refresh token that was already revoked has been presented again: either the legitimate client
 * or an attacker holds a stolen copy. All the sessions of the user are revoked.
 */
public class RefreshTokenReuseException extends UnauthorizedException {

    public RefreshTokenReuseException() {
        super("This refresh token has already been used; all sessions have been revoked");
    }
}
