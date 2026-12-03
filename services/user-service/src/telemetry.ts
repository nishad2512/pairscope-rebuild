import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
import { PrometheusExporter } from "@opentelemetry/exporter-prometheus";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { NodeSDK } from "@opentelemetry/sdk-node";
import { ATTR_SERVICE_NAME } from "@opentelemetry/semantic-conventions";

const traceEndpoint = process.env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT;
const traceExporter = traceEndpoint
	? new OTLPTraceExporter({ url: traceEndpoint })
	: undefined;

const sdk = new NodeSDK({
	resource: resourceFromAttributes({
		[ATTR_SERVICE_NAME]: process.env.OTEL_SERVICE_NAME ?? "user-service",
	}),
	metricReaders: [
		new PrometheusExporter({
			port: Number(process.env.OTEL_METRICS_PORT ?? "9464"),
		}),
	],
	instrumentations: [getNodeAutoInstrumentations()],
	...(traceExporter ? { traceExporter } : {}),
});

sdk.start();
