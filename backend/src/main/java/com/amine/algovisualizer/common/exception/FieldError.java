package com.amine.algovisualizer.common.exception;

/**
 * One invalid field, listed in the {@code errors} property of a 400 ProblemDetail.
 */
public record FieldError(String field, String message) {
}
