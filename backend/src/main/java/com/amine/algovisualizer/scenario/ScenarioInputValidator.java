package com.amine.algovisualizer.scenario;

import com.amine.algovisualizer.algorithm.Algorithm;
import com.amine.algovisualizer.common.exception.FieldError;
import com.amine.algovisualizer.common.exception.InvalidRequestException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * Validates and normalises the input of a scenario. Bean Validation cannot express these rules:
 * they depend on the input type and on the category of the chosen algorithm.
 *
 * <p>Accepted formats:
 * <ul>
 *   <li>ARRAY: {@code [12, 5, 42, 7, 1]}, 5 to 200 integers between 1 and 1000</li>
 *   <li>GRID: {@code {"cells": ["S..#", ".#..", "...E"]}}, 2x2 to 50x50, every row of the same length.
 *       {@code .} empty, {@code #} wall, {@code S} start, {@code E} end, {@code 2}-{@code 9} cell with
 *       that traversal cost (weights make Dijkstra differ from a breadth-first search).
 *       Exactly one {@code S} and one {@code E}.</li>
 * </ul>
 */
@Component
public class ScenarioInputValidator {

    public static final int ARRAY_MIN_LENGTH = 5;
    public static final int ARRAY_MAX_LENGTH = 200;
    public static final int VALUE_MIN = 1;
    public static final int VALUE_MAX = 1000;
    public static final int GRID_MIN_SIDE = 2;
    public static final int GRID_MAX_SIDE = 50;
    private static final String GRID_ALLOWED_CHARS = ".#SE23456789";
    private static final int MAX_REPORTED_ERRORS = 10;
    private static final String FIELD = "inputData";

    /**
     * @return the normalised input to store (only the expected structure, no extra JSON members)
     * @throws InvalidRequestException listing every problem found
     */
    public JsonNode validate(Algorithm algorithm, InputType inputType, JsonNode inputData) {
        InputType expected = InputType.expectedFor(algorithm.getCategory());
        if (inputType != expected) {
            throw new InvalidRequestException("inputType", "must be " + expected + " for the "
                    + algorithm.getCategory() + " algorithm " + algorithm.getCode());
        }
        return switch (inputType) {
            case ARRAY -> validateArray(inputData);
            case GRID -> validateGrid(inputData);
        };
    }

    /** Number of elements (array) or cells (grid) of an already validated input. */
    public static int sizeOf(InputType inputType, JsonNode inputData) {
        return switch (inputType) {
            case ARRAY -> inputData.size();
            case GRID -> {
                JsonNode cells = inputData.get("cells");
                yield cells.size() * cells.get(0).asText().length();
            }
        };
    }

    private JsonNode validateArray(JsonNode data) {
        if (data == null || !data.isArray()) {
            throw new InvalidRequestException(FIELD, "must be an array of integers");
        }
        if (data.size() < ARRAY_MIN_LENGTH || data.size() > ARRAY_MAX_LENGTH) {
            throw new InvalidRequestException(FIELD, "must contain between " + ARRAY_MIN_LENGTH + " and "
                    + ARRAY_MAX_LENGTH + " values (got " + data.size() + ")");
        }
        List<FieldError> errors = new ArrayList<>();
        ArrayNode normalized = JsonNodeFactory.instance.arrayNode(data.size());
        for (int i = 0; i < data.size(); i++) {
            JsonNode value = data.get(i);
            if (!value.isIntegralNumber() || !value.canConvertToInt()
                    || value.intValue() < VALUE_MIN || value.intValue() > VALUE_MAX) {
                addError(errors, FIELD + "[" + i + "]", "must be an integer between " + VALUE_MIN + " and " + VALUE_MAX);
            } else {
                normalized.add(value.intValue());
            }
        }
        throwIfAny(errors);
        return normalized;
    }

    private JsonNode validateGrid(JsonNode data) {
        JsonNode cells = data != null && data.isObject() ? data.get("cells") : null;
        if (cells == null || !cells.isArray()) {
            throw new InvalidRequestException(FIELD, "must be an object like {\"cells\": [\"S..\", \"..E\"]}");
        }
        String field = FIELD + ".cells";
        if (cells.size() < GRID_MIN_SIDE || cells.size() > GRID_MAX_SIDE) {
            throw new InvalidRequestException(field, "must contain between " + GRID_MIN_SIDE + " and "
                    + GRID_MAX_SIDE + " rows (got " + cells.size() + ")");
        }

        List<FieldError> errors = new ArrayList<>();
        ArrayNode normalizedRows = JsonNodeFactory.instance.arrayNode(cells.size());
        int width = -1;
        int starts = 0;
        int ends = 0;
        for (int r = 0; r < cells.size(); r++) {
            JsonNode row = cells.get(r);
            String rowField = field + "[" + r + "]";
            if (!row.isTextual()) {
                addError(errors, rowField, "must be a string");
                continue;
            }
            String line = row.asText();
            if (width < 0) {
                width = line.length();
                if (width < GRID_MIN_SIDE || width > GRID_MAX_SIDE) {
                    throw new InvalidRequestException(rowField, "rows must contain between " + GRID_MIN_SIDE
                            + " and " + GRID_MAX_SIDE + " cells (got " + width + ")");
                }
            } else if (line.length() != width) {
                addError(errors, rowField, "must have the same length as the first row (" + width + ")");
            }
            for (int c = 0; c < line.length(); c++) {
                char cell = line.charAt(c);
                if (GRID_ALLOWED_CHARS.indexOf(cell) < 0) {
                    addError(errors, rowField, "contains the invalid character '" + cell + "' at column " + c
                            + " (allowed: . # S E 2-9)");
                }
                if (cell == 'S') {
                    starts++;
                } else if (cell == 'E') {
                    ends++;
                }
            }
            normalizedRows.add(line);
        }
        if (starts != 1) {
            addError(errors, field, "must contain exactly one start 'S' (found " + starts + ")");
        }
        if (ends != 1) {
            addError(errors, field, "must contain exactly one end 'E' (found " + ends + ")");
        }
        throwIfAny(errors);

        ObjectNode normalized = JsonNodeFactory.instance.objectNode();
        normalized.set("cells", normalizedRows);
        return normalized;
    }

    private static void addError(List<FieldError> errors, String field, String message) {
        if (errors.size() < MAX_REPORTED_ERRORS) {
            errors.add(new FieldError(field, message));
        }
    }

    private static void throwIfAny(List<FieldError> errors) {
        if (!errors.isEmpty()) {
            throw new InvalidRequestException(errors);
        }
    }
}
