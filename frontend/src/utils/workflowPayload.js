export const buildWorkflowPayload = (nodes, edges) => ({
  nodes: nodes.map(({ id, position, data }) => ({
    id,
    type: data.kind,
    position,
    config: {
      ...data.config,
      ...(data.kind === 'condition' && {
        operator: data.config?.operator || 'equals'
      }),
      label: data.label
    }
  })),

  edges: edges.map(({ id, source, target, sourceHandle }) => ({
    id,
    source,
    target,
    sourceHandle: sourceHandle || 'default'
  }))
})