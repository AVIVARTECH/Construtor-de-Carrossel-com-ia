import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  FIREBASE_SCHEMA_LIMITS,
  buildCloudBrandKitData,
  buildCloudProjectData,
  mergeBrandKitsWithCloud,
  mergeProjectsWithCloud,
  sanitizeFirestoreDocId,
  sanitizeHexColor,
  sanitizeOptionalHttpsUrl,
} from './src/utils/firebaseStudioSync';
import { DEFAULT_BRIEFING, buildDeterministicCarousel } from './src/utils/carouselLogic';
import { DEFAULT_TYPOGRAPHY_SETTINGS } from './src/utils/typographyLogic';
import type { BrandKitPreset, SavedCarouselProject } from './src/utils/projectStorageLogic';

const RULES_TEXT = fs.readFileSync(path.resolve('firestore.rules'), 'utf8');
const BLUEPRINT = JSON.parse(fs.readFileSync(path.resolve('firebase-blueprint.json'), 'utf8'));

test('firestore.rules enforces all Eight Pillars and guards every collection declared in firebase-blueprint.json', () => {
  // Pillar 1: Global Default-Deny Catch-All + Master Gate
  assert.ok(RULES_TEXT.includes("rules_version = '2';"));
  assert.ok(RULES_TEXT.includes('match /{document=**}'));
  assert.ok(RULES_TEXT.includes('allow read, write: if false;'));
  assert.ok(RULES_TEXT.includes('exists(/databases/$(database)/documents/users/$(userId))'));

  // Every collection in blueprint has an explicit match block
  for (const collectionPath of Object.keys(BLUEPRINT.firestore)) {
    const leafSegment = collectionPath.split('/').slice(-2).join('/');
    assert.ok(
      RULES_TEXT.includes(`match /${leafSegment}`),
      `Missing match block for blueprint path ${collectionPath}`
    );
  }

  // Dirty Dozen + Extended Hardening Verification against Rule Guards:
  // 1 & 2: Owner & Cross-tenant isolation
  assert.ok(RULES_TEXT.includes('data.ownerId == userId && data.ownerId == request.auth.uid'));
  // 3: Verified email requirement on writes
  assert.ok(RULES_TEXT.includes('request.auth.token.email_verified == true'));
  // 4 & 5: Strict key allowlists on create, nested maps, and action-based affectedKeys().hasOnly on update
  assert.ok(RULES_TEXT.includes('data.keys().hasAll('));
  assert.ok(RULES_TEXT.includes('data.keys().hasOnly('));
  assert.ok(RULES_TEXT.includes('b.keys().hasOnly('));
  assert.ok(RULES_TEXT.includes('typo.keys().hasOnly('));
  assert.ok(RULES_TEXT.includes('s.keys().hasOnly('));
  assert.ok(RULES_TEXT.includes('c.keys().hasOnly('));
  assert.ok(RULES_TEXT.includes('colors.keys().hasOnly('));
  assert.ok(RULES_TEXT.includes('incoming().diff(existing()).affectedKeys().hasOnly('));
  // 6: Immutable ownerId and createdAt
  assert.ok(RULES_TEXT.includes('incoming().ownerId == existing().ownerId'));
  assert.ok(RULES_TEXT.includes('incoming().createdAt == existing().createdAt'));
  // 7: Strict server timestamp validation
  assert.ok(RULES_TEXT.includes('incoming().createdAt == request.time'));
  assert.ok(RULES_TEXT.includes('incoming().updatedAt == request.time'));
  // 8: Path Variable Hardening (isValidId), Hex color regex, and HTTPS-only photoUrl
  assert.ok(RULES_TEXT.includes("id.matches('^[a-zA-Z0-9_\\\\-]+$')"));
  assert.ok(RULES_TEXT.includes("c.matches('^#[0-9a-fA-F]{3,8}$')"));
  assert.ok(RULES_TEXT.includes("url.matches('^https://.*')"));
  // 9 & 10: Volumetric string limits, base64 blocking, and O(1) array guarding within Firestore's 1,000-expression cap
  assert.ok(RULES_TEXT.includes('c.slides is list && c.slides.size() >= 2 && c.slides.size() <= 12'));
  assert.ok(RULES_TEXT.includes('function isValidSlideMap(s)'));
  assert.ok(RULES_TEXT.includes('isValidSlideMap(c.slides[0])'));
  assert.ok(RULES_TEXT.includes('c.hashtags is list && c.hashtags.size() <= 30'));
  assert.ok(RULES_TEXT.includes('c.hashtags[0] is string && c.hashtags[0].size() >= 1 && c.hashtags[0].size() <= 60'));
  // Guard against expression-limit regressions (Firestore aborts > 1,000 expressions with PERMISSION_DENIED)
  assert.ok(!RULES_TEXT.includes('isValidSlideAt('), 'Unrolled per-slide helpers exceed Firestore 1,000-expression limit');
  assert.ok(!RULES_TEXT.includes('isValidHashtagAt('), 'Unrolled per-hashtag helpers exceed Firestore 1,000-expression limit');
  assert.ok(RULES_TEXT.includes('data.designPlan.keys().size() <= 30'));
  assert.ok(RULES_TEXT.includes('data.defaultPlacement.keys().size() <= 20'));
  assert.ok(RULES_TEXT.includes("(!('globalBackgroundImageDataUrl' in b) || b.globalBackgroundImageDataUrl == null)"));
  assert.ok(RULES_TEXT.includes("(!('customImageDataUrl' in s) || s.customImageDataUrl == null)"));
  assert.ok(RULES_TEXT.includes('c.mentorSummary.size() <= 1000'));
  assert.ok(RULES_TEXT.includes('c.voiceIntroScript.size() <= 1000'));
  // 11: Master Gate on subcollection ops + bounded list query cap
  assert.ok(RULES_TEXT.includes('hasParentUser(userId)'));
  assert.ok(RULES_TEXT.includes('request.query.limit != null'));
  assert.ok(RULES_TEXT.includes('request.query.limit <= 100'));
  // 12: PII directory enumeration blocked (no list on /users) + Secure List Queries + LGPD verified owner delete
  assert.ok(RULES_TEXT.includes('allow list: if false;'));
  assert.ok(RULES_TEXT.includes('existing().ownerId == request.auth.uid'));
  assert.ok(
    RULES_TEXT.includes('(resource == null || existing().ownerId == request.auth.uid)'),
    'Subcollection allow get must tolerate resource == null for owner existence checks while enforcing ownerId on existing docs'
  );
  assert.ok(RULES_TEXT.includes('allow delete: if isVerifiedOwner(userId) && isValidId(userId);'));
  // 13: Passwords and raw auth tokens must NEVER be stored or permitted in Firestore schemas or rules
  for (const [entityName, entityDef] of Object.entries(BLUEPRINT.entities as Record<string, { properties?: Record<string, unknown> }>)) {
    const props = Object.keys(entityDef.properties || {});
    assert.ok(!props.includes('password'), `Entity ${entityName} must never store passwords`);
    assert.ok(!props.includes('passwordHash'), `Entity ${entityName} must never store password hashes`);
    assert.ok(!props.includes('idToken'), `Entity ${entityName} must never store ID tokens`);
  }
  assert.ok(!RULES_TEXT.includes("'password'"));
});

