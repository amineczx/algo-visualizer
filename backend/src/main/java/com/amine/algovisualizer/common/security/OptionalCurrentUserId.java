package com.amine.algovisualizer.common.security;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

/**
 * Like {@link CurrentUserId}, for endpoints open to visitors: injects the user id when the request
 * carries a valid access token, {@code null} for an anonymous caller.
 */
@Target(ElementType.PARAMETER)
@Retention(RetentionPolicy.RUNTIME)
@Documented
@AuthenticationPrincipal(expression =
        "#root instanceof T(org.springframework.security.oauth2.jwt.Jwt) ? T(java.util.UUID).fromString(subject) : null")
public @interface OptionalCurrentUserId {
}
