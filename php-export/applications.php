<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$user = current_user();
$requestedTab = (string) ($_GET['tab'] ?? 'applications');
$tab = in_array($requestedTab, ['applications', 'saved', 'alerts', 'billing'], true) ? $requestedTab : 'applications';
$statusFilter = (string) ($_GET['status'] ?? 'All');

$applications = [];
$savedJobs = [];
$alerts = [];
$notifications = [];
$billingStatements = [];
$matchPass = null;
$countsByStatus = [];

if ($user) {
    $pdo = db();
    $aStmt = $pdo->prepare('SELECT * FROM applications WHERE user_id = :uid ORDER BY created_at DESC');
    $aStmt->execute([':uid' => (int) $user['id']]);
    $applications = $aStmt->fetchAll();

    foreach (EURS_APPLICATION_STATUSES as $st) {
        $countsByStatus[$st] = 0;
    }
    foreach ($applications as $app) {
        $st = (string) $app['status'];
        $countsByStatus[$st] = ($countsByStatus[$st] ?? 0) + 1;
    }

    $sStmt = $pdo->prepare(
        'SELECT j.*, s.created_at AS saved_at
         FROM saved_jobs s
         INNER JOIN jobs j ON j.id = s.job_id
         WHERE s.user_id = :uid
         ORDER BY s.created_at DESC'
    );
    $sStmt->execute([':uid' => (int) $user['id']]);
    $savedJobs = $sStmt->fetchAll();

    $alStmt = $pdo->prepare('SELECT * FROM job_alerts WHERE user_id = :uid ORDER BY created_at DESC');
    $alStmt->execute([':uid' => (int) $user['id']]);
    $alerts = $alStmt->fetchAll();

    $nStmt = $pdo->prepare('SELECT * FROM email_notifications WHERE user_id = :uid ORDER BY created_at DESC LIMIT 30');
    $nStmt->execute([':uid' => (int) $user['id']]);
    $notifications = $nStmt->fetchAll();

    $bStmt = $pdo->prepare('SELECT * FROM billing_statements WHERE user_id = :uid ORDER BY created_at DESC');
    $bStmt->execute([':uid' => (int) $user['id']]);
    $billingStatements = $bStmt->fetchAll();

    $matchPass = active_match_pass((int) $user['id']);
}

$filteredApps = $statusFilter === 'All'
    ? $applications
    : array_values(array_filter($applications, static fn(array $a): bool => $a['status'] === $statusFilter));

$activeNav = 'applications';
$pageTitle = 'Applications — EURS';
require __DIR__ . '/partials/header.php';
?>

