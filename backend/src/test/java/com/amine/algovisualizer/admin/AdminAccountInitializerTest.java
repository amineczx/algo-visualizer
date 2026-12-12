package com.amine.algovisualizer.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.amine.algovisualizer.support.AbstractIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.security.crypto.password.PasswordEncoder;
import com.amine.algovisualizer.user.UserRepository;

class AdminAccountInitializerTest extends AbstractIntegrationTest {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    void createsTheAdministratorOnceAndCanLogIn() throws Exception {
        run(new AdminProperties(" Boss@Example.com ", "boss", "secret-pass1"));
        run(new AdminProperties("boss@example.com", "boss", "another-pass2"));

        assertThat(jdbcTemplate.queryForObject("SELECT role FROM users WHERE email = 'boss@example.com'",
                String.class)).isEqualTo("ADMIN");
        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM users", Integer.class)).isEqualTo(1);
        // the second run did not overwrite the password
        login("boss@example.com", "secret-pass1");
    }

    @Test
    void doesNothingWithoutEmail() {
        run(new AdminProperties("", "boss", "secret-pass1"));
        run(new AdminProperties(null, null, null));

        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM users", Integer.class)).isZero();
    }

    @Test
    void refusesAnInvalidConfiguration() {
        assertThatThrownBy(() -> run(new AdminProperties("boss@example.com", "boss", "short")))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("ADMIN_PASSWORD");
        assertThatThrownBy(() -> run(new AdminProperties("boss@example.com", "b!", "secret-pass1")))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("ADMIN_USERNAME");
    }

    @Test
    void refusesAUsernameAlreadyTaken() throws Exception {
        registerAndLogin("boss");

        assertThatThrownBy(() -> run(new AdminProperties("other@example.com", "BOSS", "secret-pass1")))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("already used");
    }

    @Test
    void neverLogsThePassword() {
        assertThat(new AdminProperties("a@b.c", "boss", "secret-pass1").toString()).doesNotContain("secret-pass1");
    }

    private void run(AdminProperties properties) {
        new AdminAccountInitializer(properties, userRepository, passwordEncoder).run(new DefaultApplicationArguments());
    }
}