test('client payload builders enforce exact firebase-blueprint.json bounds, strip shadow keys, reject non-https URLs, and sanitize hex colors', () => {
  assert.equal(sanitizeFirestoreDocId('../../admin?hack', 'proj'), '______admin_hack');
  assert.ok(FIREBASE_SCHEMA_LIMITS.idPattern.test(sanitizeFirestoreDocId('proj-abc_123', 'proj')));

  // Scheme and hex sanitizers
  assert.equal(sanitizeOptionalHttpsUrl('javascript:alert(1)', 500), '');
  assert.equal(sanitizeOptionalHttpsUrl('http://insecure.example/a.png', 500), '');
  assert.equal(sanitizeOptionalHttpsUrl('https://lh3.googleusercontent.com/a.png', 500), 'https://lh3.googleusercontent.com/a.png');
  assert.equal(sanitizeHexColor('expression(alert(1))', '#090D16'), '#090D16');
  assert.equal(sanitizeHexColor('#F59E0B', '#090D16'), '#F59E0B');

  const oversizedProject: SavedCarouselProject = {
    id: 'proj/bad id!!',
    name: 'A'.repeat(250),
    updatedAt: new Date().toISOString(),
    briefing: {
      ...DEFAULT_BRIEFING,
      theme: 'T'.repeat(600),
      platform: '' as typeof DEFAULT_BRIEFING.platform,
      customColors: { bg: 'javascript:bad', text: '#FFFFFF', accent: 'not-hex' },
      globalBackgroundImageDataUrl: 'data:image/png;base64,AAAABBBBCCCC',
      ...({ legacyShadowField: 'should-be-stripped' } as Record<string, unknown>),
    },
    carouselResult: {
      ...buildDeterministicCarousel(DEFAULT_BRIEFING),
      mentorSummary: 'M'.repeat(2000),
      voiceIntroScript: 'V'.repeat(2000),
      hashtags: Array.from({ length: 45 }, (_, i) => `#tag${i}`),
      slides: Array.from({ length: 15 }, (_, idx) => ({
        id: `slide-${idx + 1}`,
        slideNumber: idx + 1,
        kicker: 'K',
        headline: 'H',
        body: 'B',
        visualPrompt: 'V',
        designTip: 'D',
        customImageDataUrl: 'data:image/jpeg;base64,ZZZZZZ',
        customImageName: 'photo.jpg',
      })),
    },
    typography: {
      ...DEFAULT_TYPOGRAPHY_SETTINGS,
      headingFont: '',
      headingColor: 'rgb(0,0,0)',
      ...({ unexpectedLegacyProp: true } as Record<string, unknown>),
    },
    designPlan: null,
    isDesignPlanApplied: false,
    designBrief: 'D'.repeat(2000),
    designSpecialty: 'completo',
    copySummary: 'C'.repeat(4000),
  };

  const cloudDoc = buildCloudProjectData('user_123', oversizedProject);
  assert.ok(FIREBASE_SCHEMA_LIMITS.idPattern.test(cloudDoc.id));
  assert.equal(cloudDoc.ownerId, 'user_123');
  assert.equal(cloudDoc.name.length, FIREBASE_SCHEMA_LIMITS.projectNameMaxLength);
  assert.equal(cloudDoc.briefing.theme.length, FIREBASE_SCHEMA_LIMITS.themeMaxLength);
  assert.equal(cloudDoc.briefing.platform, DEFAULT_BRIEFING.platform);
  assert.equal(cloudDoc.briefing.customColors.bg, DEFAULT_BRIEFING.customColors.bg);
  assert.equal(cloudDoc.briefing.customColors.accent, DEFAULT_BRIEFING.customColors.accent);
  assert.equal(cloudDoc.briefing.globalBackgroundImageDataUrl, null);
  assert.equal('legacyShadowField' in cloudDoc.briefing, false);
  assert.equal('unexpectedLegacyProp' in cloudDoc.typography, false);
  assert.equal(cloudDoc.typography.headingFont, DEFAULT_TYPOGRAPHY_SETTINGS.headingFont);
  assert.equal(cloudDoc.typography.headingColor, DEFAULT_TYPOGRAPHY_SETTINGS.headingColor);
  assert.equal(cloudDoc.carouselResult.mentorSummary.length, 1000);
  assert.equal(cloudDoc.carouselResult.voiceIntroScript.length, 1000);
  assert.equal(cloudDoc.carouselResult.slides.length, FIREBASE_SCHEMA_LIMITS.maxSlides);
  assert.equal(cloudDoc.carouselResult.slides[0].customImageDataUrl, null);
  assert.equal(cloudDoc.carouselResult.hashtags.length, FIREBASE_SCHEMA_LIMITS.maxHashtags);
  assert.equal(cloudDoc.designBrief.length, FIREBASE_SCHEMA_LIMITS.designBriefMaxLength);
  assert.equal(cloudDoc.copySummary.length, FIREBASE_SCHEMA_LIMITS.copySummaryMaxLength);

  const kit: BrandKitPreset = {
    id: 'brand-1',
    name: 'K'.repeat(150),
    createdAt: new Date().toISOString(),
    profileHandle: '@maestrosdaia',
    visualStyle: 'editorial_dark',
    paletteId: 'maestro_gold',
    customColors: { bg: '#090D16', text: '#F8FAFC', accent: 'bad-color' },
    typography: DEFAULT_TYPOGRAPHY_SETTINGS,
  };
  const cloudKit = buildCloudBrandKitData('user_123', kit);
  assert.equal(cloudKit.name.length, FIREBASE_SCHEMA_LIMITS.kitNameMaxLength);
  assert.equal(cloudKit.customColors.accent, DEFAULT_BRIEFING.customColors.accent);
  assert.equal(cloudKit.defaultPlacement, null);
});

