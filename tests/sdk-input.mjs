import assert from 'node:assert/strict';

// Reconstruct the canonical schema only after checking every wire constraint.
// Tests must still compare the full original definition and its fingerprint.
export function canonicalInput(tool) {
  if (tool.name!=='edit_artboard') return tool.inputSchema;
  const schema=structuredClone(tool.inputSchema);
  const stroke=schema.properties.action.oneOf.find(s=>s.properties.type.const==='stroke');
  const rgba=stroke.properties.rgba;
  assert.deepEqual(rgba,{type:'array',minItems:4,maxItems:4,
    items:{type:'integer',minimum:0,maximum:255}});
  rgba.items=Array(4).fill(rgba.items);
  rgba.additionalItems=false;
  return schema;
}
