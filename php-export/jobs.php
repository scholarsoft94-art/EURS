<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$pdo = db();
$user = current_user();

$q = sanitize_text((string) ($_GET['q'] ?? ''), 120);
$loc = sanitize_text((string) ($_GET['loc'] ?? ''), 120);
$mode = (string) ($_GET['mode'] ?? 'All');
$dept = (string) ($_GET['dept'] ?? 'All');
$level = (string) ($_GET['level'] ?? 'All');
$type = (string) ($_GET['type'] ?? 'All');
$minSalary = max(0, (int) ($_GET['min_salary'] ?? 0));
$sort = (string) ($_GET['sort'] ?? 'recent');

$conditions = ["status = 'open'"];
$params = [];

if ($q !== '') {
    $conditions[] = '(title LIKE :q OR company LIKE :q OR department LIKE :q OR summary LIKE :q OR description LIKE :q)';
    $params[':q'] = '%' . $q . '%';
}
if ($loc !== '') {
    $conditions[] = '(location LIKE :loc OR work_mode LIKE :loc)';
    $params[':loc'] = '%' . $loc . '%';
}
if (in_array($mode, EURS_WORK_MODES, true)) {
    $conditions[] = 'work_mode = :mode';
    $params[':mode'] = $mode;
}
if (in_array($dept, EURS_DEPARTMENTS, true)) {
    $conditions[] = 'department = :dept';
    $params[':dept'] = $dept;
}
if (in_array($level, EURS_EXPERIENCE_LEVELS, true)) {
    $conditions[] = 'experience_level = :level';
    $params[':level'] = $level;
}
if (in_array($type, EURS_EMPLOYMENT_TYPES, true)) {
    $conditions[] = 'employment_type = :type';
    $params[':type'] = $type;
}
if ($minSalary > 0) {
    $conditions[] = 'salary_max >= :min_salary';
    $params[':min_salary'] = $minSalary;
}

$orderBy = match ($sort) {
    'salary-high' => 'featured DESC, salary_max DESC, created_at DESC',
    'salary-low' => 'featured DESC, salary_min ASC, created_at DESC',
    default => 'featured DESC, created_at DESC',
};

$sql = 'SELECT * FROM jobs WHERE ' . implode(' AND ', $conditions) . ' ORDER BY ' . $orderBy . ' LIMIT 100';
$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$jobs = $stmt->fetchAll();

$matchPass = $user ? active_match_pass((int) $user['id']) : null;
$paypalConfigured = trim((string) getenv('PAYPAL_CLIENT_ID')) !== '' && trim((string) getenv('PAYPAL_CLIENT_SECRET')) !== '';
$paypalClientId = trim((string) getenv('PAYPAL_CLIENT_ID'));

$requestedId = (int) ($_GET['id'] ?? 0);
$activeJob = null;
foreach ($jobs as $j) {
    if ((int) $j['id'] === $requestedId) {
        $activeJob = $j;
        break;
    }
}
if (!$activeJob && count($jobs) > 0) {
    $activeJob = $jobs[0];
}

$savedIds = [];
$appliedIds = [];
if ($user) {
    $sStmt = $pdo->prepare('SELECT job_id FROM saved_jobs WHERE user_id = :uid');
    $sStmt->execute([':uid' => (int) $user['id']]);
    $savedIds = array_map('intval', $sStmt->fetchAll(PDO::FETCH_COLUMN));

    $aStmt = $pdo->prepare('SELECT job_id FROM applications WHERE user_id = :uid');
    $aStmt->execute([':uid' => (int) $user['id']]);
    $appliedIds = array_map('intval', $aStmt->fetchAll(PDO::FETCH_COLUMN));
}

$queryBase = static function (array $override = []): string {
    $merged = array_merge($_GET, $override);
    unset($merged['id']);
    return 'jobs.php?' . http_build_query($merged);
};

$activeNav = 'jobs';
$pageTitle = 'Jobs — EURS';
require __DIR__ . '/partials/header.php';
?>

