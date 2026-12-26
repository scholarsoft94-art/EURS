<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$pdo = db();
$companies = $pdo->query('SELECT * FROM companies ORDER BY (image_url != "") DESC, name ASC')->fetchAll();

$openCountsStmt = $pdo->query("SELECT company_slug, COUNT(*) AS cnt FROM jobs WHERE status = 'open' GROUP BY company_slug");
$openCounts = [];
foreach ($openCountsStmt->fetchAll() as $row) {
    $openCounts[(string) $row['company_slug']] = (int) $row['cnt'];
}

$selectedSlug = sanitize_text((string) ($_GET['slug'] ?? ''), 100);
$activeCompany = null;
$companyJobs = [];
if ($selectedSlug !== '') {
    $cStmt = $pdo->prepare('SELECT * FROM companies WHERE slug = :slug LIMIT 1');
    $cStmt->execute([':slug' => $selectedSlug]);
    $activeCompany = $cStmt->fetch() ?: null;

    if ($activeCompany) {
        $jStmt = $pdo->prepare("SELECT * FROM jobs WHERE company_slug = :slug AND status = 'open' ORDER BY salary_max DESC");
        $jStmt->execute([':slug' => $selectedSlug]);
        $companyJobs = $jStmt->fetchAll();
    }
}

$activeNav = 'companies';
$pageTitle = 'Companies — EURS';
require __DIR__ . '/partials/header.php';
?>

<main class="container section">
  <?php if ($activeCompany):
    $highlights = json_decode((string) $activeCompany['culture_highlights'], true) ?: [];
  ?>
    <a href="companies.php" class="secondary" style="font-size:14px;">← Back to all companies</a>

    <div class="card" style="margin-top:20px; overflow:hidden;">
      <?php if (!empty($activeCompany['image_url'])): ?>
        <div style="aspect-ratio:16/6; overflow:hidden; border-bottom:1px solid var(--border);">
          <img src="<?= e($activeCompany['image_url']) ?>" alt="<?= e($activeCompany['name']) ?> office" style="width:100%; height:100%; object-fit:cover; display:block;" />
        </div>
      <?php endif; ?>
      <div style="padding:32px;">
        <div style="display:flex; gap:16px; align-items:flex-start;">
          <span class="monogram monogram-lg" style="background: <?= e($activeCompany['accent_bg']) ?>;">
            <?= e($activeCompany['initials']) ?>
          </span>
          <div>
            <h1 style="font-size:28px; font-weight:700;"><?= e($activeCompany['name']) ?></h1>
            <p class="muted" style="font-size:14px; margin-top:4px;">
              <?= e($activeCompany['industry']) ?> · <?= e($activeCompany['headquarters']) ?> · Founded <?= e($activeCompany['founded']) ?>
            </p>
          </div>
        </div>

        <div class="proof-strip" style="margin-top:24px; padding-top:20px; grid-template-columns:repeat(3, 1fr);">
          <div>
            <div class="muted" style="font-size:12px;">Stage</div>
            <div style="font-weight:600; margin-top:2px;"><?= e($activeCompany['stage']) ?></div>
          </div>
          <div>
            <div class="muted" style="font-size:12px;">Team size</div>
            <div style="font-weight:600; margin-top:2px;"><?= e($activeCompany['size_label']) ?></div>
          </div>
          <div>
            <div class="muted" style="font-size:12px;">Open jobs</div>
            <div class="font-mono" style="font-weight:600; margin-top:2px;"><?= count($companyJobs) ?></div>
          </div>
        </div>

        <p class="secondary" style="margin-top:24px; font-size:15px; max-width:72ch; line-height:1.65;"><?= e($activeCompany['about']) ?></p>

        <?php if (count($highlights) > 0): ?>
          <div style="margin-top:24px;">
            <h2 style="font-size:16px; font-weight:600;">How this team works</h2>
            <ul class="prose-list">
              <?php foreach ($highlights as $h): ?>
                <li><?= e((string) $h) ?></li>
              <?php endforeach; ?>
            </ul>
          </div>
        <?php endif; ?>

        <div style="margin-top:32px; padding-top:24px; border-top:1px solid var(--border);">
          <h2 style="font-size:18px; font-weight:600; margin-bottom:14px;">Open jobs at <?= e($activeCompany['name']) ?></h2>
          <?php if (count($companyJobs) === 0): ?>
            <p class="muted" style="font-size:14px;">No open jobs listed right now.</p>
          <?php else: ?>
            <div class="table-wrap">
              <table class="data-table">
                <tbody>
                  <?php foreach ($companyJobs as $job): ?>
                    <tr>
                      <td>
                        <a href="jobs.php?id=<?= (int) $job['id'] ?>" class="link-accent" style="color:#111827; font-weight:600;"><?= e($job['title']) ?></a>
                        <div class="muted" style="font-size:12px;"><?= e($job['location']) ?> · <?= e($job['work_mode']) ?> · <?= e($job['department']) ?></div>
                      </td>
                      <td class="font-mono" style="text-align:right; font-weight:500;">
                        <?= e(format_salary((int) $job['salary_min'], (int) $job['salary_max'], (string) $job['currency'])) ?>
                      </td>
                    </tr>
                  <?php endforeach; ?>
                </tbody>
              </table>
            </div>
          <?php endif; ?>
        </div>
      </div>
    </div>
  <?php else: ?>
    <div style="max-width:680px; margin-bottom:36px;">
      <h1 class="section-title">Hiring teams</h1>
      <p class="section-sub">Explore company size, stage, working habits, and open jobs directly from hiring teams on EURS.</p>
    </div>

    <div class="grid-3">
      <?php foreach ($companies as $c):
        $cnt = $openCounts[(string) $c['slug']] ?? 0;
      ?>
        <a href="companies.php?slug=<?= e($c['slug']) ?>" class="card card-hover company-card">
          <?php if (!empty($c['image_url'])): ?>
            <div class="company-img">
              <img src="<?= e($c['image_url']) ?>" alt="<?= e($c['name']) ?> workspace" />
            </div>
          <?php endif; ?>
          <div style="padding:22px; display:flex; flex-direction:column; flex:1;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
              <div style="display:flex; align-items:center; gap:12px; min-width:0;">
                <?php if (empty($c['image_url'])): ?>
                  <span class="monogram monogram-sm" style="background: <?= e($c['accent_bg']) ?>;"><?= e($c['initials']) ?></span>
                <?php endif; ?>
                <h2 style="font-size:17px; font-weight:600;"><?= e($c['name']) ?></h2>
              </div>
              <span class="font-mono muted" style="font-size:12px;"><?= $cnt ?> open</span>
            </div>
            <p class="muted" style="font-size:12px; margin-top:6px;"><?= e($c['industry']) ?> · <?= e($c['headquarters']) ?> · <?= e($c['stage']) ?></p>
            <p class="secondary" style="font-size:14px; margin-top:12px; flex:1;"><?= e($c['tagline']) ?></p>
            <div style="margin-top:16px; padding-top:12px; border-top:1px solid var(--surface-subtle); display:flex; justify-content:space-between; font-size:12px;">
              <span class="muted"><?= e($c['size_label']) ?></span>
              <span style="font-weight:500;">View profile →</span>
            </div>
          </div>
        </a>
      <?php endforeach; ?>
    </div>
  <?php endif; ?>
</main>

<?php require __DIR__ . '/partials/footer.php'; ?>
