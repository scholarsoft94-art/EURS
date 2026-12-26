<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

if (($_GET['action'] ?? '') === 'logout') {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
    }
    session_destroy();
    session_start();
    flash('success', 'Signed out.');
    redirect('index.php');
}

if (current_user()) {
    redirect('applications.php');
}

$mode = ($_GET['mode'] ?? 'login') === 'register' ? 'register' : 'login';
$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $postMode = ($_POST['mode'] ?? 'login') === 'register' ? 'register' : 'login';
    $mode = $postMode;
    $email = strtolower(sanitize_text((string) ($_POST['email'] ?? ''), 160));
    $password = (string) ($_POST['password'] ?? '');

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $error = 'Please enter a valid email address.';
    } elseif ($postMode === 'register') {
        $name = sanitize_text((string) ($_POST['name'] ?? ''), 100);
        if (strlen($name) < 2) {
            $error = 'Please enter your full name.';
        } elseif (strlen($password) < 8) {
            $error = 'Password must be at least 8 characters long.';
        } else {
            $pdo = db();
            $check = $pdo->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
            $check->execute([':email' => $email]);
            if ($check->fetch()) {
                $error = 'An account with that email already exists.';
            } else {
                $ins = $pdo->prepare(
                    'INSERT INTO users (name, email, password_hash, created_at) VALUES (:name, :email, :hash, :created_at)'
                );
                $ins->execute([
                    ':name' => $name,
                    ':email' => $email,
                    ':hash' => password_hash($password, PASSWORD_DEFAULT),
                    ':created_at' => gmdate('c'),
                ]);
                session_regenerate_id(true);
                $_SESSION['user_id'] = (int) $pdo->lastInsertId();
                flash('success', 'Welcome to EURS.');
                redirect('applications.php');
            }
        }
    } else {
        $stmt = db()->prepare('SELECT id, password_hash FROM users WHERE email = :email LIMIT 1');
        $stmt->execute([':email' => $email]);
        $row = $stmt->fetch();
        if (!$row || !password_verify($password, (string) $row['password_hash'])) {
            $error = 'Invalid email or password.';
        } else {
            session_regenerate_id(true);
            $_SESSION['user_id'] = (int) $row['id'];
            flash('success', 'Signed in to EURS.');
            redirect('applications.php');
        }
    }
}

$activeNav = '';
$pageTitle = ($mode === 'register' ? 'Create Account' : 'Sign In') . ' — EURS';
require __DIR__ . '/partials/header.php';
?>

<main class="container">
  <div class="auth-card">
    <h1 style="font-size:24px; font-weight:700;">
      <?= $mode === 'register' ? 'Create your EURS account' : 'Sign in to EURS' ?>
    </h1>
    <p class="secondary" style="font-size:14px; margin-top:6px;">
      Save jobs, track applications privately, and publish open jobs for free.
    </p>

    <div class="seg seg-subtle" style="margin-top:20px; width:100%;">
      <a href="auth.php?mode=login" class="<?= $mode === 'login' ? 'active' : '' ?>" style="flex:1; text-align:center;">Sign In</a>
      <a href="auth.php?mode=register" class="<?= $mode === 'register' ? 'active' : '' ?>" style="flex:1; text-align:center;">Create Account</a>
    </div>

    <?php if ($error !== ''): ?>
      <div class="flash-inner flash-error" style="margin-top:18px; font-size:13px;"><?= e($error) ?></div>
    <?php endif; ?>

    <form action="auth.php?mode=<?= e($mode) ?>" method="post" style="margin-top:22px;">
      <?= csrf_field() ?>
      <input type="hidden" name="mode" value="<?= e($mode) ?>" />

      <?php if ($mode === 'register'): ?>
        <div class="form-group">
          <label class="label">Full name</label>
          <input type="text" name="name" required maxlength="100" class="input-field" value="<?= e((string) ($_POST['name'] ?? '')) ?>" />
        </div>
      <?php endif; ?>

      <div class="form-group">
        <label class="label">Email address</label>
        <input type="email" name="email" required maxlength="160" class="input-field" value="<?= e((string) ($_POST['email'] ?? '')) ?>" />
      </div>

      <div class="form-group">
        <label class="label">Password</label>
        <input type="password" name="password" required minlength="<?= $mode === 'register' ? 8 : 1 ?>" class="input-field" />
        <?php if ($mode === 'register'): ?>
          <span class="muted" style="font-size:11px;">At least 8 characters.</span>
        <?php endif; ?>
      </div>

      <button type="submit" class="btn btn-primary" style="width:100%; margin-top:6px;">
        <?= $mode === 'register' ? 'Create Account' : 'Sign In' ?>
      </button>
    </form>
  </div>
</main>

<?php require __DIR__ . '/partials/footer.php'; ?>