<main>
  <section class="hero-section" style="padding:32px 0;">
    <div class="container">
      <h1 style="font-size:34px; font-weight:700; letter-spacing:-0.02em;">Find clear jobs at teams building enduring work</h1>
      <p class="section-sub" style="margin-top:6px;">Browse transparent salary ranges and track every application in one private workspace.</p>

      <form action="jobs.php" method="get" class="search-bar" style="margin-top:20px; max-width:860px;">
        <input type="text" name="q" value="<?= e($q) ?>" class="search-input" placeholder="Job title, skill, or company" aria-label="Search by job title, skill, or company" />
        <span class="search-divider" aria-hidden="true"></span>
        <input type="text" name="loc" value="<?= e($loc) ?>" class="search-input search-loc" placeholder="City or remote" aria-label="Filter by location" />
        <input type="hidden" name="mode" value="<?= e($mode) ?>" />
        <input type="hidden" name="dept" value="<?= e($dept) ?>" />
        <input type="hidden" name="level" value="<?= e($level) ?>" />
        <input type="hidden" name="type" value="<?= e($type) ?>" />
        <input type="hidden" name="min_salary" value="<?= $minSalary ?>" />
        <input type="hidden" name="sort" value="<?= e($sort) ?>" />
        <button type="submit" class="btn btn-primary">Search Jobs</button>
      </form>
    </div>
  </section>

  <div class="container">
    <!-- Filters -->
    <form action="jobs.php" method="get" class="filter-bar">
      <input type="hidden" name="q" value="<?= e($q) ?>" />
      <input type="hidden" name="loc" value="<?= e($loc) ?>" />
      <div class="filter-controls">
        <div class="seg seg-subtle">
          <?php foreach (array_merge(['All'], EURS_WORK_MODES) as $m): ?>
            <a href="<?= e($queryBase(['mode' => $m])) ?>" class="<?= $mode === $m ? 'active' : '' ?>"><?= e($m) ?></a>
          <?php endforeach; ?>
        </div>
        <input type="hidden" name="mode" value="<?= e($mode) ?>" />

        <select name="dept" class="select-field select-compact" onchange="this.form.submit()" aria-label="Department">
          <option value="All">All departments</option>
          <?php foreach (EURS_DEPARTMENTS as $d): ?>
            <option value="<?= e($d) ?>" <?= $dept === $d ? 'selected' : '' ?>><?= e($d) ?></option>
          <?php endforeach; ?>
        </select>

        <select name="level" class="select-field select-compact" onchange="this.form.submit()" aria-label="Experience level">
          <option value="All">Any level</option>
          <?php foreach (EURS_EXPERIENCE_LEVELS as $l): ?>
            <option value="<?= e($l) ?>" <?= $level === $l ? 'selected' : '' ?>><?= e($l) ?></option>
          <?php endforeach; ?>
        </select>

        <select name="type" class="select-field select-compact" onchange="this.form.submit()" aria-label="Employment type">
          <option value="All">Any type</option>
          <?php foreach (EURS_EMPLOYMENT_TYPES as $t): ?>
            <option value="<?= e($t) ?>" <?= $type === $t ? 'selected' : '' ?>><?= e($t) ?></option>
          <?php endforeach; ?>
        </select>

        <select name="min_salary" class="select-field select-compact" onchange="this.form.submit()" aria-label="Minimum salary">
          <?php foreach ([0 => 'Any salary', 80000 => '$80k+', 120000 => '$120k+', 150000 => '$150k+', 180000 => '$180k+'] as $val => $lbl): ?>
            <option value="<?= $val ?>" <?= $minSalary === $val ? 'selected' : '' ?>><?= e($lbl) ?></option>
          <?php endforeach; ?>
        </select>
      </div>

      <div style="display:flex; align-items:center; gap:12px;">
        <span class="muted font-mono" style="font-size:12px;"><?= count($jobs) ?> <?= count($jobs) === 1 ? 'job' : 'jobs' ?> matching</span>
        <a href="jobs.php" style="font-size:12px;" class="secondary">Reset</a>
        <select name="sort" class="select-field select-compact" onchange="this.form.submit()" aria-label="Sort jobs">
          <option value="recent" <?= $sort === 'recent' ? 'selected' : '' ?>>Most recent</option>
          <option value="salary-high" <?= $sort === 'salary-high' ? 'selected' : '' ?>>Highest salary</option>
          <option value="salary-low" <?= $sort === 'salary-low' ? 'selected' : '' ?>>Lowest salary</option>
        </select>
      </div>
    </form>

    <?php if (count($jobs) === 0): ?>
      <div class="empty-card">
        <h2 style="font-size:18px; font-weight:600;">No matching jobs found</h2>
        <p class="secondary" style="font-size:14px; margin-top:8px;">Try widening your keyword or clearing active filters.</p>
        <a href="jobs.php" class="btn btn-primary" style="margin-top:20px;">Reset filters</a>
      </div>
    <?php else: ?>
      <section class="card" style="margin-top:20px; padding:18px 22px; display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap; background:var(--accent-tint); border-color:#BFDBFE;">
        <div>
          <div style="font-size:12px; font-weight:600; color:var(--accent);">Smart Job Match</div>
          <div style="font-size:15px; font-weight:600; color:var(--ink); margin-top:2px;">
            <?php if ($matchPass): ?>
              Full Access Pass active — all <?= count($jobs) ?> matched jobs unlocked
            <?php else: ?>
              Preview 3 top matches free, then unlock your personalized shortlist
            <?php endif; ?>
          </div>
        </div>
        <div style="display:flex; gap:10px; align-items:center;">
          <?php if ($matchPass): ?>
            <span class="font-mono" style="font-size:12px; color:#15803D; font-weight:500;">Verified via PayPal</span>
          <?php elseif (!$user): ?>
            <a href="auth.php" class="btn btn-primary btn-sm">Find My Matches</a>
          <?php else: ?>
            <a href="#smart-match-unlock" class="btn btn-primary btn-sm">Reveal All Matches</a>
          <?php endif; ?>
        </div>
      </section>

      <div class="split-board">
        <div class="job-list">
          <?php foreach ($jobs as $idx => $job):
            $isSelected = $activeJob && (int) $activeJob['id'] === (int) $job['id'];
            $isApplied = in_array((int) $job['id'], $appliedIds, true);
            $isFeatured = !empty($job['featured']);
            $linkParams = array_merge($_GET, ['id' => (int) $job['id']]);
            $matchHint = $idx < 3 || $matchPass;
          ?>
            <a href="jobs.php?<?= e(http_build_query($linkParams)) ?>" class="job-list-item <?= $isSelected ? 'selected' : '' ?>">
              <div class="job-card-head">
                <span class="monogram" style="background: <?= e($job['company_color']) ?>;">
                  <?= e($job['company_initials']) ?>
                </span>
                <div style="min-width:0; flex:1;">
                  <div class="job-card-meta">
                    <?= e($job['company']) ?><?php if ($isFeatured): ?> <span style="color:var(--accent); font-weight:600;">· Featured</span><?php endif; ?>
                  </div>
                  <div class="job-card-title"><?= e($job['title']) ?></div>
                </div>
              </div>
              <p class="secondary" style="margin-top:10px; font-size:13px;"><?= e($job['summary']) ?></p>
              <div class="job-card-foot" style="margin-top:14px; padding-top:12px;">
                <span class="muted" style="font-size:12px;"><?= e($job['location']) ?> · <?= e($job['work_mode']) ?></span>
                <span class="font-mono" style="font-weight:500;">
                  <?= e(format_salary((int) $job['salary_min'], (int) $job['salary_max'], (string) $job['currency'])) ?>
                </span>
              </div>
              <div style="margin-top:6px; display:flex; justify-content:space-between; font-size:11px; color:#6B7280;">
                <span><?= e($job['department']) ?> · <?= e($job['experience_level']) ?> · <?= e($job['employment_type']) ?><?php if (!$matchHint): ?> · Match score locked<?php endif; ?></span>
                <span><?= $isApplied ? '<strong style="color:#15803D;">Applied</strong>' : e(relative_date((string) $job['created_at'])) ?></span>
              </div>
            </a>
          <?php endforeach; ?>

          <?php if (!$matchPass && count($jobs) > 3): ?>
            <div id="smart-match-unlock" class="card" style="padding:20px; border-color:#BFDBFE; background:#FFFFFF;">
              <div style="font-size:12px; font-weight:600; color:var(--accent);">Smart Job Match Checkout</div>
              <h3 style="font-size:16px; font-weight:600; margin-top:4px;">Unlock full match scoring &amp; shortlist alerts</h3>
              <p class="secondary" style="font-size:13px; margin-top:6px; line-height:1.55;">
                Browsing and applying to all jobs is always free. Unlock optional self-service match reports via PayPal:
                <strong>Single Report ($1.00 USD)</strong> or <strong>Full Access Pass ($5.00 USD / 30 days)</strong>.
              </p>
              <?php if (!$user): ?>
                <a href="auth.php" class="btn btn-primary btn-sm" style="margin-top:14px;">Sign In to Unlock</a>
              <?php elseif ($paypalConfigured): ?>
                <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:14px;">
                  <div id="pp-btn-match-single" style="min-width:180px;"></div>
                  <div id="pp-btn-match-monthly" style="min-width:180px;"></div>
                </div>
                <div id="pp-match-status" class="secondary" style="font-size:12px; margin-top:8px;"></div>
              <?php else: ?>
                <p class="muted" style="font-size:12px; margin-top:10px;">Configure <code>PAYPAL_CLIENT_ID</code> and <code>PAYPAL_CLIENT_SECRET</code> in your server environment to enable live PayPal checkout.</p>
              <?php endif; ?>
              <p class="muted" style="font-size:11px; margin-top:12px;">
                By continuing you agree to our <a href="legal.php?tab=terms" class="link-accent">Terms</a>, <a href="legal.php?tab=refunds" class="link-accent">Refund Policy</a>, and <a href="legal.php?tab=eu-rules" class="link-accent">EU Hiring Rules</a>. Immediate digital delivery applies under EU Directive 2011/83/EU.
              </p>
            </div>
          <?php endif; ?>
        </div>

        <?php if ($activeJob):
          $isSaved = in_array((int) $activeJob['id'], $savedIds, true);
          $isApplied = in_array((int) $activeJob['id'], $appliedIds, true);
          $responsibilities = json_decode((string) $activeJob['responsibilities'], true) ?: [];
          $qualifications = json_decode((string) $activeJob['qualifications'], true) ?: [];
          $benefits = json_decode((string) $activeJob['benefits'], true) ?: [];
        ?>
          <aside class="job-detail" aria-label="Selected job details">
            <div style="display:flex; gap:16px; align-items:flex-start; padding-bottom:24px; border-bottom:1px solid var(--border);">
              <span class="monogram monogram-lg" style="background: <?= e($activeJob['company_color']) ?>;">
                <?= e($activeJob['company_initials']) ?>
              </span>
              <div>
                <div class="secondary" style="font-size:14px;">
                  <a href="companies.php?slug=<?= e($activeJob['company_slug']) ?>" class="link-accent" style="color:#111827;"><?= e($activeJob['company']) ?></a>
                  <span aria-hidden="true"> · </span>
                  <span class="muted"><?= e(relative_date((string) $activeJob['created_at'])) ?></span>
                </div>
                <h2 style="font-size:26px; font-weight:700; margin-top:4px;"><?= e($activeJob['title']) ?></h2>
                <p class="secondary" style="font-size:14px; margin-top:6px;">
                  <?= e($activeJob['location']) ?> · <?= e($activeJob['work_mode']) ?> · <?= e($activeJob['employment_type']) ?> · <?= e($activeJob['experience_level']) ?> level
                </p>
              </div>
            </div>

            <div style="padding:20px 0; border-bottom:1px solid var(--border); display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap;">
              <div>
                <div class="muted" style="font-size:12px;">Compensation range</div>
                <div class="font-mono" style="font-size:20px; font-weight:500; margin-top:2px;">
                  <?= e(format_salary((int) $activeJob['salary_min'], (int) $activeJob['salary_max'], (string) $activeJob['currency'])) ?>
                  <span class="muted" style="font-family:var(--font-sans); font-size:12px; font-weight:400;"> <?= e($activeJob['currency']) ?> base / year</span>
                </div>
              </div>

              <div style="display:flex; gap:10px; align-items:center;">
                <form action="actions.php" method="post" style="margin:0;">
                  <?= csrf_field() ?>
                  <input type="hidden" name="action" value="toggle_save" />
                  <input type="hidden" name="job_id" value="<?= (int) $activeJob['id'] ?>" />
                  <button type="submit" class="btn <?= $isSaved ? 'btn-saved' : 'btn-secondary' ?>">
                    <?= $isSaved ? 'Saved' : 'Save Job' ?>
                  </button>
                </form>

                <?php if ($isApplied): ?>
                  <span class="btn" style="background:#ECFDF5; color:#15803D; border-color:#BBF7D0; cursor:default;">Applied</span>
                <?php else: ?>
                  <a href="#apply-panel" class="btn btn-primary">Apply Now</a>
                <?php endif; ?>
              </div>
            </div>

            <div style="padding:24px 0; display:flex; flex-direction:column; gap:24px;">
              <section>
                <h3 style="font-size:16px; font-weight:600; margin-bottom:8px;">About the job</h3>
                <p class="secondary" style="font-size:15px; line-height:1.65; white-space:pre-line;"><?= e($activeJob['description']) ?></p>
              </section>

              <?php if (count($responsibilities) > 0): ?>
                <section>
                  <h3 style="font-size:16px; font-weight:600;">What you will do</h3>
                  <ul class="prose-list">
                    <?php foreach ($responsibilities as $item): ?>
                      <li><?= e((string) $item) ?></li>
                    <?php endforeach; ?>
                  </ul>
                </section>
              <?php endif; ?>

              <?php if (count($qualifications) > 0): ?>
                <section>
                  <h3 style="font-size:16px; font-weight:600;">What we are looking for</h3>
                  <ul class="prose-list">
                    <?php foreach ($qualifications as $item): ?>
                      <li><?= e((string) $item) ?></li>
                    <?php endforeach; ?>
                  </ul>
                </section>
              <?php endif; ?>

              <?php if (count($benefits) > 0): ?>
                <section>
                  <h3 style="font-size:16px; font-weight:600;">Benefits &amp; support</h3>
                  <ul class="prose-list">
                    <?php foreach ($benefits as $item): ?>
                      <li><?= e((string) $item) ?></li>
                    <?php endforeach; ?>
                  </ul>
                </section>
              <?php endif; ?>
            </div>

            <?php if (!$isApplied): ?>
              <section id="apply-panel" style="padding-top:24px; border-top:1px solid var(--border);">
                <h3 style="font-size:18px; font-weight:600; margin-bottom:6px;">Apply for this job</h3>
                <?php if (!$user): ?>
                  <p class="secondary" style="font-size:14px; margin-bottom:14px;">Sign in or create a free EURS account to submit your application and track it privately.</p>
                  <a href="auth.php" class="btn btn-primary">Sign In to Apply</a>
                <?php else: ?>
                  <form action="actions.php" method="post" style="margin-top:14px;">
                    <?= csrf_field() ?>
                    <input type="hidden" name="action" value="apply_job" />
                    <input type="hidden" name="job_id" value="<?= (int) $activeJob['id'] ?>" />

                    <div class="form-grid-2">
                      <div class="form-group">
                        <label class="label">Full name</label>
                        <input type="text" name="applicant_name" required maxlength="100" value="<?= e((string) $user['name']) ?>" class="input-field" />
                      </div>
                      <div class="form-group">
                        <label class="label">Email address</label>
                        <input type="email" name="applicant_email" required maxlength="160" value="<?= e((string) $user['email']) ?>" class="input-field" />
                      </div>
                    </div>

                    <div class="form-grid-2">
                      <div class="form-group">
                        <label class="label">Resume or portfolio link (optional)</label>
                        <input type="url" name="portfolio_url" maxlength="400" value="<?= e((string) ($user['portfolio_url'] ?: $user['resume_url'])) ?>" placeholder="https://..." class="input-field" />
                      </div>
                      <div class="form-group">
                        <label class="label">LinkedIn profile (optional)</label>
                        <input type="url" name="linkedin_url" maxlength="400" value="<?= e((string) $user['linkedin_url']) ?>" placeholder="https://linkedin.com/in/..." class="input-field" />
                      </div>
                    </div>

                    <div class="form-group">
                      <label class="label">Short note to the hiring team (optional)</label>
                      <textarea name="cover_note" rows="3" maxlength="2500" class="textarea-field" placeholder="Share a relevant project or why this job stands out to you."></textarea>
                    </div>

                    <button type="submit" class="btn btn-primary">Submit Application</button>
                  </form>
                <?php endif; ?>
              </section>
            <?php endif; ?>
          </aside>
        <?php endif; ?>
      </div>
    <?php endif; ?>
  </div>
