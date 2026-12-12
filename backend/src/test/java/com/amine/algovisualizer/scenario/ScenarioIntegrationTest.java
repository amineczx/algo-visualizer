package com.amine.algovisualizer.scenario;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.amine.algovisualizer.support.AbstractIntegrationTest;
import com.fasterxml.jackson.databind.JsonNode;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

class ScenarioIntegrationTest extends AbstractIntegrationTest {

    private static final List<Integer> ARRAY = List.of(42, 7, 19, 3, 88, 1);
    private static final Map<String, Object> GRID = Map.of("cells", List.of("S..#", ".#..", "...E"));

    @Test
    void createsAnArrayScenario() throws Exception {
        String alice = bearerFor("alice");

        create(alice, scenario("BUBBLE_SORT", "Reversed", "ARRAY", ARRAY, false))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", startsWith("/api/scenarios/")))
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.algorithmCode").value("BUBBLE_SORT"))
                .andExpect(jsonPath("$.inputType").value("ARRAY"))
                .andExpect(jsonPath("$.inputData", hasSize(6)))
                .andExpect(jsonPath("$.inputSize").value(6))
                .andExpect(jsonPath("$.isPublic").value(false))
                .andExpect(jsonPath("$.ownerUsername").value("alice"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty());
    }

    @Test
    void createsAGridScenario() throws Exception {
        create(bearerFor("alice"), scenario("DIJKSTRA", "Maze", "GRID", GRID, true))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.inputData.cells[0]").value("S..#"))
                .andExpect(jsonPath("$.inputSize").value(12))
                .andExpect(jsonPath("$.isPublic").value(true));
    }

    @Test
    void rejectsAnInputTypeInconsistentWithTheAlgorithm() throws Exception {
        create(bearerFor("alice"), scenario("DIJKSTRA", "Wrong", "ARRAY", ARRAY, false))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("inputType"));
    }

