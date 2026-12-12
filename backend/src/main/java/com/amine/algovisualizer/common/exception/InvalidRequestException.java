package com.amine.algovisualizer.common.exception;

import java.util.List;
import org.springframework.http.HttpStatus;

/**
 * Validation error detected by a service (rules that Bean Validation cannot express, for instance
 * because they need the database). Rendered like a Bean Validation error: 400 + list of fields.
 */
public class InvalidRequestException extends ApiException {

    private final List<FieldError> errors;

    public InvalidRequestException(List<FieldError> errors) {
        super(HttpStatus.BAD_REQUEST, "Validation failed", "The request contains invalid fields");
        this.errors = List.copyOf(errors);
    }

    public InvalidRequestException(String field, String message) {
        this(List.of(new FieldError(field, message)));
    }

    public List<FieldError> getErrors() {
        return errors;
    }
}
