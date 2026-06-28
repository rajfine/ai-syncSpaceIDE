import { k8sApi } from "./config.js";

export const createService = async (sandboxId) => {
    const serviceName = `sandbox-service-${sandboxId}`;
    const namespace = "default";

    const serviceManifest = {
        apiVersion: "v1",
        kind: "Service",
        metadata: {
            name: serviceName,
            labels: {
                name: "sandbox",
                sandboxId: sandboxId,
            }
        },
        spec: {
            selector: {
                name: "sandbox",
                sandboxId: sandboxId,
            },
            ports: [{ port: 80, targetPort: 5173, name: "http" }],
            type: "ClusterIP",
        },
    };

    const response = await k8sApi.createNamespacedService({
        namespace: 'default',
        body: serviceManifest
    });

    console.log("Service created: ", response.metadata?.name || response.body?.metadata?.name);
    return response;
};