    @Test
    void rejectsInvalidValuesWithTheirIndex() throws Exception {
        create(bearerFor("alice"), scenario("QUICK_SORT", "Bad", "ARRAY", List.of(1, 2, 3, 4, 5000), false))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("inputData[4]"));
    }

    @Test
    void rejectsAGridWithTwoStarts() throws Exception {
        create(bearerFor("alice"), scenario("DIJKSTRA", "Bad", "GRID", Map.of("cells", List.of("S.S", "..E")), false))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].message").value("must contain exactly one start 'S' (found 2)"));
    }

    @Test
    void reportsAnUnknownAlgorithmCodeOnItsField() throws Exception {
        create(bearerFor("alice"), scenario("HEAP_SORT", "Bad", "ARRAY", ARRAY, false))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("algorithmCode"))
                .andExpect(jsonPath("$.errors[0].message", startsWith("must be one of [BUBBLE_SORT")));
    }

    @Test
    void requiresAuthentication() throws Exception {
        mockMvc.perform(post("/api/scenarios").contentType(MediaType.APPLICATION_JSON)
                        .content(json(scenario("BUBBLE_SORT", "x", "ARRAY", ARRAY, false))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void onlyTheOwnerCanReadAPrivateScenario() throws Exception {
        String alice = bearerFor("alice");
        String bob = bearerFor("bob");
        long id = createAndGetId(alice, scenario("BUBBLE_SORT", "Private", "ARRAY", ARRAY, false));

        mockMvc.perform(get("/api/scenarios/" + id).header("Authorization", alice)).andExpect(status().isOk());
        mockMvc.perform(get("/api/scenarios/" + id).header("Authorization", bob))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value("This scenario is private"));
    }

    @Test
    void anyUserCanReadAPublicScenarioButNotModifyIt() throws Exception {
        String alice = bearerFor("alice");
        String bob = bearerFor("bob");
        long id = createAndGetId(alice, scenario("BUBBLE_SORT", "Shared", "ARRAY", ARRAY, true));

        mockMvc.perform(get("/api/scenarios/" + id).header("Authorization", bob)).andExpect(status().isOk());
        mockMvc.perform(put("/api/scenarios/" + id).header("Authorization", bob).contentType(MediaType.APPLICATION_JSON)
                        .content(json(scenario("BUBBLE_SORT", "Hacked", "ARRAY", ARRAY, true))))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/scenarios/" + id).header("Authorization", bob)).andExpect(status().isForbidden());
    }

    @Test
    void ownerCanUpdateAndDelete() throws Exception {
        String alice = bearerFor("alice");
        long id = createAndGetId(alice, scenario("BUBBLE_SORT", "Before", "ARRAY", ARRAY, false));

        mockMvc.perform(put("/api/scenarios/" + id).header("Authorization", alice).contentType(MediaType.APPLICATION_JSON)
                        .content(json(scenario("MERGE_SORT", "After", "ARRAY", List.of(5, 4, 3, 2, 1), true))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("After"))
                .andExpect(jsonPath("$.algorithmCode").value("MERGE_SORT"))
                .andExpect(jsonPath("$.isPublic").value(true));

        mockMvc.perform(delete("/api/scenarios/" + id).header("Authorization", alice)).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/scenarios/" + id).header("Authorization", alice)).andExpect(status().isNotFound());
    }

    @Test
    void listsOnlyMyScenariosWithPagination() throws Exception {
        String alice = bearerFor("alice");
        String bob = bearerFor("bob");
        for (int i = 1; i <= 3; i++) {
            create(alice, scenario("BUBBLE_SORT", "Alice " + i, "ARRAY", ARRAY, false)).andExpect(status().isCreated());
        }
        create(bob, scenario("BUBBLE_SORT", "Bob", "ARRAY", ARRAY, false)).andExpect(status().isCreated());

        mockMvc.perform(get("/api/scenarios?page=0&size=2&sort=title,asc").header("Authorization", alice))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(2)))
                .andExpect(jsonPath("$.content[0].title").value("Alice 1"))
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.totalPages").value(2))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(2));
    }

    @Test
    void publicListIsOpenFilterableAndHidesEmails() throws Exception {
        String alice = bearerFor("alice");
        create(alice, scenario("BUBBLE_SORT", "Public sort", "ARRAY", ARRAY, true)).andExpect(status().isCreated());
        create(alice, scenario("DIJKSTRA", "Public maze", "GRID", GRID, true)).andExpect(status().isCreated());
        create(alice, scenario("BUBBLE_SORT", "Private sort", "ARRAY", ARRAY, false)).andExpect(status().isCreated());

        mockMvc.perform(get("/api/scenarios/public"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].ownerUsername").value("alice"))
                .andExpect(jsonPath("$.content[0].ownerEmail").doesNotExist());

        mockMvc.perform(get("/api/scenarios/public?algorithm=DIJKSTRA"))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].title").value("Public maze"));
    }

    @Test
    void pageSizeIsCappedAt50() throws Exception {
        mockMvc.perform(get("/api/scenarios/public?size=500"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.size").value(50));
    }

    @Test
    void sortingOnANonWhitelistedPropertyIsRejected() throws Exception {
        mockMvc.perform(get("/api/scenarios/public?sort=user.passwordHash"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("sort"));
    }

    @Test
    void publicScenarioIsReadableWithoutAccountButPrivateOneIsNot() throws Exception {
        String alice = bearerFor("alice");
        long publicId = createAndGetId(alice, scenario("BUBBLE_SORT", "Shared", "ARRAY", ARRAY, true));
        long privateId = createAndGetId(alice, scenario("BUBBLE_SORT", "Secret", "ARRAY", ARRAY, false));

        mockMvc.perform(get("/api/scenarios/" + publicId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Shared"))
                .andExpect(jsonPath("$.ownerUsername").value("alice"));
        mockMvc.perform(get("/api/scenarios/" + privateId)).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/scenarios/999")).andExpect(status().isNotFound());
        // the list of my scenarios still requires a token
        mockMvc.perform(get("/api/scenarios")).andExpect(status().isUnauthorized());
    }

    @Test
    void unknownAlgorithmFilterGives400() throws Exception {
        mockMvc.perform(get("/api/scenarios/public?algorithm=NOPE")).andExpect(status().isBadRequest());
    }

    private Map<String, Object> scenario(String algorithm, String title, String inputType, Object inputData,
                                         boolean isPublic) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("algorithmCode", algorithm);
        body.put("title", title);
        body.put("inputType", inputType);
        body.put("inputData", inputData);
        body.put("isPublic", isPublic);
        return body;
    }

    private ResultActions create(String auth, Map<String, Object> body) throws Exception {
        return mockMvc.perform(post("/api/scenarios").header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON).content(json(body)));
    }

    private long createAndGetId(String auth, Map<String, Object> body) throws Exception {
        String response = create(auth, body).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        JsonNode node = objectMapper.readTree(response);
        return node.get("id").asLong();
    }
}
