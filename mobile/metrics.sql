-- Operator-only. Per-session totals, including across reconnects. Null = unreported.
SELECT session, CASE WHEN kind='lab' THEN 'lab' ELSE 'app' END AS channel,
 datetime(min(started)/1000,'unixepoch','+8 hours') AS start_beijing,
 round((max(started)-min(started))/1000.0,1) AS span_seconds,
 count(DISTINCT link) AS connections, count(*) AS turns,
 count(tokens) AS metered, count(*)-count(tokens) AS missing,
 sum(status='interrupted') AS interrupted, sum(status='error') AS errors,
 sum(input_tokens) AS input_tokens, sum(output_tokens) AS output_tokens,
 sum(tokens) AS total, count(estimate_cny) AS priced,
 round(sum(estimate_cny),6) AS price_cny,round(avg(first_ms)) AS avg_model_ms
FROM turns_r4 GROUP BY session,channel ORDER BY min(started) DESC;
