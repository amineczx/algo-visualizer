package com.amine.algovisualizer.run;

import com.amine.algovisualizer.algorithm.AlgorithmCode;
import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.util.List;
import org.springframework.jdbc.core.SqlParameterValue;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * Run statistics, aggregated by PostgreSQL in a single query (AVG / COUNT / GROUP BY): only the
 * aggregated rows travel to the application, whatever the number of runs.
 *
 * <p>Plain SQL through {@link JdbcClient} rather than JPQL: the size ranges are an inline
 * {@code VALUES} table and the total per algorithm is a window function, neither of which JPQL supports.
 */
@Repository
public class StatsRepository {

    private static final String SQL = """
            SELECT a.code                                   AS algorithm_code,
                   b.label                                  AS size_range,
                   b.min_size,
                   b.max_size,
                   COUNT(*)                                 AS runs_count,
                   SUM(COUNT(*)) OVER (PARTITION BY a.id)   AS total_runs,
                   ROUND(AVG(r.comparisons), 2)             AS avg_comparisons,
                   ROUND(AVG(r.swaps), 2)                   AS avg_swaps,
                   ROUND(AVG(r.visited_nodes), 2)           AS avg_visited_nodes,
                   ROUND(AVG(r.path_length), 2)             AS avg_path_length,
                   ROUND(AVG(r.duration_ms), 2)             AS avg_duration_ms
            FROM runs r
            JOIN algorithms a ON a.id = r.algorithm_id
            JOIN (VALUES ('1-25', 1, 25), ('26-50', 26, 50), ('51-100', 51, 100), ('101-200', 101, 200),
                         ('201-500', 201, 500), ('501-1000', 501, 1000), ('1001-2500', 1001, 2500))
                 AS b (label, min_size, max_size)
                 ON r.input_size BETWEEN b.min_size AND b.max_size
            WHERE CAST(:code AS VARCHAR) IS NULL OR a.code = CAST(:code AS VARCHAR)
            GROUP BY a.id, a.code, b.label, b.min_size, b.max_size
            ORDER BY a.id, b.min_size
            """;

    private final JdbcClient jdbcClient;

    public StatsRepository(JdbcClient jdbcClient) {
        this.jdbcClient = jdbcClient;
    }

    /** One row per (algorithm, size range) having at least one run. */
    public record Row(AlgorithmCode algorithmCode, String sizeRange, int minSize, int maxSize, long runsCount,
                      long totalRuns, Double avgComparisons, Double avgSwaps, Double avgVisitedNodes,
                      Double avgPathLength, Double avgDurationMs) {
    }

    public List<Row> averagesBySizeRange(AlgorithmCode codeOrNull) {
        return jdbcClient.sql(SQL)
                .param("code", new SqlParameterValue(Types.VARCHAR, codeOrNull == null ? null : codeOrNull.name()))
                .query((rs, rowNum) -> new Row(
                        AlgorithmCode.valueOf(rs.getString("algorithm_code")),
                        rs.getString("size_range"),
                        rs.getInt("min_size"),
                        rs.getInt("max_size"),
                        rs.getLong("runs_count"),
                        rs.getLong("total_runs"),
                        decimal(rs, "avg_comparisons"),
                        decimal(rs, "avg_swaps"),
                        decimal(rs, "avg_visited_nodes"),
                        decimal(rs, "avg_path_length"),
                        decimal(rs, "avg_duration_ms")))
                .list();
    }

    /** AVG over only NULL values (e.g. swaps of Dijkstra runs) is NULL: kept as null. */
    private static Double decimal(ResultSet rs, String column) throws SQLException {
        BigDecimal value = rs.getBigDecimal(column);
        return value == null ? null : value.doubleValue();
    }
}
