<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/mailer.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    redirect('index.php');
}

verify_csrf();
$user = require_auth();
$uid = (int) $user['id'];
$pdo = db();
$action = (string) ($_POST['action'] ?? '');

switch ($action) {
    case 'toggle_save': {
        $jobId = (int) ($_POST['job_id'] ?? 0);
        $jStmt = $pdo->prepare("SELECT id, title FROM jobs WHERE id = :id AND status = 'open' LIMIT 1");
        $jStmt->execute([':id' => $jobId]);
        $job = $jStmt->fetch();
        if (!$job) {
            flash('error', 'Job listing not found.');
            redirect('jobs.php');
        }

        $check = $pdo->prepare('SELECT id FROM saved_jobs WHERE user_id = :uid AND job_id = :jid LIMIT 1');
        $check->execute([':uid' => $uid, ':jid' => $jobId]);
        if ($check->fetch()) {
            $del = $pdo->prepare('DELETE FROM saved_jobs WHERE user_id = :uid AND job_id = :jid');
            $del->execute([':uid' => $uid, ':jid' => $jobId]);
            flash('success', 'Removed ' . $job['title'] . ' from saved jobs.');
        } else {
            $ins = $pdo->prepare('INSERT INTO saved_jobs (user_id, job_id, created_at) VALUES (:uid, :jid, :created_at)');
            $ins->execute([':uid' => $uid, ':jid' => $jobId, ':created_at' => gmdate('c')]);
            flash('success', 'Saved ' . $job['title'] . '.');
        }
        redirect($_SERVER['HTTP_REFERER'] ?? 'jobs.php?id=' . $jobId);
    }

    case 'apply_job': {
        $jobId = (int) ($_POST['job_id'] ?? 0);
        $jStmt = $pdo->prepare("SELECT * FROM jobs WHERE id = :id AND status = 'open' LIMIT 1");
        $jStmt->execute([':id' => $jobId]);
        $job = $jStmt->fetch();
        if (!$job) {
            flash('error', 'Job listing is no longer open.');
            redirect('jobs.php');
        }

        $name = sanitize_text((string) ($_POST['applicant_name'] ?? ''), 100);
        $email = sanitize_text((string) ($_POST['applicant_email'] ?? ''), 160);
        if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            flash('error', 'Please enter a valid name and email address.');
            redirect('jobs.php?id=' . $jobId . '#apply-panel');
        }

        $dup = $pdo->prepare('SELECT id FROM applications WHERE user_id = :uid AND job_id = :jid LIMIT 1');
        $dup->execute([':uid' => $uid, ':jid' => $jobId]);
        if ($dup->fetch()) {
            flash('success', 'You already applied for this job.');
            redirect('applications.php');
        }

        $now = gmdate('c');
        $ins = $pdo->prepare(
            'INSERT INTO applications (user_id, job_id, job_title, company, location, work_mode, salary_display, applicant_name, applicant_email, portfolio_url, linkedin_url, cover_note, status, notes, created_at, updated_at)
             VALUES (:uid, :jid, :job_title, :company, :location, :work_mode, :salary_display, :name, :email, :portfolio, :linkedin, :cover_note, :status, :notes, :created_at, :updated_at)'
        );
        $ins->execute([
            ':uid' => $uid,
            ':jid' => $jobId,
            ':job_title' => (string) $job['title'],
            ':company' => (string) $job['company'],
            ':location' => (string) $job['location'],
            ':work_mode' => (string) $job['work_mode'],
            ':salary_display' => format_salary((int) $job['salary_min'], (int) $job['salary_max'], (string) $job['currency']),
            ':name' => $name,
            ':email' => $email,
            ':portfolio' => sanitize_url((string) ($_POST['portfolio_url'] ?? ''), 400),
            ':linkedin' => sanitize_url((string) ($_POST['linkedin_url'] ?? ''), 400),
            ':cover_note' => sanitize_text((string) ($_POST['cover_note'] ?? ''), 2500),
            ':status' => 'Applied',
            ':notes' => '',
            ':created_at' => $now,
            ':updated_at' => $now,
        ]);

        eurs_send_and_log_email(
            $uid,
            'application_confirmation',
            $email,
            'Application received — ' . (string) $job['title'] . ' at ' . (string) $job['company'],
            'Confirmation logged for ' . (string) $job['title'] . ' (' . (string) $job['company'] . ').',
            "Hi {$name},\n\nYour application for {$job['title']} at {$job['company']} ({$job['location']}) has been submitted.\n\nYou can track status changes and add interview notes anytime in your EURS workspace.\n\n— EURS"
        );

        if (!empty($job['owner_id']) && (int) $job['owner_id'] !== $uid) {
            $ownerStmt = $pdo->prepare('SELECT id, name, email FROM users WHERE id = :oid LIMIT 1');
            $ownerStmt->execute([':oid' => (int) $job['owner_id']]);
            if ($owner = $ownerStmt->fetch()) {
                eurs_send_and_log_email(
                    (int) $owner['id'],
                    'employer_applicant',
                    (string) $owner['email'],
                    'New applicant for ' . (string) $job['title'] . ': ' . $name,
                    $name . ' applied for ' . (string) $job['title'] . '.',
                    "Hi {$owner['name']},\n\n{$name} ({$email}) just applied for {$job['title']} at {$job['company']}.\n\nSign in to your EURS dashboard to review the submission.\n\n— EURS"
                );
            }
        }

        flash('success', 'Application submitted for ' . $job['title'] . '.');
        redirect('jobs.php?id=' . $jobId);
    }

    case 'update_application': {
        $appId = (int) ($_POST['application_id'] ?? 0);
        $stmt = $pdo->prepare('SELECT id, status FROM applications WHERE id = :id AND user_id = :uid LIMIT 1');
        $stmt->execute([':id' => $appId, ':uid' => $uid]);
        $existing = $stmt->fetch();
        if (!$existing) {
            flash('error', 'Application not found.');
            redirect('applications.php');
        }

        $nextStatus = (string) $existing['status'];
        // Terminal state lock: Withdrawn applications cannot revert to active or Offer stages
        if ($existing['status'] !== 'Withdrawn' && isset($_POST['status'])) {
            $requested = (string) $_POST['status'];
            if (in_array($requested, EURS_APPLICATION_STATUSES, true)) {
                $nextStatus = $requested;
            }
        }

        $notes = sanitize_text((string) ($_POST['notes'] ?? ''), 2000);
        $upd = $pdo->prepare(
            'UPDATE applications SET status = :status, notes = :notes, updated_at = :updated_at WHERE id = :id AND user_id = :uid'
        );
        $upd->execute([
            ':status' => $nextStatus,
            ':notes' => $notes,
            ':updated_at' => gmdate('c'),
            ':id' => $appId,
            ':uid' => $uid,
        ]);

        flash('success', 'Application updated.');
        redirect('applications.php');
    }

    case 'delete_application': {
        $appId = (int) ($_POST['application_id'] ?? 0);
        $del = $pdo->prepare('DELETE FROM applications WHERE id = :id AND user_id = :uid');
        $del->execute([':id' => $appId, ':uid' => $uid]);
        flash('success', 'Application removed.');
        redirect('applications.php');
    }

    case 'save_profile': {
        $name = sanitize_text((string) ($_POST['name'] ?? ''), 100);
        if ($name === '') {
            flash('error', 'Name cannot be empty.');
            redirect('profile.php');
        }
        $upd = $pdo->prepare(
            'UPDATE users SET name = :name, headline = :headline, location = :location, portfolio_url = :portfolio, linkedin_url = :linkedin, resume_url = :resume, bio = :bio WHERE id = :uid'
        );
        $upd->execute([
            ':name' => $name,
            ':headline' => sanitize_text((string) ($_POST['headline'] ?? ''), 140),
            ':location' => sanitize_text((string) ($_POST['location'] ?? ''), 120),
            ':portfolio' => sanitize_url((string) ($_POST['portfolio_url'] ?? ''), 400),
            ':linkedin' => sanitize_url((string) ($_POST['linkedin_url'] ?? ''), 400),
            ':resume' => sanitize_url((string) ($_POST['resume_url'] ?? ''), 400),
            ':bio' => sanitize_text((string) ($_POST['bio'] ?? ''), 1200),
            ':uid' => $uid,
        ]);
        flash('success', 'Profile saved.');
        redirect('profile.php');
    }

    case 'publish_job': {
        $title = sanitize_text((string) ($_POST['title'] ?? ''), 120);
        $company = sanitize_text((string) ($_POST['company'] ?? ''), 100);
        $location = sanitize_text((string) ($_POST['location'] ?? ''), 120);
        $summary = sanitize_text((string) ($_POST['summary'] ?? ''), 300);
        $description = sanitize_text((string) ($_POST['description'] ?? ''), 5000);
        $department = (string) ($_POST['department'] ?? 'Engineering');
        $workMode = (string) ($_POST['work_mode'] ?? 'Remote');
        $employmentType = (string) ($_POST['employment_type'] ?? 'Full-time');
        $experienceLevel = (string) ($_POST['experience_level'] ?? 'Senior');
        $currency = (string) ($_POST['currency'] ?? 'USD');
        $salaryMin = (int) ($_POST['salary_min'] ?? 0);
        $salaryMax = (int) ($_POST['salary_max'] ?? 0);

        if (
            strlen($title) < 3 ||
            strlen($company) < 2 ||
            strlen($location) < 2 ||
            strlen($summary) < 10 ||
            strlen($description) < 20 ||
            !in_array($department, EURS_DEPARTMENTS, true) ||
            !in_array($workMode, EURS_WORK_MODES, true) ||
            !in_array($employmentType, EURS_EMPLOYMENT_TYPES, true) ||
            !in_array($experienceLevel, EURS_EXPERIENCE_LEVELS, true) ||
            !in_array($currency, EURS_CURRENCIES, true) ||
            $salaryMin < 0 || $salaryMax < $salaryMin || $salaryMax > 2000000
        ) {
            flash('error', 'Please fill out all required job fields with valid values.');
            redirect('post-job.php');
        }

        $listingPlan = (string) ($_POST['listing_plan'] ?? 'standard');
        if (!in_array($listingPlan, EURS_LISTING_PLANS, true)) {
            $listingPlan = 'standard';
        }
        $isFeatured = $listingPlan === 'featured';
        $featuredOrderId = $isFeatured ? 'INV-' . strtoupper(substr(bin2hex(random_bytes(5)), 0, 10)) : '';
        $featuredUntil = $isFeatured ? gmdate('Y-m-d', time() + EURS_EMPLOYER_PRICING['featured_boost_days'] * 86400) : '';

        $now = gmdate('c');
        $ins = $pdo->prepare(
            'INSERT INTO jobs (owner_id, title, company, company_slug, company_initials, company_color, department, location, work_mode, employment_type, experience_level, salary_min, salary_max, currency, summary, description, responsibilities, qualifications, benefits, status, apply_url, listing_plan, featured, featured_order_id, featured_until, created_at, updated_at)
             VALUES (:owner_id, :title, :company, :company_slug, :company_initials, :company_color, :department, :location, :work_mode, :employment_type, :experience_level, :salary_min, :salary_max, :currency, :summary, :description, :responsibilities, :qualifications, :benefits, :status, :apply_url, :listing_plan, :featured, :featured_order_id, :featured_until, :created_at, :updated_at)'
        );
        $ins->execute([
            ':owner_id' => $uid,
            ':title' => $title,
            ':company' => $company,
            ':company_slug' => make_slug($company),
            ':company_initials' => make_initials($company),
            ':company_color' => pick_company_color($company),
            ':department' => $department,
            ':location' => $location,
            ':work_mode' => $workMode,
            ':employment_type' => $employmentType,
            ':experience_level' => $experienceLevel,
            ':salary_min' => $salaryMin,
            ':salary_max' => $salaryMax,
            ':currency' => $currency,
            ':summary' => $summary,
            ':description' => $description,
            ':responsibilities' => json_encode(parse_lines((string) ($_POST['responsibilities'] ?? ''), 12)),
            ':qualifications' => json_encode(parse_lines((string) ($_POST['qualifications'] ?? ''), 12)),
            ':benefits' => json_encode(parse_lines((string) ($_POST['benefits'] ?? ''), 10)),
            ':status' => 'open',
            ':apply_url' => sanitize_url((string) ($_POST['apply_url'] ?? ''), 500),
            ':listing_plan' => $listingPlan,
            ':featured' => $isFeatured ? 1 : 0,
            ':featured_order_id' => $featuredOrderId,
            ':featured_until' => $featuredUntil,
            ':created_at' => $now,
            ':updated_at' => $now,
        ]);

        $newId = (int) $pdo->lastInsertId();

        if ($listingPlan === 'featured' || $listingPlan === 'success') {
            $amountEur = $listingPlan === 'featured' ? (float) EURS_EMPLOYER_PRICING['featured_boost_eur'] : 0.0;
            $invoiceNo = $featuredOrderId !== '' ? $featuredOrderId : 'INV-' . strtoupper(substr(bin2hex(random_bytes(5)), 0, 10));
            $stmtTitle = $listingPlan === 'featured'
                ? 'Featured Job Boost (30 days) — ' . $title
                : 'Success-Fee Agreement (12% upon hire) — ' . $title;
            $billIns = $pdo->prepare(
                'INSERT INTO billing_statements (user_id, job_id, invoice_number, title, plan, amount_eur, status, due_date, created_at)
                 VALUES (:uid, :jid, :inv, :title, :plan, :amount, :status, :due, :created_at)'
            );
            $billIns->execute([
                ':uid' => $uid,
                ':jid' => $newId,
                ':inv' => $invoiceNo,
                ':title' => sanitize_text($stmtTitle, 160),
                ':plan' => $listingPlan,
                ':amount' => $amountEur,
                ':status' => $listingPlan === 'featured' ? 'pending' : 'agreed',
                ':due' => gmdate('Y-m-d', time() + 14 * 86400),
                ':created_at' => $now,
            ]);
        }

        flash('success', 'Published "' . $title . '" to the job board.');
        redirect('jobs.php?id=' . $newId);
    }

    case 'toggle_job_status': {
        $jobId = (int) ($_POST['job_id'] ?? 0);
        $stmt = $pdo->prepare('SELECT id, status FROM jobs WHERE id = :id AND owner_id = :uid LIMIT 1');
        $stmt->execute([':id' => $jobId, ':uid' => $uid]);
        $job = $stmt->fetch();
        if (!$job) {
            flash('error', 'Listing not found or unauthorized.');
            redirect('post-job.php');
        }
        $nextStatus = $job['status'] === 'open' ? 'closed' : 'open';
        $upd = $pdo->prepare('UPDATE jobs SET status = :status, updated_at = :updated_at WHERE id = :id AND owner_id = :uid');
        $upd->execute([':status' => $nextStatus, ':updated_at' => gmdate('c'), ':id' => $jobId, ':uid' => $uid]);
        flash('success', $nextStatus === 'open' ? 'Listing reopened.' : 'Listing closed.');
        redirect('post-job.php');
    }

    case 'delete_job': {
        $jobId = (int) ($_POST['job_id'] ?? 0);
        $del = $pdo->prepare('DELETE FROM jobs WHERE id = :id AND owner_id = :uid');
        $del->execute([':id' => $jobId, ':uid' => $uid]);
        flash('success', 'Listing deleted.');
        redirect('post-job.php');
    }

    case 'save_alert': {
        $label = sanitize_text((string) ($_POST['label'] ?? ''), 80);
        $queryText = sanitize_text((string) ($_POST['query_text'] ?? ''), 100);
        $location = sanitize_text((string) ($_POST['location'] ?? ''), 80);
        $workMode = (string) ($_POST['work_mode'] ?? 'All');
        $department = (string) ($_POST['department'] ?? 'All');
        if ($label === '') {
            $label = $queryText !== '' ? $queryText . ' jobs' : 'Saved job alert';
        }
        if ($workMode !== 'All' && !in_array($workMode, EURS_WORK_MODES, true)) {
            $workMode = 'All';
        }
        if ($department !== 'All' && !in_array($department, EURS_DEPARTMENTS, true)) {
            $department = 'All';
        }
        $ins = $pdo->prepare(
            'INSERT INTO job_alerts (user_id, label, query_text, location, work_mode, department, created_at)
             VALUES (:uid, :label, :q, :loc, :mode, :dept, :now)'
        );
        $ins->execute([
            ':uid' => $uid,
            ':label' => $label,
            ':q' => $queryText,
            ':loc' => $location,
            ':mode' => $workMode,
            ':dept' => $department,
            ':now' => gmdate('c'),
        ]);
        eurs_send_and_log_email(
            $uid,
            'job_alert_saved',
            (string) $user['email'],
            'Job alert enabled: ' . $label,
            'Saved alert for ' . ($queryText !== '' ? $queryText : 'all open jobs') . '.',
            "Your EURS job alert \"{$label}\" is now active.\n\nFilter: " . ($queryText ?: 'All keywords') . " · {$workMode} · {$department}\n\nYou can send an instant digest email anytime from your Alerts tab."
        );
        flash('success', 'Job alert saved.');
        redirect('applications.php?tab=alerts');
    }

    case 'send_alert_digest': {
        $alertId = (int) ($_POST['alert_id'] ?? 0);
        $aStmt = $pdo->prepare('SELECT * FROM job_alerts WHERE id = :id AND user_id = :uid LIMIT 1');
        $aStmt->execute([':id' => $alertId, ':uid' => $uid]);
        $alert = $aStmt->fetch();
        if (!$alert) {
            flash('error', 'Alert not found.');
            redirect('applications.php?tab=alerts');
        }
        $conds = ["status = 'open'"];
        $params = [];
        if ($alert['query_text'] !== '') {
            $conds[] = '(title LIKE :q OR company LIKE :q OR summary LIKE :q)';
            $params[':q'] = '%' . $alert['query_text'] . '%';
        }
        if ($alert['location'] !== '') {
            $conds[] = 'location LIKE :loc';
            $params[':loc'] = '%' . $alert['location'] . '%';
        }
        if ($alert['work_mode'] !== 'All') {
            $conds[] = 'work_mode = :mode';
            $params[':mode'] = $alert['work_mode'];
        }
        if ($alert['department'] !== 'All') {
            $conds[] = 'department = :dept';
            $params[':dept'] = $alert['department'];
        }
        $jStmt = $pdo->prepare('SELECT title, company, location, salary_min, salary_max, currency FROM jobs WHERE ' . implode(' AND ', $conds) . ' ORDER BY featured DESC, created_at DESC LIMIT 8');
        $jStmt->execute($params);
        $matches = $jStmt->fetchAll();

        $lines = ["Here are the latest open jobs matching \"{$alert['label']}\":\n"];
        if (count($matches) === 0) {
            $lines[] = 'No open jobs match right now. We will keep monitoring new listings.';
        } else {
            foreach ($matches as $m) {
                $lines[] = '- ' . $m['title'] . ' at ' . $m['company'] . ' (' . $m['location'] . ', ' . format_salary((int) $m['salary_min'], (int) $m['salary_max'], (string) $m['currency']) . ')';
            }
        }
        $status = eurs_send_and_log_email(
            $uid,
            'job_alert_digest',
            (string) $user['email'],
            'EURS job digest: ' . (string) $alert['label'] . ' (' . count($matches) . ' matches)',
            count($matches) . ' matching open jobs sent to ' . (string) $user['email'] . '.',
            implode("\n", $lines)
        );
        flash('success', $status === 'sent' ? 'Digest email sent to ' . $user['email'] . '.' : 'Digest logged in Notifications (configure RESEND_API_KEY or BREVO_API_KEY for live inbox delivery).');
        redirect('applications.php?tab=alerts');
    }

    case 'delete_alert': {
        $alertId = (int) ($_POST['alert_id'] ?? 0);
        $del = $pdo->prepare('DELETE FROM job_alerts WHERE id = :id AND user_id = :uid');
        $del->execute([':id' => $alertId, ':uid' => $uid]);
        flash('success', 'Job alert removed.');
        redirect('applications.php?tab=alerts');
    }

    case 'update_billing_status': {
        $billId = (int) ($_POST['billing_id'] ?? 0);
        $status = (string) ($_POST['status'] ?? '');
        if (!in_array($status, ['pending', 'paid', 'agreed', 'void'], true)) {
            flash('error', 'Invalid billing status.');
            redirect('applications.php?tab=billing');
        }
        $upd = $pdo->prepare('UPDATE billing_statements SET status = :status WHERE id = :id AND user_id = :uid');
        $upd->execute([':status' => $status, ':id' => $billId, ':uid' => $uid]);
        flash('success', 'Billing statement updated.');
        redirect('applications.php?tab=billing');
    }

    case 'delete_billing': {
        $billId = (int) ($_POST['billing_id'] ?? 0);
        $del = $pdo->prepare('DELETE FROM billing_statements WHERE id = :id AND user_id = :uid');
        $del->execute([':id' => $billId, ':uid' => $uid]);
        flash('success', 'Billing statement removed.');
        redirect('applications.php?tab=billing');
    }

    default:
        flash('error', 'Unsupported action.');
        redirect('index.php');
}
