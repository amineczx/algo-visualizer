-- =====================================================================
-- Demo data, loaded ONLY by the dev profile (spring.flyway.locations in application-dev.yml).
--
-- Repeatable migration (R__): Flyway runs it after the versioned ones, and again whenever its
-- checksum changes. Every insert is therefore idempotent (natural keys + NOT EXISTS guards):
-- running it twice never duplicates data. A versioned demo migration (V100__...) would instead
-- conflict with the next production migrations.
--
-- Demo account: demo@algovisualizer.dev / demo1234
-- =====================================================================

-- ---------------------------------------------------------------------
-- Helpers (session-scoped functions in pg_temp, dropped with the connection)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION pg_temp.demo_quiz(p_code TEXT, p_title TEXT, p_description TEXT)
    RETURNS BIGINT
    LANGUAGE plpgsql AS
$$
DECLARE
    v_id BIGINT;
BEGIN
    SELECT q.id INTO v_id FROM quizzes q WHERE q.title = p_title;
    IF v_id IS NULL THEN
        INSERT INTO quizzes (algorithm_id, title, description)
        SELECT a.id, p_title, p_description FROM algorithms a WHERE a.code = p_code
        RETURNING id INTO v_id;
    END IF;
    RETURN v_id;
END
$$;

-- p_correct is the 1-based position of the correct choice among p_choices
CREATE OR REPLACE FUNCTION pg_temp.demo_question(p_quiz BIGINT, p_position INT, p_type TEXT, p_prompt TEXT,
                                                 p_explanation TEXT, p_correct INT, VARIADIC p_choices TEXT[])
    RETURNS VOID
    LANGUAGE plpgsql AS
$$
DECLARE
    v_question BIGINT;
BEGIN
    IF EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = p_quiz AND position = p_position) THEN
        RETURN;
    END IF;
    INSERT INTO quiz_questions (quiz_id, position, question_type, prompt, explanation)
    VALUES (p_quiz, p_position, p_type, p_prompt, p_explanation)
    RETURNING id INTO v_question;
    FOR i IN 1 .. array_length(p_choices, 1) LOOP
        INSERT INTO quiz_choices (question_id, position, label, correct)
        VALUES (v_question, i, p_choices[i], i = p_correct);
    END LOOP;
END
$$;

-- ---------------------------------------------------------------------
-- Demo user (password: demo1234, BCrypt cost 10)
-- ---------------------------------------------------------------------
INSERT INTO users (id, email, username, password_hash, role)
VALUES ('d3e0a1b2-0000-4000-8000-000000000001', 'demo@algovisualizer.dev', 'demo',
        '$2a$10$6f4.E/XedJPcuSmzTFmooOSXMDCKxg/s.DxuR2dutYR4vPzzpTYqi', 'USER')
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------
-- Quizzes: 3 per algorithm (complexity, properties, step by step), 3 questions each
-- ---------------------------------------------------------------------
DO
$$
DECLARE
    q BIGINT;
