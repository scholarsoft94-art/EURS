<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$user = current_user();
$myJobs = [];
if ($user) {
    $stmt = db()->prepare('SELECT * FROM jobs WHERE owner_id = :uid ORDER BY created_at DESC');
    $stmt->execute([':uid' => (int) $user['id']]);
    $myJobs = $stmt->fetchAll();
}

$paypalClientId = trim((string) getenv('PAYPAL_CLIENT_ID'));
$paypalConfigured = $paypalClientId !== '' && trim((string) getenv('PAYPAL_CLIENT_SECRET')) !== '';

$activeNav = 'post';
$pageTitle = 'Post a Job — EURS';
require __DIR__ . '/partials/header.php';
?>

<main class="container section">
  <?php if (!$user): ?>
    <div class="empty-card">
      <h1 style="font-size:24px; font-weight:700;">Publish an open job</h1>
      <p class="secondary" style="font-size:14px; margin-top:10px; line-height:1.6;">
        Sign in or create a free account to publish transparent job listings directly to the EURS job
        board and manage their status at any time.
      </p>
      <a href="auth.php" class="btn btn-primary" style="margin-top:24px;">Sign In</a>
    </div>
  <?php else: ?>
    <div class="split-board" style="grid-template-columns: 8fr 4fr; padding-top:0;">
      <div>
        <div style="margin-bottom:24px;">
          <h1 style="font-size:30px; font-weight:700;">Post a job</h1>
          <p class="secondary" style="font-size:14px; margin-top:6px;">Listings publish immediately to the EURS job board with transparent compensation.</p>
        </div>

        <form action="actions.php" method="post" class="card" style="padding:28px;">
          <?= csrf_field() ?>
          <input type="hidden" name="action" value="publish_job" />

          <div class="form-grid-2">
            <div class="form-group">
              <label class="label">Job title</label>
              <input type="text" name="title" required minlength="3" maxlength="120" placeholder="e.g. Senior Backend Engineer" class="input-field" />
            </div>
            <div class="form-group">
              <label class="label">Company name</label>
              <input type="text" name="company" required minlength="2" maxlength="100" placeholder="e.g. EURS Labs" class="input-field" />
            </div>
          </div>

          <div class="form-grid-3">
            <div class="form-group">
              <label class="label">Department</label>
              <select name="department" class="select-field">
                <?php foreach (EURS_DEPARTMENTS as $d): ?>
                  <option value="<?= e($d) ?>"><?= e($d) ?></option>
                <?php endforeach; ?>
              </select>
            </div>
            <div class="form-group">
              <label class="label">Work mode</label>
              <select name="work_mode" class="select-field">
                <?php foreach (EURS_WORK_MODES as $m): ?>
                  <option value="<?= e($m) ?>"><?= e($m) ?></option>
                <?php endforeach; ?>
              </select>
            </div>
            <div class="form-group">
              <label class="label">Location</label>
              <input type="text" name="location" required minlength="2" maxlength="120" placeholder="e.g. Remote, US" class="input-field" />
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="label">Employment type</label>
              <select name="employment_type" class="select-field">
                <?php foreach (EURS_EMPLOYMENT_TYPES as $t): ?>
                  <option value="<?= e($t) ?>"><?= e($t) ?></option>
                <?php endforeach; ?>
              </select>
            </div>
            <div class="form-group">
              <label class="label">Experience level</label>
              <select name="experience_level" class="select-field">
                <?php foreach (EURS_EXPERIENCE_LEVELS as $l): ?>
                  <option value="<?= e($l) ?>"><?= e($l) ?></option>
                <?php endforeach; ?>
              </select>
            </div>
          </div>

          <div class="form-grid-3">
            <div class="form-group">
              <label class="label">Currency</label>
              <select name="currency" class="select-field">
                <?php foreach (EURS_CURRENCIES as $c): ?>
                  <option value="<?= e($c) ?>"><?= e($c) ?></option>
                <?php endforeach; ?>
              </select>
            </div>
            <div class="form-group">
              <label class="label">Min annual salary</label>
              <input type="number" name="salary_min" required min="0" max="2000000" value="140000" class="input-field font-mono" />
            </div>
            <div class="form-group">
              <label class="label">Max annual salary</label>
              <input type="number" name="salary_max" required min="0" max="2000000" value="180000" class="input-field font-mono" />
            </div>
          </div>

          <div class="form-group">
            <label class="label">Short summary (shown in search cards)</label>
            <input type="text" name="summary" required minlength="10" maxlength="300" placeholder="One-sentence overview of what this person will own." class="input-field" />
          </div>

          <div class="form-group">
            <label class="label">Full job description</label>
            <textarea name="description" rows="5" required minlength="20" maxlength="5000" placeholder="Share team context, key problems to solve, and how this job collaborates with others." class="textarea-field"></textarea>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="label">Responsibilities (one per line)</label>
              <textarea name="responsibilities" rows="4" class="textarea-field" placeholder="Lead API design reviews&#10;Own production observability"></textarea>
            </div>
            <div class="form-group">
              <label class="label">Qualifications (one per line)</label>
              <textarea name="qualifications" rows="4" class="textarea-field" placeholder="5+ years shipping web apps&#10;Strong SQL modeling fundamentals"></textarea>
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="label">Benefits (optional, one per line)</label>
              <textarea name="benefits" rows="3" class="textarea-field" placeholder="Health &amp; dental coverage&#10;Annual learning budget"></textarea>
            </div>
            <div class="form-group">
              <label class="label">External careers URL (optional)</label>
              <input type="url" name="apply_url" maxlength="500" placeholder="https://company.com/careers/job" class="input-field" />
            </div>
          </div>

          <div class="form-group" style="padding-top:14px; border-top:1px solid var(--border);">
            <label class="label">Listing plan (employer-funded)</label>
            <div class="form-grid-3" style="margin-top:8px;">
              <label class="card" style="padding:14px; cursor:pointer; display:flex; gap:10px; align-items:flex-start;">
                <input type="radio" name="listing_plan" value="standard" checked style="margin-top:3px;" />
                <span>
                  <strong style="display:block; font-size:13px;">Standard · €0</strong>
                  <span class="muted" style="font-size:12px;">Free 30-day listing</span>
                </span>
              </label>
              <label class="card" style="padding:14px; cursor:pointer; display:flex; gap:10px; align-items:flex-start; border-color:#BFDBFE; background:var(--accent-tint);">
                <input type="radio" name="listing_plan" value="featured" style="margin-top:3px;" />
                <span>
                  <strong style="display:block; font-size:13px; color:var(--accent);">Featured · €199</strong>
                  <span class="muted" style="font-size:12px;">Pinned 30 days + invoice</span>
                </span>
              </label>
              <label class="card" style="padding:14px; cursor:pointer; display:flex; gap:10px; align-items:flex-start;">
                <input type="radio" name="listing_plan" value="success" style="margin-top:3px;" />
                <span>
                  <strong style="display:block; font-size:13px;">Success-Fee · 12%</strong>
                  <span class="muted" style="font-size:12px;">Only paid upon hire</span>
                </span>
              </label>
            </div>
            <p class="muted" style="font-size:11px; margin-top:8px;">
              Employer-funded plans comply with European hiring rules. See <a href="legal.php?tab=eu-rules" class="link-accent">EU Hiring Rules</a> and <a href="legal.php?tab=refunds" class="link-accent">Refund Policy</a>.
            </p>
          </div>

          <div style="display:flex; justify-content:flex-end; padding-top:12px; border-top:1px solid var(--border);">
            <button type="submit" class="btn btn-primary">Publish Listing</button>
          </div>
        </form>
      </div>

      <aside>
        <h2 style="font-size:18px; font-weight:600; margin-bottom:14px;">Your published jobs (<?= count($myJobs) ?>)</h2>
        <?php if (count($myJobs) === 0): ?>
          <div class="card" style="padding:20px; font-size:14px;" >
            <span class="muted">Jobs you publish will appear here so you can pause, reopen, or delete them anytime.</span>
          </div>
        <?php else: ?>
          <div style="display:flex; flex-direction:column; gap:12px;">
            <?php foreach ($myJobs as $j): ?>
              <div class="card" style="padding:20px;">
                <div style="display:flex; justify-content:space-between; gap:10px;">
                  <div>
                    <div style="font-weight:600; font-size:14px;">
                      <?= e($j['title']) ?><?php if (!empty($j['featured'])): ?> <span style="color:var(--accent); font-size:12px;">· Featured</span><?php endif; ?>
                    </div>
                    <div class="muted" style="font-size:12px;"><?= e($j['company']) ?> · <?= e($j['work_mode']) ?></div>
                  </div>
                  <span style="font-size:12px; font-weight:600; color:<?= $j['status'] === 'open' ? '#15803D' : '#6B7280' ?>;">
                    <?= $j['status'] === 'open' ? 'Open' : 'Closed' ?>
                  </span>
                </div>
                <div class="font-mono" style="font-size:12px; margin-top:8px;">
                  <?= e(format_salary((int) $j['salary_min'], (int) $j['salary_max'], (string) $j['currency'])) ?>
                </div>
                <?php if (empty($j['featured']) && $j['status'] === 'open' && $paypalConfigured): ?>
                  <div class="pp-boost-slot" data-job-id="<?= (int) $j['id'] ?>" style="margin-top:12px;"></div>
                <?php endif; ?>
                <div style="margin-top:14px; padding-top:12px; border-top:1px solid var(--surface-subtle); display:flex; justify-content:space-between; align-items:center;">
                  <form action="actions.php" method="post">
                    <?= csrf_field() ?>
                    <input type="hidden" name="action" value="toggle_job_status" />
                    <input type="hidden" name="job_id" value="<?= (int) $j['id'] ?>" />
                    <button type="submit" class="link-accent" style="background:none; border:0; cursor:pointer; font-size:12px; padding:0;">
                      <?= $j['status'] === 'open' ? 'Close listing' : 'Reopen listing' ?>
                    </button>
                  </form>
                  <form action="actions.php" method="post">
                    <?= csrf_field() ?>
                    <input type="hidden" name="action" value="delete_job" />
                    <input type="hidden" name="job_id" value="<?= (int) $j['id'] ?>" />
                    <button type="submit" class="btn-danger-link" style="font-size:12px;">Delete</button>
                  </form>
                </div>
              </div>
            <?php endforeach; ?>
          </div>
        <?php endif; ?>
      </aside>
    </div>
  <?php endif; ?>
</main>

<?php if ($user && $paypalConfigured): ?>
<script src="https://www.paypal.com/sdk/js?client-id=<?= e(rawurlencode($paypalClientId)) ?>&currency=EUR"></script>
<script>
(function () {
  if (!window.paypal) return;
  const csrf = <?= json_encode(csrf_token()) ?>;
  document.querySelectorAll('.pp-boost-slot').forEach(function (el) {
    const jobId = Number(el.getAttribute('data-job-id'));
    window.paypal.Buttons({
      style: { layout: 'horizontal', height: 32, label: 'pay', tagline: false },
      createOrder: async function () {
        const res = await fetch('paypal.php?action=create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
          body: JSON.stringify({ sku: 'featured_boost' })
        });
        const data = await res.json();
        if (!res.ok || !data.orderId) throw new Error(data.error || 'Could not start boost checkout');
        return data.orderId;
      },
      onApprove: async function (data) {
        const res = await fetch('paypal.php?action=capture-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
          body: JSON.stringify({ orderId: data.orderID, expectedSku: 'featured_boost', jobId })
        });
        if (res.ok) window.location.reload();
      }
    }).render(el);
  });
})();
</script>
<?php endif; ?>

<?php require __DIR__ . '/partials/footer.php'; ?>
