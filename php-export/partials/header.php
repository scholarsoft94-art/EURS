<?php
declare(strict_types=1);

$activeNav = $activeNav ?? 'home';
$pageTitle = $pageTitle ?? 'EURS — Job Discovery & Placement';
$user = current_user();
$counts = $user ? tracker_counts((int) $user['id']) : ['saved' => 0, 'applications' => 0];
$trackerTotal = $counts['saved'] + $counts['applications'];
$flash = consume_flash();
?>
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title><?= e($pageTitle) ?></title>
    <meta
      name="description"
      content="Search verified jobs, explore hiring companies, save jobs, track applications, and publish open positions on EURS."
    />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=DM+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap"
      rel="stylesheet"
    />
    <link rel="stylesheet" href="assets/styles.css" />
  </head>
  <body>
    <header class="site-header">
      <div class="container header-inner">
        <a href="index.php" class="brand">EURS</a>

        <nav class="nav-links" aria-label="Primary navigation">
          <a href="jobs.php" class="nav-link <?= $activeNav === 'jobs' ? 'active' : '' ?>">Jobs</a>
          <a href="companies.php" class="nav-link <?= $activeNav === 'companies' ? 'active' : '' ?>">Companies</a>
          <a href="applications.php" class="nav-link <?= $activeNav === 'applications' ? 'active' : '' ?>">
            Applications<?php if ($trackerTotal > 0): ?><span class="nav-count"><?= $trackerTotal ?></span><?php endif; ?>
          </a>
          <a href="post-job.php" class="nav-link <?= $activeNav === 'post' ? 'active' : '' ?>">Post a Job</a>
        </nav>

        <div>
          <?php if ($user): ?>
            <a href="profile.php" class="btn btn-secondary btn-sm">
              <?= e(explode(' ', trim((string) $user['name']))[0] ?: 'Account') ?>
            </a>
          <?php else: ?>
            <a href="auth.php" class="btn btn-primary btn-sm">Sign In</a>
          <?php endif; ?>
        </div>
      </div>
    </header>

    <?php if ($flash): ?>
      <div class="flash" role="status" aria-live="polite">
        <div class="flash-inner <?= ($flash['tone'] ?? '') === 'error' ? 'flash-error' : 'flash-success' ?>">
          <?= e((string) ($flash['message'] ?? '')) ?>
        </div>
      </div>
    <?php endif; ?>