test('mergeProjectsWithCloud preserves local high-res photos while taking newer cloud edits', () => {
  const local: SavedCarouselProject = {
    id: 'proj-1',
    name: 'Old Local Name',
    updatedAt: '2026-12-13T10:00:00.000Z',
    briefing: {
      ...DEFAULT_BRIEFING,
      globalBackgroundImageDataUrl: 'data:image/png;base64,LOCAL_PHOTO',
    },
    carouselResult: buildDeterministicCarousel(DEFAULT_BRIEFING),
    typography: DEFAULT_TYPOGRAPHY_SETTINGS,
    designPlan: null,
    isDesignPlanApplied: false,
  };

  const cloud: SavedCarouselProject = {
    ...local,
    name: 'Newer Cloud Name',
    updatedAt: '2026-12-13T12:00:00.000Z',
    briefing: { ...DEFAULT_BRIEFING, globalBackgroundImageDataUrl: null },
  };

  const merged = mergeProjectsWithCloud([local], [cloud]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].name, 'Newer Cloud Name');
  assert.equal(merged[0].briefing.globalBackgroundImageDataUrl, 'data:image/png;base64,LOCAL_PHOTO');

  const mergedKits = mergeBrandKitsWithCloud(
    [{ id: 'k1', name: 'Local', createdAt: '2026-12-13T10:00:00.000Z', profileHandle: '@a', visualStyle: 'editorial_dark', paletteId: 'maestro_gold', customColors: DEFAULT_BRIEFING.customColors, typography: DEFAULT_TYPOGRAPHY_SETTINGS }],
    [{ id: 'k2', name: 'Cloud', createdAt: '2026-12-13T12:00:00.000Z', profileHandle: '@b', visualStyle: 'minimal_clean', paletteId: 'swiss_ivory', customColors: DEFAULT_BRIEFING.customColors, typography: DEFAULT_TYPOGRAPHY_SETTINGS }]
  );
  assert.equal(mergedKits.length, 2);
});
