package com.amine.algovisualizer.admin;

import com.amine.algovisualizer.user.PasswordPolicy;
import com.amine.algovisualizer.user.Role;
import com.amine.algovisualizer.user.User;
import com.amine.algovisualizer.user.UserConstraints;
import com.amine.algovisualizer.user.UserRepository;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates the administrator account at startup when ADMIN_EMAIL is set and no account uses that email.
 * An existing account is never modified, so changing ADMIN_PASSWORD later does not reset a password.
 * An invalid configuration stops the startup: better than an application without a usable admin.
 */
@Component
public class AdminAccountInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminAccountInitializer.class);

    private final AdminProperties properties;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminAccountInitializer(AdminProperties properties, UserRepository userRepository,
                                   PasswordEncoder passwordEncoder) {
        this.properties = properties;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!properties.isConfigured()) {
            log.info("ADMIN_EMAIL is not set: no administrator account is created");
            return;
        }
        String email = properties.email().strip().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmail(email)) {
            log.info("Administrator account {} already exists", email);
            return;
        }
        String username = properties.username() == null ? "" : properties.username().strip();
        String password = properties.password() == null ? "" : properties.password();
        validate(username, password);
        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new IllegalStateException("ADMIN_USERNAME '" + username + "' is already used by another account");
        }
        userRepository.save(new User(email, username, passwordEncoder.encode(password), Role.ADMIN));
        log.info("Administrator account {} created", email);
    }

    private static void validate(String username, String password) {
        if (!username.matches(UserConstraints.USERNAME_REGEX)) {
            throw new IllegalStateException("ADMIN_USERNAME " + UserConstraints.USERNAME_MESSAGE);
        }
        if (password.length() < UserConstraints.PASSWORD_MIN || !password.matches(UserConstraints.PASSWORD_REGEX)
                || !PasswordPolicy.isBcryptCompatible(password)) {
            throw new IllegalStateException("ADMIN_PASSWORD must be 8 to 72 characters long and contain a digit");
        }
    }
}
