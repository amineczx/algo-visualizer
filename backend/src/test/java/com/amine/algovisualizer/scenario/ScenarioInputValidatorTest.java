package com.amine.algovisualizer.scenario;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.amine.algovisualizer.common.exception.FieldError;
import com.amine.algovisualizer.common.exception.InvalidRequestException;
import com.amine.algovisualizer.support.TestAlgorithms;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class ScenarioInputValidatorTest {

    private final ScenarioInputValidator validator = new ScenarioInputValidator();
    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void inputTypeMustMatchTheAlgorithmCategory() {
        assertThat(errors(() -> validator.validate(TestAlgorithms.dijkstra(), InputType.ARRAY, json("[1,2,3,4,5]"))))
                .extracting(FieldError::field).containsExactly("inputType");
        assertThat(errors(() -> validator.validate(TestAlgorithms.bubbleSort(), InputType.GRID, json("{\"cells\":[\"SE\",\"..\"]}"))))
                .extracting(FieldError::field).containsExactly("inputType");
    }

    @Nested
    class Arrays {

        @Test
        void acceptsBoundsAndNormalizes() {
            JsonNode five = validator.validate(TestAlgorithms.bubbleSort(), InputType.ARRAY, json("[1, 1000, 500, 2, 3]"));
            assertThat(five.toString()).isEqualTo("[1,1000,500,2,3]");

            String twoHundred = IntStream.rangeClosed(1, 200).mapToObj(Integer::toString)
                    .reduce((a, b) -> a + "," + b).orElseThrow();
            assertThat(validator.validate(TestAlgorithms.bubbleSort(), InputType.ARRAY, json("[" + twoHundred + "]")))
                    .hasSize(200);
        }

        @ParameterizedTest
        @ValueSource(strings = {"[1,2,3,4]", "[]", "{\"values\":[1,2,3,4,5]}", "\"12345\""})
        void rejectsWrongShapeOrLength(String input) {
            assertThat(errors(() -> validator.validate(TestAlgorithms.bubbleSort(), InputType.ARRAY, json(input))))
                    .extracting(FieldError::field).containsExactly("inputData");
        }

        @Test
        void rejectsArraysLongerThan200() {
            String tooLong = "[" + "1,".repeat(200) + "1]";
            assertThatThrownBy(() -> validator.validate(TestAlgorithms.bubbleSort(), InputType.ARRAY, json(tooLong)))
                    .isInstanceOf(InvalidRequestException.class);
        }

        @Test
        void reportsEachInvalidValueWithItsIndex() {
            List<FieldError> errors = errors(() -> validator.validate(TestAlgorithms.bubbleSort(), InputType.ARRAY,
                    json("[0, 5, 1001, 2.5, \"7\", 8]")));
            assertThat(errors).extracting(FieldError::field)
                    .containsExactly("inputData[0]", "inputData[2]", "inputData[3]", "inputData[4]");
        }
    }

    @Nested
    class Grids {

        @Test
        void acceptsAValidGridWithWeightsAndDropsUnknownMembers() {
            JsonNode grid = validator.validate(TestAlgorithms.dijkstra(), InputType.GRID,
                    json("{\"cells\": [\"S.#\", \".9.\", \"#.E\"], \"extra\": true}"));

            assertThat(grid.toString()).isEqualTo("{\"cells\":[\"S.#\",\".9.\",\"#.E\"]}");
            assertThat(ScenarioInputValidator.sizeOf(InputType.GRID, grid)).isEqualTo(9);
        }

        @Test
        void accepts50x50() {
            List<String> rows = new java.util.ArrayList<>();
            for (int r = 0; r < 50; r++) {
                rows.add(r == 0 ? "S" + ".".repeat(49) : r == 49 ? ".".repeat(49) + "E" : ".".repeat(50));
            }
            JsonNode grid = validator.validate(TestAlgorithms.dijkstra(), InputType.GRID,
                    mapper.valueToTree(java.util.Map.of("cells", rows)));
            assertThat(ScenarioInputValidator.sizeOf(InputType.GRID, grid)).isEqualTo(2500);
        }

        @Test
        void rejectsMoreThan50RowsOrColumns() {
            String wideRow = "S" + ".".repeat(49) + "E";
            assertThat(errors(() -> validator.validate(TestAlgorithms.dijkstra(), InputType.GRID,
                    json("{\"cells\": [\"" + wideRow + "\", \"" + ".".repeat(51) + "\"]}"))))
                    .extracting(FieldError::field).containsExactly("inputData.cells[0]");

            String rows = "\"S.\"," + "\"..\",".repeat(49) + "\".E\"";
            assertThat(errors(() -> validator.validate(TestAlgorithms.dijkstra(), InputType.GRID,
                    json("{\"cells\": [" + rows + "]}"))))
                    .extracting(FieldError::field).containsExactly("inputData.cells");
        }

        @Test
        void requiresExactlyOneStartAndOneEnd() {
            List<FieldError> none = errors(() -> validator.validate(TestAlgorithms.dijkstra(), InputType.GRID,
                    json("{\"cells\": [\"...\", \"...\"]}")));
            assertThat(none).extracting(FieldError::message).containsExactly(
                    "must contain exactly one start 'S' (found 0)", "must contain exactly one end 'E' (found 0)");

            List<FieldError> two = errors(() -> validator.validate(TestAlgorithms.dijkstra(), InputType.GRID,
                    json("{\"cells\": [\"S.S\", \"..E\"]}")));
            assertThat(two).extracting(FieldError::message).containsExactly("must contain exactly one start 'S' (found 2)");
        }

        @Test
        void rejectsRaggedRowsAndInvalidCharacters() {
            List<FieldError> errors = errors(() -> validator.validate(TestAlgorithms.dijkstra(), InputType.GRID,
                    json("{\"cells\": [\"S..\", \"..\", \".xE\"]}")));
            assertThat(errors).extracting(FieldError::field)
                    .containsExactly("inputData.cells[1]", "inputData.cells[2]");
        }

        @ParameterizedTest
        @ValueSource(strings = {"[\"S.\", \".E\"]", "{\"rows\": [\"S.\", \".E\"]}", "{\"cells\": \"S.E\"}"})
        void rejectsWrongShape(String input) {
            assertThat(errors(() -> validator.validate(TestAlgorithms.dijkstra(), InputType.GRID, json(input))))
                    .extracting(FieldError::field).containsExactly("inputData");
        }
    }

    private JsonNode json(String value) {
        try {
            return mapper.readTree(value);
        } catch (Exception e) {
            throw new IllegalArgumentException(e);
        }
    }

    private static List<FieldError> errors(Runnable action) {
        try {
            action.run();
        } catch (InvalidRequestException e) {
            return e.getErrors();
        }
        throw new AssertionError("Expected an InvalidRequestException");
    }
}
