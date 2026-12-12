package com.amine.algovisualizer.common.exception;

import org.springframework.http.HttpStatus;

/**
 * Base class of the business exceptions. Each subclass carries its HTTP status and a short title,
 * so a single handler in {@link GlobalExceptionHandler} turns all of them into RFC 7807 responses.
 */
public abstract class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String title;

    protected ApiException(HttpStatus status, String title, String detail) {
        super(detail);
        this.status = status;
        this.title = title;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getTitle() {
        return title;
    }
}