BEGIN
    -- ============================ BUBBLE SORT ============================
    q := pg_temp.demo_quiz('BUBBLE_SORT', 'Bubble Sort: complexity', 'Best, worst case and memory usage.');
    PERFORM pg_temp.demo_question(q, 1, 'COMPLEXITY', 'What is the worst-case time complexity of Bubble Sort?',
        'On a reversed array every pass swaps adjacent pairs: (n-1) + (n-2) + ... + 1 = n(n-1)/2 comparisons, which is O(n²).',
        3, 'O(n)', 'O(n log n)', 'O(n²)', 'O(2ⁿ)');
    PERFORM pg_temp.demo_question(q, 2, 'COMPLEXITY', 'What is the best-case time complexity of Bubble Sort with an early-exit flag?',
        'On an already sorted array the first pass performs n-1 comparisons and no swap, so the algorithm stops after one pass: O(n).',
        2, 'O(1)', 'O(n)', 'O(n log n)', 'O(n²)');
    PERFORM pg_temp.demo_question(q, 3, 'COMPLEXITY', 'How much extra memory does Bubble Sort need?',
        'Bubble Sort works in place: it only needs a temporary variable to swap two elements, so O(1).',
        1, 'O(1)', 'O(log n)', 'O(n)', 'O(n²)');

    q := pg_temp.demo_quiz('BUBBLE_SORT', 'Bubble Sort: properties', 'Stability and invariants.');
    PERFORM pg_temp.demo_question(q, 1, 'STABILITY', 'Is Bubble Sort stable?',
        'It only swaps two adjacent elements when the left one is strictly greater, so equal elements never pass each other.',
        1, 'Yes', 'No', 'Only on arrays of distinct values');
    PERFORM pg_temp.demo_question(q, 2, 'STABILITY', 'After the first pass of an ascending Bubble Sort, what is guaranteed?',
        'The largest element is carried along by successive swaps until it reaches the last index: it "bubbles up".',
        2, 'The smallest element is at index 0', 'The largest element is at the last index', 'The array is half sorted', 'Nothing is guaranteed');
    PERFORM pg_temp.demo_question(q, 3, 'COMPLEXITY', 'How many comparisons does Bubble Sort without early exit perform on 5 elements?',
        'The passes perform 4 + 3 + 2 + 1 = 10 comparisons, i.e. n(n-1)/2 with n = 5.',
        2, '5', '10', '20', '25');

    q := pg_temp.demo_quiz('BUBBLE_SORT', 'Bubble Sort: step by step', 'Follow the algorithm on [5, 1, 4, 2, 8].');
    PERFORM pg_temp.demo_question(q, 1, 'NEXT_STEP', 'Array [5, 1, 4, 2, 8]. Bubble Sort compares 5 and 1. What happens?',
        '5 > 1, so the two adjacent elements are swapped.',
        1, 'They are swapped: [1, 5, 4, 2, 8]', 'Nothing, 5 stays before 1', '5 moves directly to the end', '1 is removed');
    PERFORM pg_temp.demo_question(q, 2, 'NEXT_STEP', 'Array [1, 5, 4, 2, 8] after comparing indexes 0 and 1. What is the next comparison?',
        'A pass compares each adjacent pair from left to right: indexes 1 and 2, which hold 5 and 4.',
        1, '5 and 4', '1 and 4', '4 and 2', '2 and 8');
    PERFORM pg_temp.demo_question(q, 3, 'NEXT_STEP', 'What does [5, 1, 4, 2, 8] look like after the complete first pass?',
        '5 is swapped with 1, then 4, then 2, and stops before 8: [1, 4, 2, 5, 8].',
        1, '[1, 4, 2, 5, 8]', '[1, 2, 4, 5, 8]', '[1, 5, 4, 2, 8]', '[5, 4, 2, 1, 8]');

    -- =========================== SELECTION SORT ==========================
    q := pg_temp.demo_quiz('SELECTION_SORT', 'Selection Sort: complexity', 'Comparisons, swaps and memory.');
    PERFORM pg_temp.demo_question(q, 1, 'COMPLEXITY', 'What is the best-case time complexity of Selection Sort?',
        'Even on a sorted array it scans the whole unsorted part to find the minimum: n(n-1)/2 comparisons, O(n²).',
        3, 'O(n)', 'O(n log n)', 'O(n²)', 'O(1)');
    PERFORM pg_temp.demo_question(q, 2, 'COMPLEXITY', 'How many swaps does Selection Sort perform at most on n elements?',
        'Each pass performs at most one swap (the minimum goes to its place), and there are n-1 passes.',
        1, 'n - 1', 'n log n', 'n(n-1)/2', 'n²');
    PERFORM pg_temp.demo_question(q, 3, 'COMPLEXITY', 'What is the space complexity of Selection Sort?',
        'It sorts in place with a constant number of variables: O(1).',
        1, 'O(1)', 'O(log n)', 'O(n)', 'O(n²)');

    q := pg_temp.demo_quiz('SELECTION_SORT', 'Selection Sort: properties', 'Stability and use cases.');
    PERFORM pg_temp.demo_question(q, 1, 'STABILITY', 'Is the classic (swap-based) Selection Sort stable?',
        'Swapping the minimum with the first unsorted element can jump over an equal element: [4a, 4b, 1] becomes [1, 4b, 4a].',
        2, 'Yes', 'No', 'Only on arrays of distinct values');
    PERFORM pg_temp.demo_question(q, 2, 'STABILITY', 'When can Selection Sort be preferable to Bubble Sort?',
        'It performs at most n-1 swaps, which matters when writing to memory is much more expensive than reading.',
        1, 'When writes are expensive: it performs at most n-1 swaps', 'When the array is nearly sorted', 'When stability is required', 'When memory is limited');
    PERFORM pg_temp.demo_question(q, 3, 'COMPLEXITY', 'How many comparisons does Selection Sort perform on an already sorted array of 6 elements?',
        'The number of comparisons does not depend on the order: 5 + 4 + 3 + 2 + 1 = 15.',
        3, '5', '6', '15', '36');

    q := pg_temp.demo_quiz('SELECTION_SORT', 'Selection Sort: step by step', 'Follow the algorithm on [29, 10, 14, 37, 13].');
    PERFORM pg_temp.demo_question(q, 1, 'NEXT_STEP', 'Array [29, 10, 14, 37, 13]. Which element does the first pass select?',
        'The first pass selects the minimum of the whole array: 10.',
        2, '29', '10', '13', '37');
    PERFORM pg_temp.demo_question(q, 2, 'NEXT_STEP', 'What is the array after the first pass on [29, 10, 14, 37, 13]?',
        'The minimum 10 is swapped with the first element 29.',
        1, '[10, 29, 14, 37, 13]', '[10, 13, 14, 29, 37]', '[29, 10, 13, 37, 14]', '[10, 14, 29, 37, 13]');
    PERFORM pg_temp.demo_question(q, 3, 'NEXT_STEP', 'Starting from [10, 29, 14, 37, 13], which swap does the second pass perform?',
        'The minimum of [29, 14, 37, 13] is 13; it is swapped with 29, the first unsorted element: [10, 13, 14, 37, 29].',
        1, '29 and 13', '29 and 14', '14 and 13', 'No swap');

    -- =========================== INSERTION SORT ==========================
    q := pg_temp.demo_quiz('INSERTION_SORT', 'Insertion Sort: complexity', 'Best, average and worst case.');
    PERFORM pg_temp.demo_question(q, 1, 'COMPLEXITY', 'What is the best-case time complexity of Insertion Sort?',
        'On a sorted array each new element is compared once with its predecessor and stays in place: O(n).',
        2, 'O(1)', 'O(n)', 'O(n log n)', 'O(n²)');
    PERFORM pg_temp.demo_question(q, 2, 'COMPLEXITY', 'Which input triggers the worst case of Insertion Sort?',
        'In a reversed array every element must be shifted past all the previous ones: n(n-1)/2 shifts.',
        1, 'An array sorted in reverse order', 'An already sorted array', 'An array of identical values', 'A random array');
    PERFORM pg_temp.demo_question(q, 3, 'COMPLEXITY', 'What is the average time complexity of Insertion Sort?',
        'On average each element is shifted past half of the sorted prefix: about n²/4 operations, O(n²).',
        3, 'O(n)', 'O(n log n)', 'O(n²)', 'O(n³)');

    q := pg_temp.demo_quiz('INSERTION_SORT', 'Insertion Sort: properties', 'Stability and practical use.');
    PERFORM pg_temp.demo_question(q, 1, 'STABILITY', 'Is Insertion Sort stable?',
        'An element is only shifted past strictly greater elements, so it never passes an equal one.',
        1, 'Yes', 'No', 'Only on arrays of distinct values');
    PERFORM pg_temp.demo_question(q, 2, 'STABILITY', 'Insertion Sort is an "online" algorithm. What does it mean?',
        'It can insert each new element in the already sorted prefix as soon as it arrives.',
        1, 'It can sort elements one at a time, as they arrive', 'It needs a network connection', 'It sorts in parallel', 'It only works on linked lists');
    PERFORM pg_temp.demo_question(q, 3, 'STABILITY', 'Why do hybrid algorithms such as Timsort use Insertion Sort on small sub-arrays?',
        'Its overhead is tiny and it is very fast on small or nearly sorted inputs, where O(n²) does not hurt.',
        1, 'Low overhead, fast on small or nearly sorted inputs', 'It has a better worst case than Merge Sort', 'It is the only stable algorithm', 'It needs no comparison');

    q := pg_temp.demo_quiz('INSERTION_SORT', 'Insertion Sort: step by step', 'Follow the algorithm on [3, 7, 4, 9, 5, 2].');
    PERFORM pg_temp.demo_question(q, 1, 'NEXT_STEP', 'Array [3, 7, 4, 9, 5, 2]: the prefix [3, 7] is sorted. Where is 4 inserted?',
        '7 > 4 is shifted right, 3 < 4 stops the scan: 4 goes between 3 and 7.',
        1, 'Between 3 and 7', 'Before 3', 'After 7', 'At the end of the array');
    PERFORM pg_temp.demo_question(q, 2, 'NEXT_STEP', 'Array [3, 4, 7, 9, 5, 2]. How many elements are shifted when inserting 9?',
        '9 is greater than 7, the last element of the sorted prefix: it stays in place, no shift.',
        1, '0', '1', '2', '3');
    PERFORM pg_temp.demo_question(q, 3, 'NEXT_STEP', 'Array [3, 4, 7, 9, 5, 2]. What is the array after inserting 5?',
        '9 and 7 are shifted right, 4 < 5 stops the scan: [3, 4, 5, 7, 9, 2].',
        1, '[3, 4, 5, 7, 9, 2]', '[3, 4, 7, 5, 9, 2]', '[3, 4, 7, 9, 2, 5]', '[2, 3, 4, 5, 7, 9]');

    -- ============================= MERGE SORT ============================
    q := pg_temp.demo_quiz('MERGE_SORT', 'Merge Sort: complexity', 'Time, space and recursion depth.');
    PERFORM pg_temp.demo_question(q, 1, 'COMPLEXITY', 'What is the worst-case time complexity of Merge Sort?',
        'The array is halved log₂ n times and each level merges n elements in total: O(n log n) in every case.',
        2, 'O(n)', 'O(n log n)', 'O(n²)', 'O(log n)');
    PERFORM pg_temp.demo_question(q, 2, 'COMPLEXITY', 'How much extra memory does the classic array-based Merge Sort need?',
        'Merging two halves requires an auxiliary buffer of the size of the array: O(n).',
        3, 'O(1)', 'O(log n)', 'O(n)', 'O(n²)');
    PERFORM pg_temp.demo_question(q, 3, 'COMPLEXITY', 'How many levels of splitting does Merge Sort need for 16 elements?',
        '16 → 8 → 4 → 2 → 1: log₂ 16 = 4 levels.',
        2, '2', '4', '8', '16');

    q := pg_temp.demo_quiz('MERGE_SORT', 'Merge Sort: properties', 'Stability and paradigm.');
    PERFORM pg_temp.demo_question(q, 1, 'STABILITY', 'Is Merge Sort stable?',
        'If the merge takes the element of the left half when two elements are equal, their original order is kept.',
        1, 'Yes, if the merge takes the left element on ties', 'No, never', 'Only on linked lists');
    PERFORM pg_temp.demo_question(q, 2, 'STABILITY', 'Which algorithmic paradigm does Merge Sort use?',
        'It divides the problem in two halves, solves them recursively and combines the results.',
        1, 'Divide and conquer', 'Greedy', 'Dynamic programming', 'Backtracking');
    PERFORM pg_temp.demo_question(q, 3, 'STABILITY', 'Why does the running time of Merge Sort not depend on the initial order?',
        'The splits are always in the middle and every level merges all the elements, whatever their values.',
        1, 'It always splits in halves and merges every element', 'It first checks whether the array is sorted', 'It uses a random pivot', 'It only compares adjacent elements');

    q := pg_temp.demo_quiz('MERGE_SORT', 'Merge Sort: step by step', 'Follow the merge step.');
    PERFORM pg_temp.demo_question(q, 1, 'NEXT_STEP', 'Merging [2, 5, 8] and [1, 6]. Which element is written first?',
        'The merge compares the heads of both halves, 2 and 1, and writes the smaller one.',
        2, '2', '1', '5', '6');
    PERFORM pg_temp.demo_question(q, 2, 'NEXT_STEP', 'Merging [2, 5, 8] and [1, 6]: 1, 2 and 5 are written. Which comparison comes next?',
        'The remaining heads are 8 (left) and 6 (right).',
        1, '8 and 6', '5 and 6', '2 and 6', '8 and 1');
    PERFORM pg_temp.demo_question(q, 3, 'NEXT_STEP', 'Array [38, 27, 43, 3]. Which sorted halves are merged at the last step?',
        '[38, 27] becomes [27, 38] and [43, 3] becomes [3, 43]; the last step merges them into [3, 27, 38, 43].',
        1, '[27, 38] and [3, 43]', '[38, 27] and [43, 3]', '[3, 27] and [38, 43]', '[27, 43] and [3, 38]');

    -- ============================= QUICK SORT ============================
    q := pg_temp.demo_quiz('QUICK_SORT', 'Quick Sort: complexity', 'Average and worst case.');
    PERFORM pg_temp.demo_question(q, 1, 'COMPLEXITY', 'What is the average time complexity of Quick Sort?',
        'With reasonably balanced partitions the recursion depth is about log n and each level costs O(n).',
        2, 'O(n)', 'O(n log n)', 'O(n²)', 'O(log n)');
    PERFORM pg_temp.demo_question(q, 2, 'COMPLEXITY', 'With the last element as pivot, which input triggers the O(n²) worst case?',
        'On a sorted array the pivot is always the maximum: partitions of size n-1 and 0, so n levels of O(n) work.',
        1, 'An already sorted array', 'A random array', 'An array of distinct values', 'None, Quick Sort is always O(n log n)');
    PERFORM pg_temp.demo_question(q, 3, 'COMPLEXITY', 'What is the average extra space used by Quick Sort?',
        'It sorts in place, but the recursion stack has a depth of about log n on average: O(log n).',
        2, 'O(1)', 'O(log n)', 'O(n)', 'O(n log n)');

    q := pg_temp.demo_quiz('QUICK_SORT', 'Quick Sort: properties', 'Stability and pivot choice.');
    PERFORM pg_temp.demo_question(q, 1, 'STABILITY', 'Is Quick Sort stable?',
        'The partition swaps distant elements, which can invert the order of two equal elements.',
        2, 'Yes', 'No', 'Only with the Lomuto partition');
    PERFORM pg_temp.demo_question(q, 2, 'STABILITY', 'How do real implementations avoid the worst case?',
        'A random pivot or the median of three makes systematically unbalanced partitions very unlikely.',
        1, 'Random pivot or median of three', 'Always choosing the first element', 'Sorting the array beforehand', 'Using a bigger stack');
    PERFORM pg_temp.demo_question(q, 3, 'STABILITY', 'After a partition step, what is guaranteed about the pivot?',
        'Everything on its left is smaller or equal, everything on its right is greater: it is at its final position.',
        1, 'It is at its final position in the sorted array', 'It is at index 0', 'It is the median', 'It is the largest element');

    q := pg_temp.demo_quiz('QUICK_SORT', 'Quick Sort: step by step', 'Lomuto partition of [7, 2, 1, 6, 8, 5, 3, 4].');
    PERFORM pg_temp.demo_question(q, 1, 'NEXT_STEP', 'Array [7, 2, 1, 6, 8, 5, 3, 4] with the last element as pivot. What is the pivot?',
        'The Lomuto scheme takes the last element: 4.',
        2, '7', '4', '5', '8');
    PERFORM pg_temp.demo_question(q, 2, 'NEXT_STEP', 'After partitioning [7, 2, 1, 6, 8, 5, 3, 4] around 4, which elements are on its left?',
        'The elements smaller than or equal to 4 are 2, 1 and 3; the result is [2, 1, 3, 4, 8, 5, 7, 6].',
        1, '2, 1, 3', '7, 6, 8, 5', '1, 2', '2, 1, 3, 5');
    PERFORM pg_temp.demo_question(q, 3, 'NEXT_STEP', 'What happens after partitioning [7, 2, 1, 6, 8, 5, 3, 4] around 4?',
        'The pivot is placed; Quick Sort recurses on [2, 1, 3] and on [8, 5, 7, 6]. No merge step is needed.',
        1, 'Recursive calls on the elements left and right of the pivot', 'The whole array is sorted again', 'Both halves are merged', 'The first and last elements are swapped');

    -- ============================== DIJKSTRA =============================
    q := pg_temp.demo_quiz('DIJKSTRA', 'Dijkstra: complexity', 'Cost of the algorithm and of the grid graph.');
    PERFORM pg_temp.demo_question(q, 1, 'COMPLEXITY', 'What is the time complexity of Dijkstra with a binary heap?',
        'Each node is extracted once (log V) and each edge can trigger a decrease-key (log V): O((V + E) log V).',
        2, 'O(V + E)', 'O((V + E) log V)', 'O(V² × E)', 'O(E²)');
    PERFORM pg_temp.demo_question(q, 2, 'COMPLEXITY', 'And with a plain array instead of a priority queue?',
        'Finding the closest unvisited node is a linear scan, repeated V times: O(V²).',
        1, 'O(V²)', 'O(V log V)', 'O(E)', 'O(V³)');
    PERFORM pg_temp.demo_question(q, 3, 'COMPLEXITY', 'On a grid with 4-neighbour moves, how many edges does a cell have at most?',
        'Up, down, left and right: 4 edges, so E is at most 4V and the complexity becomes O(V log V).',
        2, '2', '4', '8', 'rows × columns');

    q := pg_temp.demo_quiz('DIJKSTRA', 'Dijkstra: properties', 'Assumptions and behaviour.');
    PERFORM pg_temp.demo_question(q, 1, 'STABILITY', 'Why does Dijkstra fail with negative edge weights?',
        'A visited node''s distance is considered final; a negative edge discovered later could still make it shorter.',
        1, 'A finalised distance could later be improved by a negative edge', 'Negative numbers cannot be stored in a priority queue', 'It loops forever', 'It only works on trees');
    PERFORM pg_temp.demo_question(q, 2, 'STABILITY', 'On a grid where every move costs 1, Dijkstra explores cells in the same order as...',
        'With equal weights the distances grow one layer at a time, exactly like a breadth-first search.',
        1, 'A breadth-first search', 'A depth-first search', 'Quick Sort', 'A random walk');
    PERFORM pg_temp.demo_question(q, 3, 'STABILITY', 'When can Dijkstra stop early when looking for a single target?',
        'A node''s distance is final when it is extracted from the priority queue, not when it is first discovered.',
        1, 'When the target is extracted from the priority queue', 'When the target is first discovered as a neighbour', 'After visiting half of the nodes', 'Never, it must visit every node');

    q := pg_temp.demo_quiz('DIJKSTRA', 'Dijkstra: step by step', 'Extraction and relaxation.');
    PERFORM pg_temp.demo_question(q, 1, 'NEXT_STEP', 'Grid ["S.", ".E"] where every move costs 1. How many moves does the shortest path take?',
        'S is at the top-left corner and E at the bottom-right: one move right and one move down, 2 moves.',
        2, '1', '2', '3', '4');
    PERFORM pg_temp.demo_question(q, 2, 'NEXT_STEP', 'A = 0 (visited), B = 4, C = 2, D = ∞ (unvisited). Which node is processed next?',
        'Dijkstra always extracts the unvisited node with the smallest tentative distance: C (2).',
        3, 'A', 'B', 'C', 'D');
    PERFORM pg_temp.demo_question(q, 3, 'NEXT_STEP', 'C (distance 2) has an edge of weight 1 to B, whose distance is 4. What happens?',
        'Relaxation: 2 + 1 = 3 < 4, so the distance of B is lowered to 3 and its predecessor becomes C.',
        1, 'B''s distance becomes 3 (relaxation)', 'B''s distance stays 4', 'B''s distance becomes 1', 'C''s distance becomes 1');
