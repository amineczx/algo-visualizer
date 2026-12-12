package com.amine.algovisualizer.admin;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Initial administrator account, read from ADMIN_EMAIL / ADMIN_USERNAME / ADMIN_PASSWORD. */
@ConfigurationProperties("app.admin")
public record AdminProperties(String email, String username, String password) {

    public boolean isConfigured() {
        return email != null && !email.isBlank();
    }

    @Override
    public String toString() {
        return "AdminProperties[email=" + email + ", username=" + username + ", password=***]";
    }
}
