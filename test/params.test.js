/**
 * Payload-shape tests for the 0.4.0 parameter changes — no real network access.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  TripoClient,
  MAX_LIST_TASKS,
  ModelVersion,
  RigModel,
  TextureVersion,
  TextureQuality,
  DecimateModel,
  SegmentModel,
  SegmentationGranularity,
  CompletionMode,
  FbxPreset,
  OutputFormat,
  ExportOrientation,
} from '../src/index.js';

/** A client whose fetch records every JSON body and answers with `reply`. */
function recordingClient(reply = { code: 0, data: { task_id: 'task_new' } }) {
  const bodies = [];
  const fetch = async (input, init = {}) => {
    bodies.push({ path: new URL(input).pathname, body: init.body ? JSON.parse(init.body) : null });
    return new Response(JSON.stringify(reply), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  return { client: new TripoClient({ apiKey: 'k', fetch, retries: 0 }), bodies };
}

test('listTasks returns tasks keyed by task_id plus missed', async () => {
  const { client, bodies } = recordingClient({
    code: 0,
    status: 'success',
    data: {
      tasks: {
        task_a: {
          task_id: 'task_a',
          type: 'animate_rig',
          status: 'success',
          output: { model_url: 'https://cdn.example/rig.fbx' },
        },
      },
      missed: ['task_gone'],
    },
  });
  const list = await client.listTasks(['task_a', 'task_gone']);
  assert.deepEqual(bodies[0], { path: '/v3/tasks/list', body: { task_ids: ['task_a', 'task_gone'] } });
  assert.equal(list.tasks.task_a.output.model_url, 'https://cdn.example/rig.fbx');
  assert.deepEqual(list.missed, ['task_gone']);
});

test('listTasks defaults missing fields and enforces the ID limit', async () => {
  const { client, bodies } = recordingClient({ code: 0, data: {} });
  assert.deepEqual(await client.listTasks(['x']), { tasks: {}, missed: [] });
  await assert.rejects(client.listTasks(new Array(MAX_LIST_TASKS + 1).fill('x')), RangeError);
  await assert.rejects(client.listTasks([]), TypeError);
  assert.equal(bodies.length, 1);
});

test('textureModel sends a nested texture_prompt', async () => {
  const { client, bodies } = recordingClient();
  await client.textureModel({
    input: 'task_src',
    model: TextureVersion.V3_5,
    delight: false,
    texture_prompt: { text: 'red paint', style_image: 'file_style' },
  });
  await client.textureModel({
    input: 'task_src',
    texture_prompt: { images: { front: 'file_front', back: { url: 'https://ex.com/back.png' }, left: null } },
  });
  assert.deepEqual(bodies[0].body, {
    input: 'task_src',
    model: 'v3.5-20260815',
    delight: false,
    texture_prompt: { text: 'red paint', style_image: 'file_style' },
  });
  assert.deepEqual(bodies[1].body, {
    input: 'task_src',
    texture_prompt: { images: [{ front: 'file_front' }, { back: { url: 'https://ex.com/back.png' } }] },
  });
});

test('textureModel moves the deprecated top-level fields into texture_prompt', async () => {
  const { client, bodies } = recordingClient();
  await client.textureModel({ input: 'task_src', text_prompt: 'red paint', style_image: 'file_style' });
  await client.textureModel({ input: 'task_src', image_prompt: 'file_ref' });
  assert.deepEqual(bodies[0].body, {
    input: 'task_src',
    texture_prompt: { text: 'red paint', style_image: 'file_style' },
  });
  assert.deepEqual(bodies[1].body, { input: 'task_src', texture_prompt: { image: 'file_ref' } });
});

test('textureModel rejects invalid texture prompts without calling the API', async () => {
  const { client, bodies } = recordingClient();
  const bad = [
    { texture_prompt: { text: 'a', image: 'f' } },
    { texture_prompt: { image: 'f', style_image: 's' } },
    { texture_prompt: { images: { left: 'l', back: 'b' } } },
    { texture_prompt: { images: { front: 'f' } } },
    { texture_prompt: { images: [{ front: 'f', back: 'b' }] } },
    { text_prompt: 'a', texture_prompt: { text: 'b' } },
    { text_prompt: 'a', image_prompt: 'f' },
  ];
  for (const params of bad) {
    await assert.rejects(client.textureModel({ input: 'x', ...params }), /textureModel/, JSON.stringify(params));
  }
  assert.equal(bodies.length, 0);
});

test('rigModel defaults model to v3.0 and keeps an explicit one', async () => {
  const { client, bodies } = recordingClient();
  await client.rigModel({ input: 'task_src' });
  await client.rigModel({ input: 'task_src', model: RigModel.V1_0 });
  assert.equal(bodies[0].body.model, RigModel.V3_0);
  assert.equal(bodies[1].body.model, 'v1.0-20240301');
});

test('generation methods default model to H3.1 and keep an explicit one', async () => {
  const { client, bodies } = recordingClient();
  await client.textToModel({ prompt: 'a cat' });
  await client.textToModel({ prompt: 'a cat', model: ModelVersion.P1 });
  await client.imageToModel({ input: 'file_x' });
  await client.multiviewToModel({ views: { front: 'file_f', back: 'file_b' } });
  assert.deepEqual(
    bodies.map((b) => b.body.model),
    ['v3.1-20260211', 'P1-20260311', 'v3.1-20260211', 'v3.1-20260211']
  );
});

test('ModelVersion.H3_5 is exposed and serialized across 3D generation endpoints', async () => {
  assert.equal(ModelVersion.H3_5, 'v3.5-20261108');
  // Deprecated constants remain exported for backwards compatibility.
  assert.equal(ModelVersion.H2_5, 'v2.5-20250123');
  assert.equal(TextureVersion.V2_5, 'v2.5-20250123');
  assert.equal(SegmentModel.V1, 'v1.0-20250506');

  const { client, bodies } = recordingClient();
  await client.textToModel({ prompt: 'a cat', model: ModelVersion.H3_5 });
  await client.imageToModel({ input: 'file_x', model: ModelVersion.H3_5 });
  await client.multiviewToModel({
    views: { front: 'file_f', back: 'file_b' },
    model: ModelVersion.H3_5,
  });
  assert.deepEqual(
    bodies.map((b) => [b.path, b.body.model]),
    [
      ['/v3/generation/text-to-model', 'v3.5-20261108'],
      ['/v3/generation/image-to-model', 'v3.5-20261108'],
      ['/v3/generation/multiview-to-model', 'v3.5-20261108'],
    ]
  );
});

test('multiviewToModel sends view-key inputs', async () => {
  const { client, bodies } = recordingClient();
  await client.multiviewToModel({
    views: { front: 'file_front', right: 'file_right' },
    texture_version: TextureVersion.V3_5,
    texture_quality: TextureQuality.FAST,
  });
  assert.deepEqual(bodies[0].body, {
    inputs: [{ front: 'file_front' }, { right: 'file_right' }],
    model: 'v3.1-20260211',
    texture_version: 'v3.5-20260815',
    texture_quality: 'fast',
  });
});

test('multiviewToModel rejects invalid views', async () => {
  const { client, bodies } = recordingClient();
  const bad = [
    { views: { front: 'f', top: 't' } },
    { views: [{ front: 'f' }, { front: 'g' }] },
    { views: { left: 'l', back: 'b' } },
    { views: { front: 'f', left: 'l' }, inputs: ['f', 'l', null, null] },
  ];
  for (const params of bad) {
    await assert.rejects(client.multiviewToModel(params), /multiviewToModel/, JSON.stringify(params));
  }
  assert.equal(bodies.length, 0);
});

test('new post-processing parameters are forwarded', async () => {
  const { client, bodies } = recordingClient();
  await client.imageToModel({ input: 'file_img', texture_version: TextureVersion.V3_5, delight: false });
  await client.convertModel({
    input: 'task_src',
    format: OutputFormat.FBX,
    export_vertex_colors: true,
    scale_factor: 0.01,
    animate_in_place: true,
    export_orientation: ExportOrientation.MINUS_Y,
    fbx_preset: FbxPreset.BAKE_SCALE,
  });
  await client.segmentMesh({
    input: 'task_src',
    model: SegmentModel.V2,
    segmentation_granularity: SegmentationGranularity.DETAILED,
    split_by_connectivity: false,
    ref_image: 'file_mask',
  });
  await client.completeMesh({ input: 'task_src', completion_mode: CompletionMode.QUICK_CAP });
  await client.decimateMesh({ input: 'task_src', model: DecimateModel.V3_0, smart_uv: true });

  assert.deepEqual(
    bodies.map((b) => [b.path, b.body]),
    [
      ['/v3/generation/image-to-model', { input: 'file_img', model: 'v3.1-20260211', texture_version: 'v3.5-20260815', delight: false }],
      [
        '/v3/models/convert',
        {
          input: 'task_src',
          format: 'FBX',
          export_vertex_colors: true,
          scale_factor: 0.01,
          animate_in_place: true,
          export_orientation: '-y',
          fbx_preset: 'bake_scale',
        },
      ],
      [
        '/v3/mesh/segment',
        {
          input: 'task_src',
          model: 'v2.0-20260430',
          segmentation_granularity: 'detailed',
          split_by_connectivity: false,
          ref_image: 'file_mask',
        },
      ],
      ['/v3/mesh/complete', { input: 'task_src', completion_mode: 'quick_cap' }],
      ['/v3/mesh/decimate', { input: 'task_src', model: 'v3.0', smart_uv: true }],
    ]
  );
});