END
$$;

-- ---------------------------------------------------------------------
-- Public scenarios of the demo user
-- ---------------------------------------------------------------------
INSERT INTO scenarios (user_id, algorithm_id, title, input_type, input_data, is_public)
SELECT 'd3e0a1b2-0000-4000-8000-000000000001', a.id, s.title, s.input_type, s.input_data::jsonb, TRUE
FROM (VALUES
          ('BUBBLE_SORT', 'Reversed array (worst case)', 'ARRAY', '[10, 9, 8, 7, 6, 5, 4, 3, 2, 1]'),
          ('INSERTION_SORT', 'Nearly sorted array', 'ARRAY', '[1, 2, 3, 5, 4, 6, 7, 9, 8, 10]'),
          ('QUICK_SORT', 'Twenty random values', 'ARRAY',
           '[412, 87, 903, 15, 666, 238, 51, 777, 340, 129, 998, 4, 560, 271, 845, 63, 190, 734, 455, 302]'),
          ('MERGE_SORT', 'Many duplicates (stability check)', 'ARRAY', '[5, 3, 5, 1, 3, 5, 1, 3]'),
          ('DIJKSTRA', 'Maze with walls', 'GRID',
           '{"cells": ["S...#.......", ".##.#.####..", ".#..#....#..", ".#.###.#.#.#", ".#.....#.#..", ".#####.#.##.", ".......#...E", "############"]}'),
          ('DIJKSTRA', 'Weighted swamp (2-9 = crossing cost)', 'GRID',
           '{"cells": ["S.99999.", "..99999.", "........", ".9999999", ".......E"]}')
     ) AS s (code, title, input_type, input_data)
