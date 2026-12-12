package com.amine.algovisualizer.auth.dto;

/**
 * Token pair returned by login and refresh.
 *
 * @param expiresIn        lifetime of the access token, in seconds
 * @param refreshExpiresIn lifetime of the refresh token, in seconds
 */
public record AuthResponse(String accessToken, String refreshToken, String tokenType, long expiresIn,
                           long refreshExpiresIn) {

    public static final String BEARER = "Bearer";

    @Override
    public String toString() {
        return "AuthResponse[tokenType=" + tokenType + ", expiresIn=" + expiresIn + "]";
    }
}
