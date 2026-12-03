import { context, trace } from "@opentelemetry/api";
import type { RequestHandler } from "express";

const requestLogger: RequestHandler = (req, res, next) => {
    const startedAt = process.hrtime.bigint();
    const spanContext = trace.getSpan(context.active())?.spanContext();

    res.once("finish", () => {
        console.log(
            JSON.stringify({
                timestamp: new Date().toISOString(),
                level: res.statusCode >= 500 ? "error" : "info",
                message: "http_request",
                method: req.method,
                status_code: res.statusCode,
                duration_ms:
                    Number(process.hrtime.bigint() - startedAt) / 1_000_000,
                ...(spanContext
                    ? {
                          trace_id: spanContext.traceId,
                          span_id: spanContext.spanId,
                      }
                    : {}),
            }),
        );
    });

    next();
};

export default requestLogger;