JOIN algorithms a ON a.code = s.code
WHERE NOT EXISTS (SELECT 1 FROM scenarios e
                  WHERE e.user_id = 'd3e0a1b2-0000-4000-8000-000000000001' AND e.title = s.title);

-- ---------------------------------------------------------------------
-- Anonymous runs, so that GET /api/stats/algorithms has something to show
-- ---------------------------------------------------------------------
INSERT INTO runs (algorithm_id, input_size, comparisons, swaps, visited_nodes, path_length, duration_ms)
SELECT a.id, r.input_size, r.comparisons, r.swaps, r.visited_nodes, r.path_length, r.duration_ms
FROM (VALUES
          ('BUBBLE_SORT', 10, 45, 22, NULL, NULL, 450),
          ('BUBBLE_SORT', 50, 1225, 612, NULL, NULL, 3100),
          ('BUBBLE_SORT', 100, 4950, 2475, NULL, NULL, 12400),
          ('BUBBLE_SORT', 200, 19900, 9950, NULL, NULL, 49000),
          ('SELECTION_SORT', 10, 45, 9, NULL, NULL, 400),
          ('SELECTION_SORT', 50, 1225, 49, NULL, NULL, 2900),
          ('SELECTION_SORT', 100, 4950, 99, NULL, NULL, 11500),
          ('SELECTION_SORT', 200, 19900, 199, NULL, NULL, 46000),
          ('INSERTION_SORT', 10, 25, 22, NULL, NULL, 300),
          ('INSERTION_SORT', 50, 640, 610, NULL, NULL, 2000),
          ('INSERTION_SORT', 100, 2500, 2470, NULL, NULL, 8000),
          ('INSERTION_SORT', 200, 10050, 9990, NULL, NULL, 32000),
          ('MERGE_SORT', 10, 23, 34, NULL, NULL, 200),
          ('MERGE_SORT', 50, 232, 282, NULL, NULL, 900),
          ('MERGE_SORT', 100, 564, 664, NULL, NULL, 1900),
          ('MERGE_SORT', 200, 1329, 1529, NULL, NULL, 4200),
          ('QUICK_SORT', 10, 46, 15, NULL, NULL, 180),
          ('QUICK_SORT', 50, 392, 130, NULL, NULL, 800),
          ('QUICK_SORT', 100, 923, 310, NULL, NULL, 1700),
          ('QUICK_SORT', 200, 2125, 700, NULL, NULL, 3800),
          ('DIJKSTRA', 100, 240, NULL, 70, 19, 1500),
          ('DIJKSTRA', 400, 900, NULL, 260, 39, 5200),
          ('DIJKSTRA', 2500, 5600, NULL, 1600, 99, 30000)
     ) AS r (code, input_size, comparisons, swaps, visited_nodes, path_length, duration_ms)