<main class="container section">
  <?php if (!$user): ?>
    <div class="empty-card">
      <h1 style="font-size:24px; font-weight:700;">Keep your job search organized</h1>
      <p class="secondary" style="font-size:14px; margin-top:10px; line-height:1.6;">
        Sign in or create a free account to bookmark jobs, submit applications, track interview stages,
        and keep private notes synced in your database.
      </p>
      <div style="margin-top:24px; display:flex; justify-content:center; gap:12px;">
        <a href="auth.php" class="btn btn-primary">Sign In</a>
        <a href="jobs.php" class="btn btn-secondary">Browse Jobs</a>
      </div>
    </div>
  <?php else: ?>
    <div style="display:flex; align-items:flex-end; justify-content:space-between; gap:16px; padding-bottom:24px; border-bottom:1px solid var(--border); flex-wrap:wrap;">
      <div>
        <h1 style="font-size:30px; font-weight:700;">Your workspace</h1>
        <p class="secondary" style="font-size:14px; margin-top:6px;">Private tracker for saved jobs, submitted applications, and interview notes.</p>
      </div>
      <div class="seg seg-subtle">
        <a href="applications.php?tab=applications" class="<?= $tab === 'applications' ? 'active' : '' ?>">Applications (<?= count($applications) ?>)</a>
        <a href="applications.php?tab=saved" class="<?= $tab === 'saved' ? 'active' : '' ?>">Saved (<?= count($savedJobs) ?>)</a>
        <a href="applications.php?tab=alerts" class="<?= $tab === 'alerts' ? 'active' : '' ?>">Alerts (<?= count($alerts) ?>)</a>
        <a href="applications.php?tab=billing" class="<?= $tab === 'billing' ? 'active' : '' ?>">Billing (<?= count($billingStatements) ?>)</a>
      </div>
    </div>

    <?php if ($tab === 'applications'): ?>
      <div class="metric-grid" style="margin-top:24px;">
        <div class="metric-card">
          <div class="metric-label">Total applied</div>
          <div class="metric-value"><?= count($applications) ?></div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Screening</div>
          <div class="metric-value"><?= $countsByStatus['Screening'] ?? 0 ?></div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Interviewing</div>
          <div class="metric-value"><?= $countsByStatus['Interviewing'] ?? 0 ?></div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Offers</div>
          <div class="metric-value"><?= $countsByStatus['Offer'] ?? 0 ?></div>
        </div>
      </div>

      <?php if (count($applications) === 0): ?>
        <div class="empty-card">
          <h2 style="font-size:18px; font-weight:600;">No applications submitted yet</h2>
          <p class="secondary" style="font-size:14px; margin-top:8px;">Apply to any open job on the Jobs board and it will appear here automatically.</p>
          <a href="jobs.php" class="btn btn-primary" style="margin-top:20px;">Explore Open Jobs</a>
        </div>
      <?php else: ?>
        <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:16px;">
          <?php foreach (array_merge(['All'], EURS_APPLICATION_STATUSES) as $st): ?>
            <a href="applications.php?tab=applications&status=<?= e(urlencode($st)) ?>"
               class="btn btn-sm <?= $statusFilter === $st ? 'btn-primary' : 'btn-secondary' ?>">
              <?= e($st) ?>
            </a>
          <?php endforeach; ?>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Job &amp; Company</th>
                <th>Location</th>
                <th>Compensation</th>
                <th>Applied</th>
                <th>Stage &amp; Notes</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              <?php foreach ($filteredApps as $app):
                $isWithdrawn = $app['status'] === 'Withdrawn';
              ?>
                <tr>
                  <td>
                    <a href="jobs.php?id=<?= (int) $app['job_id'] ?>" style="font-weight:600; color:#111827;" class="link-accent"><?= e($app['job_title']) ?></a>
                    <div class="muted" style="font-size:12px;"><?= e($app['company']) ?></div>
                  </td>
                  <td class="secondary" style="font-size:12px;"><?= e($app['location']) ?> · <?= e($app['work_mode']) ?></td>
                  <td class="font-mono" style="font-size:12px;"><?= e($app['salary_display']) ?></td>
                  <td class="font-mono muted" style="font-size:12px;"><?= e(short_date((string) $app['created_at'])) ?></td>
                  <td style="min-width:260px;">
                    <form action="actions.php" method="post" style="display:flex; flex-direction:column; gap:6px;">
                      <?= csrf_field() ?>
                      <input type="hidden" name="action" value="update_application" />
                      <input type="hidden" name="application_id" value="<?= (int) $app['id'] ?>" />
                      <div style="display:flex; gap:8px; align-items:center;">
                        <?php if ($isWithdrawn): ?>
                          <span class="muted" style="font-size:12px; font-weight:500;">Withdrawn (locked)</span>
                        <?php else: ?>
                          <select name="status" class="select-field select-compact" aria-label="Status">
                            <?php foreach (EURS_APPLICATION_STATUSES as $st): ?>
                              <option value="<?= e($st) ?>" <?= $app['status'] === $st ? 'selected' : '' ?>><?= e($st) ?></option>
                            <?php endforeach; ?>
                          </select>
                        <?php endif; ?>
                        <button type="submit" class="btn btn-secondary btn-sm">Save</button>
                      </div>
                      <input type="text" name="notes" maxlength="2000" value="<?= e((string) $app['notes']) ?>" placeholder="Private interview notes..." class="input-field" style="padding:6px 10px; font-size:12px;" />
                    </form>
                  </td>
                  <td style="text-align:right;">
                    <form action="actions.php" method="post" style="display:inline;">
                      <?= csrf_field() ?>
                      <input type="hidden" name="action" value="delete_application" />
                      <input type="hidden" name="application_id" value="<?= (int) $app['id'] ?>" />
                      <button type="submit" class="btn-danger-link">Delete</button>
                    </form>
                  </td>
                </tr>
              <?php endforeach; ?>
            </tbody>
          </table>
        </div>
      <?php endif; ?>
    <?php elseif ($tab === 'saved'): ?>
      <?php if (count($savedJobs) === 0): ?>
        <div class="empty-card" style="margin-top:24px;">
          <h2 style="font-size:18px; font-weight:600;">No saved jobs yet</h2>
          <p class="secondary" style="font-size:14px; margin-top:8px;">Click Save Job on any listing to keep it here for later review.</p>
          <a href="jobs.php" class="btn btn-primary" style="margin-top:20px;">Browse Jobs</a>
        </div>
      <?php else: ?>
        <div class="grid-3" style="margin-top:24px;">
          <?php foreach ($savedJobs as $job): ?>
            <div class="card job-card">
              <div class="job-card-head">
                <span class="monogram monogram-sm" style="background: <?= e($job['company_color']) ?>;"><?= e($job['company_initials']) ?></span>
                <div style="min-width:0; flex:1;">
                  <div class="job-card-meta"><?= e($job['company']) ?></div>
                  <div class="job-card-title"><?= e($job['title']) ?></div>
                </div>
                <form action="actions.php" method="post">
                  <?= csrf_field() ?>
                  <input type="hidden" name="action" value="toggle_save" />
                  <input type="hidden" name="job_id" value="<?= (int) $job['id'] ?>" />
                  <button type="submit" class="btn-danger-link" title="Remove saved job">Remove</button>
                </form>
              </div>
              <p class="muted" style="font-size:12px; margin-top:10px;"><?= e($job['location']) ?> · <?= e($job['work_mode']) ?> · <?= e($job['department']) ?></p>
              <div class="font-mono" style="font-size:14px; font-weight:500; margin-top:8px;">
                <?= e(format_salary((int) $job['salary_min'], (int) $job['salary_max'], (string) $job['currency'])) ?>
              </div>
              <div class="job-card-foot" style="margin-top:16px; padding-top:12px;">
                <span class="muted" style="font-size:12px;">Saved <?= e(short_date((string) $job['saved_at'])) ?></span>
                <a href="jobs.php?id=<?= (int) $job['id'] ?>" class="link-accent">View job →</a>
              </div>
            </div>
          <?php endforeach; ?>
        </div>
      <?php endif; ?>
    <?php elseif ($tab === 'alerts'): ?>
      <div class="card" style="margin-top:24px; padding:24px;">
        <h2 style="font-size:18px; font-weight:600; margin-bottom:12px;">Create a job alert</h2>
        <form action="actions.php" method="post" class="form-grid-3" style="align-items:end;">
          <?= csrf_field() ?>
          <input type="hidden" name="action" value="save_alert" />
          <div>
            <label class="label">Alert name</label>
            <input type="text" name="label" required maxlength="80" placeholder="e.g. Remote Senior Engineering" class="input-field" />
          </div>
          <div>
            <label class="label">Keyword (optional)</label>
            <input type="text" name="query_text" maxlength="100" placeholder="e.g. Engineer, Design, Data" class="input-field" />
          </div>
          <div style="display:flex; gap:8px;">
            <select name="work_mode" class="select-field">
              <option value="All">Any mode</option>
              <?php foreach (EURS_WORK_MODES as $m): ?>
                <option value="<?= e($m) ?>"><?= e($m) ?></option>
              <?php endforeach; ?>
            </select>
            <button type="submit" class="btn btn-primary">Save Alert</button>
          </div>
        </form>
      </div>

      <div style="margin-top:20px; display:flex; flex-direction:column; gap:12px;">
        <?php if (count($alerts) === 0): ?>
          <div class="card" style="padding:20px; font-size:14px;"><span class="muted">No saved job alerts yet.</span></div>
        <?php else: ?>
          <?php foreach ($alerts as $al): ?>
            <div class="card" style="padding:18px 22px; display:flex; justify-content:space-between; align-items:center; gap:14px; flex-wrap:wrap;">
              <div>
                <div style="font-weight:600; font-size:15px;"><?= e($al['label']) ?></div>
                <div class="muted" style="font-size:12px; margin-top:2px;">
                  <?= e($al['query_text'] !== '' ? $al['query_text'] : 'All keywords') ?> · <?= e($al['work_mode']) ?> · <?= e($al['department']) ?>
                </div>
              </div>
              <div style="display:flex; gap:10px; align-items:center;">
                <form action="actions.php" method="post">
                  <?= csrf_field() ?>
                  <input type="hidden" name="action" value="send_alert_digest" />
                  <input type="hidden" name="alert_id" value="<?= (int) $al['id'] ?>" />
                  <button type="submit" class="btn btn-secondary btn-sm">Email digest</button>
                </form>
                <form action="actions.php" method="post">
                  <?= csrf_field() ?>
                  <input type="hidden" name="action" value="delete_alert" />
                  <input type="hidden" name="alert_id" value="<?= (int) $al['id'] ?>" />
                  <button type="submit" class="btn-danger-link">Delete</button>
                </form>
              </div>
            </div>
          <?php endforeach; ?>
        <?php endif; ?>
      </div>

      <section style="margin-top:32px;">
        <h2 style="font-size:18px; font-weight:600; margin-bottom:12px;">Automated email notifications</h2>
        <?php if (count($notifications) === 0): ?>
          <div class="card" style="padding:20px; font-size:14px;"><span class="muted">No notification emails logged yet.</span></div>
        <?php else: ?>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Recipient</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Sent</th>
                </tr>
              </thead>
              <tbody>
                <?php foreach ($notifications as $ntf): ?>
                  <tr>
                    <td>
                      <div style="font-weight:500;"><?= e($ntf['subject']) ?></div>
                      <div class="muted" style="font-size:12px;"><?= e($ntf['summary']) ?></div>
                    </td>
                    <td class="secondary" style="font-size:12px;"><?= e($ntf['to_email']) ?></td>
                    <td class="secondary" style="font-size:12px;"><?= e($ntf['type']) ?></td>
                    <td style="font-size:12px; font-weight:500; color:<?= $ntf['delivery_status'] === 'sent' ? '#15803D' : '#4B5563' ?>;">
                      <?= e($ntf['delivery_status']) ?>
                    </td>
                    <td class="font-mono muted" style="font-size:12px;"><?= e(short_date((string) $ntf['created_at'])) ?></td>
                  </tr>
                <?php endforeach; ?>
              </tbody>
            </table>
          </div>
        <?php endif; ?>
      </section>
    <?php else: ?>
      <div class="card" style="margin-top:24px; padding:22px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
        <div>
          <div style="font-size:12px; font-weight:600; color:var(--accent);">Smart Job Match Pass</div>
          <div style="font-size:15px; font-weight:600; margin-top:2px;">
            <?php if ($matchPass): ?>
              Active (<?= e($matchPass['tier']) ?>) · Order <?= e($matchPass['order_id']) ?>
            <?php else: ?>
              No active pass — browsing and direct applications remain free
            <?php endif; ?>
          </div>
        </div>
        <a href="jobs.php" class="btn btn-secondary btn-sm">Open Jobs Board</a>
      </div>

      <h2 style="font-size:18px; font-weight:600; margin:28px 0 12px;">Employer billing statements</h2>
      <?php if (count($billingStatements) === 0): ?>
        <div class="card" style="padding:20px; font-size:14px;"><span class="muted">No employer invoices or agreements yet. Choose Featured or Success-Fee on Post a Job to track them here.</span></div>
      <?php else: ?>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Description</th>
                <th>Amount</th>
                <th>Due</th>
                <th>Status</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              <?php foreach ($billingStatements as $bs): ?>
                <tr>
                  <td class="font-mono" style="font-size:12px;"><?= e($bs['invoice_number']) ?></td>
                  <td style="font-weight:500;"><?= e($bs['title']) ?></td>
                  <td class="font-mono" style="font-size:12px;">
                    <?= $bs['plan'] === 'success' ? '12% on hire' : '€' . number_format((float) $bs['amount_eur'], 2) ?>
                  </td>
                  <td class="font-mono muted" style="font-size:12px;"><?= e($bs['due_date']) ?></td>
                  <td>
                    <form action="actions.php" method="post" style="display:flex; gap:6px; align-items:center;">
                      <?= csrf_field() ?>
                      <input type="hidden" name="action" value="update_billing_status" />
                      <input type="hidden" name="billing_id" value="<?= (int) $bs['id'] ?>" />
                      <select name="status" class="select-field select-compact">
                        <?php foreach (['pending', 'paid', 'agreed', 'void'] as $bst): ?>
                          <option value="<?= e($bst) ?>" <?= $bs['status'] === $bst ? 'selected' : '' ?>><?= e(ucfirst($bst)) ?></option>
                        <?php endforeach; ?>
                      </select>
                      <button type="submit" class="btn btn-secondary btn-sm">Save</button>
                    </form>
                  </td>
                  <td style="text-align:right;">
                    <form action="actions.php" method="post" style="display:inline;">
                      <?= csrf_field() ?>
                      <input type="hidden" name="action" value="delete_billing" />
                      <input type="hidden" name="billing_id" value="<?= (int) $bs['id'] ?>" />
                      <button type="submit" class="btn-danger-link">Delete</button>
                    </form>
                  </td>
                </tr>
              <?php endforeach; ?>
            </tbody>
          </table>
        </div>
      <?php endif; ?>
    <?php endif; ?>
  <?php endif; ?>
</main>

<?php require __DIR__ . '/partials/footer.php'; ?>
