import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHANNEL_CREDENTIAL_POLICIES,
  buildCanonicalEditorialPackageV1,
  executeChannelAdapterSafely,
} from './channelAdapters.ts';
import { BIBLICAL_READING_7_SLIDE_FIXTURE } from './editorialFixtures.ts';

test('Wave 12 channel adapters require explicit confirmation, preserve content on failure, and output versioned portable payloads', () => {
  const pkg = buildCanonicalEditorialPackageV1({
    briefing: BIBLICAL_READING_7_SLIDE_FIXTURE.briefing,
    slides: BIBLICAL_READING_7_SLIDE_FIXTURE.slides,
    caption: BIBLICAL_READING_7_SLIDE_FIXTURE.caption,
    hashtags: BIBLICAL_READING_7_SLIDE_FIXTURE.hashtags,
    declaredSources: ['Plano de leitura diária'],
  });
  assert.equal(pkg.schemaVersion, 1);
  assert.equal(pkg.slides.length, 7);

  // Blocked without explicit user confirmation
  const blocked = executeChannelAdapterSafely({
    pkg,
    channelId: 'linkedin',
    explicitUserConfirmation: false,
  });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.mode, 'blocked_missing_confirmation');
  assert.equal(blocked.localContentPreserved, true);

  // Succeeds with confirmation
  const okRes = executeChannelAdapterSafely({
    pkg,
    channelId: 'linkedin',
    explicitUserConfirmation: true,
  });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.mode, 'export_package_ready');
  assert.ok(okRes.payload?.portableMarkdown.includes('Plano de leitura diária'));

  // Provider/adapter failure is isolated and NEVER deletes/mutates local package
  const failed = executeChannelAdapterSafely({
    pkg,
    channelId: 'instagram',
    explicitUserConfirmation: true,
    customAdapterOverride: {
      id: 'instagram',
      label: 'Faulty Provider',
      maxCaptionChars: 2200,
      recommendedFormat: 'feed_portrait',
      adapt() {
        throw new Error('PROVIDER_DISCONNECTED');
      },
    },
  });
  assert.equal(failed.ok, false);
  assert.equal(failed.mode, 'adapter_error_isolated');
  assert.equal(failed.localContentPreserved, true);
  assert.equal(pkg.slides.length, 7);
  assert.equal(CHANNEL_CREDENTIAL_POLICIES.instagram.externalPublishStatus, 'somente_exportacao_local');
});