JOIN algorithms a ON a.code = r.code
WHERE NOT EXISTS (SELECT 1 FROM runs WHERE user_id IS NULL);

-- ---------------------------------------------------------------------
-- Demo user activity: Bubble Sort completed (3 runs + quiz at 100 %), shown on the leaderboard
-- ---------------------------------------------------------------------
DO
$$
DECLARE
    v_demo    UUID := 'd3e0a1b2-0000-4000-8000-000000000001';
    v_quiz    BIGINT;
    v_answers JSONB;
BEGIN
    IF EXISTS (SELECT 1 FROM quiz_attempts WHERE user_id = v_demo) THEN
        RETURN;
    END IF;

    SELECT id INTO v_quiz FROM quizzes WHERE title = 'Bubble Sort: complexity';
    SELECT jsonb_agg(jsonb_build_object('questionId', qq.id, 'choiceId', c.id, 'correct', TRUE) ORDER BY qq.position)
    INTO v_answers
    FROM quiz_questions qq
    JOIN quiz_choices c ON c.question_id = qq.id AND c.correct
    WHERE qq.quiz_id = v_quiz;

    INSERT INTO quiz_attempts (user_id, quiz_id, score, max_score, answers)
    VALUES (v_demo, v_quiz, 3, 3, v_answers);

    INSERT INTO runs (user_id, algorithm_id, input_size, comparisons, swaps, duration_ms)
    SELECT v_demo, a.id, 10, 45, 22, 450 + 10 * g
    FROM algorithms a, generate_series(1, 3) AS g
    WHERE a.code = 'BUBBLE_SORT';

    INSERT INTO user_progress (user_id, algorithm_id, runs_count, best_quiz_score, completed)
    SELECT v_demo, a.id, 3, 100, TRUE FROM algorithms a WHERE a.code = 'BUBBLE_SORT'
    ON CONFLICT DO NOTHING;
END
$$;