</main>

<?php if ($user && !$matchPass && $paypalConfigured): ?>
<script src="https://www.paypal.com/sdk/js?client-id=<?= e(rawurlencode($paypalClientId)) ?>&currency=USD"></script>
<script>
(function () {
  if (!window.paypal) return;
  const csrf = <?= json_encode(csrf_token()) ?>;
  const statusEl = document.getElementById('pp-match-status');
  function mount(containerId, sku, label) {
    const target = document.getElementById(containerId);
    if (!target) return;
    window.paypal.Buttons({
      style: { layout: 'horizontal', height: 36, label: 'pay', tagline: false },
      createOrder: async function () {
        const res = await fetch('paypal.php?action=create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
          body: JSON.stringify({ sku })
        });
        const data = await res.json();
        if (!res.ok || !data.orderId) throw new Error(data.error || 'Could not start checkout');
        return data.orderId;
      },
      onApprove: async function (data) {
        if (statusEl) statusEl.textContent = 'Verifying ' + label + ' with PayPal...';
        const res = await fetch('paypal.php?action=capture-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
          body: JSON.stringify({ orderId: data.orderID, expectedSku: sku })
        });
        const result = await res.json();
        if (!res.ok) {
          if (statusEl) statusEl.textContent = result.error || 'Payment verification failed.';
          return;
        }
        window.location.reload();
      }
    }).render('#' + containerId);
  }
  mount('pp-btn-match-single', 'match_single', 'Single Report ($1)');
  mount('pp-btn-match-monthly', 'match_monthly', 'Full Access Pass ($5)');
})();
</script>
<?php endif; ?>

<?php require __DIR__ . '/partials/footer.php'; ?>
