package com.amine.algovisualizer.user;

/** Validation rules shared by registration, profile update and password change. */
public final class UserConstraints {

    public static final String USERNAME_REGEX = "^[A-Za-z0-9_]{3,30}$";
    public static final String USERNAME_MESSAGE = "must be 3 to 30 characters: letters, digits or underscores";

    /** BCrypt only uses the first 72 bytes of a password, hence the upper bound. */
    public static final int PASSWORD_MIN = 8;
    public static final int PASSWORD_MAX = 72;
    public static final String PASSWORD_SIZE_MESSAGE = "must be between 8 and 72 characters";
    public static final String PASSWORD_REGEX = ".*\\d.*";
    public static final String PASSWORD_DIGIT_MESSAGE = "must contain at least one digit";

    private UserConstraints() {
    }
}
