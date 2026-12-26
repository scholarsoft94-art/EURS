<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$user = require_auth();
$activeNav = '';
$pageTitle = 'Profile — EURS';
require __DIR__ . '/partials/header.php';
?>

<main class="container section">
  <div class="card" style="max-width:680px; margin:0 auto; padding:32px;">
    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:16px; padding-bottom:20px; border-bottom:1px solid var(--border);">
      <div>
        <h1 style="font-size:24px; font-weight:700;">Candidate profile</h1>
        <p class="muted" style="font-size:13px; margin-top:4px;"><?= e((string) $user['email']) ?></p>
      </div>
      <a href="auth.php?action=logout" class="btn btn-secondary btn-sm">Sign Out</a>
    </div>

    <form action="actions.php" method="post" style="margin-top:24px;">
      <?= csrf_field() ?>
      <input type="hidden" name="action" value="save_profile" />

      <div class="form-grid-2">
        <div class="form-group">
          <label class="label">Full name</label>
          <input type="text" name="name" required maxlength="100" value="<?= e((string) $user['name']) ?>" class="input-field" />
        </div>
        <div class="form-group">
          <label class="label">Location</label>
          <input type="text" name="location" maxlength="120" value="<?= e((string) $user['location']) ?>" placeholder="San Francisco, CA" class="input-field" />
        </div>
      </div>

      <div class="form-group">
        <label class="label">Headline</label>
        <input type="text" name="headline" maxlength="140" value="<?= e((string) $user['headline']) ?>" placeholder="e.g. Staff Product Designer focused on B2B systems" class="input-field" />
      </div>

      <div class="form-grid-2">
        <div class="form-group">
          <label class="label">Resume link</label>
          <input type="url" name="resume_url" maxlength="400" value="<?= e((string) $user['resume_url']) ?>" placeholder="https://..." class="input-field" />
        </div>
        <div class="form-group">
          <label class="label">Portfolio link</label>
          <input type="url" name="portfolio_url" maxlength="400" value="<?= e((string) $user['portfolio_url']) ?>" placeholder="https://..." class="input-field" />
        </div>
      </div>

      <div class="form-group">
        <label class="label">LinkedIn URL</label>
        <input type="url" name="linkedin_url" maxlength="400" value="<?= e((string) $user['linkedin_url']) ?>" placeholder="https://linkedin.com/in/..." class="input-field" />
      </div>

      <div class="form-group">
        <label class="label">Summary bio</label>
        <textarea name="bio" rows="4" maxlength="1200" class="textarea-field" placeholder="Used as a quick reference while applying to open jobs."><?= e((string) $user['bio']) ?></textarea>
      </div>

      <div style="display:flex; justify-content:flex-end; gap:10px;">
        <a href="applications.php" class="btn btn-secondary">Back to Workspace</a>
        <button type="submit" class="btn btn-primary">Save Profile</button>
      </div>
    </form>
  </div>
</main>

<?php require __DIR__ . '/partials/footer.php'; ?>
