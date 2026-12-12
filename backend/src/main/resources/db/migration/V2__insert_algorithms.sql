-- Reference data: the algorithm catalogue exposed by GET /api/algorithms.
-- Inserted by migration so that every environment (dev, test, prod) has the same catalogue.

INSERT INTO algorithms (code, name, category, time_complexity_best, time_complexity_avg,
                        time_complexity_worst, space_complexity, stable, description)
VALUES
    ('BUBBLE_SORT', 'Bubble Sort', 'SORTING', 'O(n)', 'O(n²)', 'O(n²)', 'O(1)', TRUE,
     'Repeatedly walks through the array and swaps adjacent elements that are in the wrong order. '
     || 'After each pass the largest remaining element "bubbles up" to its final position. '
     || 'With an early-exit flag, an already sorted array is detected in a single pass.'),

    ('SELECTION_SORT', 'Selection Sort', 'SORTING', 'O(n²)', 'O(n²)', 'O(n²)', 'O(1)', FALSE,
     'Splits the array into a sorted prefix and an unsorted suffix. At each step it selects the minimum '
     || 'of the unsorted part and swaps it to the end of the sorted prefix. It always performs n(n-1)/2 '
     || 'comparisons but at most n-1 swaps.'),

    ('INSERTION_SORT', 'Insertion Sort', 'SORTING', 'O(n)', 'O(n²)', 'O(n²)', 'O(1)', TRUE,
     'Builds the sorted array one element at a time by inserting each new element at its place among the '
     || 'already sorted ones, shifting larger elements to the right. Very efficient on small or nearly '
     || 'sorted arrays.'),

    ('MERGE_SORT', 'Merge Sort', 'SORTING', 'O(n log n)', 'O(n log n)', 'O(n log n)', 'O(n)', TRUE,
     'Divide and conquer: recursively splits the array in two halves, sorts each half, then merges the two '
     || 'sorted halves. Its running time does not depend on the input order, at the cost of an auxiliary '
     || 'buffer of size n.'),

    ('QUICK_SORT', 'Quick Sort', 'SORTING', 'O(n log n)', 'O(n log n)', 'O(n²)', 'O(log n)', FALSE,
     'Divide and conquer: picks a pivot, partitions the array so that smaller elements come before it and '
     || 'larger ones after it, then sorts both partitions recursively. Very fast in practice; the worst case '
     || 'happens when pivots are systematically the smallest or largest element.'),

    ('DIJKSTRA', 'Dijkstra''s Algorithm', 'PATHFINDING', 'O((V + E) log V)', 'O((V + E) log V)',
     'O((V + E) log V)', 'O(V)', NULL,
     'Finds the shortest path from a start node to every other node of a graph with non-negative weights. '
     || 'It repeatedly extracts the unvisited node with the smallest known distance (priority queue) and '
     || 'relaxes the edges to its neighbours. On a grid, each cell is a node connected to its 4 neighbours.');
