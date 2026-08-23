import { k8sApi } from "./config.js";
import { v4 as uuidv4 } from "uuid";

export const createPod = async (sandboxId) => {
  const podName = `sandbox-pod-${sandboxId}`;
  const namespace = "dev-namespaces";

  const podMenifest = {
    apiVersion: "v1",
    kind: "Pod",
    metadata: {
      name: podName,
      labels: {
          name: "sandbox",
          sandboxId: sandboxId,
      }
    },
    spec: {
      volumes:[
        {
          name:"workspace-volume",
          emptyDir: {}
        }
      ],
      initContainers:[
        {
          name: "init-container",
          image : "template",
          imagePullPolicy: "IfNotPresent",
          command : ['sh','-c','cp -r /workspace/. /seed/' ],
          volumeMounts:[
            {
              name: "workspace-volume",
              mountPath: "/seed"
            }
          ]
        }
      ],
      containers: [
        { 
          name: "sandbox-container",
          image: "template",
          imagePullPolicy: "IfNotPresent",
          ports: [{containerPort: 5173, name: "http"}],
          resources: {
            limits: { cpu: "500m", memory: "1Gi" },
            requests: {cpu: "250m", memory: "500Mi"}
          },
          volumeMounts: [{
            name: "workspace-volume",
            mountPath: "/workspace"
          }]
        },
        {
          name: "agent-container",
          image: "agent",
          imagePullPolicy: "IfNotPresent",
          ports: [{containerPort: 3000, name: "http"}],
          resources: {
            limits: {cpu: "500m", memory: "1Gi"},
            requests: {cpu: "250m", memory: "500Mi"}
          },
          volumeMounts: [{
            name: "workspace-volume",
            mountPath: "/workspace"
          }]
        }
      ],
    },
  };

  const response = await k8sApi.createNamespacedPod({
    namespace: 'default', 
    body: podMenifest
  });

  console.log("Pod created: ", response.metadata?.name || response.body?.metadata?.name);
  return response;
};